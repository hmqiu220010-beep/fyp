// `npm run dev`: installs everything (first time only), starts the Python
// analysis server and the React app, then opens the app in the browser.
//
//   React app (Vite)       http://localhost:8000      <- on this computer
//                          http://<your-ip>:8000      <- on a phone (same Wi-Fi)
//   Python analysis API    http://127.0.0.1:8001      (private; Vite forwards /api to it)

const { spawn } = require("child_process");
const http = require("http");
const os = require("os");
const path = require("path");
const { setup, setupFrontend, venvPython, PWA_DIR } = require("./setup");

const PORT = process.env.PORT || 8000;
const API_PORT = process.env.API_PORT || Number(PORT) + 1;
const URL = `http://localhost:${PORT}`;

// This computer's Wi-Fi / network addresses, for opening the app on a phone.
function networkAddresses() {
  const addresses = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const item of list || []) {
      if (item.family === "IPv4" && !item.internal) addresses.push(item.address);
    }
  }
  return addresses;
}

setup();
setupFrontend();

const env = {
  ...process.env,
  PORT: String(PORT),
  API_PORT: String(API_PORT),
  PYTHONUNBUFFERED: "1",
  PYTHONDONTWRITEBYTECODE: "1", // don't leave __pycache__ files in the project
};

const children = [
  spawn(venvPython(), [path.join(PWA_DIR, "server.py")], { stdio: "inherit", env }),
  spawn(process.execPath, [path.join(PWA_DIR, "node_modules", "vite", "bin", "vite.js")], {
    stdio: "inherit",
    env,
    cwd: PWA_DIR,
  }),
];

// If either one stops, stop the other too.
let stopping = false;
const stopAll = (code) => {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill();
  process.exit(code ?? 0);
};
for (const child of children) child.on("exit", stopAll);
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => stopAll(0));

// Open the browser once the app answers.
let tries = 0;
const waitAndOpen = () => {
  http
    .get(`http://127.0.0.1:${PORT}`, (res) => {
      res.resume();
      const phone = networkAddresses().map((ip) => `http://${ip}:${PORT}`);
      console.log("\n  DERMÉA is running");
      console.log(`  On this computer:  ${URL}`);
      for (const url of phone) console.log(`  On your phone:     ${url}   (same Wi-Fi)`);
      console.log("");
      openBrowser(URL);
    })
    .on("error", () => {
      if (++tries < 120) setTimeout(waitAndOpen, 500);
    });
};
waitAndOpen();

function openBrowser(url) {
  if (process.env.NO_BROWSER) return;
  const command =
    process.platform === "win32" ? ["cmd", ["/c", "start", "", url]]
    : process.platform === "darwin" ? ["open", [url]]
    : ["xdg-open", [url]];
  spawn(command[0], command[1], { stdio: "ignore", detached: true })
    .on("error", () => {})
    .unref();
}
