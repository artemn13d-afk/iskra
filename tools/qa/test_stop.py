import io
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from qa_stop import StopControl, StopRequested, artifact_name


class StopTests(unittest.TestCase):
    def test_only_exact_active_attempt_can_stop(self):
        env = dict(GITHUB_REPOSITORY="test/iskra",QA_GITHUB_TOKEN="not-a-secret",
                   GITHUB_RUN_ID="42",GITHUB_RUN_ATTEMPT="2")
        responses = [
            {"artifacts":[{"name":"iskra-stop-42-1","expired":False},
                          {"name":"iskra-stop-42-2","expired":True}]},
            {"artifacts":[{"name":"iskra-stop-42-2","expired":False}]},
        ]

        def reply(request, timeout):
            self.assertEqual(request.full_url,"https://api.github.com/repos/test/iskra/actions/artifacts?name=iskra-stop-42-2&per_page=10")
            return io.BytesIO(json.dumps(responses.pop(0)).encode())

        with patch.dict("os.environ",env):
            control=StopControl(github=True,opener=reply)
            control.poll()
            self.assertFalse(control.requested.is_set())
            control.poll()
            with self.assertRaises(StopRequested):
                control.check()

    def test_local_file_and_reject_invalid_run(self):
        with TemporaryDirectory() as d:
            path=Path(d)/"stop"
            control=StopControl(path=path)
            control.poll()
            self.assertFalse(control.requested.is_set())
            path.touch()
            control.poll()
            self.assertTrue(control.requested.is_set())
        with self.assertRaises(ValueError):
            artifact_name("not a run",1)


if __name__=="__main__":
    unittest.main()
