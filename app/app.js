/* ==========================================================================
   FurFund — Standalone Web App Logic
   Loads ../ml/pet_campaigns.json when available; falls back to built-in data
   so app/index.html works immediately via file:// or python -m http.server.
   ========================================================================== */

(function () {
  "use strict";

  // Built-in fallback sample campaigns (PetFinder.my Malaysia schema)
  const FALLBACK_CAMPAIGNS = [
    {
      pet_id: "PF-MY-1042",
      name: "Milo",
      type: "Dog",
      breed: "Local Mixed Breed",
      age_months: 78,
      state: "Selangor",
      health: 2,
      photo_amt: 1,
      vaccinated: false,
      dewormed: false,
      sterilized: true,
      fee: 0,
      urgency_score: 91,
      overlooked_boost: true,
      urgency_reasons: ["Senior dog (6.5 yrs)", "Minor injury / skin care", "Only 1 photo (fairness boost)"],
      description:
        "Rescued near a wet market in Klang. Gentle senior boy with a mild skin infection and a slight limp. Quiet, affectionate, and patiently waiting for a foster or forever home.",
      raised_rm: 35,
      supporters: 3,
      micro_goals: [
        { id: "mg-1", label: "Healthy Soft Treat Pack", amount_rm: 5, category: "kibble", funded: true },
        { id: "mg-2", label: "Deworming Treatment", amount_rm: 15, category: "vaccine", funded: false },
        { id: "mg-3", label: "Core Vaccination Shot", amount_rm: 25, category: "vaccine", funded: false },
        { id: "mg-4", label: "Monthly Senior Kibble", amount_rm: 30, category: "kibble", funded: true },
        { id: "mg-5", label: "Vet Skin & Leg Checkup", amount_rm: 80, category: "medical", funded: false }
      ]
    },
    {
      pet_id: "PF-MY-2088",
      name: "Luna",
      type: "Cat",
      breed: "Domestic Short Hair (Black)",
      age_months: 48,
      state: "Kuala Lumpur",
      health: 2,
      photo_amt: 2,
      vaccinated: false,
      dewormed: true,
      sterilized: false,
      fee: 0,
      urgency_score: 84,
      overlooked_boost: true,
      urgency_reasons: ["Adult black cat (adoption bias)", "Unsterilized", "Needs eye infection meds"],
      description:
        "Sweet midnight-black cat rescued from a Cheras condo carpark with a mild eye infection. Purrs the moment you speak softly to her. Needs sterilization and eye drops.",
      raised_rm: 45,
      supporters: 4,
      micro_goals: [
        { id: "mg-1", label: "Wet Food & Treats", amount_rm: 5, category: "kibble", funded: true },
        { id: "mg-2", label: "Eye Drops & Vet Wipe", amount_rm: 15, category: "medical", funded: true },
        { id: "mg-3", label: "FVRCP Vaccination", amount_rm: 25, category: "vaccine", funded: true },
        { id: "mg-4", label: "Monthly Cat Kibble", amount_rm: 30, category: "kibble", funded: false },
        { id: "mg-5", label: "Spay / Sterilization", amount_rm: 60, category: "sterilize", funded: false }
      ]
    },
    {
      pet_id: "PF-MY-3019",
      name: "Kopi",
      type: "Dog",
      breed: "Kampung Terrier Mix",
      age_months: 60,
      state: "Penang",
      health: 3,
      photo_amt: 1,
      vaccinated: false,
      dewormed: false,
      sterilized: false,
      fee: 0,
      urgency_score: 95,
      overlooked_boost: true,
      urgency_reasons: ["Serious injury recovery", "Unvaccinated & unsterilized", "Low photo visibility"],
      description:
        "Found limping near Georgetown after a minor road accident. Kopi is recovering well at a small volunteer shelter and loves belly rubs. Needs urgent follow-up wound care and vaccines.",
      raised_rm: 20,
      supporters: 2,
      micro_goals: [
        { id: "mg-1", label: "Recovery Broth & Treats", amount_rm: 5, category: "kibble", funded: true },
        { id: "mg-2", label: "Deworming & Tick Care", amount_rm: 15, category: "vaccine", funded: true },
        { id: "mg-3", label: "Monthly Nutritious Kibble", amount_rm: 30, category: "kibble", funded: false },
        { id: "mg-4", label: "Wound Dressing & Vet Care", amount_rm: 80, category: "medical", funded: false }
      ]
    },
    {
      pet_id: "PF-MY-4105",
      name: "Oyen",
      type: "Cat",
      breed: "Ginger Tabby",
      age_months: 18,
      state: "Johor",
      health: 1,
      photo_amt: 4,
      vaccinated: true,
      dewormed: true,
      sterilized: false,
      fee: 50,
      urgency_score: 54,
      overlooked_boost: false,
      urgency_reasons: ["Unsterilized young adult", "Healthy — routine shelter upkeep"],
      description:
        "Playful ginger boy who greets every visitor at the Johor Bahru shelter gate. Healthy and vaccinated, just waiting for his sterilization sponsorship and monthly food.",
      raised_rm: 35,
      supporters: 3,
      micro_goals: [
        { id: "mg-1", label: "Tuna Churu Treat", amount_rm: 5, category: "kibble", funded: true },
        { id: "mg-2", label: "Monthly Kibble & Litter", amount_rm: 30, category: "kibble", funded: true },
        { id: "mg-3", label: "Neuter / Sterilization", amount_rm: 60, category: "sterilize", funded: false }
      ]
    },
    {
      pet_id: "PF-MY-5220",
      name: "Boba",
      type: "Dog",
      breed: "Local Mixed Breed",
      age_months: 36,
      state: "Perak",
      health: 1,
      photo_amt: 2,
      vaccinated: false,
      dewormed: false,
      sterilized: false,
      fee: 0,
      urgency_score: 74,
      overlooked_boost: true,
      urgency_reasons: ["Adult mixed breed (slower adoption)", "Needs full vaccine + deworming"],
      description:
        "Calm, loyal 3-year-old female rescued from an industrial area in Ipoh. Great with other dogs and walks nicely on a leash. Needs her basic medical prep to become adoption-ready.",
      raised_rm: 15,
      supporters: 1,
      micro_goals: [
        { id: "mg-1", label: "Deworming Tablet", amount_rm: 15, category: "vaccine", funded: true },
        { id: "mg-2", label: "5-in-1 Vaccination", amount_rm: 25, category: "vaccine", funded: false },
        { id: "mg-3", label: "Monthly Kibble Bag", amount_rm: 30, category: "kibble", funded: false },
        { id: "mg-4", label: "Spay / Sterilization", amount_rm: 60, category: "sterilize", funded: false }
      ]
    },
    {
      pet_id: "PF-MY-6314",
      name: "Mochi",
      type: "Cat",
      breed: "Calico Domestic",
      age_months: 84,
      state: "Sabah",
      health: 2,
      photo_amt: 1,
      vaccinated: true,
      dewormed: false,
      sterilized: true,
      fee: 0,
      urgency_score: 82,
      overlooked_boost: true,
      urgency_reasons: ["Senior cat (7 yrs)", "Dental care needed", "Single photo (fairness boost)"],
      description:
        "Gentle senior calico lady in Kota Kinabalu who loves sunny naps. Needs soft senior food and a routine dental checkup to stay comfortable while waiting for a quiet retirement home.",
      raised_rm: 20,
      supporters: 2,
      micro_goals: [
        { id: "mg-1", label: "Soft Senior Pouch", amount_rm: 5, category: "kibble", funded: true },
        { id: "mg-2", label: "Deworming Booster", amount_rm: 15, category: "vaccine", funded: true },
        { id: "mg-3", label: "Monthly Senior Diet", amount_rm: 30, category: "kibble", funded: false },
        { id: "mg-4", label: "Dental & Senior Vet Check", amount_rm: 80, category: "medical", funded: false }
      ]
    }
  ];

  // App State
  let campaigns = [];
  let activePref = "all";
  let selectedPaymentMethod = "DuitNow QR";
  let activeDonationContext = null;
  let lastImpactRecord = null;
  let lastShelterAnalysis = null;

  // DOM References
  const campaignGrid = document.getElementById("campaignGrid");
  const feedCountLabel = document.getElementById("feedCountLabel");
  const filterType = document.getElementById("filterType");
  const filterUrgency = document.getElementById("filterUrgency");
  const sortBy = document.getElementById("sortBy");
  const searchInput = document.getElementById("searchInput");
  const dataSourceText = document.getElementById("dataSourceText");

  const donateModal = document.getElementById("donateModal");
  const impactModal = document.getElementById("impactModal");
  const toastEl = document.getElementById("toast");

  // ---------- Helpers ----------
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatAge(months) {
    const m = Number(months) || 0;
    if (m < 12) return `${m} mo`;
    const yrs = (m / 12).toFixed(m % 12 === 0 ? 0 : 1);
    return `${yrs} yr${yrs === "1" ? "" : "s"}`;
  }

  function getUrgencyTier(score) {
    if (score >= 80) return { key: "critical", label: "Critical", cls: "badge-critical" };
    if (score >= 60) return { key: "high", label: "High", cls: "badge-high" };
    return { key: "moderate", label: "Moderate", cls: "badge-moderate" };
  }

  function getPetSvgAvatar(type, seedStr) {
    const palettes = [
      { bg: "#e6f4f3", fg: "#0d6e6e", ear: "#094e4e" },
      { bg: "#fff3eb", fg: "#ea580c", ear: "#c2410c" },
      { bg: "#eff6ff", fg: "#2563eb", ear: "#1d4ed8" },
      { bg: "#faf5ff", fg: "#7e22ce", ear: "#581c87" },
      { bg: "#fefce8", fg: "#ca8a04", ear: "#a16207" }
    ];
    let hash = 0;
    for (let i = 0; i < seedStr.length; i++) hash = seedStr.charCodeAt(i) + ((hash << 5) - hash);
    const p = palettes[Math.abs(hash) % palettes.length];

    if (String(type).toLowerCase() === "cat") {
      return `
        <div class="pet-avatar" style="background:${p.bg}">
          <svg width="46" height="46" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <path d="M14 26L18 10L29 20H35L46 10L50 26C53 31 53 45 45 51C39 55 25 55 19 51C11 45 11 31 14 26Z" fill="${p.fg}"/>
            <circle cx="24" cy="34" r="3" fill="#fff"/>
            <circle cx="40" cy="34" r="3" fill="#fff"/>
            <polygon points="32,39 29,43 35,43" fill="#fff"/>
            <path d="M27 45C29 47 35 47 37 45" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
          </svg>
        </div>`;
    }
    return `
      <div class="pet-avatar" style="background:${p.bg}">
        <svg width="46" height="46" viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <ellipse cx="14" cy="30" rx="7" ry="13" fill="${p.ear}"/>
          <ellipse cx="50" cy="30" rx="7" ry="13" fill="${p.ear}"/>
          <rect x="16" y="16" width="32" height="36" rx="15" fill="${p.fg}"/>
          <circle cx="25" cy="31" r="3" fill="#fff"/>
          <circle cx="39" cy="31" r="3" fill="#fff"/>
          <ellipse cx="32" cy="39" rx="4.5" ry="3.2" fill="#fff"/>
          <path d="M27 44C29 47 35 47 37 44" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
        </svg>
      </div>`;
  }

  // ---------- Normalize ML JSON or Fallback ----------
  function inferCategory(label) {
    const l = String(label || "").toLowerCase();
    if (l.includes("medical") || l.includes("vet") || l.includes("wound") || l.includes("injury") || l.includes("dental") || l.includes("eye")) return "medical";
    if (l.includes("vaccin") || l.includes("deworm") || l.includes("tick")) return "vaccine";
    if (l.includes("steril") || l.includes("spay") || l.includes("neuter")) return "sterilize";
    return "kibble";
  }

  function normalizeCampaign(raw, idx) {
    const rawType = raw.species ?? raw.type ?? raw.Type ?? raw.type_code ?? "Dog";
    const typeStr = rawType === 1 || String(rawType).toLowerCase() === "dog" ? "Dog" : "Cat";
    const petId = String(raw.pet_id || raw.PetID || raw.id || `PF-MY-${1000 + idx}`);
    const name = raw.name || raw.Name || `Shelter Pet ${idx + 1}`;
    const ageMonths = Number(raw.age_months ?? raw.Age ?? 24);
    const urgencyScore = Math.min(100, Math.max(10, Math.round(Number(raw.urgency_score ?? raw.urgencyScore ?? 70))));

    let microGoals = raw.micro_goals || raw.microGoals || [];
    if (!Array.isArray(microGoals) || microGoals.length === 0) {
      microGoals = [
        { id: "mg-1", label: "Healthy Treat Pack", amount_rm: 5, category: "kibble", funded: false },
        { id: "mg-2", label: "Deworming Care", amount_rm: 15, category: "vaccine", funded: false },
        { id: "mg-3", label: "Monthly Kibble", amount_rm: 30, category: "kibble", funded: false }
      ];
    } else {
      microGoals = microGoals.map((g, gIdx) => ({
        id: g.id || `mg-${gIdx + 1}`,
        label: g.label || g.name || g.item || "Care Micro-Goal",
        amount_rm: Number(g.amount_myr ?? g.amount_rm ?? g.amount ?? g.cost_rm ?? g.price ?? 15),
        category: g.category || inferCategory(g.label || g.name || g.item),
        funded: Boolean(g.funded)
      }));
    }

    const totalGoal = microGoals.reduce((sum, g) => sum + g.amount_rm, 0);
    const fundedSum = microGoals.filter((g) => g.funded).reduce((sum, g) => sum + g.amount_rm, 0);
    const raisedRm = raw.raised_myr != null ? Number(raw.raised_myr) : (raw.raised_rm != null ? Number(raw.raised_rm) : fundedSum);
    const healthNum = raw.health != null ? Number(raw.health)
      : (raw.Health != null ? Number(raw.Health)
      : (String(raw.health_status || "").toLowerCase().includes("serious") ? 3
      : (String(raw.health_status || "").toLowerCase().includes("minor") ? 2 : 1)));

    return {
      pet_id: petId,
      name,
      type: typeStr,
      breed: raw.breed || raw.Breed1 || (typeStr === "Dog" ? "Local Mixed Breed" : "Domestic Short Hair"),
      age_months: ageMonths,
      state: raw.state || raw.State || "Selangor",
      health: healthNum,
      photo_amt: Number(raw.photo_amt ?? raw.PhotoAmt ?? 2),
      vaccinated: raw.vaccinated === true || raw.Vaccinated === 1,
      dewormed: raw.dewormed === true || raw.Dewormed === 1,
      sterilized: raw.sterilized === true || raw.Sterilized === 1,
      fee: Number(raw.fee_myr ?? raw.fee ?? raw.Fee ?? 0),
      urgency_score: urgencyScore,
      overlooked_boost: raw.overlooked_boost != null ? Boolean(raw.overlooked_boost) : (ageMonths >= 48 || Number(raw.photo_amt ?? raw.PhotoAmt ?? 2) <= 2),
      urgency_reasons: Array.isArray(raw.urgency_reasons) && raw.urgency_reasons.length
        ? raw.urgency_reasons
        : (Array.isArray(raw.donor_tags) && raw.donor_tags.length ? raw.donor_tags.slice(0, 3) : [
            ageMonths >= 48 ? `Senior / adult (${formatAge(ageMonths)})` : `Age ${formatAge(ageMonths)}`,
            healthNum > 1 ? "Needs vet / medical care" : "Shelter care support",
            Number(raw.photo_amt ?? raw.PhotoAmt ?? 2) <= 2 ? "Low photo visibility boost" : "Active PetFinder.my listing"
          ]),
      description: raw.description || raw.Description || "Waiting for a loving home and daily shelter care.",
      micro_goals: microGoals,
      goal_rm: totalGoal,
      raised_rm: Math.min(totalGoal, raisedRm),
      supporters: Number(raw.supporters ?? Math.max(1, Math.floor(raisedRm / 15)))
    };
  }

  async function loadCampaignData() {
    const candidateUrls = ["./pet_campaigns.json", "../ml/pet_campaigns.json"];
    let loaded = false;

    for (const url of candidateUrls) {
      try {
        const resp = await fetch(url, { cache: "no-store" });
        if (!resp.ok) continue;
        const json = await resp.json();
        const list = Array.isArray(json) ? json : (json.campaigns || json.pets || json.data || []);
        if (!Array.isArray(list) || list.length === 0) continue;
        campaigns = list.map(normalizeCampaign);
        dataSourceText.textContent = `Live ML Pipeline (${campaigns.length} pets)`;
        loaded = true;
        break;
      } catch (_err) {
        // Try next candidate URL
      }
    }

    if (!loaded) {
      campaigns = FALLBACK_CAMPAIGNS.map(normalizeCampaign);
      dataSourceText.textContent = `Built-in Sample Data (${campaigns.length} pets)`;
    }

    populateSelectors();
    updateHeroStats();
    renderFeed();
    runShelterAnalyzerFromForm();
    updateWidgetPreview();
  }

  // ---------- Donor Match Scoring ----------
  function computeDonorMatch(pet, pref) {
    if (pref === "all") return null;
    let score = 58;
    const cats = new Set(pet.micro_goals.map((g) => g.category));
    if (pref === "medical") {
      if (pet.health >= 3) score += 38;
      else if (pet.health === 2) score += 28;
      if (cats.has("medical")) score += 12;
    } else if (pref === "senior") {
      if (pet.age_months >= 60) score += 36;
      else if (pet.age_months >= 36) score += 22;
      if (pet.overlooked_boost) score += 10;
    } else if (pref === "vaccine") {
      if (!pet.vaccinated || !pet.dewormed) score += 26;
      if (cats.has("vaccine")) score += 14;
    } else if (pref === "sterilize") {
      if (!pet.sterilized) score += 26;
      if (cats.has("sterilize")) score += 14;
    } else if (pref === "kibble") {
      if (cats.has("kibble")) score += 28;
      if (pet.urgency_score >= 70) score += 10;
    }
    return Math.min(99, score);
  }

  // ---------- Render Hero Stats & Donor Feed ----------
  function updateHeroStats() {
    const activeCount = campaigns.length;
    const highUrgencyCount = campaigns.filter((c) => c.urgency_score >= 75 || c.overlooked_boost).length;
    const totalRaised = campaigns.reduce((sum, c) => sum + c.raised_rm, 0);

    document.getElementById("statActivePets").textContent = activeCount;
    document.getElementById("statHighUrgency").textContent = highUrgencyCount;
    document.getElementById("statTotalRaised").textContent = `RM ${totalRaised}`;
  }

  function renderFeed() {
    const typeVal = filterType.value;
    const urgVal = filterUrgency.value;
    const sortVal = sortBy.value;
    const query = searchInput.value.trim().toLowerCase();

    let list = campaigns.map((pet) => ({
      ...pet,
      match_score: computeDonorMatch(pet, activePref)
    }));

    list = list.filter((pet) => {
      if (typeVal !== "all" && pet.type !== typeVal) return false;
      const tier = getUrgencyTier(pet.urgency_score).key;
      if (urgVal !== "all" && tier !== urgVal) return false;
      if (query) {
        const hay = `${pet.name} ${pet.breed} ${pet.state} ${pet.description} ${pet.micro_goals.map((g) => g.label).join(" ")}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortVal === "match" && activePref !== "all") return (b.match_score || 0) - (a.match_score || 0);
      if (sortVal === "progress") return (b.raised_rm / Math.max(1, b.goal_rm)) - (a.raised_rm / Math.max(1, a.goal_rm));
      if (sortVal === "age") return b.age_months - a.age_months;
      return b.urgency_score - a.urgency_score;
    });

    feedCountLabel.textContent = `Showing ${list.length} of ${campaigns.length} pet campaigns`;

    if (list.length === 0) {
      campaignGrid.innerHTML = `
        <div class="panel-card" style="grid-column:1/-1; text-align:center; padding:2.5rem;">
          <h3>No matching pet campaigns</h3>
          <p class="panel-desc">Try clearing your search or switching the urgency filter.</p>
        </div>`;
      return;
    }

    campaignGrid.innerHTML = list.map((pet) => {
      const tier = getUrgencyTier(pet.urgency_score);
      const pct = Math.min(100, Math.round((pet.raised_rm / Math.max(1, pet.goal_rm)) * 100));
      const goalsHtml = pet.micro_goals.map((mg) => `
        <button
          type="button"
          class="micro-goal-btn ${mg.funded ? "funded" : ""}"
          data-pet-id="${escapeHtml(pet.pet_id)}"
          data-goal-id="${escapeHtml(mg.id)}"
          ${mg.funded ? "disabled" : ""}
        >
          <span class="mg-left">
            <span>${mg.funded ? "✅" : "🐾"}</span>
            <span>${escapeHtml(mg.label)}</span>
          </span>
          <span class="mg-price">${mg.funded ? "Funded" : `RM ${mg.amount_rm}`}</span>
        </button>
      `).join("");

      const firstUnfunded = pet.micro_goals.find((g) => !g.funded);

      return `
        <article class="pet-card">
          <div class="pet-card-top">
            ${getPetSvgAvatar(pet.type, pet.pet_id)}
            <div class="pet-header-info">
              <div class="pet-title-row">
                <h3 class="pet-name">${escapeHtml(pet.name)}</h3>
                <span class="badge ${tier.cls}">⚡ ${pet.urgency_score}/100</span>
              </div>
              <div class="pet-sub">
                ${escapeHtml(pet.type)} · ${escapeHtml(pet.breed)} · ${formatAge(pet.age_months)} · ${escapeHtml(pet.state)}
              </div>
              <div class="badge-row">
                ${pet.overlooked_boost ? `<span class="badge badge-fairness">✨ Fairness Boost</span>` : ""}
                ${pet.match_score ? `<span class="badge badge-match">🎯 ${pet.match_score}% Match</span>` : ""}
              </div>
            </div>
          </div>

          <div class="pet-card-body">
            <p class="pet-story">${escapeHtml(pet.description)}</p>
            <div class="ai-reason">
              <strong>AI Urgency Factors:</strong> ${escapeHtml(pet.urgency_reasons.slice(0, 3).join(" · "))}
            </div>

            <div class="progress-wrap">
              <div class="progress-header">
                <span class="progress-raised">RM ${pet.raised_rm} raised (${pct}%)</span>
                <span class="progress-goal">Goal RM ${pet.goal_rm} · ${pet.supporters} supporters</span>
              </div>
              <div class="progress-track">
                <div class="progress-fill" style="width:${pct}%"></div>
              </div>
            </div>

            <div>
              <div class="micro-goals-title">Itemized Micro-Goals (1-Tap Sponsor)</div>
              <div class="micro-goals-list">${goalsHtml}</div>
            </div>

            <div class="card-footer-actions">
              ${
                firstUnfunded
                  ? `<button type="button" class="btn btn-primary btn-block quick-sponsor-btn" data-pet-id="${escapeHtml(pet.pet_id)}" data-goal-id="${escapeHtml(firstUnfunded.id)}">
                      💛 Sponsor ${escapeHtml(firstUnfunded.label)} (RM ${firstUnfunded.amount_rm})
                    </button>`
                  : `<button type="button" class="btn btn-outline btn-block" disabled>🎉 Fully Funded!</button>`
              }
            </div>
          </div>
        </article>`;
    }).join("");
  }

  // ---------- One-Tap Mock Donation & Impact Card ----------
  function openDonateModal(petId, goalId) {
    const pet = campaigns.find((c) => c.pet_id === petId);
    if (!pet) return;
    const goal = pet.micro_goals.find((g) => g.id === goalId && !g.funded);
    if (!goal) return;

    activeDonationContext = { pet, goal };
    document.getElementById("donateSummaryBox").innerHTML = `
      <div style="font-size:0.8rem; color:var(--text-muted); font-weight:700;">SPONSORING FOR ${escapeHtml(pet.name).toUpperCase()} (${escapeHtml(pet.state)})</div>
      <div style="display:flex; justify-content:space-between; align-items:center; margin-top:0.25rem;">
        <strong style="font-size:1rem;">${escapeHtml(goal.label)}</strong>
        <strong style="font-size:1.15rem; color:var(--accent);">RM ${goal.amount_rm}</strong>
      </div>
    `;
    donateModal.classList.add("open");
  }

  function completeMockDonation() {
    if (!activeDonationContext) return;
    const { pet, goal } = activeDonationContext;
    const donorName = document.getElementById("donorNameInput").value.trim() || "Kind Supporter";

    goal.funded = true;
    pet.raised_rm = Math.min(pet.goal_rm, pet.raised_rm + goal.amount_rm);
    pet.supporters += 1;

    lastImpactRecord = {
      donorName,
      petName: pet.name,
      state: pet.state,
      urgencyScore: pet.urgency_score,
      itemLabel: goal.label,
      amountRm: goal.amount_rm,
      method: selectedPaymentMethod
    };

    donateModal.classList.remove("open");
    updateHeroStats();
    renderFeed();

    document.getElementById("icDonorLine").textContent = `Thank you, ${donorName}!`;
    document.getElementById("icAmount").textContent = `RM ${goal.amount_rm}`;
    document.getElementById("icItem").textContent = goal.label;
    document.getElementById("icPetNote").textContent =
      `Directly sponsored for ${pet.name} (ML Urgency ${pet.urgency_score}/100) in ${pet.state} via ${selectedPaymentMethod}.`;

    impactModal.classList.add("open");
    showToast(`Sponsored RM ${goal.amount_rm} for ${pet.name}!`);
  }

  function downloadImpactCardPng() {
    if (!lastImpactRecord) return;
    const canvas = document.createElement("canvas");
    canvas.width = 800;
    canvas.height = 460;
    const ctx = canvas.getContext("2d");

    const grad = ctx.createLinearGradient(0, 0, 800, 460);
    grad.addColorStop(0, "#0b5252");
    grad.addColorStop(0.65, "#0d6e6e");
    grad.addColorStop(1, "#ea580c");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 800, 460);

    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(210, 42, 380, 38);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("FURFUND · PETFINDER.MY IMPACT CARD", 400, 67);

    ctx.font = "600 24px sans-serif";
    ctx.fillText(`Thank you, ${lastImpactRecord.donorName}!`, 400, 145);

    ctx.font = "800 68px sans-serif";
    ctx.fillText(`RM ${lastImpactRecord.amountRm}`, 400, 230);

    ctx.fillStyle = "#ffedd5";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText(lastImpactRecord.itemLabel, 400, 282);

    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = "500 20px sans-serif";
    ctx.fillText(
      `Sponsored for ${lastImpactRecord.petName} (ML Urgency ${lastImpactRecord.urgencyScore}/100) · ${lastImpactRecord.state}`,
      400,
      345
    );
    ctx.font = "500 16px sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.fillText("Help overlooked shelter pets at FurFund · PetFinder.my", 400, 405);

    const link = document.createElement("a");
    link.download = `furfund-impact-${lastImpactRecord.petName.toLowerCase().replace(/\s+/g, "-")}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    showToast("Impact Card PNG downloaded!");
  }

  // ---------- Shelter Zero-Effort Dashboard Analyzer ----------
  function analyzeShelterProfile(profile) {
    let score = 38;
    const factors = [];
    const desc = (profile.description || "").toLowerCase();

    if (profile.age_months >= 60) {
      score += 22;
      factors.push(`Senior pet (${formatAge(profile.age_months)}) +22`);
    } else if (profile.age_months >= 36) {
      score += 12;
      factors.push(`Adult pet (${formatAge(profile.age_months)}) +12`);
    }

    if (profile.health === 3) {
      score += 24;
      factors.push("Serious injury / special needs +24");
    } else if (profile.health === 2) {
      score += 15;
      factors.push("Minor injury / vet care +15");
    }

    if (!profile.vaccinated) {
      score += 7;
      factors.push("Unvaccinated +7");
    }
    if (!profile.sterilized) {
      score += 6;
      factors.push("Unsterilized +6");
    }
    if (profile.photo_amt <= 1) {
      score += 12;
      factors.push("Fairness boost: <=1 photo +12");
    } else if (profile.photo_amt === 2) {
      score += 6;
      factors.push("Fairness boost: low photos +6");
    }

    const medicalKeywords = ["limp", "injury", "wound", "skin", "infection", "surgery", "vet", "sick", "dental", "eye"];
    if (medicalKeywords.some((kw) => desc.includes(kw))) {
      score += 8;
      factors.push("NLP medical care signal +8");
    }

    score = Math.min(99, Math.max(25, score));

    const goals = [
      { id: "sh-1", label: "Healthy Shelter Treat", amount_rm: 5, category: "kibble", funded: false }
    ];
    if (!profile.dewormed) {
      goals.push({ id: "sh-2", label: "Deworming Treatment", amount_rm: 15, category: "vaccine", funded: false });
    }
    if (!profile.vaccinated) {
      goals.push({ id: "sh-3", label: "Core Vaccination Shot", amount_rm: 25, category: "vaccine", funded: false });
    }
    goals.push({ id: "sh-4", label: "Monthly Nutritious Kibble", amount_rm: 30, category: "kibble", funded: false });
    if (!profile.sterilized) {
      goals.push({ id: "sh-5", label: "Sterilization / Spay-Neuter", amount_rm: 60, category: "sterilize", funded: false });
    }
    if (profile.health >= 2 || medicalKeywords.some((kw) => desc.includes(kw))) {
      goals.push({ id: "sh-6", label: "Vet Medical Care & Meds", amount_rm: 80, category: "medical", funded: false });
    }

    const totalRm = goals.reduce((s, g) => s + g.amount_rm, 0);
    const tier = getUrgencyTier(score);
    const copy =
      `🐾 Meet ${profile.name} (${profile.breed}, ${formatAge(profile.age_months)}) in ${profile.state}!\n` +
      `Our AI Urgency model flagged ${profile.name} at ${score}/100 (${tier.label} Priority) so they don't get overlooked while waiting for adoption.\n\n` +
      `You can sponsor a specific care item starting from just RM 5 (Total care goal: RM ${totalRm}):\n` +
      goals.map((g) => `• RM ${g.amount_rm} — ${g.label}`).join("\n") +
      `\n\n100% transparent micro-sponsorship via FurFund × PetFinder.my.`;

    return { score, tier, factors, goals, totalRm, copy };
  }

  function runShelterAnalyzerFromForm() {
    const profile = {
      name: document.getElementById("sfName").value.trim() || "Shelter Pet",
      type: document.getElementById("sfType").value,
      age_months: Number(document.getElementById("sfAge").value) || 24,
      breed: document.getElementById("sfBreed").value.trim() || "Mixed Breed",
      state: document.getElementById("sfState").value,
      health: Number(document.getElementById("sfHealth").value) || 1,
      photo_amt: Number(document.getElementById("sfPhotoAmt").value) || 1,
      fee: Number(document.getElementById("sfFee").value) || 0,
      vaccinated: document.getElementById("sfVaccinated").checked,
      dewormed: document.getElementById("sfDewormed").checked,
      sterilized: document.getElementById("sfSterilized").checked,
      description: document.getElementById("sfDescription").value.trim()
    };

    const res = analyzeShelterProfile(profile);
    lastShelterAnalysis = { profile, res };

    document.getElementById("shScoreNum").textContent = res.score;
    const circle = document.getElementById("shScoreCircle");
    circle.style.borderColor = res.score >= 80 ? "#dc2626" : res.score >= 60 ? "#d97706" : "#0d9488";
    document.getElementById("shUrgencyTier").textContent = `${res.tier.label} Priority (${res.score}/100)`;
    document.getElementById("shFairnessNote").textContent =
      profile.photo_amt <= 2 || profile.age_months >= 48
        ? "Fairness guardrail active: Overlooked / senior / low-photo pet boosted in Donor Feed."
        : "Standard priority: Listed in Donor Feed with itemized micro-goals.";

    document.getElementById("shFactors").innerHTML = res.factors
      .map((f) => `<li class="factor-chip">${escapeHtml(f)}</li>`)
      .join("");

    document.getElementById("shMicroGoals").innerHTML = res.goals
      .map(
        (g) => `
        <div class="micro-goal-btn" style="cursor:default;">
          <span class="mg-left"><span>🐾</span><span>${escapeHtml(g.label)}</span></span>
          <span class="mg-price">RM ${g.amount_rm}</span>
        </div>`
      )
      .join("");

    document.getElementById("shGeneratedCopy").textContent = res.copy;
  }

  function publishShelterCampaign() {
    if (!lastShelterAnalysis) runShelterAnalyzerFromForm();
    const { profile, res } = lastShelterAnalysis;
    const newPet = normalizeCampaign({
      pet_id: `PF-MY-${Math.floor(7000 + Math.random() * 2900)}`,
      ...profile,
      urgency_score: res.score,
      urgency_reasons: res.factors,
      micro_goals: res.goals,
      raised_rm: 0,
      supporters: 0
    }, campaigns.length);

    campaigns.unshift(newPet);
    populateSelectors();
    updateHeroStats();
    renderFeed();
    switchTab("feed");
    showToast(`Published ${newPet.name}'s campaign to the live Donor Feed!`);
  }

  // ---------- Widget Preview & Embed Snippets ----------
  function populateSelectors() {
    const presetSel = document.getElementById("shelterPresetSelect");
    const widgetSel = document.getElementById("widgetPetSelect");

    presetSel.innerHTML = `<option value="">-- Choose a PetFinder.my profile to inspect --</option>` +
      campaigns.map((c) => `<option value="${escapeHtml(c.pet_id)}">${escapeHtml(c.name)} (${escapeHtml(c.type)}, ${escapeHtml(c.state)} — Urgency ${c.urgency_score})</option>`).join("");

    widgetSel.innerHTML = campaigns
      .map((c) => `<option value="${escapeHtml(c.pet_id)}">${escapeHtml(c.name)} — ${escapeHtml(c.pet_id)} (Urgency ${c.urgency_score})</option>`)
      .join("");
  }

  function updateWidgetPreview() {
    const petId = document.getElementById("widgetPetSelect").value || (campaigns[0] && campaigns[0].pet_id) || "PF-MY-1042";
    const theme = document.getElementById("widgetThemeSelect").value || "light";
    const src = `widget.html?pet=${encodeURIComponent(petId)}&theme=${encodeURIComponent(theme)}`;
    document.getElementById("widgetPreviewIframe").src = src;

    const hostedUrl = `https://furfund.petfinder.my/${src}`;
    document.getElementById("iframeSnippet").textContent =
`<iframe
  src="${hostedUrl}"
  title="FurFund Micro-Sponsorship Widget"
  width="100%"
  height="430"
  style="max-width:390px;border:0;border-radius:16px;box-shadow:0 8px 24px rgba(0,0,0,0.08);"
  loading="lazy"
></iframe>`;

    document.getElementById("scriptSnippet").textContent =
`<div data-furfund-pet="${petId}" data-theme="${theme}"></div>
<script async src="https://furfund.petfinder.my/embed.js"></script>`;
  }

  // ---------- Tab Navigation ----------
  function switchTab(tabName) {
    document.querySelectorAll(".nav-tab").forEach((btn) => {
      const isTarget = btn.dataset.tab === tabName;
      btn.classList.toggle("active", isTarget);
      btn.setAttribute("aria-selected", String(isTarget));
    });
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `tab-${tabName}`);
    });
  }

  // ---------- Event Listeners ----------
  document.querySelectorAll(".nav-tab").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  document.getElementById("brandHomeLink").addEventListener("click", (e) => {
    e.preventDefault();
    switchTab("feed");
  });

  [filterType, filterUrgency, sortBy].forEach((el) => el.addEventListener("change", renderFeed));
  searchInput.addEventListener("input", renderFeed);

  document.getElementById("donorPrefPills").addEventListener("click", (e) => {
    const pill = e.target.closest(".pref-pill");
    if (!pill) return;
    activePref = pill.dataset.pref;
    document.querySelectorAll(".pref-pill").forEach((p) => p.classList.toggle("active", p === pill));
    if (activePref !== "all") sortBy.value = "match";
    renderFeed();
  });

  campaignGrid.addEventListener("click", (e) => {
    const btn = e.target.closest(".micro-goal-btn, .quick-sponsor-btn");
    if (!btn || btn.disabled) return;
    openDonateModal(btn.dataset.petId, btn.dataset.goalId);
  });

  document.getElementById("paymentMethods").addEventListener("click", (e) => {
    const btn = e.target.closest(".pay-btn");
    if (!btn) return;
    selectedPaymentMethod = btn.dataset.method;
    document.querySelectorAll(".pay-btn").forEach((b) => b.classList.toggle("active", b === btn));
  });

  document.getElementById("confirmDonateBtn").addEventListener("click", completeMockDonation);
  document.getElementById("closeDonateModal").addEventListener("click", () => donateModal.classList.remove("open"));
  document.getElementById("closeImpactModal").addEventListener("click", () => impactModal.classList.remove("open"));

  [donateModal, impactModal].forEach((m) => {
    m.addEventListener("click", (e) => {
      if (e.target === m) m.classList.remove("open");
    });
  });

  document.getElementById("downloadImpactBtn").addEventListener("click", downloadImpactCardPng);
  document.getElementById("copyImpactLinkBtn").addEventListener("click", () => {
    if (!lastImpactRecord) return;
    const text = `🐾 I just sponsored ${lastImpactRecord.itemLabel} (RM ${lastImpactRecord.amountRm}) for ${lastImpactRecord.petName} on FurFund × PetFinder.my! Help overlooked shelter pets in Malaysia starting from RM 5.`;
    navigator.clipboard?.writeText(text).then(
      () => showToast("Share text copied to clipboard!"),
      () => showToast("Copy ready: " + text.slice(0, 40) + "...")
    );
  });

  // Shelter Dashboard events
  document.getElementById("shelterPresetSelect").addEventListener("change", (e) => {
    const pet = campaigns.find((c) => c.pet_id === e.target.value);
    if (!pet) return;
    document.getElementById("sfName").value = pet.name;
    document.getElementById("sfType").value = pet.type;
    document.getElementById("sfAge").value = pet.age_months;
    document.getElementById("sfBreed").value = pet.breed;
    document.getElementById("sfState").value = pet.state;
    document.getElementById("sfHealth").value = String(pet.health);
    document.getElementById("sfPhotoAmt").value = pet.photo_amt;
    document.getElementById("sfFee").value = pet.fee;
    document.getElementById("sfVaccinated").checked = pet.vaccinated;
    document.getElementById("sfDewormed").checked = pet.dewormed;
    document.getElementById("sfSterilized").checked = pet.sterilized;
    document.getElementById("sfDescription").value = pet.description;
    runShelterAnalyzerFromForm();
  });

  document.getElementById("shelterForm").addEventListener("submit", (e) => {
    e.preventDefault();
    runShelterAnalyzerFromForm();
    showToast("AI Urgency & Micro-Goals updated!");
  });

  document.getElementById("publishToFeedBtn").addEventListener("click", publishShelterCampaign);

  document.getElementById("copyShelterCopyBtn").addEventListener("click", () => {
    const text = document.getElementById("shGeneratedCopy").textContent;
    navigator.clipboard?.writeText(text).then(
      () => showToast("Campaign copy copied!"),
      () => showToast("Copied campaign copy!")
    );
  });

  // Widget Preview events
  document.getElementById("widgetPetSelect").addEventListener("change", updateWidgetPreview);
  document.getElementById("widgetThemeSelect").addEventListener("change", updateWidgetPreview);

  document.getElementById("copyIframeBtn").addEventListener("click", () => {
    navigator.clipboard?.writeText(document.getElementById("iframeSnippet").textContent).then(
      () => showToast("Iframe embed snippet copied!"),
      () => showToast("Iframe snippet ready!")
    );
  });

  document.getElementById("copyScriptBtn").addEventListener("click", () => {
    navigator.clipboard?.writeText(document.getElementById("scriptSnippet").textContent).then(
      () => showToast("Script embed snippet copied!"),
      () => showToast("Script snippet ready!")
    );
  });

  // Boot
  loadCampaignData();
})();
