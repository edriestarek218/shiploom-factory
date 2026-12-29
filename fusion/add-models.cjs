// Adds new-models.json to Fusion, whose built-in list is older. Safe to run again after editing that list.
const fs = require("fs");
const os = require("os");
const path = require("path");

const added = require("./new-models.json");

// 1. Fusion's own models file. Other providers and models already in it are kept.
const file = path.join(os.homedir(), ".fusion/agent/models.json");
const config = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
config.providers ??= {};
for (const [name, models] of Object.entries(added)) {
  const provider = (config.providers[name] ??= {});
  const ids = new Set(models.map((model) => model.id));
  provider.models = [...(provider.models ?? []).filter((model) => !ids.has(model.id)), ...models];
}
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, JSON.stringify(config, null, 2));

// 2. Access through the Claude Code program: its list is inside Fusion's package.
const cli = path.join(__dirname, "node_modules/@runfusion/fusion/dist/pi-claude-cli/index.ts");
const start = "const extraModels: typeof catalogModels = [";
const source = fs.readFileSync(cli, "utf8").replace(/\n\/\/ added-models[^\n]*\n[^\n]*/, "");
if (!source.includes(start)) throw new Error("Fusion's Claude Code model list has moved: update add-models.cjs");
const rows = added.anthropic.map(({ api, compat, thinkingLevelMap, ...model }) => JSON.stringify(model)).join(",");
fs.writeFileSync(cli, source.replace(start, () => `${start}\n// added-models\n${rows},`));
console.log(`Models added: ${Object.values(added).flat().map((model) => model.name).join(", ")}`);
