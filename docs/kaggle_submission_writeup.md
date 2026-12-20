# FurFund: Zero-Effort, ML-Powered Micro-Sponsorships for PetFinder.my

**Competition:** Kaggle — *PetFinder.my - AI Fur Good*  
**Deliverables:**
- **ML Pipeline & Reproducible Notebook:** `ml/furfund_pipeline.py`, `ml/furfund_kaggle_notebook.ipynb`, `ml/pet_campaigns.json`
- **Working Web App & Embeddable Widget:** `app/index.html`, `app/widget.html`, `app/styles.css`, `app/app.js`
- **Product & Research Specification:** `docs/research_and_product_spec.md`
- **Demo Video Script & Storyboard:** `docs/demo_script.md`

---

## 1. Problem & Empathy: Why Shelter Fundraising Breaks Down

Every day, thousands of animal lovers browse PetFinder.my, fall in love with a rescue dog or cat, and leave without adopting—because of landlord restrictions, apartment size, or time constraints. Today, that empathy evaporates. Most animal shelters rely on a generic site-wide **"Donate Now"** button linking to a bank account number or a multi-field checkout form.

Global nonprofit benchmarks (*M+R Benchmarks*) reveal why this model fails small shelters and independent rescuers:
- **The Mobile Conversion Cliff:** Average nonprofit donation page conversion is only **~11% on desktop** and **~8% on mobile**—dropping as low as **4% for small nonprofits** due to checkout friction.
- **Scope Insensitivity (Psychophysical Numbing):** Asking visitors to *"Help 500 shelter animals"* triggers cognitive overwhelm; donors hesitate when funds disappear into an opaque "general operations" pool.
- **The Retention Gap:** First-time online donors retain at only **~24%**, compared to **~66%** for repeat donors and **~71%** for monthly sustainers, largely because donors never hear what their gift accomplished.
- **The Shelter Bandwidth Trap:** Volunteer-run shelters in Malaysia cannot afford to write separate fundraising campaigns, maintain CRM dashboards, or pay SaaS/cloud fees. **Fundraising must be a zero-extra-work byproduct of the pet listing they already publish on PetFinder.my.**

---

## 2. FurFund Solution Overview

**FurFund** transforms every existing PetFinder.my pet profile into an actionable, ML-prioritized micro-sponsorship campaign with **zero extra effort** for shelters.

Grounded in behavioral economics—the **Identifiable Victim Effect** (giving to a single named pet with a photo and story), **Micro-Sponsorships** (low-friction RM 5–RM 180 asks), and the **Goal-Gradient Effect** (accelerating donations as a progress bar nears 100%)—FurFund operates across two seamless surfaces:

1. **Embeddable PetFinder.my Widget (`app/widget.html`):** A 1-line drop-in `<iframe>` card placed directly on PetFinder.my pet profile pages. Visitors who cannot adopt are offered an immediate bridge: *"Can't adopt Neko? Sponsor his RM 15 deworming or contribute toward his RM 180 vet surgery."*
2. **Standalone FurFund Platform (`app/index.html`):** A mobile-first web application with three integrated tabs:
   - **Donor Feed:** Browse ML-ranked urgent pets, filter by species, urgency tier, or donor affinity tags (*Senior Hero*, *Medical Rescue*, *Black & Brown Champions*), fund itemized micro-goals in one tap (starting from RM 5), and generate an instant **Shareable Impact Card** for WhatsApp/Instagram.
   - **Shelter Dashboard:** Paste or select any PetFinder.my listing to see the auto-generated ML Urgency Score, itemized MYR care micro-goals, and campaign copy—ready in zero clicks.
   - **Embeddable Widget Preview:** Live interactive preview and copyable embed snippet for PetFinder.my and shelter websites.

---

## 3. ML Architecture & Validation Metrics

Rather than relying on costly GPU clusters or fragile LLM API calls at runtime, FurFund uses **lightweight, deterministic, interpretable machine learning** (`ml/furfund_pipeline.py` and `ml/furfund_kaggle_notebook.ipynb`) that runs on CPU and exports precomputed JSON (`ml/pet_campaigns.json`) for zero-GPU web consumption.

### 3.1 Three-Stage ML Pipeline
1. **Adoption-Delay / Overlooked-Pet Urgency Scorer (0–100):**
   - **Features:** PetFinder.my tabular attributes (`Type`, `Age`, `Breed1`, `Gender`, `Color1`, `MaturitySize`, `FurLength`, `Vaccinated`, `Dewormed`, `Sterilized`, `Health`, `Quantity`, `Fee`, `PhotoAmt`, `State`) + engineered features (`is_mixed_or_local`, `is_baby`, `is_black_or_brown`) + TF-IDF n-grams on `Description`.
   - **Model Selection:** Compared `LogisticRegression + TF-IDF` against `GradientBoostingClassifier` on a 600-pet PetFinder.my-schema dataset. `LogisticRegression + TF-IDF` outperformed Gradient Boosting on holdout ROC-AUC (**0.8259** vs **0.7860**) while remaining fully interpretable and sub-millisecond at inference.
2. **Hybrid Rule + NLP Care-Need Micro-Goal Extractor:**
   - Combines structured medical flags (`Vaccinated`, `Dewormed`, `Sterilized`, `Health`) with NLP cue extraction from `Description` to generate auditable, locally benchmarked MYR micro-goals: *Deworming & Flea Care (RM 15)*, *Vaccination (RM 25)*, *Monthly Kibble & Shelter Care (RM 30)*, *Spay/Neuter Support (RM 60)*, *Medical Care (RM 80)*, and *Urgent Vet Surgery & Rehab (RM 180)*.
3. **Content-Based Donor-to-Pet Recommender:**
   - Computes cosine similarity over pet feature + TF-IDF vectors to attach `similar_pet_ids` and `donor_tags` to every campaign, enabling instant cross-discovery when a pet's goal is fully funded.

### 3.2 Validation Metrics Summary (`ml/pet_campaigns.json`)

| Metric | Value | Notes |
| :--- | :---: | :--- |
| **Best Model** | `LogisticRegression + TF-IDF` | Outperformed Gradient Boosting (`0.7860` AUC) |
| **Holdout ROC-AUC** | **0.8259** | Binary slow/delayed adoption risk |
| **5-Fold CV ROC-AUC** | **0.8799 ± 0.0236** | Stable generalization across folds |
| **F1 Score / Accuracy** | **0.7368 / 0.7348** | Precision `0.7424`, Recall `0.7313` |
| **AdoptionSpeed QWK** | **0.6427** | Quadratic Weighted Kappa on ordinal adoption speed |
| **Exported Web Campaigns** | **60 pets** (`25` dogs, `35` cats) | `RM 9,375` total goals, `RM 3,955` raised (`42.2%`), `22` Critical, `18` High |

### 3.3 Top Learned Adoption-Delay Drivers
Feature weights confirm the model captures real-world shelter dynamics:
- **Increases Delay Risk:** `is_mixed_or_local` (`+1.007`), `Health` injury/condition (`+0.768`), `Age` (`+0.758`), `is_black_or_brown` (`+0.644`).
- **Faster Adoption:** `PhotoAmt` (`-0.870`), `is_baby` (`-0.748`), purebred small dogs like `Shih Tzu` (`-0.593`).

---

## 4. Low-Cost Sustainability (< $5/Month)

A fundraising system for animal welfare must never burn donations on cloud bills. Because FurFund precomputes ML scores in batch (or runs lightweight linear/WASM inference at the edge), it operates at **$0/month at launch** and **< $5/month at 10,000+ MAU**:

| Layer | Architecture | Monthly Cost (Launch) | Monthly Cost (10k+ MAU) |
| :--- | :--- | :---: | :---: |
| **Frontend & Embeddable Widget** | Static HTML/CSS/JS on Cloudflare Pages / GitHub Pages | $0.00 | $0.00 |
| **ML Inference & API** | Batch Python pipeline (`ml/furfund_pipeline.py`) -> Static JSON / Cloudflare Workers | $0.00 | $0.00 – $5.00 |
| **Database & Notifications** | Cloudflare D1 (SQLite) + Resend/Brevo free tier | $0.00 | $0.00 |
| **Payments** | DuitNow QR (0%–0.5% MDR) / Stripe with optional donor fee-cover toggle | $0.00 fixed | $0.00 fixed |
| **Total Fixed Operating Cost** | **Zero-GPU, Serverless Static Architecture** | **$0.00 / mo** | **< $5.00 / mo** |

Shelters pay a **0% platform fee**; optional donor tips (3–5%) cover payment gateway fees and hosting overhead.

---

## 5. Fairness & Ethics: Defeating the "Cute Puppy Bias"

Naive engagement-optimizing algorithms funnel 80% of donations to photogenic puppies and kittens while senior, injured, black-coated, and *kampung* (mixed-breed) animals are ignored. FurFund's urgency scoring and ranking engine explicitly counteracts this bias.

**Empirical Fairness Audit (`ml/pet_campaigns.json`):**
- **Senior Pets vs. Non-Senior:** Average Urgency Score **88.6** vs. **43.8** (+44.8 pts visibility boost).
- **Black/Brown Coats vs. Other Coats:** Average Urgency Score **60.2** vs. **42.4** (+17.8 pts boost countering "Black Dog/Cat Syndrome").
- **Species Balance:** Dogs **52.0** vs. Cats **49.8** (equitable cross-species representation).

**Additional Safeguards:**
- **30% Overlooked-Pet Exploration Floor:** Reserves top-of-feed slots for high-urgency, under-funded pets regardless of click-through rate.
- **Anti-Fraud & Benchmark Caps:** Payouts restricted to verified PetFinder.my shelter IDs; micro-goals capped to standard local veterinary rates unless backed by a vet invoice.
- **No Dark Patterns & Minimal PII:** No fake countdown timers, no pre-checked recurring boxes, 1-click cancellation, and zero third-party ad trackers inside the embeddable widget.

---

## 6. Future Roadmap

1. **Phase 1 — Live PetFinder.my Pilot (Months 1–2):** Deploy the 1-line `app/widget.html` embed across 5 partner Malaysian shelters (e.g., Kuching, Klang Valley, Penang) with live DuitNow QR checkout and automated WhatsApp/email milestone updates.
2. **Phase 2 — Continuous Retraining & Vision Quality Assist (Months 3–4):** Retrain the urgency model on live PetFinder.my adoption outcomes and add a lightweight on-device photo-quality tipper to help shelters take brighter photos of dark-coated pets.
3. **Phase 3 — Monthly Guardian Subscriptions & Vet-Direct Payouts (Months 5–6):** Launch recurring RM 30/month "Shelter Guardian" tiers and direct-to-clinic settlement for verified surgery micro-goals, scaling FurFund to regional rescue networks across Southeast Asia.
