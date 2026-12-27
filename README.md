# FuelFit — Smart Protein, Calorie & Workout Coach

A production-ready, mobile-first web app built with **React, TypeScript, Vite, Tailwind CSS, and Recharts**. All user data stays private in browser `localStorage` (no backend required).

## Key Features
- **Individual Protein & Calorie Formulas**
  - Mifflin-St Jeor BMR × exact activity factors (`1.2`, `1.375`, `1.55`, `1.725`, `1.9`)
  - Safe calorie adjustments: gain `+250 to +500 kcal`, fat loss `−300 to −500 kcal`, else TDEE — **never below BMR**
  - Transparent personal equations shown live: e.g. `75 kg × 1.5 g/kg = 113 g/day` and `TDEE ± Goal = Daily Calories`
  - Interactive **protein multiplier slider (`0.8–2.2 g/kg`)** with goal recommendations + age-aware tuning
  - Adults-only (`18+`) and medical-condition safety gate (pregnancy, kidney disease, diabetes, eating disorders)
- **Monday–Saturday Workout Planner**
  - **Separate Muscles Split:** Mon Chest & Core · Tue Back · Wed Biceps · Thu Legs · Fri Shoulders · Sat Triceps & Conditioning · Sun Active Recovery
  - **Push / Pull / Legs (2×/wk) Split** toggle
  - Automatically adapts sets, reps, rest, and finishers for **Lean / Fat Loss** vs **Muscle / Weight Gain** vs **Balanced Fitness**
  - **Gym vs Home** exercise swaps, **Age 50+ joint-friendly swaps**, built-in **Rest Timer**, MET calorie burn formula, and post-workout protein refuel cards
- **Smart Food Suggestions & Logger**
  - Indian & international food database filtered strictly by diet (`vegan`, `vegetarian`, `eggetarian`, `non-vegetarian`) and allergies
  - Inline serving adjusters (`−`/`+`) and custom food creator
- **Time-of-Day Protein Alerts**
  - In-app alerts + optional Browser Notifications, calm late-night wrap-up, and post-workout protein refuel nudges
- **Weekly History, Streaks & Weight Tracking**
  - Recharts weekly protein/calorie chart, weight trend line, workout completion KPIs, and dark/light **Racing Emerald & Antique Gold** theme
- **Mobile PWA Ready**
  - Includes `public/manifest.webmanifest` and SVG icon so iPhone/Android users can **Add to Home Screen**

## Local Development

```bash
npm install
npm run dev
npm test
npm run build
npm run preview
```

## Deploy to Production

### Option 1: Vercel (Recommended — Fastest, Free SSL)
1. Push this project to a GitHub repository.
2. Go to [vercel.com/new](https://vercel.com/new) and import your repo.
3. Vercel auto-detects **Vite** and uses `vercel.json` automatically:
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. Click **Deploy** — you get a live HTTPS URL in ~30 seconds (HTTPS enables Browser Notifications and mobile Home Screen install!).

Or deploy straight from your terminal:
```bash
npm i -g vercel
vercel --prod
```

### Option 2: Netlify (Free SSL, Drag-and-Drop or Git)
- **Via Git:** Connect your repo on [app.netlify.com](https://app.netlify.com). `netlify.toml` auto-configures `npm run build` and `dist/` with SPA redirects.
- **Via Drag-and-Drop:** Run `npm run build`, then drag the generated `dist/` folder into [app.netlify.com/drop](https://app.netlify.com/drop).

> **Disclaimer:** Estimates, not medical advice. FuelFit is for educational use by healthy adults (18+).
