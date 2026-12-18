"""Fresh-profile browser QA and optional real-time soak for Iskra."""
from argparse import ArgumentParser
from contextlib import contextmanager, nullcontext
from datetime import datetime
from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import math
import os
from pathlib import Path
import threading
from time import monotonic
from urllib.parse import urlsplit

from playwright.sync_api import Error as BrowserError, sync_playwright

from qa_review import ALL_ACTIONS, markdown, review
from qa_stop import StopControl, StopRequested


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


@contextmanager
def local_site(root):
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=root)) as srv:
        worker = threading.Thread(target=srv.serve_forever, daemon=True)
        worker.start()
        try:
            yield f"http://127.0.0.1:{srv.server_port}/"
        finally:
            srv.shutdown()
            worker.join()


def require(condition, message):
    if not condition:
        raise AssertionError(message)


def viewport_point(page, selector):
    box = page.locator(selector).bounding_box()
    require(box, f"Нет видимого элемента: {selector}")
    return box


def close_top(page, selector):
    window = page.locator(selector)
    button = window.locator(".menu-close")
    require(button.count() == 1, f"Нет единственной верхней кнопки: {selector}")
    button.wait_for(state="visible")
    top, close = viewport_point(page, selector), viewport_point(page, selector + " .menu-close")
    require(top["y"] <= close["y"] <= top["y"] + 35, f"Крестик не вверху: {selector}")
    require(page.evaluate("""([x,y])=>{const el=document.elementFromPoint(x,y);return !!el?.closest('.menu-close')}""",
                          [close["x"] + close["width"]/2, close["y"] + close["height"]/2]),
            f"Крестик перекрыт: {selector}")
    button.click()
    window.wait_for(state="hidden")


def outside(page, selector):
    b = viewport_point(page, selector)
    w, h = page.viewport_size["width"], page.viewport_size["height"]
    for x, y in ((2, 2), (w-2, 2), (2, h-2), (w-2, h-2)):
        if not (b["x"] <= x < b["x"]+b["width"] and b["y"] <= y < b["y"]+b["height"]):
            page.mouse.click(x, y)
            page.locator(selector).wait_for(state="hidden")
            return
    raise AssertionError(f"Вне меню нет доступной области: {selector}")


STATE = """()=>({epoch, era:epochs[epoch], energy:s.e, generated:s.sum,
    output:civilOutput, levels:[...s.l], researched:s.tech.length,
    trips:s.c.trips, pending:s.c.trip?.id??null, runs:s.c.runs,
    meteor_stage:s.c.library?.meteorImpact?.stage??0,
    weather:clouds[dominantWeatherVisual()], day:mapDayCycle().part, season:seasonWords[climate()]})"""



def check_progress(before, after):
    """Recognize the first scripted meteor prestige, not any lost progress."""
    meteor_prestige = (
        after["runs"] == before["runs"] + 1
        and before["meteor_stage"] in (1, 2, 3)
        and after["meteor_stage"] == 4
        and after["epoch"] < before["epoch"]
    )
    if not meteor_prestige:
        require(after["runs"] == before["runs"] and after["epoch"] >= before["epoch"]
                and after["generated"] >= before["generated"],
                "Откат прогресса без подтверждённого престижа от метеорита")
    return meteor_prestige


class Runner:
    def __init__(self, browser, args, url, out, report, profile, stop):
        mobile = profile == "mobile"
        self.context = browser.new_context(
            viewport=dict(width=390, height=844) if mobile else dict(width=1440, height=900),
            is_mobile=mobile, has_touch=mobile, device_scale_factor=1,
        )
        self.args, self.url, self.out, self.profile = args, url, out, profile
        self.report = report
        self.stop = stop
        self.observed = report.setdefault("observed",{}).setdefault(profile,{"graphics":[]})
        self.page = self.context.new_page()
        self.page.set_default_timeout(12000)
        self.issues = []
        self.page.on("pageerror", lambda exc: self.issue("Ошибка JS", str(exc)))
        self.page.on("console", lambda msg: self.issue("Консоль", msg.text) if msg.type == "error" and
                     (not msg.location.get("url") or self.same_origin(msg.location["url"])) else None)
        self.page.on("response", lambda r: self.issue(f"HTTP {r.status}", r.url) if
                     r.status >= 400 and self.same_origin(r.url) and r.request.resource_type != "favicon" else None)
        self.page.on("requestfailed", lambda req: self.issue("Запрос не выполнен", f"{req.url}: {req.failure}") if
                     self.same_origin(req.url) and "ERR_ABORTED" not in str(req.failure) else None)
        self.page.on("crash", lambda _: self.issue("Сбой", "Вкладка Chromium завершилась аварийно."))

    def same_origin(self, url):
        here, there = urlsplit(self.url), urlsplit(url)
        return (here.scheme, here.netloc) == (there.scheme, there.netloc)

    def issue(self, kind, message):
        item = {"вид": kind, "сообщение": message}
        if item not in self.issues and len(self.issues) < 400:
            self.issues.append(item)

    def picture(self, label):
        name = f"{self.profile}-{label}.png"
        try:
            self.page.screenshot(path=self.out / name, timeout=8000)
            return name
        except BrowserError:
            return None

    def case(self, label, action, *, always=False):
        if not always:
            self.stop.check()
        started = monotonic()
        result = {"профиль": self.profile, "проверка": label}
        try:
            detail = action()
            result.update(ok=True, detail=detail)
        except StopRequested:
            raise
        except Exception as exc:
            result.update(ok=False, detail=str(exc).strip()[:2500],
                          screenshot=self.picture(f"error-{len(self.report['checks'])+1:02d}"))
        result["секунд"] = round(monotonic()-started, 2)
        self.report["checks"].append(result)
        self.report["browser"][self.profile] = self.issues
        write_report(self.out, self.report)
        print(f"{'OK' if result['ok'] else 'FAIL'} [{self.profile}] {label}", flush=True)
        if not result["ok"]:
            print(result["detail"], flush=True)
        return result["ok"]

    def boot(self):
        started = monotonic()
        response = self.page.goto(self.url, wait_until="domcontentloaded", timeout=45000)
        require(response is not None and response.ok, "Сервер не отдал стартовую страницу")
        build_hash = sha256(response.body()).hexdigest()
        self.observed["build"] = {"url":response.url,"sha256":build_hash}
        if self.args.expect_index_sha256:
            require(build_hash==self.args.expect_index_sha256,
                    f"GitHub Pages отдал другую ревизию: {build_hash}. Дождитесь публикации ожидаемого коммита.")
        self.page.wait_for_function("typeof booted!=='undefined' && booted && !document.querySelector('main').inert",
                                    timeout=45000)
        self.page.wait_for_function("""()=>{const c=map.getContext('2d');const x=c.getImageData(0,0,map.width,map.height).data;
            let a=0, varied=false;for(let i=11;i<x.length;i+=277*4){if(x[i]>250)a++;
            if(Math.abs(x[i-1]-x[i-5])>12)varied=true}return a>100&&varied}""", timeout=15000)
        return {"загрузка_сек": round(monotonic()-started, 2), "сцена": self.picture("01-start")}

    def fresh_start(self):
        p = self.page
        require(p.evaluate("s.l[0]===1 && s.l[1]===0"), "Профиль не стартовал в новой игре")
        guide = p.locator("#guide")
        clicks = 0
        start_guide = monotonic()
        for _ in range(50):
            self.stop.check()
            step = p.locator("#firstGuide").get_attribute("data-step")
            if step == "build":
                break
            require(step == "collect", f"Неожиданный первый шаг: {step!r}")
            guide.click()
            clicks += 1
            p.wait_for_function("introGuideStep()==='collect'||introGuideStep()==='build'")
        require(p.locator("#firstGuide").get_attribute("data-step") == "build", "Мельницу не удалось накопить за 50 кликов")
        guide.click()
        p.wait_for_function("s.l[1]===1 && civilOutput>0")
        p.wait_for_function("windmillImage.naturalWidth>0 && windmillRotorImage.naturalWidth>0", timeout=12000)
        start = p.evaluate("s.e")
        p.wait_for_function("start=>s.e>start", arg=start)
        self.observed["intro"] = {"clicks": clicks, "wall_seconds":round(monotonic()-start_guide,1)}
        return {"сцена": self.picture("02-mill"), "состояние": p.evaluate(STATE), "клики":clicks}

    def graphics(self, phase):
        # Sample the original canvas and visible HUD in the current real scene.
        # rAF intervals measure browser scheduling, not complete GPU render time.
        g = self.page.evaluate("""async()=>{
          const c=document.createElement('canvas');c.width=72;c.height=48;
          const q=c.getContext('2d',{willReadFrequently:true});
          let distinct=new Set(), frames=[],prev=0;
          const sample=()=>{
            q.clearRect(0,0,c.width,c.height);q.drawImage(map,0,0,c.width,c.height);
            const bytes=q.getImageData(0,0,c.width,c.height).data;
            let hash=2166136261;for(let i=0;i<bytes.length;i+=8)hash=Math.imul(hash^bytes[i],16777619);
            distinct.add(hash);
          };
          const start=performance.now();let take=0;
          await new Promise(resolve=>{
            const frame=t=>{
              if(prev)frames.push(t-prev);prev=t;
              if(t-take>=150){sample();take=t}
              if(t-start>=1100)resolve();else requestAnimationFrame(frame);
            };requestAnimationFrame(frame);
          });
          const overflow=[],low_contrast=[];
          const luminance=rgb=>rgb.slice(0,3).map(n=>n/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
            .reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
          const rgb=s=>s.match(/[0-9.]+/g)?.map(Number)||[];
          for(const [id,title] of [['total','Энергия'],['rate','Выработка'],['hudSeason','Сезон'],
            ['hudDayPart','Время суток'],['hudWeather','Погода'],['eraAdvanceButton','Эпоха'],['ticker','Новости']]){
            const el=document.getElementById(id);if(!el||!el.getClientRects().length||!el.textContent.trim())continue;
            const r=el.getBoundingClientRect(), style=getComputedStyle(el);
            const truncated=el.scrollWidth>el.clientWidth+6&&['hidden','clip'].includes(style.overflowX)&&id!=='ticker';
            if(r.left<-2||r.right>innerWidth+2||truncated)overflow.push(title);
            const fg=rgb(style.color),bg=rgb(style.backgroundColor);
            if(fg.length>=3&&bg.length>=3&&(bg[3]??1)>=.96&&(fg[3]??1)>=.96&&style.backgroundImage==='none'){
              const a=luminance(fg),b=luminance(bg);
              if((Math.max(a,b)+.05)/(Math.min(a,b)+.05)<3)low_contrast.push(title);
            }
          }
          frames.sort((a,b)=>a-b);
          return {width:innerWidth,height:innerHeight,phase:seasonWords[climate()]+' · '+mapDayCycle().part+
                  ' · '+clouds[dominantWeatherVisual()], seconds:(performance.now()-start)/1000,
                  frame_changes:Math.max(0,distinct.size-1), p95_ms:Math.round(frames[Math.floor((frames.length-1)*.95)]??0),
                  overflow,low_contrast};
        }""")
        g["phase"] = phase + " / " + g["phase"]
        # Keep the initial and most recent checkpoints in the summary, all screenshots remain on disk.
        g["screenshot"] = self.picture(f"visual-{len(self.observed['graphics'])+1:02d}-{phase}")
        self.observed["graphics"].append(g)
        return g

    def expedition(self):
        p = self.page
        p.locator("#guide").click()
        p.wait_for_function("s.c.trip?.id===0 && s.c.trip.end>s.c.trip.start")
        state = p.evaluate("s.c.trip")
        # No clock manipulation: the optional soak follows return and claim.
        return {"маршрут": state["id"], "длительность_сек": round((state["end"]-state["start"])/1000, 1)}

    def menus(self):
        p = self.page
        opened = [
            ("#chronicle", "#atlas"), ("#timeline", "#timelineDialog"),
            ("#openBoard", "#board"), ("#eraAdvanceButton", "#eraRequirementDialog"),
            ("#eventTrayToggle", "#eventTray"),
        ]
        for trigger, dialog in opened:
            self.stop.check()
            if trigger in ("#timeline", "#openBoard") and not p.locator(trigger).is_visible():
                pocket = p.locator("#pocketSources")
                if pocket.is_visible():
                    pocket.click()
            p.locator(trigger).click()
            p.locator(dialog).wait_for(state="visible")
            close_top(p, dialog)
            rail_close = p.locator("#mobileRailClose")
            if rail_close.is_visible():
                rail_close.click()
        p.locator("#chronicle").click()
        outside(p, "#atlas")
        return {"меню": len(opened), "закрытие_снаружи": "Хроника"}

    def rules(self):
        # Read-only assertions against gameplay formulas, not synthetic earned currency.
        self.page.evaluate("""()=>{
          const c=deal(1,1);if(c[0]!==1||!Number.isFinite(c[1])||c[1]<=0)throw Error('Некорректная цена мельницы');
          const q=researchBatch();
          if(Math.abs(q.total-q.pending.reduce((s,d)=>s+costTech(d),0))>1e-8*Math.max(1,q.total))
            throw Error('Цена «Купить всё» не совпадает с суммой');
          if(!eraOutputTargets.slice(1).every((v,i)=>v>eraOutputTargets[i]))throw Error('Пороги эпох не растут');
          for(const next of [1,2,3]){
            const target=eraOutputTargets[next];
            if(eraGate(next,target*.99).ready||!eraGate(next,target).ready)throw Error('Неверная граница эпохи '+next);
          }
          if(airFlybyEligible(airFlybys[2],0,0,false)||holidayFlyby(0,true,-1,()=>0)!==-1)
            throw Error('Праздничное событие обошло ограничение Каменного века');
        }""")
        return {"порог_первых_трёх": self.page.evaluate("eraOutputTargets.slice(1,4)")}

    def audio(self):
        p = self.page
        pocket = p.locator("#pocketMore")
        if not p.locator("#sound").is_visible() and pocket.is_visible():
            pocket.click()
        p.locator("#sound").click()
        p.wait_for_function("gameSfx.ready()")
        data = p.evaluate("""async()=>{
          const [bank,offset,size]=ISKRA_SOUND_INDEX.ui_energy_1;
          const res=await fetch('./sound-v2/'+bank+'.oggpack');
          if(!res.ok)throw Error('Не загружен звуковой банк');
          const b=await res.arrayBuffer(), clip=await audio.decodeAudioData(b.slice(offset,offset+size));
          if(!clip.getChannelData(0).some(x=>Math.abs(x)>.01))throw Error('Файл клика пуст');
          // The hosted target may still serve the previous score while Pages deploys.
          const score=globalThis.IskraSoundtrack;
          const tracks=score?.tracks?.length??(typeof songs==='undefined'?0:songs.length);
          if(!tracks)throw Error('Музыкальные треки не найдены');
          if(score&&!epochs.every((_,i)=>{
            const playlist=score.eraTracks(i,historyId(i,0));
            return playlist.length&&playlist.every(t=>score.tracks.includes(t));
          }))
            throw Error('Для эпохи не назначена композиция');
          return {tracks,effects:Object.keys(ISKRA_SOUND_INDEX).length};
        }""")
        p.locator("#sound").click()
        p.wait_for_function("!gameSfx.ready()")
        if pocket.is_visible() and pocket.get_attribute("aria-expanded") == "true":
            pocket.click()
        return data

    def save_reload(self):
        p = self.page
        p.wait_for_function("JSON.parse(localStorage.iskra3||'{}').l?.[1]>=1", timeout=13000)
        before = p.evaluate(STATE)
        p.reload(wait_until="domcontentloaded", timeout=45000)
        p.wait_for_function("booted && !document.querySelector('main').inert", timeout=45000)
        after = p.evaluate(STATE)
        meteor_prestige = check_progress(before, after)
        if not meteor_prestige:
            require(before["levels"] == after["levels"] and before["epoch"] == after["epoch"],
                    "Перезагрузка изменила эпоху или уровни")
        require(after["pending"] == before["pending"], "При перезагрузке потеряна экспедиция")
        return {"сцена": self.picture("03-reload"), "метеоритный_престиж": meteor_prestige}

    def soak(self):
        p = self.page
        start = monotonic()
        deadline = start + self.args.minutes*60
        last, mark, pic = p.evaluate(STATE), 0, 0
        pic_number = 0
        data = self.observed["soak"] = {"elapsed":0,"counts":{k:0 for k in ALL_ACTIONS},
                                        "longest_choice_gap":0,"gap_context":None,"first_three_at":None}
        last_action, gap_context = 0, None
        while monotonic() < deadline and not self.stop.requested.is_set():
            p.wait_for_timeout(min(1200, max(1, (deadline-monotonic())*1000)))
            if self.stop.requested.is_set():
                break
            turn = p.evaluate("""()=>{
              const actions=[];
              if(!booted||document.hidden||document.querySelector('dialog[open]'))return {actions,paused:true};
              const a=s.c.trip;
              if(a&&a.end<=clockNow()){
                const trips=s.c.trips;command('claim',a.id);
                if(s.c.trips>trips)actions.push('награда экспедиции');
              }
              if(!s.c.trip&&tripOK(0)&&score>=gates[0]){
                command('send',0);if(s.c.trip)actions.push('отправка экспедиции');
              }
              if(eraGate().ready&&tryNextEra())actions.push('эпоха');
              // Use the ordinary affordability/lock checks, with no free energy.
              const candidates=s.l.flatMap((v,i)=>{
                const [n,c]=deal(i,1);
                return n&&!required(i)?[{i,c,w:(i?base(i):2)*(1+v/40)/Math.max(1,c)}]:[];
              }).sort((a,b)=>b.w-a.w);
              const pick=candidates.find(v=>v.c<=s.e);
              if(pick){const old=s.l[pick.i];buy(pick.i,1);
                if(s.l[pick.i]>old)actions.push(old?'улучшение':'постройка');}
              else if(s.l[0]<10)hit(200,218);
              const tech=discoveries.find(d=>!d.high&&!has(d.id)&&unlocked(d)&&costTech(d)<s.e*.25);
              if(tech){learn(tech);if(has(tech.id))actions.push('открытие');}
              const cheapest=candidates.filter(v=>v.i>0).reduce((a,v)=>Math.min(a,v.c),Infinity);
              const eta=(cheapest-s.e)/civilOutput;
              return {actions,wait:{era:epochs[epoch],output:civilOutput,epoch_goal:eraGate().target??0,
                    seconds_to_cheapest:Number.isFinite(eta)?Math.max(0,eta):null}};
            }""")
            current = p.evaluate(STATE)
            require(all(math.isfinite(current[k]) and current[k] >= 0 for k in ("energy","generated","output")),
                    "Энергия или выработка стала отрицательной либо нечисловой")
            meteor_prestige = check_progress(last, current)
            last = current
            elapsed = monotonic()-start
            data["elapsed"] = elapsed
            if meteor_prestige:
                data["meteor_prestige_at"] = round(elapsed, 1)
                last_action, gap_context = elapsed, None
                mark = elapsed  # Record the new cycle even between regular samples.
                print(f"[{self.profile}] Метеорит: штатный престиж, продолжаю прогон.", flush=True)
            if turn.get("paused"):
                # Deliberate UI pauses are not a pacing penalty.
                data["paused_seconds"] = data.get("paused_seconds",0)+max(0,elapsed-data.get("last_clock",0))
                last_action, gap_context = elapsed, None
            else:
                gap = elapsed-last_action
                if gap>data["longest_choice_gap"]:
                    data["longest_choice_gap"] = gap
                    data["gap_context"] = gap_context or turn.get("wait")
                actions = turn["actions"]
                for key in actions:
                    data["counts"][key] += 1
                if data["counts"]["эпоха"]==2 and "first_two_at" not in data:
                    data["first_two_at"] = round(elapsed,1)
                if data["counts"]["эпоха"]==3 and data["first_three_at"] is None:
                    data["first_three_at"] = elapsed
                if actions:
                    last_action, gap_context = elapsed, None
                elif gap_context is None:
                    gap_context = turn.get("wait")
            data["last_clock"] = elapsed
            if elapsed >= mark:
                self.report["samples"].append({"профиль":self.profile,"секунд":round(elapsed,1),**current})
                write_report(self.out, self.report)
                mark = elapsed+30
            if elapsed>=pic:
                pic_number += 1
                self.graphics(f"soak-{pic_number:02d}")
                pic = elapsed+self.args.screenshot_minutes*60
            require(not self.issues, "В длительном прогоне появились ошибки браузера")
        # Keep the last actually measured state, even when Stop comes between checkpoints.
        self.report["samples"].append({"профиль":self.profile,"секунд":round(data["elapsed"],1),**last})
        return {"реальные_минуты": round(data["elapsed"]/60, 2),
                "завершение":"команда Stop" if self.stop.requested.is_set() else "предел времени", **last}

    def run(self):
        try:
            if self.case("Загрузка и отрисовка", self.boot):
                built = self.case("Клики, первая мельница и пассивная выработка", self.fresh_start)
                if built:
                    self.case("Отправка первой экспедиции", self.expedition)
                    self.case("Графические замеры первого поселения",lambda:self.graphics("early"))
                # Era requirements must remain locked for this basic fresh-profile scenario.
                self.case("Кнопки закрытия меню", self.menus)
                self.case("Цены и пороги эпох", self.rules)
                self.case("Включение звука и декодирование эффекта", self.audio)
                if built:
                    self.case("Перезагрузка и сохранение", self.save_reload)
                    if self.args.minutes:
                        self.case("Длительный прогон в реальном времени", self.soak)
        except StopRequested:
            pass
        finally:
            if self.stop.requested.is_set():
                self.report.setdefault("stopped", {})[self.profile] = self.picture("stop-final")
                print(f"[{self.profile}] Получен Stop: сохраняю результат и оценку.", flush=True)
            try:
                self.case("Ошибки JS и загрузки ресурсов", lambda: require(not self.issues,
                          json.dumps(self.issues, ensure_ascii=False)), always=True)
            finally:
                self.report["browser"][self.profile] = self.issues
                self.context.close()

def write_report(folder, report):
    def write(name, data):
        target = folder/name
        tmp = target.with_suffix(target.suffix+".tmp")
        tmp.write_text(data, encoding="utf-8")
        tmp.replace(target)

    results = {k:review(v) for k,v in report.get("observed",{}).items()}
    report["review"] = results
    write("report.json", json.dumps(report, ensure_ascii=False, indent=2))
    lines = ["# Отчёт автотестёра «Искры»", "", f"Запуск: {report['started']}",
             f"Сборка: {report['target']}", ""]
    for profile, screenshot in report.get("stopped",{}).items():
        lines.append(f"- **{profile}:** остановлено вручную. Результат по собранным данным."+
                     (f" [Последний кадр]({screenshot})" if screenshot else ""))
    if report.get("revision"):
        lines += [f"Коммит тестёра: {report['revision']}", ""]
    for k,data in report.get("observed",{}).items():
        if build := data.get("build"):
            lines.append(f"- {k}: HTML SHA-256 `{build['sha256']}`, {build['url']}")
    if results:
        lines += ["", "## Геймплей, графика и увлекательность", "",
                  "Ориентир по одному автоматическому маршруту, не оценка игроков и не прогноз удержания. "
                  "Шкала: старт 20%, темп 30%, разнообразие 25%, заметные вехи 25%.", ""]
        for k,r in results.items():
            lines.extend(markdown(k,report["observed"][k],r)+[""])
        lines += ["## Технические проверки", ""]
    for c in report["checks"]:
        mark = "OK" if c["ok"] else "ОШИБКА"
        lines.append(f"- **{mark}** · {c['профиль']} · {c['проверка']} ({c['секунд']} с)")
        if not c["ok"]:
            lines.append("  - "+" ".join(c["detail"].split()))
            if c["screenshot"]:
                lines.append(f"  - [Скриншот]({c['screenshot']})")
    for profile, data in report.get("observed", {}).items():
        at = (data.get("soak") or {}).get("meteor_prestige_at")
        if at is not None:
            lines.append(f"- **{profile}:** штатный престиж после метеорита на {at/60:.1f} мин. Прогон продолжен.")
    if report["samples"]:
        lines += ["", "## Замеры длительного прогона", "",
                  "| Профиль | Мин. | Эпоха | Выработка/с | Уровни | Открытия | Экспедиции |",
                  "| --- | ---: | --- | ---: | ---: | ---: | ---: |"]
        last, markers = {}, set()
        # Put the first observation of each era and the most recent checkpoint in the summary.
        for point in report["samples"]:
            profile = point["профиль"]
            prev = last.get(profile)
            if prev is None or point["epoch"] != prev["epoch"]:
                markers.add(id(point))
            last[profile] = point
        for point in report["samples"]:
            if id(point) not in markers and point is not last[point["профиль"]]:
                continue
            lines.append(f"| {point['профиль']} | {point['секунд']/60:.1f} | {point['era']} | "
                         f"{point['output']:.3g} | {sum(point['levels'])} | {point['researched']} | {point['trips']} |")
    lines += ["", f"Полных замеров: {len(report['samples'])}. Состояния, метрики и события браузера: report.json."]
    write("report.md", "\n".join(lines)+"\n")


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--url", help="Необязательно: HTTPS-адрес тестовой сборки")
    parser.add_argument("--expect-index-sha256", help="При несовпадении HTML с ожидаемой ревизией не продолжать тест")
    parser.add_argument("--profile", choices=["desktop","mobile","all"], default="all")
    parser.add_argument("--minutes", type=float, default=0, help="Длительность прогона на каждый профиль после быстрых тестов")
    parser.add_argument("--screenshot-minutes", type=float, default=10)
    parser.add_argument("--out", type=Path, default=Path("qa-reports"))
    parser.add_argument("--browser-executable", default=os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE"))
    parser.add_argument("--headed", action="store_true")
    parser.add_argument("--github-stop", action="store_true", help="Принимать мягкую остановку из GitHub Actions")
    parser.add_argument("--stop-file", type=Path, help="Остановить прогон, если появляется указанный локальный файл")
    args = parser.parse_args()
    if not math.isfinite(args.minutes) or args.minutes<0 or not math.isfinite(args.screenshot_minutes) or args.screenshot_minutes<=0:
        parser.error("Длительности должны быть числовыми, интервал скриншотов больше нуля")
    if args.url and (urlsplit(args.url).scheme not in {"https","http"} or not urlsplit(args.url).hostname):
        parser.error("--url должен быть адресом http:// или https://")
    home = Path(__file__).resolve().parents[2]
    stamp = datetime.now().astimezone()
    folder = args.out.resolve()/stamp.strftime("%Y%m%d-%H%M%S-%f")
    folder.mkdir(parents=True)
    report = {"started":stamp.isoformat(), "target":args.url or "Локальный index.html",
              "checks":[], "browser":{}, "samples":[], "revision":os.environ.get("GITHUB_SHA")}
    profiles = ["desktop","mobile"] if args.profile=="all" else [args.profile]
    try:
        control = StopControl(path=args.stop_file,github=args.github_stop)
        with control.watch() as stop, (nullcontext(args.url) if args.url else local_site(home)) as url, sync_playwright() as pw:
            options = {"headless":not args.headed}
            if args.browser_executable:
                options["executable_path"] = args.browser_executable
            browser = pw.chromium.launch(**options)
            try:
                for profile in profiles:
                    Runner(browser,args,url,folder,report,profile,stop).run()
                    if stop.requested.is_set():
                        break
            finally:
                browser.close()
    except KeyboardInterrupt:
        report["checks"].append({"профиль":args.profile,"проверка":"Прогон остановлен пользователем",
                                 "секунд":0,"ok":False,"detail":"Сохранены собранные результаты.","screenshot":None})
    except (BrowserError, ValueError) as exc:
        report["checks"].append({"профиль":args.profile,"проверка":"Запуск браузера или сеанса",
                                 "секунд":0,"ok":False,"detail":str(exc),"screenshot":None})
    finally:
        write_report(folder, report)
        print(f"Отчёт: {folder/'report.md'}",flush=True)
    return 0 if all(row["ok"] for row in report["checks"]) else 1


if __name__ == "__main__":
    raise SystemExit(main())
