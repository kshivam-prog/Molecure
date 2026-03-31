# MOLECURE – Drug Toxicity Predictor 🧪 AI-Driven Safety Intelligence

**MOLECURE** is an advanced computational toxicology platform designed to bridge the gap between chemical discovery and patient safety. By leveraging Machine Learning and high-fidelity molecular featurization, it empowers researchers to screen compounds for toxicity risks in seconds rather than weeks.

---

## 🏛️ Project Overview
In the high-stakes world of pharmaceutical R&D, toxicity is a multi-billion dollar hurdle. **MOLECURE** provides an "In-Silico" (computational) laboratory where strings of chemical notation (SMILES) are transformed into deep biological insights. It doesn't just predict *if* a compound is toxic; it explains *why* using Explainable AI (XAI) and provides a curated wellness strategy to mitigate potential metabolic risks.

---

## 🛑 The Problem Statement
The pharmaceutical industry suffers from **Eroom’s Law**: drug discovery is becoming exponentially more expensive and slower despite technological advances. 
- **High Attrition:** Over 90% of drug candidates fail in clinical trials.
- **Toxicity Bottleneck:** Unforeseen toxicity is responsible for ~30% of these failures.
- **Costly Testing:** Traditional *In-Vivo* (animal) and *In-Vitro* (cell) testing is slow, expensive, and ethically complex.
- **The Gap:** Small research teams and biotech startups often lack the resources for high-throughput screening, leading to late-stage failures that could have been prevented.

---

## 🏗️ Solution Architecture
MOLECURE employs a decoupled, high-performance architecture optimized for real-time chemical inference.

```mermaid
graph TD
    User((Researcher)) -->|Enters SMILES| Frontend[React / Vite Dashboard]
    Frontend -->|POST Request| Backend[FastAPI Server]
    
    subgraph "AI Inference Engine"
    Backend -->|RDKit| Featurizer[Morgan Fingerprints / Descriptors]
    Featurizer -->|Normalized Vector| RF[Random Forest Model]
    RF -->|Probability| Explainer[SHAP / XAI Layer]
    Explainer -->|Impact Score| Logic[Bio-Wellness Logic]
    end
    
    Logic -->|Analysis JSON| Frontend
    Frontend -->|jsPDF| Report[PDF Export]
```

---

## 🛠️ Tech Stack & Tools

### **Scientific Core**
- **RDKit**: Industry-standard C++ kernel for cheminformatics.
- **Tox21 Dataset**: NIH-funded library of 12,000+ compounds across 12 biological endpoints.

### **Backend (Inference Engine)**
- **Python / FastAPI**: High-throughput asynchronous API framework.
- **Scikit-Learn**: Ensemble learning (Random Forest) for robust classification.
- **SHAP**: Game-theoretic approach to feature attribution for explainability.
- **Joblib**: Efficient serialization of trained ML models.

### **Frontend (Researcher Dashboard)**
- **React (Vite)**: Blazing fast single-page application framework.
- **Framer Motion**: Premium high-fidelity animations for the UI.
- **Recharts**: Interactive data visualization (Radial Gauges & Bar Charts).
- **Lucide React**: Professional iconography for scientific clarity.
- **jsPDF / html2canvas**: Client-side PDF generation for reporting.

---

## 🚀 Installation & Setup

### **Prerequisites**
- Python 3.8+
- Node.js 16+
- Conda or Pip (for environment management)

### **1. Backend Setup**
Navigate to the root directory and install dependencies:
```bash
pip install -r requirements.txt
```
Start the FastAPI server:
```bash
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```

### **2. Frontend Setup**
Navigate to the `frontend` directory:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 🔄 Technical Workflow

1.  **Input Layer**: User submits a **SMILES string** (e.g., `CCO` for Ethanol).
2.  **Validation Layer**: RDKit verifies chemical sanity and generates a 2D depiction.
3.  **Featurization Layer**: 
    - **Morgan Fingerprints**: 2048-bit vector capturing local chemical environments (Radius 2).
    - **Physicochemical Descriptors**: Calculation of MW, LogP, TPSA, H-Bond Donors, and Acceptors.
4.  **Inference Layer**: The **Random Forest Classifier** predicts toxicity based on the Tox21 training set.
5.  **Explanation Layer**: SHAP analyzes the model's decision-making and identifies the top 8 impactful molecular fragments.
6.  **Therapeutic Layer**: The backend runs threshold-based logic to suggest foods, lifestyle changes, and supplements (e.g., LogP > 3.5 triggers Hepatoprotective advice).
7.  **Reporting Layer**: Result is transmitted as JSON, rendered interactively, and available for PDF export.

---

## ✨ Key Features

- **Real-time Toxicity Scoring**: Instant risk probability with color-coded alerts.
- **Explainable AI (SHAP)**: Know exactly which molecular features are causing the risk.
- **Drug-Likeness (QED)**: Evaluation of a compound’s potential for oral bioavailability.
- **Comprehensive Wellness Plans**: Curated medicine, nutrition, and lifestyle protocols.
- **Persistence & History**: Persistent tracking of analyzed compounds across sessions.
- **Professional Reporting**: Export high-fidelity PDF reports for peer review or archives.

---

## 🛡️ Code Quality & Ethics
- **Modern Standards**: Adheres to **PEP 8** (Python) and **Airbnb Style Guide** (Javascript).
- **Documentation**: All core functions are documented using **Docstrings** and **JSDoc**.
- **Transparency**: AI models emphasize explainability over "black-box" predictions.
- **Disclaimer**: *MOLECURE is a research tool. Recommendations are based on computational data and should be verified by clinical professionals.*

---

**Developed for the Codecure Hackathon.** 🌍 Build safer. Think MOLECURE.
