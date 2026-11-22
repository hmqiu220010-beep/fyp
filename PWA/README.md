# DERMÉA – app (PWA)

The DERMÉA skin health app: a React frontend (her design) and a Python
analysis server.

- **Patients** scan their skin, see their report (score, skin age, the five
  parameters, feedback) and their scan history.
- **Doctors** see a dashboard of their patients and each patient's results.

Login, accounts, history and the doctor's patients use **dummy data** for now
(`src/demoData.js`). They will move to Supabase later. The skin analysis itself
is real.

## Run it

You need **Node.js 18+** and **Python 3.10–3.13** (3.12 is best), plus a Gemini
API key in a `.env` file in the project folder:

```
GEMINI_API_KEY=your-key
```

Then, from the project folder (or this PWA folder):

```
npm run dev
```

The first run installs the Python libraries (into `PWA/.venv`) and the React
packages (into `PWA/node_modules`). Then it opens http://127.0.0.1:8000.

**Demo login:** any username and password. Choose *Patient* or *Doctor* on the
login page (typing the username `doctor` also opens the doctor view).

## How it fits together

| Part | Where | Port |
|---|---|---|
| React app (her design) | `src/` | 8000 (open this) |
| Analysis API | `server.py` → `../skin_analysis.py` | 8001 (the app calls it via `/api`) |

| File | What it is |
|---|---|
| `src/App.jsx` | Login (patient / doctor choice), register |
| `src/home.jsx`, `report.jsx`, `history.jsx`, `profile.jsx` | Patient screens |
| `src/DoctorDashboard.jsx` | Doctor screens |
| `src/api.js` | Calls the analysis, shared display helpers |
| `src/demoData.js` | Dummy users, scans and patients (until Supabase) |

## Options

- `PORT=9000 npm run dev` uses a different port (the API uses PORT + 1).
- `PYTHON=/path/to/python npm run dev` picks a specific Python.
- `NO_BROWSER=1 npm run dev` doesn't open the browser.
- `npm run build` makes the production version in `PWA/dist`.
