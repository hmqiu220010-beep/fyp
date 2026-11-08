// `npm run dev`: installs everything (first time only), starts the app
// and opens it in the browser.

const { spawn } = require("child_process");
const http = require("http");
const path = require("path");
const { setup, venvPython, PWA_DIR } = require("./setup");

const PORT = process.env.PORT || 8000;
const URL = `http://127.0.0.1:${PORT}`;

setup();

const app = spawn(venvPython(), [path.join(PWA_DIR, "server.py")], {
  stdio: "inherit",
  env: {
    ...process.env,
    PORT: String(PORT),
    PYTHONUNBUFFERED: "1",
    PYTHONDONTWRITEBYTECODE: "1", // don't leave __pycache__ files in the project
  },
});

app.on("exit", (code) => process.exit(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => app.kill(signal));
}

// Open the browser once the app answers.
let tries = 0;
const waitAndOpen = () => {
  http
    .get(URL, (res) => {
      res.resume();
      openBrowser(URL);
    })
    .on("error", () => {
      if (++tries < 60) setTimeout(waitAndOpen, 500);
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
