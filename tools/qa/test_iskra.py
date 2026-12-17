"""Fresh-profile browser QA and optional real-time soak for Iskra."""
from argparse import ArgumentParser
from contextlib import contextmanager, nullcontext
from datetime import datetime
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import math
import os
from pathlib import Path
import threading
from time import monotonic
from urllib.parse import urlsplit

from playwright.sync_api import Error as BrowserError, sync_playwright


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
    trips:s.c.trips, pending:s.c.trip?.id??null,
    weather:clouds[dominantWeatherVisual()], day:mapDayCycle().part, season:seasonWords[climate()]})"""


class Runner:
    def __init__(self, browser, args, url, out, report, profile):
        mobile = profile == "mobile"
        self.context = browser.new_context(
            viewport=dict(width=390, height=844) if mobile else dict(width=1440, height=900),
            is_mobile=mobile, has_touch=mobile, device_scale_factor=1,
        )
        self.args, self.url, self.out, self.profile = args, url, out, profile
        self.report = report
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

    def case(self, label, action):
        started = monotonic()
        result = {"профиль": self.profile, "проверка": label}
        try:
            detail = action()
            result.update(ok=True, detail=detail)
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
        self.page.goto(self.url, wait_until="domcontentloaded", timeout=45000)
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
        for _ in range(50):
            step = p.locator("#firstGuide").get_attribute("data-step")
            if step == "build":
                break
            require(step == "collect", f"Неожиданный первый шаг: {step!r}")
            guide.click()
            p.wait_for_function("introGuideStep()==='collect'||introGuideStep()==='build'")
        require(p.locator("#firstGuide").get_attribute("data-step") == "build", "Мельницу не удалось накопить за 50 кликов")
        guide.click()
        p.wait_for_function("s.l[1]===1 && civilOutput>0")
        p.wait_for_function("windmillImage.naturalWidth>0 && windmillRotorImage.naturalWidth>0", timeout=12000)
        start = p.evaluate("s.e")
        p.wait_for_function("start=>s.e>start", arg=start)
        return {"сцена": self.picture("02-mill"), "состояние": p.evaluate(STATE)}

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
            p.locator(trigger).click()
            p.locator(dialog).wait_for(state="visible")
            close_top(p, dialog)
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
        p.locator("#sound").click()
        p.wait_for_function("gameSfx.ready()")
        data = p.evaluate("""async()=>{
          const [bank,offset,size]=ISKRA_SOUND_INDEX.ui_energy_1;
          const res=await fetch('./sound-v2/'+bank+'.oggpack');
          if(!res.ok)throw Error('Не загружен звуковой банк');
          const b=await res.arrayBuffer(), clip=await audio.decodeAudioData(b.slice(offset,offset+size));
          if(!clip.getChannelData(0).some(x=>Math.abs(x)>.01))throw Error('Файл клика пуст');
          return {tracks:songs.length,effects:Object.keys(ISKRA_SOUND_INDEX).length};
        }""")
        p.locator("#sound").click()
        p.wait_for_function("!gameSfx.ready()")
        return data

    def save_reload(self):
        p = self.page
        p.wait_for_function("JSON.parse(localStorage.iskra3||'{}').l?.[1]>=1", timeout=13000)
        before = p.evaluate(STATE)
        p.reload(wait_until="domcontentloaded", timeout=45000)
        p.wait_for_function("booted && !document.querySelector('main').inert", timeout=45000)
        after = p.evaluate(STATE)
        require(before["levels"] == after["levels"] and before["epoch"] == after["epoch"],
                "Перезагрузка изменила эпоху или уровни")
        require(after["pending"] == before["pending"] and after["generated"] >= before["generated"],
                "При перезагрузке потеряна экспедиция или прогресс")
        return {"сцена": self.picture("03-reload")}

    def soak(self):
        p = self.page
        start = monotonic()
        deadline = start + self.args.minutes*60
        last, mark, pic = p.evaluate(STATE), 0, 0
        while monotonic() < deadline:
            p.wait_for_timeout(min(1200, max(1, (deadline-monotonic())*1000)))
            p.evaluate("""()=>{
              if(!booted||document.hidden||document.querySelector('dialog[open]'))return;
              const a=s.c.trip;
              if(a&&a.end<=clockNow())command('claim',a.id);
              if(!s.c.trip&&tripOK(0)&&score>=gates[0])command('send',0);
              if(eraGate().ready)tryNextEra();
              // Use the ordinary affordability/lock checks, with no free energy.
              const pick=s.l.flatMap((v,i)=>{
                const [n,c]=deal(i,1);
                return n&&s.e>=c&&!required(i)?[{i,c,w:(i?base(i):2)*(1+v/40)/Math.max(1,c)}]:[];
              }).sort((a,b)=>b.w-a.w)[0];
              if(pick)buy(pick.i,1);
              else if(s.l[0]<10)hit(200,218);
              const tech=discoveries.find(d=>!d.high&&!has(d.id)&&unlocked(d)&&costTech(d)<s.e*.25);
              if(tech)learn(tech);
            }""")
            current = p.evaluate(STATE)
            require(all(math.isfinite(current[k]) and current[k] >= 0 for k in ("energy","generated","output")),
                    "Энергия или выработка стала отрицательной либо нечисловой")
            require(current["epoch"] >= last["epoch"] and current["generated"] >= last["generated"],
                    "Откат прогресса без престижа")
            last = current
            elapsed = monotonic()-start
            if elapsed >= mark:
                self.report["samples"].append({"профиль":self.profile,"секунд":round(elapsed,1),**current})
                write_report(self.out, self.report)
                mark = elapsed+30
            if elapsed >= pic:
                self.picture(f"soak-{int(elapsed):06d}")
                pic = elapsed + self.args.screenshot_minutes*60
            require(not self.issues, "В длительном прогоне появились ошибки браузера")
        return {"реальные_минуты": round((monotonic()-start)/60, 2), **last}

    def run(self):
        if self.case("Загрузка и отрисовка", self.boot):
            built = self.case("Клики, первая мельница и пассивная выработка", self.fresh_start)
            if built:
                self.case("Отправка первой экспедиции", self.expedition)
            # Era requirements must remain locked for this basic fresh-profile scenario.
            self.case("Кнопки закрытия меню", self.menus)
            self.case("Цены и пороги эпох", self.rules)
            self.case("Включение звука и декодирование эффекта", self.audio)
            if built:
                self.case("Перезагрузка и сохранение", self.save_reload)
                if self.args.minutes:
                    self.case("Длительный прогон в реальном времени", self.soak)
        self.case("Ошибки JS и загрузки ресурсов", lambda: require(not self.issues,
                                                                  json.dumps(self.issues, ensure_ascii=False)))
        self.report["browser"][self.profile] = self.issues
        self.context.close()


def write_report(folder, report):
    def write(name, data):
        target = folder/name
        tmp = target.with_suffix(target.suffix+".tmp")
        tmp.write_text(data, encoding="utf-8")
        tmp.replace(target)

    write("report.json", json.dumps(report, ensure_ascii=False, indent=2))
    lines = ["# Отчёт автотестёра «Искры»", "", f"Запуск: {report['started']}",
             f"Сборка: {report['target']}", ""]
    for c in report["checks"]:
        mark = "OK" if c["ok"] else "ОШИБКА"
        lines.append(f"- **{mark}** · {c['профиль']} · {c['проверка']} ({c['секунд']} с)")
        if not c["ok"]:
            lines.append("  - "+" ".join(c["detail"].split()))
            if c["screenshot"]:
                lines.append(f"  - [Скриншот]({c['screenshot']})")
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
    parser.add_argument("--profile", choices=["desktop","mobile","all"], default="all")
    parser.add_argument("--minutes", type=float, default=0, help="Длительность прогона на каждый профиль после быстрых тестов")
    parser.add_argument("--screenshot-minutes", type=float, default=10)
    parser.add_argument("--out", type=Path, default=Path("qa-reports"))
    parser.add_argument("--browser-executable", default=os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE"))
    parser.add_argument("--headed", action="store_true")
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
              "checks":[], "browser":{}, "samples":[]}
    profiles = ["desktop","mobile"] if args.profile=="all" else [args.profile]
    try:
        with (nullcontext(args.url) if args.url else local_site(home)) as url, sync_playwright() as pw:
            options = {"headless":not args.headed}
            if args.browser_executable:
                options["executable_path"] = args.browser_executable
            browser = pw.chromium.launch(**options)
            try:
                for profile in profiles:
                    Runner(browser,args,url,folder,report,profile).run()
            finally:
                browser.close()
    except KeyboardInterrupt:
        report["checks"].append({"профиль":args.profile,"проверка":"Прогон остановлен пользователем",
                                 "секунд":0,"ok":False,"detail":"Сохранены собранные результаты.","screenshot":None})
    except BrowserError as exc:
        report["checks"].append({"профиль":args.profile,"проверка":"Запуск браузера или сеанса",
                                 "секунд":0,"ok":False,"detail":str(exc),"screenshot":None})
    finally:
        write_report(folder, report)
        print(f"Отчёт: {folder/'report.md'}",flush=True)
    return 0 if all(row["ok"] for row in report["checks"]) else 1


if __name__ == "__main__":
    raise SystemExit(main())
