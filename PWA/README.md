# DERMÉA – test interface (PWA)

A simple web page to upload a skin photo, run the current models (unchanged),
and see one sentence explaining why the result is not accurate yet.

## Run it

You need **Node.js 18+** and **Python 3.9–3.13** installed.

```
cd PWA
npm run dev
```

The first run creates `PWA/.venv` and installs all Python libraries from
`requirements.txt`. TensorFlow and PyTorch are large, so this takes a while.
After that it starts straight away and opens http://127.0.0.1:8000.

## Model files

The trained models are not in the repo. Put them in the project root like this:

```
model/acne_severity_model_finetuned.keras
model/nia/classification/pigmentation/state_dict.bin
model/nia/classification/pore/state_dict.bin
model/nia/classification/wrinkle/state_dict.bin
```

Any missing model shows "Model file missing" on the page instead of crashing.

## Options

- `PORT=9000 npm run dev` uses a different port.
- `PYTHON=/path/to/python npm run dev` picks a specific Python.
- `NO_BROWSER=1 npm run dev` doesn't open the browser.
