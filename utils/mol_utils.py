"""
Molecular Utilities for RDKit
Provides functions for SMILES validation, descriptor extraction, 
fingerprint generation, and 2D visualization.
"""
from rdkit import Chem
from rdkit.Chem import Descriptors, AllChem, QED
import numpy as np
import base64
from io import BytesIO

def get_molecular_descriptors(smiles):
    """
    Extracts key physicochemical properties (MW, LogP, HBD, HBA, TPSA, QED) using RDKit.
    Returns: dict of descriptors or None if SMILES is invalid.
    """
    mol = Chem.MolFromSmiles(smiles)
    if not mol:
        return None
    
    return {
        "MolecularWeight": Descriptors.MolWt(mol),
        "LogP": Descriptors.MolLogP(mol),
        "HBD": Descriptors.NumHDonors(mol),
        "HBA": Descriptors.NumHAcceptors(mol),
        "TPSA": Descriptors.TPSA(mol),
        "RotatableBonds": Descriptors.NumRotatableBonds(mol),
        "QED": QED.qed(mol)
    }

def get_morgan_fingerprint(smiles, radius=2, n_bits=2048):
    """
    Computes Extended-Connectivity Fingerprints (ECFP4 equivalent).
    Used as the primary vector input for the Machine Learning model.
    """
    mol = Chem.MolFromSmiles(smiles)
    if not mol:
        return None
    
    fp = AllChem.GetMorganFingerprintAsBitVect(mol, radius, nBits=n_bits)
    return np.array(fp)

def is_valid_smiles(smiles):
    """Checks if a SMILES string can be parsed by RDKit."""
    return Chem.MolFromSmiles(smiles) is not None

def get_mol_image(smiles):
    """
    Generates a 2D depiction of the molecule and returns it as a Base64 encoded PNG.
    Useful for frontend rendering without specialized chemical drawing libs.
    """
    from rdkit.Chem import Draw
    mol = Chem.MolFromSmiles(smiles)
    if mol:
        img = Draw.MolToImage(mol, size=(400, 400))
        buffered = BytesIO()
        img.save(buffered, format="PNG")
        return base64.b64encode(buffered.getvalue()).decode()
    return None
