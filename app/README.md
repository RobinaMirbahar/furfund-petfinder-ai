# FurFund — Standalone Static Web App & Embeddable Widget

Zero-backend, zero-GPU static web application for **PetFinder.my — AI Fur Good**.
Loads precomputed ML predictions from `./pet_campaigns.json` (with `../ml/pet_campaigns.json` and built-in sample fallbacks).

## Files
- `index.html` — Full 3-tab FurFund platform (Donor Feed, Shelter Dashboard, Widget Preview)
- `widget.html` — Compact embeddable PetFinder.my pet profile widget (`?pet=PF-0085&theme=light|warm`)
- `styles.css` & `app.js` — Responsive UI & client-side ML analyzer
- `pet_campaigns.json` — Precomputed 60-pet ML campaign dataset
- `.nojekyll` — Disables Jekyll processing on GitHub Pages

## 1-Minute Free Public Deployment

### Option 1: GitHub Pages (Free)
1. Push the `app/` folder (or the whole repo) to a GitHub repository.
2. Go to **Settings → Pages → Build and deployment**.
3. Select **Deploy from a branch**, choose `main`, and set the folder to `/app` (or `/` if `app/` is the repo root).
4. Click **Save** — your live URL will be `https://<username>.github.io/<repo>/`.

### Option 2: Cloudflare Pages (Free, Unlimited Bandwidth)
1. Go to [Cloudflare Pages](https://pages.cloudflare.com/) → **Create a project** → **Direct Upload** (or connect GitHub).
2. Drag and drop the `app/` folder (or set **Build output directory** to `app`, **Build command** empty).
3. Click **Deploy site** — live in ~15 seconds on `*.pages.dev`.

### Option 3: Vercel (Free)
1. Install Vercel CLI (`npm i -g vercel`) or import the repo at [vercel.com/new](https://vercel.com/new).
2. Run `vercel --prod` inside `app/` (or set **Root Directory** to `app` with Framework Preset: **Other**).

## Local Preview
```bash
cd app
python -m http.server 8000
# Open http://localhost:8000
```
