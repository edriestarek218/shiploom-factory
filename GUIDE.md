# How ShipLoom works inside

ShipLoom is **Fusion** (a free, open source agent dashboard) plus a few small files of ours.
We never edit Fusion by hand: our scripts change it after every install, so you can always see what is ours.

## What happens to one task

```
You write the feature
  -> Spec          the thinking model writes it, YOU approve it
  -> Plan          the thinking model writes docs/plans/<task id>.md, YOU approve it
  -> Code          the coding model writes the code and tests
  -> Test          runs your project's tests
  -> Review        code review, then security review (with your security skills)
  -> Ship          YOU approve, then the pull request
```

If a check fails, an agent fixes it, then the tests and both reviews run again. After a few tries the task stops with an error.
At the plan and ship approvals, any answer other than "approve" or "yes" sends the task back with your comment.

## The folders

| Folder or file | What it does | Change it when |
|---|---|---|
| `start.cmd` (Windows), `start.sh` (Mac) | Start everything on this computer | You want another port |
| `blueprint/build_blueprint.py` | The steps above, their prompts and their models | You want a new step, prompt or model |
| `shiploom/ui/shiploom.js` | The short menu and "Waiting for you" | You want to change what they do |
| `shiploom/ui/shiploom.css` | Their colours, sizes and spacing | You want to change how they look |
| `shiploom/ui/logo-path.txt`, `icon-*.png` | The logo | You want another logo |
| `shiploom/ui/start-logo.txt` | The big name in the black start window | You change the name |
| `shiploom/new-models.json` | Models newer than Fusion's own list | A new model comes out |
| `shiploom/package.json` | The name (`productName`) and versions | You want another name |
| `langgraph-worker/worker.py` | Our own LangGraph agent. Tested alone, not yet used by a step | You want a custom agent |
| `langgraph-worker/memory`, `skills` | What that agent remembers and knows | Any time, they are text files |
| `test-project/` | A small project to practise on (only on the first computer, not on GitHub) | - |

## The four scripts that change Fusion

They run by themselves after `npm install` in the `shiploom` folder:

1. `patch-deps.cjs` removes old libraries with known security problems.
2. `patch-approval.cjs` repairs a Fusion bug: it asked for your approval again and again.
3. `rename.cjs` puts on our name, logo and screens. It keeps the original in `client.original`.
4. `add-models.cjs` adds the newest models.

If a Fusion update moves the code they look for, scripts 2, 3 and 4 stop with a clear message.

## How to change things

- **Look, menu, logo or name:** edit the file, then run `npm run postinstall` in `shiploom` and refresh the page.
- **Models list:** the same, then restart ShipLoom.
- **One step's model or prompt:** open Workflows in the dashboard and click the step.
- **The workflow for good:** edit `build_blueprint.py` and run it again. It **replaces** changes made to
  "Feature factory" in the dashboard. It needs a text file with your dashboard token:
  `python blueprint/build_blueprint.py <token file>`. Delete that file afterwards.

## Where to start reading

1. `blueprint/build_blueprint.py`, the function `build`: this is the whole flow.
2. `shiploom/ui/shiploom.js`, from `place` at the end: this is the screen.
3. `langgraph-worker/worker.py`: about 50 lines, this is an agent.
