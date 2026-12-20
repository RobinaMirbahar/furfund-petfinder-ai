# FurFund: Global Research & Product Specification
**Competition:** Kaggle — *PetFinder.my - AI Fur Good*  
**Product:** FurFund — Low-Cost, ML-Powered Micro-Sponsorship & Fundraising System for PetFinder.my, Animal Shelters, and Independent Rescuers

---

## 1. Global Animal-Welfare Digital Fundraising Research

### 1.1 Why Standard "Donate Now" Buttons Fail
Most animal shelters and rescue portals rely on a generic site-wide **"Donate Now"** button linking to a bank account number or a multi-field checkout form. Across global nonprofit benchmarks (e.g., *M+R Benchmarks*), this pattern severely underperforms:
- **Mobile Conversion Cliff:** While mobile drives the majority of social and listing traffic, average nonprofit donation page conversion is **~11% on desktop** and **~8% on mobile**—dropping as low as **4% for small nonprofits** due to form friction and slow checkout flows.
- **Scope Insensitivity (Psychophysical Numbing):** Asking visitors to *"Help 500 shelter animals"* triggers cognitive overwhelm. Human empathy does not scale linearly with large statistics; abstract appeals suppress giving.
- **Zero Impact Tangibility:** Donors hesitate when funds disappear into a generic "general operations" pool without knowing what RM 30 or $10 actually buys.

### 1.2 Behavioral Levers That Drive Conversion
1. **Identifiable Victim Effect (IVE):** Behavioral economics consistently demonstrates that people give significantly more to a **single, named individual with a photo and story** (e.g., *"Mochi, a 7-year-old senior tabby needing dental care"*) than to an anonymous group. PetFinder.my already has thousands of individual pet profiles—the exact unit of empathy needed for high-converting fundraising.
2. **Micro-Sponsorships & the "Warm Glow" Effect:** Pairing an identifiable pet with a low-friction micro-ask (RM 15–RM 120 / $3–$30) bypasses analytical hesitation. Donors receive an immediate psychological reward ("warm glow") without budget anxiety.
3. **Goal-Gradient Effect:** Donors accelerate contributions when a specific micro-goal is visibly close to completion (e.g., *"RM 90 of RM 120 funded — RM 30 left for Bella's spay surgery"*).

### 1.3 Donor Retention Economics
- **The One-Time Drop-Off:** First-time online donors have an average retention rate of only **~24%**, whereas repeat donors retain at **~66%**, and monthly recurring sustainers retain at **~71% after 12 months** (accounting for **27–31%** of total online nonprofit revenue).
- **Closing the Feedback Loop:** The #1 reason donors churn is never hearing what happened after they gave. Automated milestone notifications (*"Goal reached!"*, *"Vaccinated!"*, *"Adopted!"*) convert one-time micro-donors into repeat sponsors and monthly guardians.

### 1.4 The Zero-Effort Shelter Workflow Imperative
Small shelters and independent rescuers in Malaysia and globally are chronically understaffed volunteers. Any fundraising platform that requires writing separate campaign copy, uploading new photos, or managing complex CRM dashboards will be abandoned within two weeks. **Fundraising must be a zero-extra-work byproduct of the pet listing shelters already publish on PetFinder.my.**

---

## 2. Product Specification: FurFund

FurFund turns every PetFinder.my pet listing into an actionable, ML-prioritized micro-sponsorship opportunity—with **zero extra effort** for shelters.

### 2.1 Dual-Surface Architecture
1. **Embeddable PetFinder.my Widget:** A lightweight, drop-in `<script>` / `<iframe>` card embedded directly on individual PetFinder.my pet profile pages (and shelter websites). Visitors who love a pet but *cannot adopt* (e.g., due to landlord rules, space, or time) are given an immediate alternative: *"Can't adopt Mochi? Sponsor his RM 45 vaccination."*
2. **Standalone Micro-Sponsorship Platform:** A fast, mobile-first discovery web app where donors browse ML-ranked urgent pets, filter by care need (Medical, Vaccination, Spay/Neuter, Senior Care, Food), track funded micro-goals, and manage monthly sponsorships.

### 2.2 Core User Flows

#### A. Donor Flow (Target: < 30 seconds from discovery to receipt)
1. **Discover:** Donor lands on a PetFinder.my pet profile (via the embeddable widget) or browses the FurFund discovery feed (sorted by ML Urgency + Fairness Score).
2. **Select Tangible Micro-Goal:** Donor sees 1–3 concrete, ML-extracted care needs with live progress bars (e.g., `Vaccination — RM 45`, `Monthly Food — RM 40`, `Medical Recovery — RM 120`) plus a toggle for **One-Time Need** vs. **Monthly Guardian**.
3. **1-Tap Checkout:** Frictionless payment via local rails (DuitNow QR / FPX in Malaysia) or Apple Pay / Google Pay / Card, with an optional **"Cover the 2.5% payment fee"** checkbox.
4. **Instant Impact & Loop Closure:** Donor receives a shareable **Impact Card** (for Instagram/WhatsApp) and opts into automated status updates when the pet's goal is reached or the pet is adopted.

#### B. Shelter / Rescuer Flow (Target: Zero manual campaign creation)
1. **Automatic Ingestion:** FurFund reads existing PetFinder.my listing data (structured attributes: age, health, vaccinated, dewormed, sterilized, fee, photo count + free-text description).
2. **ML Auto-Generation:** FurFund automatically computes the pet's **Urgency Score** and extracts **Care-Need Micro-Goals** with standardized local cost estimates (MYR/USD).
3. **1-Click Approval / Override (Optional):** Shelters can accept defaults automatically or tweak a goal amount/disable fundraising on a listing in one tap.
4. **Automated Payout & Thank-You:** Funds are disbursed directly to verified shelter accounts on a scheduled batch (or via direct QR/payout), and status updates on PetFinder.my automatically trigger thank-you notes to sponsors.

### 2.3 Core Features
- **Tangible Micro-Goal Chips:** Standardized, auditable care tiers (Deworming RM 25, Vaccination RM 45, Food Pack RM 40, Spay/Neuter RM 120, Medical Care RM 150–300).
- **Urgency & "Overlooked Gem" Badges:** Transparent labels (*"Waiting 90+ days"*, *"Senior Pet"*, *"Needs Medical Care"*) that channel empathy toward pets who need it most.
- **Can't Adopt? Sponsor! Conversion Bridge:** Captures the ~95%+ of PetFinder.my visitors who browse listings without adopting.
- **Goal-Gradient Progress Bars:** Highlights near-complete goals (*"Only RM 15 left!"*) to drive completion.
- **Shareable Impact Cards:** Auto-generated social cards featuring the pet's photo, funded need, and a referral link to the widget.

### 2.4 How ML Does Real Work Under the Hood
FurFund uses **lightweight, deterministic, interpretable ML**—no expensive LLM API calls or GPU servers required at runtime:

| ML Component | Inputs (from PetFinder.my) | Model / Method | Product Output |
| :--- | :--- | :--- | :--- |
| **1. Adoption-Delay & Urgency Scorer** | Tabular listing features (`Age`, `Health`, `Vaccinated`, `Dewormed`, `Sterilized`, `MaturitySize`, `Color`, `Breed`, `PhotoAmt`, `Fee`) + text length/sentiment | **LightGBM / Logistic-Calibrated GBDT** trained on historical PetFinder.my adoption speed data; exported to lightweight JSON/ONNX for CPU/edge inference | `urgency_score` (0–100): predicts probability of slow/no adoption so high-risk pets are surfaced first for sponsorship |
| **2. Care-Need Micro-Goal Extractor** | Structured medical flags (`Vaccinated=No`, `Dewormed=No`, `Sterilized=No`, `Health=Minor/Serious Injury`) + NLP keyword/regex extraction on `Description` | **Hybrid Rule + Lightweight NLP Classifier** (TF-IDF / calibrated keyword weights for medical, senior, injury, and food cues) | Structured list of 1–3 priced micro-goals (e.g., `["Vaccination: RM 45", "Spay/Neuter: RM 120"]`) with zero manual shelter input |
| **3. Donor-Pet Matching & Fairness Ranker** | `urgency_score`, `goal_completion_ratio` (goal-gradient), `fairness_boost`, and optional donor preference tags (species, senior, medical) | **Multi-Objective Scoring Function:** `Rank = 0.40 * Urgency + 0.25 * FairnessBoost + 0.20 * GoalGradient + 0.15 * DonorAffinity` | Personalized, ethically balanced feed ordering for both the standalone platform and widget recommendations |

---

## 3. Operational Cost & Sustainability Model

A fundraising tool for animal shelters must never burn donations on cloud infrastructure. FurFund is architected to run at **$0/month on free tiers** and **< $5/month** even at national scale (10,000+ monthly active donors).

### 3.1 Infrastructure Cost Breakdown

| Layer | Technology Choice | Free-Tier Capacity | Monthly Cost (Launch) | Monthly Cost (10k+ MAU) |
| :--- | :--- | :--- | :---: | :---: |
| **Frontend & Embeddable Widget** | Static HTML/JS/CSS on **Cloudflare Pages** or **GitHub Pages** | Unlimited bandwidth, global CDN | **$0.00** | **$0.00** |
| **API & ML Inference** | **Cloudflare Workers** / **Vercel Serverless** (pure JS/WASM LightGBM scoring—no GPU, no LLM API) | 100,000 requests/day free | **$0.00** | **$0.00 – $5.00** |
| **Database** | **Cloudflare D1** (SQLite) or **Supabase Free Tier** | 500 MB–5 GB storage, 5M reads/day | **$0.00** | **$0.00** |
| **Email / Update Notifications** | **Resend** / **Brevo** free tier (milestone updates) | 3,000–9,000 emails/month | **$0.00** | **$0.00** |
| **Payments** | **DuitNow QR** (0%–0.5% MDR) / **Stripe** (optional donor fee-cover toggle) | Pass-through per transaction | **$0.00 fixed** | **$0.00 fixed** |
| **Total Fixed Operating Cost** | — | — | **$0.00 / mo** | **< $5.00 / mo** |

### 3.2 Sustainability Model
- **0% Platform Fee for Shelters:** Shelters receive 100% of the stated micro-goal.
- **Optional Donor Tip / Fee Cover:** Donors can optionally add 3–5% at checkout to cover payment gateway fees and minimal hosting overhead (a proven model used by Zeffy and Givebutter).

---

## 4. Ethical & Fairness Guardrails

Naive engagement-optimizing algorithms amplify the **"Cute Puppy Bias"**—channeling 80% of donations to photogenic puppies and kittens while senior, injured, black-coated, or poorly photographed animals starve for attention. FurFund enforces four hard guardrails:

1. **Overlooked-Pet Visibility Boost (Algorithmic Fairness):**
   - The ranking engine applies an explicit, auditable `FairnessBoost` to pets statistically shown to suffer adoption delays: **senior animals** (`Age >= 60 months`), **dark/black-coated pets** ("Black Dog/Cat Syndrome"), **mixed/local breeds** (e.g., Malaysian *kampung* dogs/cats), **injured or special-needs pets**, and **listings with low photo counts** (`PhotoAmt <= 1`).
   - **Exploration Floor:** At least 30% of top-of-feed slots are reserved for high-urgency, under-funded pets regardless of click-through rate.
2. **Anti-Fraud & Shelter Verification:**
   - Only verified PetFinder.my shelter/rescuer IDs can receive payouts.
   - Micro-goals are capped to realistic local veterinary benchmarks (e.g., RM 25–RM 300) unless a shelter uploads a vet invoice for higher medical tiers.
3. **No Dark Patterns:**
   - No guilt-tripping countdown timers, fake urgency banners, or pre-checked recurring boxes.
   - 1-click cancellation for Monthly Guardians and full transparency on where every ringgit/dollar goes.
4. **Data Privacy:**
   - Minimal PII collection (email only if donor opts into pet updates); no third-party ad trackers inside the embeddable widget.
