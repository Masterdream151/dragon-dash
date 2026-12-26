// Joins src/page.html and every src/*.js (in name order) into one self-contained index.html.
//   node build.mjs           write index.html
//   npm run build:firebase   rebuild firebase.bundle.js after changing firebase/firebase.js
//   node build.mjs --check   fail if index.html is out of date or the script has a syntax error
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import vm from "node:vm";

const dir = new URL("./src/", import.meta.url), out = new URL("./index.html", import.meta.url);
const read = f => readFileSync(new URL(f, dir), "utf8");
const [head, foot] = read("page.html").split("/*__GAME__*/");
const game = readdirSync(dir).filter(f => f.endsWith(".js")).sort().map(read).join("");
new vm.Script(game + "}");                     // the whole game sits in one block; page.html closes it
const html = head + game + foot;

if (process.argv.includes("--check")) {
  if (readFileSync(out, "utf8") !== html) { console.error("index.html is out of date: run node build.mjs"); process.exit(1); }
  console.log("index.html is up to date");
} else { writeFileSync(out, html); console.log("index.html written,", Math.round(html.length / 1024), "KB"); }
