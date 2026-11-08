// Finds Python, creates PWA/.venv and installs everything in requirements.txt.
// Runs automatically from `npm run dev`; only reinstalls when requirements.txt changes.

const { spawnSync } = require("child_process");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const PWA_DIR = path.resolve(__dirname, "..");
const VENV_DIR = path.join(PWA_DIR, ".venv");
const REQUIREMENTS = path.join(PWA_DIR, "requirements.txt");
const STAMP = path.join(VENV_DIR, ".requirements-hash");
const IS_WINDOWS = process.platform === "win32";

// TensorFlow and PyTorch support these Python versions (best first).
const PREFERRED = ["3.12", "3.11", "3.10", "3.13", "3.9"];

function venvPython() {
  return IS_WINDOWS
    ? path.join(VENV_DIR, "Scripts", "python.exe")
    : path.join(VENV_DIR, "bin", "python");
}

function versionOf(command, args) {
  const result = spawnSync(
    command,
    [...args, "-c", "import sys; print('%d.%d' % sys.version_info[:2])"],
    { encoding: "utf8" }
  );
  return result.status === 0 ? result.stdout.trim() : null;
}

function findPython() {
  const candidates = [];
  if (process.env.PYTHON) candidates.push([process.env.PYTHON, []]);
  if (IS_WINDOWS) {
    for (const v of PREFERRED) candidates.push(["py", [`-${v}`]]);
    candidates.push(["python", []]);
  } else {
    for (const v of PREFERRED) candidates.push([`python${v}`, []]);
    candidates.push(["python3", []], ["python", []]);
  }

  const found = [];
  for (const [command, args] of candidates) {
    const version = versionOf(command, args);
    if (version && PREFERRED.includes(version)) found.push({ command, args, version });
  }
  found.sort((a, b) => PREFERRED.indexOf(a.version) - PREFERRED.indexOf(b.version));
  return found[0] || null;
}

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit", cwd: PWA_DIR });
  if (result.status !== 0) {
    console.error(`\nCommand failed: ${command} ${args.join(" ")}`);
    process.exit(result.status || 1);
  }
}

function setup() {
  const hash = crypto
    .createHash("sha256")
    .update(fs.readFileSync(REQUIREMENTS))
    .digest("hex");

  if (fs.existsSync(venvPython()) && fs.existsSync(STAMP)
      && fs.readFileSync(STAMP, "utf8") === hash) {
    console.log("[setup] Python libraries already installed.");
    return;
  }

  if (!fs.existsSync(venvPython())) {
    const python = findPython();
    if (!python) {
      console.error(
        "[setup] Could not find Python " + PREFERRED.join(", ") + ".\n" +
        "Install Python 3.12 from https://www.python.org/downloads/ and try again\n" +
        "(or set the PYTHON environment variable to your python executable)."
      );
      process.exit(1);
    }
    console.log(`[setup] Creating virtual environment with Python ${python.version}...`);
    run(python.command, [...python.args, "-m", "venv", VENV_DIR]);
  }

  console.log("[setup] Installing Python libraries (first time can take several minutes)...");
  run(venvPython(), ["-m", "pip", "install", "--upgrade", "pip"]);
  run(venvPython(), ["-m", "pip", "install", "-r", REQUIREMENTS]);

  fs.writeFileSync(STAMP, hash);
  console.log("[setup] Done.");
}

module.exports = { setup, venvPython, PWA_DIR };

if (require.main === module) setup();
