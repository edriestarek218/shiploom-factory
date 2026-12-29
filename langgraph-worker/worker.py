"""LangGraph coding agent that Fusion starts and talks to over ACP (stdin/stdout).

FACTORY_MODEL picks the model, for example "openai:gpt-5.2" or "openai:my-local-model".
For a local or other OpenAI-compatible server, also set OPENAI_BASE_URL.
"""
import asyncio
import os
import sys
from pathlib import Path

from acp import run_agent
from deepagents import create_deep_agent
from deepagents.backends import CompositeBackend, FilesystemBackend
from deepagents_acp.server import AgentServerACP
from langgraph.checkpoint.memory import MemorySaver

HERE = Path(__file__).parent
PROMPT = (
    "You implement one approved task in the current project. Follow the approved spec and plan. "
    "You can read and edit files but cannot run commands: the factory runs the tests after you finish."
)


def build_agent(cwd, model, checkpointer=None):
    # File tools only: a shell here would run with the user's full Windows access.
    backend = CompositeBackend(
        default=FilesystemBackend(root_dir=cwd, virtual_mode=True),
        routes={
            "/memories/": FilesystemBackend(root_dir=HERE / "memory", virtual_mode=True),
            "/skills/": FilesystemBackend(root_dir=HERE / "skills", virtual_mode=True),
        },
    )
    return create_deep_agent(
        model=model, system_prompt=PROMPT, backend=backend, checkpointer=checkpointer,
        memory=["/memories/AGENTS.md"], skills=["/skills/"],
    )


def main():
    model = os.environ.get("FACTORY_MODEL")
    if not model:
        sys.exit("Set FACTORY_MODEL first, for example: openai:gpt-5.2")
    checkpointer = MemorySaver()
    server = AgentServerACP(agent=lambda context: build_agent(context.cwd, model, checkpointer))
    asyncio.run(run_agent(server))


if __name__ == "__main__":
    main()
