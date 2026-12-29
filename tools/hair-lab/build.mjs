import { lockStudy } from "./cases.mjs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../../", import.meta.url));
const flags = process.argv.slice(2);
const run = (name, ...args) =>
  execFileSync(process.execPath, ["tools/hair-lab/" + name + ".mjs", ...args], {
    cwd: root,
    windowsHide: true,
    stdio: "inherit",
  });
// Separate processes keep the temporary mesh hook out of the gallery,
// the unmodified control check and all other Mazat commands.
if (lockStudy) run("strands/test");
run("export");
run("render");
run("motion");
run("study");
if (lockStudy) {
  run("strands/compare");
  run("strands/framing");
}
run("verify");
run("fit-check", "--gear", ...(flags.includes("--full") ? ["--full"] : []));
run("gear");
run("assemble");
run("test-gallery", ...(flags.includes("--webkit") ? ["--webkit"] : []));
run("preview");
