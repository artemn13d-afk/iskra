"""Explainable estimates from observed gameplay and rendering metrics, without external APIs."""
from collections import Counter
import math


MILESTONES = ("постройка", "открытие", "награда экспедиции", "эпоха")
ALL_ACTIONS = MILESTONES + ("улучшение", "отправка экспедиции")
MIN_SCORE_SECONDS = 120
WEIGHTS = {"Старт": .20, "Темп": .30, "Разнообразие": .25, "Вехи": .25}


def clamp(n):
    return min(10, max(0, n))


def review(data):
    """Synthesize advice from one profile. Never extrapolate to epochs it did not reach."""
    intro, soak = data.get("intro"), data.get("soak")
    gfx = data.get("graphics", [])
    wait = soak["longest_choice_gap"] if soak else 0
    elapsed = max(0,soak["elapsed"]-soak.get("paused_seconds",0)) if soak else 0
    count = Counter(soak["counts"] if soak else {})
    suggestions = []

    def tip(area, level, evidence, suggestion):
        suggestions.append({"area": area, "priority": level, "evidence": evidence, "suggestion": suggestion})

    axes = {}
    if intro:
        clicks = intro["clicks"]
        axes["Старт"] = round(clamp(10 - max(0, clicks-12)*.35), 1)
        if clicks>20:
            tip("Геймплей", "важно", f"До первой мельницы понадобилось {clicks} кликов.",
                "Уменьшить цену первого объекта или дать энергию за стартовую находку. Сократить именно повторные клики, а не все цены.")
        elif clicks<5:
            tip("Геймплей", "идея", f"До мельницы всего {clicks} кликов.",
                "Проверить, успевает ли новичок понять разницу между ручным сбором и пассивной выработкой.")
        else:
            tip("Геймплей", "наблюдение", f"Первая мельница после {clicks} кликов.",
                "Не растягивать первые клики. Проверять темп уже после постройки, когда появляются варианты вложений.")

    if soak:
        meaningful = sum(count[k] for k in MILESTONES)
        categories = sum(bool(count[k]) for k in ALL_ACTIONS)
        rate = meaningful*60/max(1, elapsed)
        total = sum(count.values())
        routine_share = count["улучшение"]/max(1,total)
        two_at = soak.get("first_two_at", math.inf)
        if elapsed>=MIN_SCORE_SECONDS:
            fast = 2 if two_at<240 else 1 if two_at<360 else 0
            axes["Темп"] = round(clamp(10-max(0,wait-15)/9-fast), 1)
            axes["Разнообразие"] = round(clamp(2+1.6*categories-max(0,routine_share-.6)*12), 1)
            axes["Вехи"] = round(clamp(3+min(7,rate*2)), 1)
        if two_at<360:
            tip("Баланс", "проверить", f"Автопокупки довели до второй смены эпохи за {two_at/60:.1f} мин после обучения.",
                "Сравнить с ручным маршрутом на 10 минут. Если новичок тоже переходит настолько быстро, найти перевыгодную связку, а не повышать цены всей эпохи.")
        if total>=20 and routine_share>=.75:
            tip("Геймплей", "важно", f"{routine_share:.0%} действий — повторные покупки уровней.",
                "Между сериями улучшений давать иной выбор: новая постройка, развилка в экспедиции или открытие с видимым изменением поляны.")
        if wait>=40:
            ctx = soak.get("gap_context") or {}
            target = ctx.get("epoch_goal") or 0
            reached = ctx.get("output") or 0
            eta = ctx.get("seconds_to_cheapest")
            hint = f" в эпохе «{ctx['era']}»" if ctx.get("era") else ""
            detail = f"До ближайшей покупки при текущем доходе около {round(eta)} с." if eta is not None and eta>=6 else ""
            if target>0:
                detail += f" Выработка: {reached:.3g} из {target:.3g} ϟ/с для перехода."
            tip("Геймплей", "важно", f"Пауза без покупки, открытия или перехода: {wait:.0f} с{hint}. {detail}".strip(),
                "Если это ранняя эпоха, удешевить ближайшую полезную покупку на пробные 10–15% или добавить короткую цель. Не снижать сразу пороги всех эпох.")
        if elapsed>=120 and meaningful<elapsed/60:
            tip("Геймплей", "важно", f"{meaningful} заметных вех за {elapsed/60:.1f} мин. Улучшений уровней: {count['улучшение']}.",
                "Вставить развилку между улучшениями: доступное открытие, выбор экспедиции или находку с явным эффектом. Простое повышение уровня не считать новой развилкой.")
        if elapsed>=120 and sum(count.values())>=12 and categories<=3:
            tip("Геймплей", "идея", f"За прогон встречалось {categories} типа действий из {len(ALL_ACTIONS)}.",
                "Проверить альтернативный маршрут вручную: тестёр сам выбирает самый доступный путь и может не увидеть варианты с большим начальным вложением.")
        if elapsed>=120 and count["эпоха"]>=3 and (soak.get("first_three_at") or math.inf)<600:
            tip("Баланс", "важно", f"Три перехода уже за {soak['first_three_at']/60:.1f} мин длительного сценария.",
                "Сначала поднять порог третьего перехода или цену одного слишком выгодного открытия. Первые две эпохи отдельно сравнить с ориентиром 10 минут.")

    for g in gfx:
        location = f"{g['width']}×{g['height']}, {g['phase']}"
        if g.get("overflow"):
            tip("Графика", "важно", f"{location}: вышли за границы или обрезаются {', '.join(g['overflow'])}.",
                "Проверить безопасные поля интерфейса и перенос длинного текста на этом размере. Новостную строку не обрезать многоточием, если весь текст больше негде прочитать.")
        if g.get("frame_changes") == 0:
            tip("Графика", "проверить", f"{location}: за {g['seconds']:.1f} с пробные точки поляны не изменились.",
                "Сверить сохранённый кадр с живой сценой. Если анимация должна идти, проверить обновление Canvas и состояние вкладки. Статичный замер сам по себе не доказывает зависание.")
        if g.get("p95_ms", 0)>=65:
            tip("Графика", "проверить", f"{location}: 95-й перцентиль интервала кадров {g['p95_ms']} мс.",
                "Перепроверить на целевом устройстве. Если рывки повторяются при том же погодном эффекте, уменьшить число частиц или кешировать неподвижный слой.")
        if g.get("low_contrast"):
            tip("Графика", "проверить", f"{location}: низкий контраст текста на сплошной подложке: {', '.join(g['low_contrast'])}.",
                "Усилить контраст текста или подложки и повторить проверку. Сложные фоновые текстуры и градиенты в этот замер не входят.")
    if gfx and not any(x["area"]=="Графика" for x in suggestions):
        tip("Графика", "наблюдение", f"{len(gfx)} замер(а): пороги переполнения, обновления кадра и плавности не превышены.",
            "На скриншотах отдельно сравнить посадку спрайтов, свет и оттенки днём, ночью и при осадках. Эти художественные оценки тестёр не подменяет.")

    rating = None
    if all(key in axes for key in WEIGHTS):
        rating = round(sum(axes[k]*weight for k,weight in WEIGHTS.items()),1)
    confidence = ("умеренная" if rating is not None and elapsed>=900 and sum(count.values())>=25
                  else "низкая" if rating is not None else "недостаточно данных")
    return {"score": rating, "confidence": confidence, "axes": axes,
            "elapsed": round(elapsed,1), "counts": dict(count), "suggestions": suggestions,
            "weights": WEIGHTS.copy() if rating is not None else {}}


def markdown(profile, data, result):
    lines = [f"### {profile}", ""]
    if result["score"] is None:
        lines.append("**Общая оценка пока недоступна:** нужен длительный прогон от двух минут. "
                     "Для разбора первой сессии лучше 15 минут.")
    else:
        lines.append(f"**Увлекательность: {result['score']:.1f}/10** · уверенность: {result['confidence']} · "
                     f"игровой сценарий {result['elapsed']/60:.1f} мин.")
    if result["axes"]:
        lines.append(" · ".join(f"{k}: {v:.1f}/10" for k,v in result["axes"].items()))
    if result["counts"]:
        lines.append("Действия: "+", ".join(f"{k} — {v}" for k,v in result["counts"].items())+".")
    for tip in sorted(result["suggestions"], key=lambda a: ["важно","проверить","идея","наблюдение"].index(a["priority"])):
        lines.append(f"- **{tip['area']} · {tip['priority']}.** {tip['evidence']} {tip['suggestion']}")
    for g in data.get("graphics",[]):
        if g.get("screenshot"):
            lines.append(f"- [Кадр: {g['phase']}, {g['width']}×{g['height']}]({g['screenshot']})")
    return lines
