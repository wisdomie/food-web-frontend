# AI Food Recognition & Nutrition Estimator (web app)

Take or upload a food photo and get the food name, nutrition facts, a healthiness
score, dietary advice and healthier alternatives.

**Everything runs in your browser.** There is no backend: the EfficientNet-B3
classifier (86% top-1 on Food-101) runs on-device through ONNX Runtime Web,
nutrition comes from a bundled USDA FoodData Central snapshot, and your profile,
meal log and chats are stored in your browser's localStorage. Photos never leave
the device.

The model, nutrition mapping and scoring come from the
[food-recognition-nutrition](https://github.com/wisdomie/food-recognition-nutrition)
notebooks.

## Features

- **Analyse:** drag-and-drop, file picker, phone camera or sample images. Top-5
  predictions; when the model is under 50% confident you confirm the food from
  the top 5 or the full list of 101.
- **Portion size:** USDA household measures (e.g. "1 slice") or a grams slider;
  nutrition scales to the portion.
- **Healthiness score:** NHS traffic-light-based score from notebook 05, with
  the penalty/bonus breakdown.
- **Advice & alternatives:** rule-based, personalised with your profile's goals,
  dietary restrictions, allergies and calorie target.
- **Diet Advisor chat:** rule-based keyword router (as in notebook 05) answering
  nutrition, healthiness, portion and alternatives questions about your last
  analysed food or any of the 101 foods, plus daily/weekly progress and meal ideas.
- **History:** today's meals and a 7-day summary.

No OpenAI or other external APIs are used at runtime.

## Development

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests, incl. PyTorch parity of the in-browser classifier
npm run lint
npm run build      # production build in build/
```

`npm run dev` and `npm run build` first copy ONNX Runtime Web's browser files into
`public/ort/` (`scripts/copy-ort.js`). The runtime is served unbundled because its
worker threads re-import its own file.

`npm run build` refuses to run until `src/data/nutrition.json` contains real USDA
data (`scripts/check-data.js`).

## Data and model files

| File | Source |
|---|---|
| `public/model/food101_efficientnet_b3_fp16.onnx` | `scripts/export_onnx.py` in the notebooks repo (fp16, 22 MB) |
| `src/data/class_labels.json` | Model output index → Food-101 class |
| `src/data/nutrition.json` | `scripts/bake_nutrition.py` in the notebooks repo |
| `tests/fixtures/reference_predictions.json` | PyTorch top-5 on the sample images |

To regenerate the nutrition data (needs a free key from
https://fdc.nal.usda.gov/api-key-signup.html in `notebooks/.env`):

```bash
cd ../food-recognition-nutrition
python scripts/bake_nutrition.py --out ../food-web-frontend/src/data/nutrition.json
```

### Matching the Python pipeline

`src/lib/preprocess.js` is a port of Pillow's antialiased bilinear resize plus
torchvision's `Resize(332)` / `CenterCrop(300)` / `Normalize`. On all nine sample
images its 300×300 output is byte-identical to the Python pipeline, and the
in-browser model's predictions match PyTorch (`tests/classifier.test.js`).

## Deployment (Vercel)

`vercel.json` sets the framework (Vite), build command and output directory,
SPA rewrites, cross-origin isolation headers (enabling multi-threaded
WebAssembly) and caching for the model files. Import the repo in Vercel and
deploy; no environment variables are needed.

## Privacy

Profile, meal history and conversations live only in this browser. Use
**Profile → Delete my data** to clear them.
