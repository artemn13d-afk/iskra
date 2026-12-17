"""Small regressions for the deterministic review rules; no browser required."""
import unittest
from qa_review import ALL_ACTIONS, review


def observations(*, elapsed=180, wait=10, counts=None, graphics=None):
    return {"intro":{"clicks":12},"soak":{
        "elapsed":elapsed,"longest_choice_gap":wait,"gap_context":{"era":"Деревня","output":470,"epoch_goal":40000},
        "counts":counts or {},"first_three_at":None,
    },"graphics":graphics or []}


class ReviewTests(unittest.TestCase):
    def test_short_run_does_not_invent_full_score(self):
        r=review(observations(elapsed=40))
        self.assertIsNone(r["score"])
        self.assertIn("Старт", r["axes"])
        self.assertIsNone(review({})["score"])

    def test_better_variety_and_tempo_raise_score(self):
        active=review(observations(counts={k:4 for k in ALL_ACTIONS}))
        stalled=review(observations(wait=100,counts={"улучшение":30}))
        self.assertGreater(active["score"],stalled["score"])
        self.assertEqual(stalled["confidence"],"низкая")
        self.assertTrue(any("Деревня" in t["evidence"] and "100 с" in t["evidence"] for t in stalled["suggestions"]))

    def test_visual_advice_identifies_problem_and_viewport(self):
        g={"phase":"Ночь", "width":390, "height":844, "seconds":2, "p95_ms":89,
           "frame_changes":0, "overflow":["Погода"], "low_contrast":[]}
        r=review(observations(graphics=[g]))
        finding=[t for t in r["suggestions"] if t["area"]=="Графика"]
        self.assertEqual(len(finding),3)
        self.assertTrue(any("390×844" in t["evidence"] and "Погода" in t["evidence"] for t in finding))

    def test_fast_repetitive_start_does_not_get_a_perfect_score(self):
        d=observations(counts={**dict.fromkeys(ALL_ACTIONS,3),"улучшение":90})
        d["soak"]["first_two_at"]=92
        r=review(d)
        self.assertLessEqual(r["score"],9)
        self.assertTrue(any("Автопокупки" in t["evidence"] for t in r["suggestions"]))

    def test_paused_time_does_not_satisfy_minimum(self):
        d=observations(elapsed=130)
        d["soak"]["paused_seconds"]=25
        self.assertIsNone(review(d)["score"])


if __name__ == "__main__":
    unittest.main()
