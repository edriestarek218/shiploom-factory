# ShipLoom

ShipLoom is a software factory that runs on your own computer. You write the feature you want. AI agents write the
spec, the plan and the code, test it, review it, and open a pull request. You approve each important step.

```
Feature -> Spec -> Plan -> Code -> Test -> Code review + Security review -> Pull request
            you     you                                                      you
          approve approve                                                  approve
```

> **Early version.** The dashboard, the menu and the approval steps are tested. A full run with real AI models,
> and the pull request step, are not tested yet.

## What you get

- **One dashboard** for the board, workflows, agents, skills, memory and activity.
- **Waiting for you:** everything that needs your answer, at the top of the board.
- **A model for each step.** For example, a strong model for the plan and a faster one for the code.
- **Claude, GPT and Gemini models**, plus local models and other providers.
- **Skills and memory** that you can read and edit.
- **A LangGraph worker** that you can shape into your own agent. It is not connected to a workflow step yet.

## What you need

- Windows
- [Node.js](https://nodejs.org) 22.4 or newer
- [Git](https://git-scm.com)
- A login or API key for at least one AI provider
- [GitHub CLI](https://cli.github.com), logged in, for pull requests
- [Python](https://www.python.org) 3.11 or newer, to load the workflow and for the LangGraph worker

## Install

```
git clone https://github.com/edriestarek218/shiploom-factory.git
cd shiploom-factory/shiploom
npm install
```

Then open `start.cmd` in a text editor and replace `%~dp0test-project` with the folder of your own project.
It must be a Git project.

## Start

1. Double-click `start.cmd`. A black window opens. Keep it open while you work.
2. Open the full link shown in that window. It contains your private token, so do not share it.
3. Go to **Settings**, then **Authentication**, and connect an AI provider.
4. Go to **Settings**, then **Commands & Scripts**, and add a script named `test` with the command that runs your
   tests, for example `npm test`.
5. Load the workflow (one time only). Save the token, the part of the link after `token=`, in a text file, then run:

   ```
   python blueprint/build_blueprint.py my-token.txt
   ```

   Delete the text file afterwards.
6. Agents start paused. Resume them when you are ready.

## Use it

1. Click **New Task** and write the feature you want.
2. When the task appears under **Waiting for you**, open it and read the spec or plan.
3. Click **Approve**, or write what to change and click **Send**.

## Stay safe

- The dashboard answers only on your own computer.
- Agents can change files and run commands in your project. Start with a small project.
- With Claude Code connected ("via Claude CLI"), agents may be able to use the tools connected to your own Claude
  account, such as email or chat, without asking. Do not enable it if you have such tools connected.

## Change it

[GUIDE.md](GUIDE.md) explains how the code works and what to edit for each change.

## Credits

ShipLoom is built on [Fusion](https://github.com/Runfusion/Fusion) (MIT license) and
[LangGraph](https://github.com/langchain-ai/langgraph).
