#!/usr/bin/env node
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const backendDir = path.join(rootDir, "backend-Go");
const frontendDir = path.join(rootDir, "frontend");

const mode = process.argv[2] === "start" ? "start" : "dev";
const isWin = process.platform === "win32";
const npmCmd = isWin ? "npm.cmd" : "npm";

const CYAN = "\x1b[36m";
const MAGENTA = "\x1b[35m";
const RED = "\x1b[31m";
const RESET = "\x1b[0m";

function prefixStream(stream, label, color) {
  let buf = "";
  stream.on("data", (chunk) => {
    buf += chunk.toString();
    const lines = buf.split(/\r?\n/);
    buf = lines.pop() ?? "";
    for (const line of lines) {
      if (line.trim().length > 0) {
        process.stdout.write(`${color}[${label}]${RESET} ${line}\n`);
      }
    }
  });
}

console.log(
  `\n🚀 Starting SystemForge Full-Stack (${mode.toUpperCase()})...\n   • Backend API: http://localhost:8080\n   • Frontend App: http://localhost:3000\n`
);

const binExe = path.join(backendDir, "bin", "server.exe");
const binUnix = path.join(backendDir, "bin", "server");
const resolvedBin = fs.existsSync(binExe)
  ? binExe
  : fs.existsSync(binUnix)
  ? binUnix
  : null;

const backendCmd = mode === "start" && resolvedBin ? resolvedBin : "go";
const backendArgs = mode === "start" && resolvedBin ? [] : ["run", "./cmd/server"];

const apiProc = spawn(backendCmd, backendArgs, {
  cwd: backendDir,
  shell: isWin && backendCmd === "go",
  stdio: ["ignore", "pipe", "pipe"],
});

const webProc = spawn(npmCmd, ["run", mode], {
  cwd: frontendDir,
  shell: isWin,
  stdio: ["ignore", "pipe", "pipe"],
});

prefixStream(apiProc.stdout, "API", CYAN);
prefixStream(apiProc.stderr, "API", RED);
prefixStream(webProc.stdout, "WEB", MAGENTA);
prefixStream(webProc.stderr, "WEB", RED);

let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\n🛑 Received ${signal}. Stopping backend and frontend...`);
  if (isWin) {
    spawn("taskkill", ["/pid", String(apiProc.pid), "/f", "/t"], { stdio: "ignore" });
    spawn("taskkill", ["/pid", String(webProc.pid), "/f", "/t"], { stdio: "ignore" });
  } else {
    apiProc.kill("SIGTERM");
    webProc.kill("SIGTERM");
  }
  setTimeout(() => process.exit(0), 600);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

apiProc.on("exit", (code) => {
  if (!shuttingDown) {
    console.error(`${RED}[API] exited unexpectedly with code ${code}${RESET}`);
    shutdown("API_EXIT");
  }
});

webProc.on("exit", (code) => {
  if (!shuttingDown) {
    console.error(`${RED}[WEB] exited unexpectedly with code ${code}${RESET}`);
    shutdown("WEB_EXIT");
  }
});
