# AI Food Recognition & Nutrition Estimator (web app)

Take or upload a food photo and get the food name, nutrition facts, a healthiness
score, dietary advice and healthier alternatives.

**Everything runs in your browser.** There is no backend: the EfficientNet-B3
classifier (86% top-1 on Food-101) runs on-device through ONNX Runtime Web,
nutrition comes from a bundled USDA FoodData Central snapshot, and your profile,
meal log and chats are stored in your browser's localStorage. Photos never leave
the device.

**Live demo:** https://food-web-frontend-orpin.vercel.app

The model, nutrition mapping and scoring come from the
[food-recognition-nutrition](https://github.com/wisdomie/food-recognition-nutrition)
notebooks.

## Features

- **Scan:** camera-first capture (phone camera, upload, drag-and-drop or sample
  images). Choosing a photo starts the scan straight away, with a viewfinder
  animation that ticks off the real pipeline steps.
- **Review & adjust before logging:** the dish name with its match confidence and
  a "Not right?" picker (top 5 or all 101 foods). Below 50% confidence you're
  asked to confirm. Portion presets from USDA household measures, plus a slider.
- **Results:** calorie hero, protein/carbs/fat cards with % of reference intake,
  a health score with "what hurts / what helps" factors (NHS-based scoring from
  notebook 05), a UK front-of-pack traffic-light label, coach's notes, healthier
  swaps and full nutrition facts.
- **Personalised:** goals, dietary restrictions, allergies and calorie target
  drive warnings, advice and meal ideas.
- **Today:** calorie ring against your target, macro meters, meals with photo
  thumbnails, a logging streak and a 7-day chart (with a table view).
- **Diet Advisor:** rule-based chat (keyword routing as in notebook 05) about your
  last scan, any of the 101 foods, your day and week, and meal ideas.
- **Design:** mobile-first with a bottom tab bar on phones; light and dark themes;
  self-hosted fonts (Gloock, Bricolage Grotesque); colour-blind-checked macro
  colours, and status colours always paired with text labels.

Design patterns were informed by leading food-scanning and nutrition apps
(camera-first logging, an engaging scan state, review-before-log, explained
health scores, daily rings and streaks).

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
