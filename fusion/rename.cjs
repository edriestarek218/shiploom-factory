// Puts our name ("productName" in package.json), our logo and our screens (the ui folder) on Fusion's dashboard.
// Safe to run again after changing any of them: it always starts from the saved original.
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const { productName } = require("./package.json");
if (!/^[\w .-]{1,30}$/.test(productName)) throw new Error("productName may use only letters, numbers, spaces, . _ and -");

const ui = path.join(__dirname, "ui");
const uiFiles = fs.readdirSync(ui).map((name) => [name, fs.readFileSync(path.join(ui, name))]);
const newLogo = fs.readFileSync(path.join(ui, "logo-path.txt"), "utf8");
const oldLogo = "M26 101C44 82 62 64 82 45C90 37 98 30 104 24C96 35 89 47 81 60C70 79 57 95 43 108C38 112 32 108 26 101Z";
const version = crypto.createHash("sha256");
for (const part of [productName, ...uiFiles.flat()]) version.update(part);
const cacheName = version.digest("hex").slice(0, 12);

const client = path.join(__dirname, "node_modules/@runfusion/fusion/dist/client");
const original = client + ".original";
if (!fs.existsSync(original)) fs.cpSync(client, original, { recursive: true });

// Visible words only: skips links (/Fusion), commit labels (Fusion-Task-Id) and the commit author default.
const visible = /(?<![\w/@.-])(?<!commitAuthorName:")Fusion(?![\w/]|-Task)/g;
let count = 0;
let logos = 0;
for (const entry of fs.readdirSync(original, { recursive: true })) {
  if (!/\.(js|html|json|svg)$/.test(entry)) continue;
  const text = fs.readFileSync(path.join(original, entry), "utf8");
  let renamed = text.replace(visible, () => (count++, productName));
  renamed = renamed.replaceAll(oldLogo, () => (logos++, newLogo));
  if (entry === "index.html") {
    renamed = renamed.replace("</head>", '<link rel="stylesheet" href="./shiploom.css" />\n<script defer src="./shiploom.js"></script>\n</head>');
  }
  // File names stay the same, so a new cache name is what makes browsers drop the old copies.
  if (entry === "sw.js") renamed = renamed.replace(/(CACHE_NAME = "[^"]+)"/, `$1-${cacheName}"`);
  fs.writeFileSync(path.join(client, entry), renamed);
}
for (const [name, content] of uiFiles) {
  if (name.startsWith("shiploom.")) fs.writeFileSync(path.join(client, name), content);
  if (name.startsWith("icon-")) fs.writeFileSync(path.join(client, "icons", name), content);
}
if (!count || !logos) throw new Error("Found no name or logo to change: Fusion's files may have a new layout");
console.log(`Dashboard name: ${productName} (${count} places), logo (${logos} places), our screens`);

// The black start window. Its logo is ui/start-logo.txt, so change that file too when the name changes.
const startLogo = fs.readFileSync(path.join(ui, "start-logo.txt"), "utf8").trimEnd().split(/\r?\n/);
const windowChanges = [
  [/(FUSION_LOGO_LINES = )\[[^\]]*\]/g, `$1${JSON.stringify(startLogo)}`],
  [/(FUSION_LOGO_LARGE_LINES = )\[[^\]]*\]/g, `$1${JSON.stringify(startLogo)}`],
  [/(FUSION_URL = )"[^"]*"/g, '$1"built on Fusion (runfusion.ai)"'],
  [/(SPLASH_MIN_COLS = )\d+/g, `$1${Math.max(...startLogo.map((line) => line.length)) + 4}`],
  [/(color: "cyanBright", (?:bold: true, )?(?:wrap: "truncate-end", )?children: )"FUSION"/g, `$1${JSON.stringify(productName.toUpperCase())}`],
];
const bin = path.join(client, "../bin.js");
let program = fs.readFileSync(bin, "utf8");
for (const [find, replace] of windowChanges) {
  // On a second run the word FUSION is already gone; every other change can be made again.
  if (!program.match(find) && !String(find).includes('"FUSION"')) throw new Error(`Start window: nothing matches ${find}`);
  program = program.replace(find, replace);
}
fs.writeFileSync(bin, program);
console.log("Start window: our logo and name");
