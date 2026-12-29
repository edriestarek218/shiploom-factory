"""Build the feature-factory blueprint from Fusion's own "Review-heavy" one and load it.

Usage: python build_blueprint.py <file holding the dashboard token> [base url]
"""
import copy
import json
import sys
import urllib.error
import urllib.request
from pathlib import Path

NAME = "Feature factory"
DESCRIPTION = "Spec, plan, implement, verify, code review, security review, then a pull request."
STRONG = {"modelProvider": "anthropic", "modelId": "claude-opus-5-6", "thinkingLevel": "high"}
CODER = {"executionProvider": "anthropic", "executionModelId": "claude-sonnet-5-6"}
PLANNER = {"planningProvider": "anthropic", "planningModelId": "claude-opus-5-6"}
VERDICT = (
    "\n\nEnd with one final line of JSON only: "
    '{"verdict":"APPROVE|APPROVE_WITH_NOTES|REVISE","notes":"what must change, or empty"}'
)
PLAN_PROMPT = (
    "Write the technical plan for this task. PROMPT.md is the approved spec: do not change it.\n"
    "Read the code the change touches, then save the plan as docs/plans/<task id>.md. Include: files to "
    "change, the order of the work, the tests that prove each requirement, risks, and what is out of scope.\n"
    "If that file exists and the user commented on it, change the plan to match their newest comment.\n"
    "That file is the only one you may create or change. Repeat the full plan as your answer."
)
CHANGES_PROMPT = (
    "The user looked at the finished work and asked for changes. Read their newest comment "
    "and make exactly those changes, with tests. Do not change anything else."
)
APPROVED = r"^\s*(approved?|yes)\W*$"  # the whole reply, so "yes, but change X" counts as a change
SECURITY_SKILL = "differential-review"
SECURITY_PROMPT = (
    "Review the full diff of this task against the base branch, and the code around it.\n"
    'Also load the "security-pen-testing" skill and check the diff against its OWASP Top 10 list.\n'
    "These rules win over the skills: only read code and run read-only commands. Do not attack or "
    "contact any running system. Do not create or change files: put the report in your answer, not in a "
    "report file. Do not ask questions.\n"
    "Start your answer with the names of the skills you loaded. If one is missing, say so and use REVISE.\n"
    "Report only problems someone could really exploit, each with file:line and a concrete example. "
    "Use REVISE if there is any such problem." + VERDICT
)


def build(base):
    ir = copy.deepcopy(base)
    ir["name"] = NAME
    nodes = {n["id"]: n for n in ir["nodes"]}
    # Not in the requested flow: a second generic review, browser checks and post-merge checks.
    for unused in ("review", "browser-verification", "browser-verification-remediation",
                   "post-merge-verification", "security"):
        del nodes[unused]

    names = {"triage": "Spec", "todo": "Ready", "in-progress": "Building", "in-review": "Ship"}
    for column in ir["columns"]:  # only the shown name: Fusion's engine relies on the ids
        column["name"] = names.get(column["id"], column["name"])

    nodes["plan-review"]["config"]["name"] = "Spec review"
    nodes["execute"]["config"]["name"] = "Implement"
    nodes["execute"]["config"]["prompt"] += (
        '\n\n## Approved plan\nBefore you change code, read '
        'docs/plans/<task id>.md and follow it. Commit it with your work.'
    )
    review = nodes["code-review"]
    review["config"]["template"]["nodes"][0]["config"].update(STRONG)
    review["config"]["maxRevisions"] = 3
    nodes["plan-review"]["config"]["maxRevisions"] = 3
    nodes["merge"]["config"]["name"] = "Ship (pull request)"

    def add(node_id, kind, column, **config):
        nodes[node_id] = {"id": node_id, "kind": kind, "column": column, "config": config}

    def add_check(node_id, name, step):
        add(node_id, "optional-group", "in-progress", name=name, defaultOn=True, reworkRegion=True,
            maxReworkCycles=6, maxRevisions=3, template={"nodes": [step], "edges": []})
        add(f"{node_id}-remediation", "prompt", "in-progress", name=f"Fix: {name}",
            workflowAction="pre-merge-remediation", forWorkflowStepId=node_id, toolMode="coding")

    def add_approval(node_id, name, question):
        # Any reply ends an ask-user step, so a gate after it decides whether the reply means yes.
        add(node_id, "ask-user", "in-progress", name=name, question=question)
        add(f"{node_id}-check", "exit-gate", "in-progress", name="Approved?",
            condition={"type": "output-matches", "nodeId": node_id, "pattern": APPROVED, "flags": "i"})

    add("write-plan", "prompt", "in-progress", name="Write plan", prompt=PLAN_PROMPT, toolMode="coding", **STRONG)
    nodes["write-plan"]["config"].update(reworkRegion=True, maxReworkCycles=10)
    add_approval("approve-plan", "You approve the plan",
                 "Read the plan (docs/plans in this task's files). Reply approve to start coding, or write what to change.")
    add_check("verify", "Verify (run tests)", {
        "id": "verify-step", "kind": "script",
        "config": {"name": "Run tests", "scriptName": "test", "gateMode": "gate"}})
    add_check("security-review", "Security review", {
        "id": "security-review-step", "kind": "prompt",
        "config": {"name": "Security review", "executor": "skill", "skillName": SECURITY_SKILL,
                   "prompt": SECURITY_PROMPT, "toolMode": "coding",
                   "gateMode": "gate", **STRONG}})
    add_approval("approve-ship", "You approve the pull request",
                 "The code is ready and checked. Reply approve to open the pull request, or write what to change.")
    add("your-changes", "prompt", "in-progress", name="Make your changes", prompt=CHANGES_PROMPT, toolMode="coding")

    main = ["start", "plan-review", "write-plan", "approve-plan", "approve-plan-check", "execute", "verify",
            "code-review", "security-review", "approve-ship", "approve-ship-check", "completion-summary",
            "merge", "end"]
    edges = [{"from": a, "to": b, "condition": "outcome:exit" if a.endswith("-check") else "success"}
             for a, b in zip(main, main[1:])]
    edges += [
        {"from": "approve-plan-check", "to": "write-plan", "condition": "outcome:continue", "kind": "rework"},
        {"from": "approve-ship-check", "to": "your-changes", "condition": "outcome:continue"},
        {"from": "your-changes", "to": "verify", "condition": "success", "kind": "rework"},
    ]
    for check in ("verify", "code-review", "security-review"):
        fix = f"{check}-remediation"
        edges += [{"from": check, "to": fix, "condition": "failure"},
                  # Any fix can break something else, so it goes through the tests and both reviews again.
                  {"from": fix, "to": "verify", "condition": "success", "kind": "rework"}]
    edges += [{"from": n, "to": "end", "condition": "failure"} for n in ("write-plan", "execute", "merge")]
    edges += [
        {"from": "plan-review", "to": "plan-replan", "condition": "failure"},
        {"from": "plan-replan", "to": "plan-review", "condition": "success", "kind": "rework"},
        {"from": "plan-review", "to": "plan-review-no-op", "condition": "outcome:close-no-op"},
        {"from": "plan-review-no-op", "to": "end", "condition": "success"},
    ]
    ends = {e["from"] for e in edges} | {e["to"] for e in edges}
    assert ends == set(nodes), f"unconnected or unknown steps: {ends ^ set(nodes)}"
    ir["nodes"], ir["edges"] = list(nodes.values()), edges
    return ir


def main():
    token = Path(sys.argv[1]).read_text().strip()
    base_url = (sys.argv[2] if len(sys.argv) > 2 else "http://127.0.0.1:4040") + "/api"

    def call(method, path, body=None):
        request = urllib.request.Request(
            base_url + path, method=method, data=None if body is None else json.dumps(body).encode(),
            headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return json.load(response)
        except urllib.error.HTTPError as error:
            sys.exit(f"{method} {path} failed ({error.code}): {error.read().decode()[:1500]}")

    ir = build(call("GET", "/workflows/builtin:review-heavy")["ir"])
    check = call("POST", "/workflows/validate", {"ir": ir})
    if not check["valid"]:
        sys.exit("Blueprint is not valid:\n" + json.dumps(check["errors"], indent=2))

    existing = call("GET", "/workflows")
    existing = existing if isinstance(existing, list) else existing["workflows"]
    match = next((w for w in existing if w["name"] == NAME), None)
    body = {"name": NAME, "description": DESCRIPTION, "ir": ir}
    saved = call("PATCH", f"/workflows/{match['id']}", body) if match else call("POST", "/workflows", body)
    Path(__file__).with_name("feature-factory.json").write_text(json.dumps(body, indent=2), encoding="utf8")
    values = {**CODER, **PLANNER, "requirePlanApproval": True, "autoApproveSpec": False,
              "plannerOversightLevel": "observe", "codeReviewBlockingSeverity": "high",
              "requirePrApproval": True}  # never merge a pull request before someone approves it on GitHub
    call("PATCH", f"/workflows/{saved['id']}/setting-values", {"values": values})
    call("PUT", "/project/default-workflow", {"workflowId": saved["id"]})
    # Fusion's own default merges straight into your branch. Open a pull request, and leave merging it to you.
    project = {"commitAuthorName": "ShipLoom", "mergeStrategy": "pull-request"}
    stored = call("PUT", "/settings", project)
    if any(stored.get(key) != value for key, value in project.items()):
        sys.exit("The pull request settings were not saved. Do not start agents yet.")
    print(f"Saved '{NAME}' as {saved['id']} with {len(ir['nodes'])} steps and set it as the default.")


if __name__ == "__main__":
    main()
