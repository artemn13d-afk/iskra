"""Regression cases for the long-play progress guard."""
import unittest
from test_iskra import check_progress


def state(epoch=5, runs=3, meteor_stage=3, generated=500):
    return dict(epoch=epoch, runs=runs, meteor_stage=meteor_stage, generated=generated)


class ProgressTests(unittest.TestCase):
    def test_only_first_meteor_prestige_may_reset_progress(self):
        after = state(epoch=0, runs=4, meteor_stage=4, generated=0)
        self.assertTrue(check_progress(state(), after))
        self.assertFalse(check_progress(after, state(epoch=0, runs=4, meteor_stage=4, generated=1)))

    def test_an_ordinary_rollback_still_fails(self):
        for changed in (state(epoch=4), state(generated=12), state(epoch=0, runs=4, meteor_stage=3),
                        state(epoch=0, runs=5, meteor_stage=4), state(epoch=0, runs=3, meteor_stage=4)):
            with self.subTest(changed=changed), self.assertRaises(AssertionError):
                check_progress(state(), changed)

    def test_a_completed_impact_cannot_excuse_another_reset(self):
        with self.assertRaises(AssertionError):
            check_progress(state(meteor_stage=4), state(epoch=0, runs=4, meteor_stage=4, generated=0))

    def test_old_build_and_countdown_allowed_within_same_cycle(self):
        self.assertFalse(check_progress(state(meteor_stage=0), state(meteor_stage=0, generated=700)))
        self.assertFalse(check_progress(state(meteor_stage=1), state(meteor_stage=2, generated=700)))
