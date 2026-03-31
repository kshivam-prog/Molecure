import pandas as pd
import numpy as np
from rdkit import Chem
from rdkit.Chem import AllChem, Descriptors
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import roc_auc_score, f1_score, accuracy_score
import joblib
import os
import json

data_path = "data/tox21.csv"
model_dir = "models"
os.makedirs(model_dir, exist_ok=True)

def generate_features(smiles):
    mol = Chem.MolFromSmiles(smiles)
    if not mol:
        return None
    
    fp = AllChem.GetMorganFingerprintAsBitVect(mol, radius=2, nBits=2048)
    fp_array = np.array(fp)
    
    desc_list = [
        Descriptors.MolWt(mol),
        Descriptors.MolLogP(mol),
        Descriptors.NumHDonors(mol),
        Descriptors.NumHAcceptors(mol),
        Descriptors.TPSA(mol)
    ]
    
    return np.concatenate([fp_array, desc_list])

def main():
    print("Loading file:", data_path)
    df = pd.read_csv(data_path)
    
    target = 'NR-AR'
    
    df = df.dropna(subset=['smiles', target])
    
    X, y = [], []
    for i, row in df.iterrows():
        f = generate_features(row['smiles'])
        if f is not None:
            X.append(f)
            y.append(row[target])
            
    X = np.array(X)
    y = np.array(y)
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    clf = RandomForestClassifier(n_estimators=100, n_jobs=-1, random_state=42)
    clf.fit(X_train, y_train)
    
    probs = clf.predict_proba(X_test)[:, 1]
    preds = clf.predict(X_test)
    
    print(f"Stats: AUC={roc_auc_score(y_test, probs):.4f}, ACC={accuracy_score(y_test, preds):.4f}")
    
    joblib.dump(clf, os.path.join(model_dir, "tox_rf_model.joblib"))
    
    names = [f"bit_{i}" for i in range(2048)] + ["MW", "LogP", "HBD", "HBA", "TPSA"]
    with open(os.path.join(model_dir, "feature_names.json"), 'w') as f:
        json.dump(names, f)

if __name__ == "__main__":
    main()
