# ShipLoom

**Write the feature you want. AI agents write the spec, the plan and the code, test it, review it, and open a pull
request. You approve each important step.** Everything runs on your own computer.

![The ShipLoom board, with two tasks waiting for an answer](docs/board.png)

[Install](#install) · [First start](#first-start) · [Your first feature](#your-first-feature) ·
[Change models](#change-the-model-of-a-step) · [Problems](#problems-and-fixes) · [How the code works](GUIDE.md)

> **Early version.** The dashboard, the menu and the approvals are tested on Windows. The Mac script is new and has
> not been tried on a real Mac yet. A full run with real AI models, and the pull request step, are not tested yet.
> Please [report problems](https://github.com/edriestarek218/shiploom-factory/issues).

## How it works

| Step | What happens | Your part |
|---|---|---|
| 1. Spec | A strong model turns your idea into a clear spec | **Approve it** |
| 2. Plan | It writes the technical plan in `docs/plans` | **Approve it, or say what to change** |
| 3. Code | A faster model writes the code and its tests | - |
| 4. Test | Your project's own tests run | - |
| 5. Review | A code review, then a security review | - |
| 6. Ship | It opens a pull request on GitHub | **Approve it, or say what to change** |

If a test or a review finds a problem, an agent fixes it, then the tests and both reviews run again.
ShipLoom does not merge a pull request before someone approves it on GitHub.

## What you need

| | Windows | Mac |
|---|---|---|
| [Node.js](https://nodejs.org) 22.4 or newer | Installer from the site | Installer from the site |
| Git | [git-scm.com](https://git-scm.com) | Run `xcode-select --install` |
| [Python](https://www.python.org) 3.11 or newer | Installer from the site | Installer from the site |
| [GitHub CLI](https://cli.github.com), for pull requests | Then run `gh auth login` | Then run `gh auth login` |

You also need a login or an API key for one AI provider, for example Claude, OpenAI or Gemini.

## Install

The same on Windows and Mac. It downloads a lot, so it can take some minutes.

```
git clone https://github.com/edriestarek218/shiploom-factory.git
cd shiploom-factory/shiploom
npm install
cd ..
```

## First start

**1. Start it with your own project.** The project must use Git.

Windows: drag your project's folder onto `start.cmd`, or run:

```
start.cmd C:\path\to\your\project
```

Mac:

```
./start.sh ~/path/to/your/project
```

Keep that window open while you work. To stop ShipLoom, close it.

**2. Open the dashboard.** Open the full link shown in the window. It contains your private token, so do not share it.

**3. Connect an AI provider** in **Settings → Authentication**.

**4. Tell it how to test your project.** In **Settings → Commands & Scripts**, add a script named `test` with your
test command, for example `npm test`.

**5. Load the workflow,** one time for each project. Copy the part of the link after `token=` into a new file named
`my-token.txt` in the `shiploom-factory` folder. In a second window, in that folder, run:

```
python blueprint/build_blueprint.py my-token.txt
```

On a Mac, write `python3` instead of `python`. Delete `my-token.txt` afterwards.

**6. Resume the agents.** They always start paused. Click **Paused** at the bottom right of the dashboard.

## Your first feature

1. Click **New Task** and describe one small feature. Say what it must do and how you will know it works.
2. Wait until it appears under **Waiting for you**. Click its name to read the spec, the plan or the code.
3. Click **Approve**, or write what to change and click **Send**. It comes back to you when the change is made.

A good first task: *"Add a delete button to each note. Ask before deleting. Add a test for it."*

## Change the model of a step

Open **Workflows**, choose **Feature factory**, click a step, pick another model, and click **Save**.

![The workflow page, with the model of one step open](docs/workflow.png)

Claude, GPT, Gemini, local models and other providers can be mixed in one workflow. To add a model that is missing
from the list, see [GUIDE.md](GUIDE.md).

## Skills and memory

- **Skills** teach agents how to do a job your way. Put them in `.agents/skills` in your project, or use the
  **Skills** page.
- The security review uses two skills, `differential-review` and `security-pen-testing`. They are **not included**
  here. Without them the security review does not pass.
- **Memory** is what agents remember about your project. Read and edit it on the **Memory** page.

## Stay safe

- The dashboard answers only on your own computer.
- Agents can change files and run commands in your project. Start with a small project that is saved in Git.
- AI providers charge for use. Try one small task first, then look at **Activity**.
- With Claude Code connected ("via Claude CLI"), agents may be able to use the tools connected to your own Claude
  account, such as email or chat, without asking. Do not enable it if you have such tools connected.

## Problems and fixes

| Problem | Fix |
|---|---|
| "Not a Git project" | Give the folder that contains `.git`, or run `git init` in your project |
| Mac: "Permission denied" | Run `chmod +x start.sh` |
| Mac: an error about building `node-pty` | Run `xcode-select --install`, then `npm install` again |
| "No AI provider connected" | Do step 3 of [First start](#first-start) |
| Tasks do not move | The agents are paused. Do step 6 of [First start](#first-start) |
| The Test step fails at once | The `test` script is missing. Do step 4 of [First start](#first-start) |
| The page looks old after an update | Restart ShipLoom, then refresh the page |

## Update

```
git pull
cd shiploom
npm install
```

Then restart ShipLoom. To get workflow changes too, do step 5 of [First start](#first-start) again. It replaces your
changes to "Feature factory", but not other workflows.

## Credits

ShipLoom is built on [Fusion](https://github.com/Runfusion/Fusion) (MIT license) and
[LangGraph](https://github.com/langchain-ai/langgraph).
