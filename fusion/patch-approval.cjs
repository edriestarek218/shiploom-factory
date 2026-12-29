// Fusion 0.77.0 cannot continue after an "ask-user" step (0.78.0-beta.9 has the same code):
// 1-2. unpausing the task, and then a cleanup, erase the question's marker before the reply is matched with it;
// 3.   the task restarts at the first step of its column instead of at the question;
// 4-5. after that restart, an arrow back to an earlier step is refused as an endless loop. Each step's own
//      limit on repeats (maxReworkCycles) still applies.
const fs = require("fs");
const path = require("path");

const fixes = [
  {
    find: /(if \(!paused\) \{\s*task\.pausedByAgentId = void 0;\s*task\.userPaused = void 0;\s*)(task\.pausedReason = void 0;)/g,
    replace: '$1if (!task.pausedReason?.startsWith("workflow-input:")) $2',
    done: 'if (!task.pausedReason?.startsWith("workflow-input:")) task.pausedReason',
  },
  {
    find: /(return "waiting";\s*\}\s*)(await deps\.store\.updateTask\(live\.id, \{ status: null, pausedReason: null \}, deps\.getRunContextFor\(live\.id\)\);\s*await deps\.store\.logEntry\(\s*live\.id,\s*marker ===)/g,
    replace: '$1if (markerMatch[1] === nodeId) return "none";\n  $2',
    done: 'if (markerMatch[1] === nodeId) return "none";',
  },
  {
    find: /(const startNode = startNodeId \? (ir\d*)\.nodes\.find\(\(node\) => node\.id === startNodeId\) : )(resolveColumnResumeNode\(\2, task\.column\))/g,
    replace: '$1$2.nodes.find((node) => node.kind === "ask-user" && node.id === /^workflow-input:([^:@\\s]+)/.exec(task.pausedReason ?? "")?.[1]) ?? $3',
    done: 'node.kind === "ask-user" && node.id === /^workflow-input:',
  },
  {
    find: /edge\.kind === "rework" && inStack\.has\(edge\.to\)/g,
    replace: 'edge.kind === "rework" && (startNode.kind === "ask-user" || inStack.has(edge.to))',
    done: '(startNode.kind === "ask-user" || inStack.has(edge.to))',
  },
  {
    find: /(terminal\d*) = await walk\(startNode\.id\);/g,
    replace: `$&
      while (startNode.kind === "ask-user" && isReworkSignal($1)) {
        const remaining = reworkBudgetFor($1.headId);
        reworkBudget.set($1.headId, remaining - 1);
        $1 = remaining > 0 ? await walk($1.headId) : { outcome: "failure", value: "rework-exhausted" };
      }`,
    done: 'while (startNode.kind === "ask-user" && isReworkSignal(',
  },
];
for (const name of ["bin.js", "child-process-worker.js", "extension.js"]) {
  const file = path.join(__dirname, "node_modules/@runfusion/fusion/dist", name);
  let source = fs.readFileSync(file, "utf8");
  for (const { find, replace, done } of fixes) {
    if (source.includes(done)) continue;
    const found = source.match(find)?.length ?? 0;
    if (found !== 1) throw new Error(`${name}: expected this approval code once, found ${found}. Check whether Fusion fixed it`);
    source = source.replace(find, replace);
  }
  fs.writeFileSync(file, source);
}
console.log("Approval steps: fixed");
