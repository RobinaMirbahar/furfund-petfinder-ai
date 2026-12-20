"""
FurFund AI — Lightweight ML Pipeline for PetFinder.my ("AI Fur Good")
=====================================================================
Generates a realistic synthetic PetFinder.my-schema dataset, trains a
scikit-learn + TF-IDF pipeline for:
  1. Adoption-Delay / Overlooked-Pet Urgency Score (0-100) with ROC-AUC, F1, QWK
  2. NLP + Metadata Care-Need Micro-Goal Extractor (MYR itemized micro-donations)
  3. Content-Based Donor-to-Pet Recommender (Cosine Similarity)
And exports a lightweight, zero-GPU JSON payload (`ml/pet_campaigns.json`)
for direct consumption by the FurFund web application.
"""

from __future__ import annotations

import glob
import json
import math
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    cohen_kappa_score,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

# ---------------------------------------------------------------------------
# Constants & Malaysian PetFinder.my Domain Vocabulary
# ---------------------------------------------------------------------------

DOG_NAMES = [
    "Kopi", "Milo", "Brownie", "Rocky", "Lucky", "Bobo", "Shadow", "Daisy",
    "Coco", "Buddy", "Bella", "Max", "Raja", "Boyboy", "Spot", "Pepper",
    "Cinnamon", "Bruno", "Nala", "Toby", "Biscuit", "Choco", "Rex", "Kaya",
]

CAT_NAMES = [
    "Oyen", "Mochi", "Luna", "Simba", "Oreo", "Snowy", "Tiger", "Ginger",
    "Teh Tarik", "Kitty", "Mimi", "Comot", "Pandan", "Whiskers", "Smokey",
    "Cleo", "Neko", "Tofu", "Boba", "Pudding", "Mittens", "Olive", "Cici",
]

DOG_BREEDS = [
    "Mixed Breed (Kampung)", "Mixed Breed (Kampung)", "Mixed Breed (Kampung)",
    "Terrier Mix", "Spitz Mix", "Poodle", "Shih Tzu", "Beagle",
    "Golden Retriever", "Husky",
]

CAT_BREEDS = [
    "Domestic Short Hair", "Domestic Short Hair", "Domestic Short Hair",
    "Domestic Medium Hair", "Domestic Long Hair", "Tabby", "Calico",
    "Ginger Tabby", "Tuxedo", "Siamese", "Persian",
]

COLORS = ["Black", "Brown", "Golden", "Yellow", "Cream", "Gray", "White"]

STATES_SHELTERS = [
    ("Selangor", "PAWS Animal Welfare Selangor"),
    ("Kuala Lumpur", "KL Street Paws Rescue"),
    ("Penang", "SPCA Penang Shelter"),
    ("Johor", "Johor Fur & Whiskers Aid"),
    ("Perak", "Perak Stray Care Network"),
    ("Sabah", "Sabah Paws Sanctuary"),
    ("Sarawak", "Kuching Animal Haven"),
    ("Negeri Sembilan", "Seremban Rescue Collective"),
    ("Melaka", "Melaka Whiskers & Woofs"),
    ("Pahang", "Kuantan Street Rescue"),
]

PERSONALITY_SNIPPETS = [
    "Gentle and affectionate once comfortable, loves quiet afternoon naps.",
    "Playful, curious, and great with other shelter buddies.",
    "Shy at first due to street life, but warms up quickly with treats.",
    "Loyal, calm, and house-trained; patiently waiting for a forever home.",
    "Energetic and friendly, enjoys belly rubs and human company.",
    "Sweet-natured soul rescued from a monsoon drain, very resilient.",
]

MEDICAL_SNIPPETS = {
    1: [
        "Currently healthy and active with a good appetite.",
        "Cleared by our volunteer vet and eating well daily.",
    ],
    2: [
        "Recovering from a minor skin infection and needs medicated bath plus vet follow-up.",
        "Has a minor paw injury from the street; requires wound dressing and antibiotics.",
        "Dealing with mild ear mites and tick fever recovery; needs vet checkup.",
    ],
    3: [
        "Rescued after a road accident with a leg fracture; requires urgent vet surgery and rehab.",
        "Suffering from severe mange and malnutrition; needs intensive medical care and supplements.",
        "Diagnosed with respiratory infection and dental trauma; needs immediate veterinary treatment.",
    ],
}


# ---------------------------------------------------------------------------
# 1. Synthetic PetFinder.my-Schema Dataset Generator
# ---------------------------------------------------------------------------

def generate_synthetic_petfinder_dataset(
    n_samples: int = 600, seed: int = 42
) -> pd.DataFrame:
    """Generate a realistic synthetic dataset matching the PetFinder.my schema."""
    rng = np.random.default_rng(seed)
    rows: list[dict[str, Any]] = []

    for idx in range(1, n_samples + 1):
        pet_type = int(rng.choice([1, 2], p=[0.52, 0.48]))  # 1=Dog, 2=Cat
        species_label = "Dog" if pet_type == 1 else "Cat"
        name = str(rng.choice(DOG_NAMES if pet_type == 1 else CAT_NAMES))
        breed1 = str(rng.choice(DOG_BREEDS if pet_type == 1 else CAT_BREEDS))

        # Skewed age distribution (months): young, adult, senior
        age_bucket = rng.choice(["baby", "young", "adult", "senior"], p=[0.25, 0.30, 0.27, 0.18])
        if age_bucket == "baby":
            age = int(rng.integers(1, 6))
        elif age_bucket == "young":
            age = int(rng.integers(6, 24))
        elif age_bucket == "adult":
            age = int(rng.integers(24, 72))
        else:
            age = int(rng.integers(72, 145))

        gender = int(rng.choice([1, 2, 3], p=[0.46, 0.46, 0.08]))
        color1 = str(rng.choice(COLORS, p=[0.24, 0.22, 0.12, 0.10, 0.09, 0.11, 0.12]))
        maturity_size = int(
            rng.choice([1, 2, 3, 4], p=[0.25, 0.48, 0.22, 0.05] if pet_type == 1 else [0.45, 0.48, 0.07, 0.0])
        )
        fur_length = int(rng.choice([1, 2, 3], p=[0.62, 0.28, 0.10]))

        vaccinated = int(rng.choice([1, 2, 3], p=[0.45, 0.42, 0.13]))
        dewormed = int(rng.choice([1, 2, 3], p=[0.50, 0.38, 0.12]))
        sterilized = int(
            rng.choice([1, 2, 3], p=[0.12, 0.78, 0.10] if age < 6 else [0.42, 0.46, 0.12])
        )
        health = int(rng.choice([1, 2, 3], p=[0.70, 0.22, 0.08]))
        quantity = int(rng.choice([1, 2, 3], p=[0.84, 0.12, 0.04]))
        fee = int(rng.choice([0, 50, 100, 150, 200], p=[0.60, 0.15, 0.12, 0.08, 0.05]))
        photo_amt = int(rng.choice([0, 1, 2, 3, 4, 5, 6, 8], p=[0.07, 0.18, 0.22, 0.20, 0.14, 0.09, 0.06, 0.04]))

        state_idx = int(rng.integers(0, len(STATES_SHELTERS)))
        state, shelter_name = STATES_SHELTERS[state_idx]

        # Build realistic rescue description with NLP signal
        desc_parts = [
            f"{name} is a {age}-month-old {color1.lower()} {breed1} {species_label.lower()} cared for by {shelter_name} in {state}.",
            str(rng.choice(PERSONALITY_SNIPPETS)),
            str(rng.choice(MEDICAL_SNIPPETS[health])),
        ]
        if vaccinated != 1:
            desc_parts.append("Still needs core vaccination shots before adoption.")
        if dewormed != 1:
            desc_parts.append("Requires deworming and flea/tick prevention.")
        if sterilized != 1 and age >= 6:
            desc_parts.append("Needs spay/neuter sterilization support to prevent stray overpopulation.")
        if age >= 72:
            desc_parts.append("As a senior rescue, this sweet soul is often overlooked by adopters.")
        if quantity > 1:
            desc_parts.append(f"Bonded group of {quantity} rescues needing daily kibble and shelter care.")
        description = " ".join(desc_parts)

        # Latent adoption-delay risk score (realistic PetFinder.my dynamics)
        latent_risk = 0.0
        latent_risk += 1.35 if age >= 72 else (0.55 if age >= 24 else (-0.75 if age < 6 else 0.0))
        latent_risk += 0.65 if color1 in ("Black", "Brown") else -0.15
        latent_risk += 0.70 if "Mixed" in breed1 or "Domestic Short Hair" in breed1 else -0.55
        latent_risk += 1.15 if health == 3 else (0.55 if health == 2 else -0.20)
        latent_risk += 0.75 if photo_amt <= 1 else (-0.45 if photo_amt >= 4 else 0.0)
        latent_risk += 0.35 if vaccinated != 1 else -0.15
        latent_risk += 0.30 if sterilized != 1 and age >= 6 else -0.10
        latent_risk += 0.35 if maturity_size >= 3 else 0.0
        latent_risk += 0.25 if fee >= 150 else 0.0
        latent_risk += float(rng.normal(0.0, 0.75))

        # Map latent risk to PetFinder.my AdoptionSpeed (0=same day .. 4=>100 days / overlooked)
        if latent_risk < -1.1:
            adoption_speed = 0
        elif latent_risk < -0.25:
            adoption_speed = 1
        elif latent_risk < 0.65:
            adoption_speed = 2
        elif latent_risk < 1.55:
            adoption_speed = 3
        else:
            adoption_speed = 4

        rows.append(
            {
                "PetID": f"PF-{idx:04d}",
                "Type": pet_type,
                "Species": species_label,
                "Name": name,
                "Age": age,
                "Breed1": breed1,
                "Gender": gender,
                "Color1": color1,
                "MaturitySize": maturity_size,
                "FurLength": fur_length,
                "Vaccinated": vaccinated,
                "Dewormed": dewormed,
                "Sterilized": sterilized,
                "Health": health,
                "Quantity": quantity,
                "Fee": fee,
                "State": state,
                "ShelterName": shelter_name,
                "Description": description,
                "PhotoAmt": photo_amt,
                "AdoptionSpeed": adoption_speed,
            }
        )

    return pd.DataFrame(rows)


def load_petfinder_dataset(
    kaggle_input_dir: str = "/kaggle/input",
    n_samples: int = 600,
    max_kaggle_rows: int = 5000,
    seed: int = 42,
) -> tuple[pd.DataFrame, str]:
    """Auto-detect official PetFinder.my CSVs under `/kaggle/input/` or fall back to synthetic data."""
    input_root = Path(kaggle_input_dir)
    if input_root.exists():
        matches = sorted(glob.glob(str(input_root / "**" / "train.csv"), recursive=True))
        if matches:
            train_path = Path(matches[0])
            df = pd.read_csv(train_path)
            if len(df) > max_kaggle_rows:
                df = df.sample(n=max_kaggle_rows, random_state=seed).reset_index(drop=True)

            # Optional PetFinder.my label lookup tables (breed_labels.csv, color_labels.csv, state_labels.csv)
            dataset_root = train_path.parent.parent if train_path.parent.name.lower() == "train" else train_path.parent
            for csv_name, col_name, id_col, name_col in [
                ("breed_labels.csv", "Breed1", "BreedID", "BreedName"),
                ("color_labels.csv", "Color1", "ColorID", "ColorName"),
                ("state_labels.csv", "State", "StateID", "StateName"),
            ]:
                label_matches = glob.glob(str(dataset_root / "**" / csv_name), recursive=True)
                if label_matches and col_name in df.columns:
                    lbl = pd.read_csv(label_matches[0])
                    if id_col in lbl.columns and name_col in lbl.columns:
                        mapping = dict(zip(lbl[id_col], lbl[name_col]))
                        df[col_name] = df[col_name].map(mapping).fillna(df[col_name].astype(str))

            # Normalize required columns
            df["PetID"] = df.get("PetID", pd.Series([f"PF-{i:04d}" for i in range(1, len(df) + 1)])).astype(str)
            df["Type"] = pd.to_numeric(df.get("Type", 1), errors="coerce").fillna(1).astype(int)
            df["Species"] = df["Type"].map({1: "Dog", 2: "Cat"}).fillna("Dog")
            df["Name"] = df.get("Name", "Rescue Friend").fillna("Rescue Friend").replace("", "Rescue Friend").astype(str)
            df["Breed1"] = df.get("Breed1", "Mixed Breed").fillna("Mixed Breed").astype(str)
            df["Color1"] = df.get("Color1", "Brown").fillna("Brown").astype(str)
            df["State"] = df.get("State", "Selangor").fillna("Selangor").astype(str)
            df["ShelterName"] = df.get("RescuerID", "PetFinder.my Partner Rescue").fillna("PetFinder.my Partner Rescue").astype(str).apply(
                lambda r: f"Rescue #{r[:8]}" if not r.startswith("PetFinder") else r
            )
            df["Description"] = df.get("Description", "").fillna("Rescued pet awaiting care and adoption.").astype(str)
            for num_col, default_val in [
                ("Age", 12), ("Gender", 1), ("MaturitySize", 2), ("FurLength", 1),
                ("Vaccinated", 3), ("Dewormed", 3), ("Sterilized", 3), ("Health", 1),
                ("Quantity", 1), ("Fee", 0), ("PhotoAmt", 1), ("AdoptionSpeed", 2),
            ]:
                df[num_col] = pd.to_numeric(df.get(num_col, default_val), errors="coerce").fillna(default_val).astype(int)

            return df, f"kaggle_input:{train_path}"

    return generate_synthetic_petfinder_dataset(n_samples=n_samples, seed=seed), "synthetic_petfinder_schema"


# ---------------------------------------------------------------------------
# 2. Feature Engineering
# ---------------------------------------------------------------------------

def add_engineered_features(df: pd.DataFrame) -> pd.DataFrame:
    """Create domain-specific tabular & text-derived features."""
    out = df.copy()
    out["is_senior"] = (out["Age"] >= 72).astype(int)
    out["is_baby"] = (out["Age"] < 6).astype(int)
    out["is_black_or_brown"] = out["Color1"].isin(["Black", "Brown"]).astype(int)
    out["is_mixed_or_local"] = out["Breed1"].str.contains("Mixed|Domestic Short", case=False, regex=True).astype(int)
    out["unmet_care_count"] = (
        (out["Vaccinated"] != 1).astype(int)
        + (out["Dewormed"] != 1).astype(int)
        + ((out["Sterilized"] != 1) & (out["Age"] >= 6)).astype(int)
        + (out["Health"] > 1).astype(int)
    )
    out["desc_word_count"] = out["Description"].str.split().str.len()
    out["has_medical_keyword"] = (
        out["Description"]
        .str.contains(r"surgery|fracture|infection|mange|injury|vet|antibiotics|trauma", case=False, regex=True)
        .astype(int)
    )
    return out


# ---------------------------------------------------------------------------
# 3. NLP + Metadata Care-Need Micro-Goal Extractor
# ---------------------------------------------------------------------------

def extract_care_micro_goals(row: pd.Series, rng: np.random.Generator) -> dict[str, Any]:
    """Extract transparent, itemized MYR micro-donation goals from metadata + NLP."""
    desc = str(row["Description"]).lower()
    goals: list[dict[str, Any]] = []

    if int(row["Vaccinated"]) != 1 or re.search(r"vaccin|shot", desc):
        goals.append(
            {
                "id": "vaccination",
                "label": "Core Vaccination",
                "amount_myr": 25,
                "reason": "Metadata indicates unvaccinated / unsure" if int(row["Vaccinated"]) != 1 else "Mentioned in shelter notes",
            }
        )

    if int(row["Dewormed"]) != 1 or re.search(r"deworm|flea|tick|parasite", desc):
        goals.append(
            {
                "id": "deworming",
                "label": "Deworming & Flea Care",
                "amount_myr": 15,
                "reason": "Metadata indicates deworming needed" if int(row["Dewormed"]) != 1 else "Mentioned in shelter notes",
            }
        )

    if (int(row["Sterilized"]) != 1 and int(row["Age"]) >= 6) or re.search(r"spay|neuter|steriliz", desc):
        goals.append(
            {
                "id": "sterilization",
                "label": "Spay / Neuter Support",
                "amount_myr": 60,
                "reason": "Adult/young pet awaiting sterilization",
            }
        )

    health_code = int(row["Health"])
    if health_code == 3 or re.search(r"surgery|fracture|severe|trauma|intensive", desc):
        goals.append(
            {
                "id": "medical_urgent",
                "label": "Urgent Vet Surgery & Rehab",
                "amount_myr": 180,
                "reason": "Serious injury / intensive medical care detected",
            }
        )
    elif health_code == 2 or re.search(r"skin infection|paw injury|ear mites|antibiotics|vet follow-up", desc):
        goals.append(
            {
                "id": "medical_minor",
                "label": "Vet Checkup & Medication",
                "amount_myr": 80,
                "reason": "Minor injury / medical treatment detected",
            }
        )

    kibble_amt = 30 * int(row["Quantity"])
    goals.append(
        {
            "id": "kibble",
            "label": f"Monthly Kibble & Shelter Care ({int(row['Quantity'])} pet{'s' if int(row['Quantity']) > 1 else ''})",
            "amount_myr": kibble_amt,
            "reason": "Baseline monthly nutrition & shelter upkeep",
        }
    )

    total_goal = sum(g["amount_myr"] for g in goals)

    # Simulate realistic partial funding progress so the UI feels live
    progress_ratio = float(rng.uniform(0.08, 0.78))
    raised = int(round((total_goal * progress_ratio) / 5.0) * 5)
    raised = min(raised, max(0, total_goal - 5))

    # Mark earlier micro-goals as funded if raised covers them cumulatively
    remaining = raised
    for g in goals:
        if remaining >= g["amount_myr"]:
            g["funded"] = True
            remaining -= g["amount_myr"]
        else:
            g["funded"] = False

    return {
        "micro_goals": goals,
        "total_goal_myr": total_goal,
        "raised_myr": raised,
        "funding_pct": round((raised / total_goal) * 100, 1) if total_goal > 0 else 0.0,
    }


def build_donor_tags(row: pd.Series, urgency_score: float) -> list[str]:
    """Generate donor affinity tags for instant zero-backend filtering."""
    tags: list[str] = []
    tags.append("Dog Lover" if int(row["Type"]) == 1 else "Cat Lover")
    if urgency_score >= 70:
        tags.append("Urgent Overlooked")
    if int(row["Age"]) >= 72:
        tags.append("Senior Hero")
    if int(row["Health"]) >= 2:
        tags.append("Medical Rescue")
    if row["Color1"] in ("Black", "Brown"):
        tags.append("Black & Brown Champions")
    tags.append(f"{row['State']} Local")
    return tags


# ---------------------------------------------------------------------------
# 4. Train, Evaluate, Audit Fairness, and Export
# ---------------------------------------------------------------------------

def run_pipeline(
    output_path: Path,
    n_samples: int = 600,
    seed: int = 42,
    kaggle_input_dir: str = "/kaggle/input",
) -> dict[str, Any]:
    """Run the full FurFund ML pipeline and export `ml/pet_campaigns.json`."""
    df_raw, data_source = load_petfinder_dataset(
        kaggle_input_dir=kaggle_input_dir, n_samples=n_samples, seed=seed
    )
    df = add_engineered_features(df_raw)

    # Targets
    y_overlooked = (df["AdoptionSpeed"] >= 3).astype(int)
    y_speed = df["AdoptionSpeed"].astype(int)

    numeric_cols = [
        "Age", "MaturitySize", "FurLength", "Vaccinated", "Dewormed",
        "Sterilized", "Health", "Quantity", "Fee", "PhotoAmt",
        "is_senior", "is_baby", "is_black_or_brown", "is_mixed_or_local",
        "unmet_care_count", "desc_word_count", "has_medical_keyword",
    ]
    cat_cols = ["Type", "Breed1", "Gender", "Color1", "State"]
    text_col = "Description"

    preprocessor = ColumnTransformer(
        transformers=[
            ("num", StandardScaler(), numeric_cols),
            ("cat", OneHotEncoder(handle_unknown="ignore"), cat_cols),
            ("txt", TfidfVectorizer(max_features=120, ngram_range=(1, 2), stop_words="english"), text_col),
        ]
    )

    X_train, X_test, y_train, y_test, speed_train, speed_test = train_test_split(
        df, y_overlooked, y_speed, test_size=0.22, random_state=seed, stratify=y_overlooked
    )

    # Model A: Logistic Regression (fast, calibrated, interpretable)
    lr_pipe = Pipeline(
        steps=[
            ("prep", preprocessor),
            ("clf", LogisticRegression(max_iter=1000, C=0.8, random_state=seed)),
        ]
    )
    lr_pipe.fit(X_train, y_train)
    lr_probs = lr_pipe.predict_proba(X_test)[:, 1]
    lr_auc = roc_auc_score(y_test, lr_probs)

    # Model B: Gradient Boosting (captures non-linear interactions)
    gb_pipe = Pipeline(
        steps=[
            ("prep", preprocessor),
            ("clf", GradientBoostingClassifier(n_estimators=120, max_depth=3, learning_rate=0.07, random_state=seed)),
        ]
    )
    gb_pipe.fit(X_train, y_train)
    gb_probs = gb_pipe.predict_proba(X_test)[:, 1]
    gb_auc = roc_auc_score(y_test, gb_probs)

    # Select best binary urgency model
    if gb_auc >= lr_auc:
        best_model_name = "GradientBoostingClassifier + TF-IDF"
        best_pipe = gb_pipe
        test_probs = gb_probs
    else:
        best_model_name = "LogisticRegression + TF-IDF"
        best_pipe = lr_pipe
        test_probs = lr_probs

    test_preds = (test_probs >= 0.5).astype(int)

    # 5-Fold Stratified CV ROC-AUC
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=seed)
    cv_auc_scores = cross_val_score(best_pipe, df, y_overlooked, cv=cv, scoring="roc_auc")

    # Multi-class AdoptionSpeed model for Quadratic Weighted Kappa (QWK)
    speed_pipe = Pipeline(
        steps=[
            ("prep", preprocessor),
            ("clf", LogisticRegression(max_iter=1000, C=0.8, random_state=seed)),
        ]
    )
    speed_pipe.fit(X_train, speed_train)
    speed_preds = speed_pipe.predict(X_test)
    qwk = float(cohen_kappa_score(speed_test, speed_preds, weights="quadratic"))

    metrics = {
        "best_model": best_model_name,
        "roc_auc": round(float(roc_auc_score(y_test, test_probs)), 4),
        "cv5_roc_auc_mean": round(float(cv_auc_scores.mean()), 4),
        "cv5_roc_auc_std": round(float(cv_auc_scores.std()), 4),
        "f1_score": round(float(f1_score(y_test, test_preds)), 4),
        "precision": round(float(precision_score(y_test, test_preds)), 4),
        "recall": round(float(recall_score(y_test, test_preds)), 4),
        "accuracy": round(float(accuracy_score(y_test, test_preds)), 4),
        "qwk_adoption_speed": round(qwk, 4),
        "model_comparison": {
            "logistic_regression_auc": round(float(lr_auc), 4),
            "gradient_boosting_auc": round(float(gb_auc), 4),
        },
    }

    # Refit best model on full dataset for production campaign scoring
    best_pipe.fit(df, y_overlooked)
    all_probs = best_pipe.predict_proba(df)[:, 1]
    df["urgency_score"] = np.round(all_probs * 100.0, 1)

    def _tier(score: float) -> str:
        if score >= 75:
            return "Critical"
        if score >= 50:
            return "High"
        if score >= 25:
            return "Moderate"
        return "Low"

    df["urgency_tier"] = df["urgency_score"].apply(_tier)

    # Fairness / Subgroup Audit (ensures overlooked groups are surfaced, not suppressed)
    fairness_audit = {
        "dog_avg_urgency": round(float(df.loc[df["Type"] == 1, "urgency_score"].mean()), 1),
        "cat_avg_urgency": round(float(df.loc[df["Type"] == 2, "urgency_score"].mean()), 1),
        "senior_avg_urgency": round(float(df.loc[df["Age"] >= 72, "urgency_score"].mean()), 1),
        "non_senior_avg_urgency": round(float(df.loc[df["Age"] < 72, "urgency_score"].mean()), 1),
        "black_brown_coat_avg_urgency": round(
            float(df.loc[df["Color1"].isin(["Black", "Brown"]), "urgency_score"].mean()), 1
        ),
        "other_coat_avg_urgency": round(
            float(df.loc[~df["Color1"].isin(["Black", "Brown"]), "urgency_score"].mean()), 1
        ),
    }

    # Extract top feature importances from LogisticRegression coefficients for transparency
    lr_full = Pipeline(
        steps=[
            ("prep", preprocessor),
            ("clf", LogisticRegression(max_iter=1000, C=0.8, random_state=seed)),
        ]
    )
    lr_full.fit(df, y_overlooked)
    feature_names = lr_full.named_steps["prep"].get_feature_names_out()
    coefs = lr_full.named_steps["clf"].coef_[0]
    top_idx = np.argsort(np.abs(coefs))[::-1][:10]
    top_drivers = [
        {
            "feature": str(feature_names[i]).replace("num__", "").replace("cat__", "").replace("txt__", "text:"),
            "weight": round(float(coefs[i]), 3),
            "direction": "increases_delay_risk" if coefs[i] > 0 else "faster_adoption",
        }
        for i in top_idx
    ]

    # Select 60 diverse campaigns for the web app (balanced across urgency tiers & species)
    df_sorted = df.sort_values(by=["urgency_score", "Health", "Age"], ascending=[False, False, False])
    top_critical = df_sorted[df_sorted["urgency_tier"] == "Critical"].head(22)
    top_high = df_sorted[df_sorted["urgency_tier"] == "High"].head(18)
    top_mod = df_sorted[df_sorted["urgency_tier"] == "Moderate"].head(12)
    top_low = df_sorted[df_sorted["urgency_tier"] == "Low"].head(8)
    selected_df = pd.concat([top_critical, top_high, top_mod, top_low]).drop_duplicates(subset=["PetID"]).reset_index(drop=True)

    # Content-Based Donor-to-Pet Recommender (Cosine Similarity on TF-IDF + Tabular)
    rec_matrix = best_pipe.named_steps["prep"].transform(selected_df)
    sim_matrix = cosine_similarity(rec_matrix)

    rng_goals = np.random.default_rng(seed + 99)
    campaigns: list[dict[str, Any]] = []

    for i, row in selected_df.iterrows():
        care_info = extract_care_micro_goals(row, rng_goals)
        sims = sim_matrix[i]
        similar_indices = [int(j) for j in np.argsort(sims)[::-1] if j != i][:3]
        similar_pet_ids = [str(selected_df.iloc[j]["PetID"]) for j in similar_indices]

        campaigns.append(
            {
                "pet_id": str(row["PetID"]),
                "name": str(row["Name"]),
                "species": str(row["Species"]),
                "type_code": int(row["Type"]),
                "age_months": int(row["Age"]),
                "breed": str(row["Breed1"]),
                "gender": "Male" if int(row["Gender"]) == 1 else ("Female" if int(row["Gender"]) == 2 else "Mixed Group"),
                "color": str(row["Color1"]),
                "health_status": {1: "Healthy", 2: "Minor Injury", 3: "Serious Injury"}[int(row["Health"])],
                "vaccinated": int(row["Vaccinated"]) == 1,
                "dewormed": int(row["Dewormed"]) == 1,
                "sterilized": int(row["Sterilized"]) == 1,
                "quantity": int(row["Quantity"]),
                "fee_myr": int(row["Fee"]),
                "photo_amt": int(row["PhotoAmt"]),
                "state": str(row["State"]),
                "shelter_name": str(row["ShelterName"]),
                "description": str(row["Description"]),
                "urgency_score": float(row["urgency_score"]),
                "urgency_tier": str(row["urgency_tier"]),
                "donor_tags": build_donor_tags(row, float(row["urgency_score"])),
                "similar_pet_ids": similar_pet_ids,
                **care_info,
            }
        )

    total_goal_all = sum(c["total_goal_myr"] for c in campaigns)
    total_raised_all = sum(c["raised_myr"] for c in campaigns)

    payload = {
        "metadata": {
            "project": "FurFund AI — PetFinder.my AI Fur Good",
            "data_source": data_source,
            "generated_at_utc": datetime.now(timezone.utc).isoformat(),
            "dataset_size": int(len(df)),
            "exported_campaigns": int(len(campaigns)),
            "inference_cost": "Zero-GPU / Static JSON Precomputed",
            "metrics": metrics,
            "fairness_audit": fairness_audit,
            "top_delay_drivers": top_drivers,
        },
        "summary_stats": {
            "total_goal_myr": total_goal_all,
            "total_raised_myr": total_raised_all,
            "overall_funding_pct": round((total_raised_all / total_goal_all) * 100, 1) if total_goal_all else 0.0,
            "avg_urgency_score": round(float(np.mean([c["urgency_score"] for c in campaigns])), 1),
            "critical_count": sum(1 for c in campaigns if c["urgency_tier"] == "Critical"),
            "high_count": sum(1 for c in campaigns if c["urgency_tier"] == "High"),
            "dogs_count": sum(1 for c in campaigns if c["species"] == "Dog"),
            "cats_count": sum(1 for c in campaigns if c["species"] == "Cat"),
        },
        "campaigns": campaigns,
    }

    output_path.parent.mkdir(parents=True, exist_ok=True)
    with output_path.open("w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, ensure_ascii=False)

    return payload


if __name__ == "__main__":
    out_file = Path(__file__).resolve().parent / "pet_campaigns.json"
    result = run_pipeline(out_file)
    m = result["metadata"]["metrics"]
    fa = result["metadata"]["fairness_audit"]
    s = result["summary_stats"]
    print("=== FurFund AI ML Pipeline Complete ===")
    print(f"Best Model         : {m['best_model']}")
    print(f"Holdout ROC-AUC    : {m['roc_auc']} (5-fold CV: {m['cv5_roc_auc_mean']} +/- {m['cv5_roc_auc_std']})")
    print(f"F1-Score           : {m['f1_score']} | Precision: {m['precision']} | Recall: {m['recall']} | Acc: {m['accuracy']}")
    print(f"AdoptionSpeed QWK  : {m['qwk_adoption_speed']}")
    print(f"Fairness Audit     : Senior={fa['senior_avg_urgency']} vs Non-Senior={fa['non_senior_avg_urgency']} | Black/Brown={fa['black_brown_coat_avg_urgency']} vs Other={fa['other_coat_avg_urgency']}")
    print(f"Exported Campaigns : {result['metadata']['exported_campaigns']} -> {out_file}")
    print(f"Total Micro-Goals  : RM {s['total_goal_myr']} (Raised: RM {s['total_raised_myr']}, {s['overall_funding_pct']}%)")
