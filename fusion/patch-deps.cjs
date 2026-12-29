// pi-coding-agent ships a shrinkwrap that ignores npm overrides, so drop its vulnerable
// nested copies; Node then resolves the patched versions installed at the top level.
const fs = require("fs");
const path = require("path");

const nested = path.join(__dirname, "node_modules/@earendil-works/pi-coding-agent/node_modules");
const patched = require("./package.json").dependencies;

for (const name of ["cross-spawn", "undici", "ws"]) {
  const dir = path.join(nested, name);
  const top = JSON.parse(fs.readFileSync(path.join(__dirname, "node_modules", name, "package.json"), "utf8"));
  if (top.version !== patched[name]) throw new Error(`${name}: expected ${patched[name]}, found ${top.version}`);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`${name} -> ${top.version}`);
}
