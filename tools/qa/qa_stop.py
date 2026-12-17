"""Cooperative stop: a separate workflow uploads a tiny, run-specific marker."""
from contextlib import contextmanager
import json
import os
from pathlib import Path
import re
from threading import Event, Thread
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen


def artifact_name(run_id, attempt):
    if not re.fullmatch(r"[1-9][0-9]{0,20}", str(run_id)) or not re.fullmatch(r"[1-9][0-9]{0,9}", str(attempt)):
        raise ValueError("Некорректный номер прогона GitHub Actions или попытки")
    return f"iskra-stop-{run_id}-{attempt}"


class StopRequested(Exception):
    pass


class StopControl:
    def __init__(self, path=None, github=False, opener=urlopen):
        self.path = Path(path) if path else None
        self.requested = Event()
        self.closed = Event()
        self.opener = opener
        self.request = None
        if github:
            repo = os.environ.get("GITHUB_REPOSITORY","")
            token = os.environ.get("QA_GITHUB_TOKEN","")
            if not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+",repo) or not token:
                raise ValueError("Для мягкой остановки нужны GITHUB_REPOSITORY и токен Actions с правом чтения")
            self.name = artifact_name(os.environ.get("GITHUB_RUN_ID",""),os.environ.get("GITHUB_RUN_ATTEMPT",""))
            self.request = Request(f"https://api.github.com/repos/{repo}/actions/artifacts?"+
                                   urlencode({"name":self.name,"per_page":10}),headers={
                "Authorization":f"Bearer {token}", "Accept":"application/vnd.github+json",
                "X-GitHub-Api-Version":"2022-11-28",
            })

    def poll(self):
        if self.path and self.path.is_file():
            self.requested.set()
        if self.request and not self.requested.is_set():
            with self.opener(self.request,timeout=6) as response:
                body = json.load(response)
            if any(row.get("name")==self.name and row.get("expired") is False
                   for row in body.get("artifacts", [])):
                self.requested.set()

    def check(self):
        if self.requested.is_set():
            raise StopRequested()

    def _poll_safe(self, initial=False):
        try:
            self.poll()
        except (URLError, OSError, ValueError) as err:
            if initial and isinstance(err, HTTPError) and err.code in (401,403,404):
                raise ValueError(f"GitHub не дал доступ к сигналу остановки: HTTP {err.code}") from err
            # A temporary API outage is not a request from the user to stop.
            if not getattr(self,"warned",False):
                print("Сигнал Stop пока недоступен. Повторяю проверку.",flush=True)
                self.warned=True
        else:
            self.warned=False

    @contextmanager
    def watch(self):
        self._poll_safe(initial=True)

        def watch_loop():
            period = 12 if self.request else .25
            while not self.requested.is_set() and not self.closed.wait(period):
                self._poll_safe()

        worker = None
        if self.path or self.request:
            worker=Thread(target=watch_loop,daemon=True,name="iskra-stop")
            worker.start()
        try:
            yield self
        finally:
            self.closed.set()
            if worker:
                worker.join(timeout=7)
