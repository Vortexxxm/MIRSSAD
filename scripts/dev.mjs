import { spawn } from "node:child_process";

const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const children = [];

function run(command, args, label, useShell = false) {
  const child = spawn(command, args, {
    stdio: "inherit",
    shell: useShell,
    env: process.env,
  });
  child.on("exit", (code) => {
    if (code && code !== 0) {
      console.error(`${label} exited with code ${code}`);
      shutdown(code);
    }
  });
  children.push(child);
  return child;
}

function shutdown(code = 0) {
  for (const child of children) {
    if (!child.killed) child.kill();
  }
  process.exit(code);
}

run(process.execPath, ["server/index.mjs"], "api");
run(npm, ["exec", "vite", "--", "--host", "0.0.0.0"], "vite", process.platform === "win32");

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
