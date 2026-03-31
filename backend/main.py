"""
MOLECURE – Backend API
AI-powered drug toxicity prediction and molecular screening platform.
Uses RDKit for molecular fingerprints and Scikit-Learn for inference.
"""

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pandas as pd
import numpy as np
import joblib
import os
import json
import shap
from utils.mol_utils import get_molecular_descriptors, get_morgan_fingerprint, get_mol_image, is_valid_smiles

app = FastAPI(
    title="MOLECURE",
    description="Computational Toxicology API for Research & Discovery",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

model_path = os.path.join("models", "tox_rf_model.joblib")
names_path = os.path.join("models", "feature_names.json")

model = None
feature_names = None
explainer = None

@app.on_event("startup")
def startup():
    """
    Handles application initialization. 
    Loads the Random Forest model and pre-saved feature names from the 'models' directory.
    """
    global model, feature_names
    if os.path.exists(model_path):
        model = joblib.load(model_path)
    if os.path.exists(names_path):
        with open(names_path, 'r') as f:
            feature_names = json.load(f)

def get_explainer():
    """
    Initializes the SHAP TreeExplainer if not already globally available.
    Used for local feature impact visualization.
    """
    global explainer
    if explainer is None and model is not None:
        try:
            explainer = shap.TreeExplainer(model)
        except Exception:
            explainer = "FAIL"
    return explainer

def build_wellness_plan(desc, is_toxic, score):
    """
    Generates a scientific wellness and mitigation strategy based on molecular descriptors.
    Uses Lipinski-style thresholds and curated toxicological insights.
    
    Args:
        desc (dict): Dictionary of RDKit-computed descriptors (MW, LogP, TPSA, etc.)
        is_toxic (bool): Final binary classification from the RandomForest model.
        score (float): Probability score from the ML model.
    """
    plan = {
        "summary": "",
        "medicine": [],
        "home_remedies": [],
        "foods": [],
        "exercise": [],
        "lifestyle": [],
        "risk_factors": []
    }

    # Extract core descriptors for threshold-based logic
    logp = desc.get("LogP", 0)
    mw = desc.get("MolecularWeight", 0)
    tpsa = desc.get("TPSA", 0)
    hbd = desc.get("HBD", 0)
    qed = desc.get("QED", 0)

    # 1. Summary Generation
    if is_toxic:
        plan["summary"] = (
            f"This compound has a toxicity confidence of {score:.0%}. "
            "Potential impacts include liver/renal stress and endocrine disruption. "
            "Strategies focus on supporting Phase I/II detoxification and cellular integrity."
        )
    else:
        plan["summary"] = (
            f"This compound shows a low toxicity risk ({score:.0%} confidence). "
            "It largely adheres to drug-likeness criteria. General metabolic support is recommended."
        )

    # 2. Lipophilicity (LogP) Logic
    # High LogP (>3.5) indicates high fat solubility which leads to tissue accumulation and liver load.
    if logp > 3.5:
        plan["risk_factors"].append("High lipophilicity (LogP > 3.5) — potential for adipose tissue accumulation.")
        plan["medicine"].append("Hepatoprotective agents (e.g., Milk Thistle) to support biliary clearance.")
        plan["foods"].append("Cruciferous vegetables to activate Phase II liver enzymes.")
        plan["home_remedies"].append("Warm lemon water for bile stimulation.")
    else:
        plan["risk_factors"].append("Balanced lipophilicity — optimal absorption profile.")

    # 3. Molecular Weight (MW) Logic
    # Large molecules (>500 Da) are harder for the kidneys to filter and often have poor bioavailability.
    if mw > 500:
        plan["risk_factors"].append("High molecular weight (>500 Da) — potential renal burden and poor absorption.")
        plan["medicine"].append("Renal protective supplements (e.g., NAC) under medical oversight.")
        plan["foods"].append("Hydrating foods (watermelon, cucumber) for kidney flushing.")
        plan["exercise"].append("Light aerobic movement to maintain renal blood flow.")
    else:
        plan["risk_factors"].append("Molecular weight within standard drug-like range.")

    # 4. Polar Surface Area (TPSA) Logic
    # Low TPSA (<40) indicates high permeability, often crossing the Blood-Brain Barrier (BBB).
    if tpsa < 40:
        plan["risk_factors"].append("Low Polar Surface Area — potential BBB penetration and neuro-activity.")
        plan["foods"].append("Neuroprotective Omega-3s (walnuts, flaxseed).")
        plan["home_remedies"].append("Anti-inflammatory Turmeric to support neural health.")
    elif tpsa > 90:
        plan["risk_factors"].append("High Polar Surface Area — poor membrane permeability, reduced efficacy.")

    # 5. High-Risk Toxicity Mitigation Protocol
    if is_toxic and score > 0.6:
        # Acute protection strategy
        plan["medicine"].append("Standardized Antioxidants (Vitamin C, E, Selenium) for ROS reduction.")
        plan["medicine"].append("Glutathione precursors (Acetylcysteine) for cellular detox.")
        plan["home_remedies"].append("Epsom salt baths for sulfate-mediated detox via skin.")
        plan["home_remedies"].append("Diaphragmatic breathing to assist lymphatic drainage.")
        plan["foods"].append("Sulfur-rich foods (garlic, onions) for glutathione synthesis.")
        plan["foods"].append("Catechin-rich green tea for liver protection.")
        plan["foods"].append("Beetroot for betaine-supported hepatocyte regeneration.")
        plan["exercise"].append("Gentle Yoga (twisting poses) for visceral organ stimulation.")
        plan["exercise"].append("Rebounding to mobilize lymphatic fluids.")
        plan["exercise"].append("Swimming for low-impact circulatory support.")
        plan["lifestyle"].append("Priority Sleep (7-9h) to trigger glymphatic brain clearance.")
        plan["lifestyle"].append("Infrared Sauna sessions to eliminate fat-soluble metabolites.")
        plan["lifestyle"].append("Avoid hepatotoxins (alcohol/processed sugars) during recovery.")
    else:
        # Standard maintenance protocol
        plan["medicine"].append("Daily Multivitamin (Zinc/D3 focus) for immune stability.")
        plan["home_remedies"].append("Digestive herbal teas (peppermint/ginger).")
        plan["foods"].append("Mediterranean Diet (rich in fiber and polyphenols).")
        plan["foods"].append("Fermented Probiotics for gut-axis health.")
        plan["exercise"].append("150m moderate activity per week (Walking/Cycling).")
        plan["exercise"].append("Resistance training to improve metabolic resilience.")
        plan["lifestyle"].append("Optimal Hydration (2.5L+ daily).")
        plan["lifestyle"].append("Daily Mindfulness or breathwork for stress management.")

    # 6. QED Thresholds
    if qed < 0.3:
        plan["risk_factors"].append("Low Drug-Likeness (QED < 0.3) — may require structural modification.")
    elif qed > 0.7:
        plan["risk_factors"].append("Excellent PK Potential (QED > 0.7) — strong candidate profile.")

    return plan

class MoleculeBody(BaseModel):
    smiles: str

@app.get("/health")
def status():
    return {"status": "ok", "ready": model is not None}

@app.post("/predict")
def predict(body: MoleculeBody):
    """
    Main endpoint for chemical toxicity analysis.
    
    1. Validates SMILES integrity.
    2. Extracts 2048-bit Morgan Fingerprints + Descriptors.
    3. Runs RandomForest inference (Tox21 training set).
    4. Computes SHAP values for local explainability.
    5. Builds a descriptor-driven wellness strategy.
    
    Returns:
        JSON: Toxicity results, SHAP insights, and therapeutic guidance.
    """
    if not is_valid_smiles(body.smiles):
        raise HTTPException(status_code=400, detail="Invalid SMILES string")

    # Feature Extraction Layer
    fp = get_morgan_fingerprint(body.smiles)
    desc = get_molecular_descriptors(body.smiles)

    if fp is None or desc is None:
        raise HTTPException(status_code=400, detail="Chemical feature extraction failed")

    # Combine sparse fingerprint with dense descriptors
    inputs = np.concatenate([
        fp, 
        [desc["MolecularWeight"], desc["LogP"], desc["HBD"], desc["HBA"], desc["TPSA"]]
    ]).reshape(1, -1)

    # ML Inference Layer
    score = model.predict_proba(inputs)[0][1]
    is_toxic = bool(model.predict(inputs)[0])

    # Explainable AI (XAI) Layer
    exp = get_explainer()
    insights = []

    if exp and exp != "FAIL":
        try:
            raw_shap = exp.shap_values(inputs, check_additivity=False)
            vals = raw_shap[1][0] if isinstance(raw_shap, list) else raw_shap[0]
            # Identify top 8 most influential bits/features
            top_idx = np.argsort(np.abs(vals))[-8:][::-1]
            insights = [{"feat": feature_names[i], "val": float(vals[i])} for i in top_idx]
        except Exception:
            exp = "FAIL"

    # Fallback to Global Feature Importance if SHAP fails
    if not insights or exp == "FAIL":
        imps = model.feature_importances_
        top_idx = np.argsort(imps)[-8:][::-1]
        insights = [{"feat": feature_names[i], "val": float(imps[i])} for i in top_idx]

    # Clinical/Therapeutic Logic Layer
    wellness = build_wellness_plan(desc, is_toxic, score)

    return {
        "smiles": body.smiles,
        "toxic": is_toxic,
        "score": float(score),
        "metrics": desc,
        "insights": insights,
        "image": get_mol_image(body.smiles),
        "wellness": wellness
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
