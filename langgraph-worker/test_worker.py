"""Self-check with no real model and no cost: python test_worker.py"""
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain_core.messages import AIMessage

from worker import build_agent


class FakeModel(GenericFakeChatModel):
    def bind_tools(self, tools, **kwargs):
        return self


def write(path, call_id):
    return AIMessage("", tool_calls=[{"name": "write_file", "id": call_id,
                                      "args": {"file_path": path, "content": "ok"}}])


def test_edits_only_the_task_folder():
    with tempfile.TemporaryDirectory() as parent:
        project = Path(parent, "project")
        project.mkdir()
        model = FakeModel(messages=iter([write("/made.txt", "1"), write("/../escaped.txt", "2"), AIMessage("done")]))
        result = build_agent(project, model).invoke({"messages": [("user", "go")]})
        assert (project / "made.txt").read_text() == "ok"
        assert not Path(parent, "escaped.txt").exists()
        assert result["messages"][-1].content == "done"


def test_answers_fusion_over_acp():
    env = {**os.environ, "FACTORY_MODEL": "openai:test", "OPENAI_API_KEY": "unused"}
    worker = subprocess.Popen([sys.executable, str(Path(__file__).with_name("worker.py"))], env=env, text=True,
                              stdin=subprocess.PIPE, stdout=subprocess.PIPE)
    try:
        def ask(number, method, params):
            worker.stdin.write(json.dumps({"jsonrpc": "2.0", "id": number, "method": method, "params": params}) + "\n")
            worker.stdin.flush()
            while True:
                reply = json.loads(worker.stdout.readline())
                if reply.get("id") == number:
                    return reply["result"]

        assert ask(1, "initialize", {"protocolVersion": 1, "clientCapabilities": {}})["protocolVersion"] == 1
        assert ask(2, "session/new", {"cwd": tempfile.gettempdir(), "mcpServers": []})["sessionId"]
    finally:
        worker.kill()


if __name__ == "__main__":
    test_edits_only_the_task_folder()
    test_answers_fusion_over_acp()
    print("worker checks passed")
