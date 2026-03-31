import React, { useState, useRef } from 'react';
import axios from 'axios';
import { Search, Loader2, FlaskConical, Activity, CheckCircle2, X, Download, Pill, Apple, Dumbbell, Home, ShieldAlert, Heart, Clock, Trash2, ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import './App.css';

const App = () => {
  const [smiles, setSmiles] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showDocs, setShowDocs] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('molecure_history');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const reportRef = useRef(null);

  /**
   * saveHistory
   * Persists analyzed compounds to LocalStorage for session continuity.
   * @param {Array} updated - The updated history array to save.
   */
  const saveHistory = (updated) => {
    setHistory(updated);
    localStorage.setItem('molecure_history', JSON.stringify(updated));
  };

  /**
   * handlePredict
   * Orchestrates the chemical analysis workflow.
   * 1. Validates input state.
   * 2. Calls backend inference engine via Axios.
   * 3. Updates global state and local history.
   */
  const handlePredict = async () => {
    if (!smiles.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await axios.post('http://localhost:8000/predict', { smiles });
      setData(res.data);
      const entry = { ...res.data, timestamp: new Date().toISOString() };
      saveHistory([entry, ...history]);
    } catch (err) {
      setError(err.response?.data?.detail || 'Analysis failed. Check if SMILES is valid.');
    } finally {
      setLoading(false);
    }
  };

  /**
   * downloadPDF
   * Generates a multi-page A4 report by rasterizing the analysis dashboard.
   * Uses html2canvas for high-fidelity element capture and jsPDF for document assembly.
   */
  const downloadPDF = async () => {
    if (!reportRef.current) return;
    const canvas = await html2canvas(reportRef.current, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false
    });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

    let heightLeft = pdfHeight;
    let position = 0;
    const pageHeight = pdf.internal.pageSize.getHeight();

    pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
    heightLeft -= pageHeight;

    // Handle content overflow across multiple A4 pages
    while (heightLeft > 0) {
      position = heightLeft - pdfHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
      heightLeft -= pageHeight;
    }

    pdf.save(`MOLECURE_Report_${Date.now()}.pdf`);
  };

  return (
    <div className="wrapper">
      <nav className="header">
        <div className="brand">
          <FlaskConical size={30} />
          <span>MOLECURE</span>
        </div>
        <div className="nav-links">
          {data && (
            <button className="nav-btn" onClick={() => { setData(null); setSmiles(''); }}>
              <ArrowLeft size={16} style={{ marginRight: 4, verticalAlign: 'middle' }} />
              New Search
            </button>
          )}
          <button className={`nav-btn ${showHistory ? 'active' : ''}`} onClick={() => setShowHistory(true)}>
            <Clock size={16} style={{ marginRight: 4, verticalAlign: 'middle' }} />
            History {history.length > 0 && `(${history.length})`}
          </button>
          <button className={`nav-btn ${showDocs ? 'active' : ''}`} onClick={() => setShowDocs(true)}>
            Docs
          </button>
          {data && (
            <button className="nav-btn" onClick={downloadPDF}>
              <Download size={16} style={{ marginRight: 4, verticalAlign: 'middle' }} />
              Export PDF
            </button>
          )}
        </div>
      </nav>

      {!data && (
        <>
          <section className="hero-section">
            <h1>Predict Drug Toxicity with AI</h1>
            <p>Understand molecular risks. Build safer compounds. Get evidence-based wellness guidance.</p>
          </section>

          <div className="search-area">
            <div className="input-bar">
              <input
                type="text"
                placeholder="Enter SMILES string (e.g. CC(=O)Oc1ccccc1C(=O)O)"
                value={smiles}
                onChange={(e) => setSmiles(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handlePredict()}
              />
              <button className="btn-analyze" onClick={handlePredict} disabled={loading}>
                {loading ? <Loader2 size={20} className="spin" /> : <Search size={20} />}
                {loading ? 'Analyzing...' : 'Analyze Compound'}
              </button>
            </div>
            {error && <div className="err-msg">{error}</div>}
          </div>
        </>
      )}

      {data && !showDocs && (
        <div className="search-area" style={{ paddingTop: 0 }}>
          <div className="input-bar">
            <input
              type="text"
              placeholder="Try another compound..."
              value={smiles}
              onChange={(e) => setSmiles(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handlePredict()}
            />
            <button className="btn-analyze" onClick={handlePredict} disabled={loading}>
              {loading ? <Loader2 size={20} className="spin" /> : <Search size={20} />}
              {loading ? 'Analyzing...' : 'Analyze'}
            </button>
          </div>
          {error && <div className="err-msg">{error}</div>}
        </div>
      )}

      <AnimatePresence>
        {data && (
          <motion.div
            ref={reportRef}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="results-grid">
              <div className="card">
                <div className={`badge ${data.toxic ? 'risk' : 'ok'}`}>
                  {data.toxic ? 'Toxicity Risk Detected' : 'Compound Appears Safe'}
                </div>

                <div className="big-number">{Math.round(data.score * 100)}%</div>
                <p className="sub-label">Confidence in toxicity prediction</p>

                <div className="gauge-outer">
                  <div
                    className="gauge-inner"
                    style={{
                      width: `${data.score * 100}%`,
                      background: data.score > 0.5
                        ? 'linear-gradient(90deg, #f59e0b, #ef4444)'
                        : 'linear-gradient(90deg, #22c55e, #0d9488)'
                    }}
                  />
                </div>

                <div className="props-grid">
                  <div className="prop-box">
                    <span className="prop-label">Molecular Weight</span>
                    <span className="prop-val">{data.metrics.MolecularWeight.toFixed(2)} Da</span>
                  </div>
                  <div className="prop-box">
                    <span className="prop-label">LogP</span>
                    <span className="prop-val">{data.metrics.LogP.toFixed(2)}</span>
                  </div>
                  <div className="prop-box">
                    <span className="prop-label">H-Bond Donors</span>
                    <span className="prop-val">{data.metrics.HBD}</span>
                  </div>
                  <div className="prop-box">
                    <span className="prop-label">H-Bond Acceptors</span>
                    <span className="prop-val">{data.metrics.HBA}</span>
                  </div>
                  <div className="prop-box">
                    <span className="prop-label">TPSA</span>
                    <span className="prop-val">{data.metrics.TPSA.toFixed(1)} Å²</span>
                  </div>
                  <div className="prop-box">
                    <span className="prop-label">Rotatable Bonds</span>
                    <span className="prop-val">{data.metrics.RotatableBonds}</span>
                  </div>
                </div>

                <div style={{ marginTop: '2rem' }}>
                  <h3 className="section-title">
                    <Activity size={18} color="#0d9488" /> Feature Impact Analysis
                  </h3>
                  <div style={{ height: '280px', width: '100%' }}>
                    <ResponsiveContainer>
                      <BarChart data={data.insights} layout="vertical" margin={{ left: 50, right: 20 }}>
                        <XAxis type="number" hide />
                        <YAxis dataKey="feat" type="category" width={70} style={{ fontSize: '0.78rem', fontWeight: '600' }} />
                        <Tooltip
                          contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                          formatter={(value) => [value.toFixed(4), 'Impact']}
                        />
                        <Bar dataKey="val" radius={[0, 6, 6, 0]}>
                          {data.insights.map((entry, i) => (
                            <Cell key={i} fill={entry.val > 0 ? '#ef4444' : '#0d9488'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <div>
                  <h3 className="section-title">Molecular Structure</h3>
                  <div className="mol-frame">
                    <img src={`data:image/png;base64,${data.image}`} alt="Molecule" />
                  </div>
                </div>

                <div className="qed-box">
                  <div>
                    <span className="prop-label" style={{ color: '#166534' }}>Drug-likeness (QED)</span>
                    <span className="prop-val" style={{ color: '#14532d', fontSize: '1.4rem' }}>{data.metrics.QED.toFixed(3)}</span>
                  </div>
                  <CheckCircle2 color="#22c55e" size={30} />
                </div>

                {data.wellness && data.wellness.risk_factors.length > 0 && (
                  <div>
                    <h3 className="section-title">
                      <ShieldAlert size={18} color="#f59e0b" /> Risk Factors
                    </h3>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                      {data.wellness.risk_factors.map((r, i) => (
                        <span key={i} className="risk-tag">{r}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {data.wellness && (
                <div className="card wellness-section">
                  <h3 className="section-title" style={{ fontSize: '1.3rem', marginBottom: '0.5rem' }}>
                    <Heart size={22} color="#ef4444" /> Cure &amp; Wellness Recommendations
                  </h3>
                  <div className="wellness-summary">{data.wellness.summary}</div>

                  <div className="wellness-grid">
                    {data.wellness.medicine.length > 0 && (
                      <div className="wellness-card">
                        <h4><Pill size={18} color="#6366f1" /> Medicine &amp; Supplements</h4>
                        <ul>
                          {data.wellness.medicine.map((item, i) => <li key={i}>{item}</li>)}
                        </ul>
                      </div>
                    )}
                    {data.wellness.home_remedies.length > 0 && (
                      <div className="wellness-card">
                        <h4><Home size={18} color="#0d9488" /> Home Remedies</h4>
                        <ul>
                          {data.wellness.home_remedies.map((item, i) => <li key={i}>{item}</li>)}
                        </ul>
                      </div>
                    )}
                    {data.wellness.foods.length > 0 && (
                      <div className="wellness-card">
                        <h4><Apple size={18} color="#22c55e" /> Foods &amp; Nutrition</h4>
                        <ul>
                          {data.wellness.foods.map((item, i) => <li key={i}>{item}</li>)}
                        </ul>
                      </div>
                    )}
                    {data.wellness.exercise.length > 0 && (
                      <div className="wellness-card">
                        <h4><Dumbbell size={18} color="#f59e0b" /> Exercise &amp; Movement</h4>
                        <ul>
                          {data.wellness.exercise.map((item, i) => <li key={i}>{item}</li>)}
                        </ul>
                      </div>
                    )}
                    {data.wellness.lifestyle && data.wellness.lifestyle.length > 0 && (
                      <div className="wellness-card" style={{ gridColumn: '1 / -1' }}>
                        <h4><Activity size={18} color="#8b5cf6" /> Lifestyle Adjustments</h4>
                        <ul>
                          {data.wellness.lifestyle.map((item, i) => <li key={i}>{item}</li>)}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDocs && (
          <motion.div
            className="docs-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => e.target === e.currentTarget && setShowDocs(false)}
          >
            <motion.div
              className="docs-panel"
              id="docs-content"
              initial={{ opacity: 0, y: 40, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.97 }}
              transition={{ duration: 0.35 }}
            >
              <button className="docs-close pdf-hide" onClick={() => setShowDocs(false)}>
                <X size={18} />
              </button>

              {!data ? (
                <div style={{ textAlign: 'center', padding: '4rem 2rem' }}>
                  <FlaskConical size={48} color="#94a3b8" style={{ marginBottom: '1.5rem' }} />
                  <h2 style={{ color: '#64748b', marginBottom: '0.8rem' }}>No Analysis Data Yet</h2>
                  <p style={{ color: '#94a3b8', fontSize: '1.05rem' }}>
                    Enter a SMILES string and click "Analyze Compound" first.
                    Your full report will appear here.
                  </p>
                </div>
              ) : (
                <>
                  <h2>Compound Analysis Report</h2>
                  <p className="docs-subtitle">
                    Generated by MOLECURE AI — {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                  </p>

                  <div className="docs-section">
                    <h3>1. Compound Overview</h3>
                    <table className="docs-table">
                      <tbody>
                        <tr><td style={{ fontWeight: 700, width: '40%' }}>SMILES Input</td><td style={{ fontFamily: 'monospace' }}>{data.smiles}</td></tr>
                        <tr><td style={{ fontWeight: 700 }}>Prediction</td><td>{data.toxic ? '⚠️ Toxicity Risk Detected' : '✅ Compound Appears Safe'}</td></tr>
                        <tr><td style={{ fontWeight: 700 }}>Confidence Score</td><td>{(data.score * 100).toFixed(1)}%</td></tr>
                        <tr><td style={{ fontWeight: 700 }}>Drug-Likeness (QED)</td><td>{data.metrics.QED.toFixed(3)}</td></tr>
                      </tbody>
                    </table>
                  </div>

                  {data.image && (
                    <div className="docs-section">
                      <h3>2. Molecular Structure</h3>
                      <div style={{ textAlign: 'center', padding: '1rem', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                        <img src={`data:image/png;base64,${data.image}`} alt="Molecule" style={{ maxWidth: '320px', width: '100%' }} />
                      </div>
                    </div>
                  )}

                  <div className="docs-section">
                    <h3>3. Molecular Properties</h3>
                    <p>Physicochemical descriptors extracted using RDKit from the input SMILES:</p>
                    <table className="docs-table">
                      <thead>
                        <tr><th>Property</th><th>Value</th><th>Lipinski Threshold</th><th>Status</th></tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>Molecular Weight</td>
                          <td>{data.metrics.MolecularWeight.toFixed(2)} Da</td>
                          <td>≤ 500 Da</td>
                          <td>{data.metrics.MolecularWeight <= 500 ? '✅ Pass' : '❌ Fail'}</td>
                        </tr>
                        <tr>
                          <td>LogP (Lipophilicity)</td>
                          <td>{data.metrics.LogP.toFixed(2)}</td>
                          <td>≤ 5</td>
                          <td>{data.metrics.LogP <= 5 ? '✅ Pass' : '❌ Fail'}</td>
                        </tr>
                        <tr>
                          <td>H-Bond Donors</td>
                          <td>{data.metrics.HBD}</td>
                          <td>≤ 5</td>
                          <td>{data.metrics.HBD <= 5 ? '✅ Pass' : '❌ Fail'}</td>
                        </tr>
                        <tr>
                          <td>H-Bond Acceptors</td>
                          <td>{data.metrics.HBA}</td>
                          <td>≤ 10</td>
                          <td>{data.metrics.HBA <= 10 ? '✅ Pass' : '❌ Fail'}</td>
                        </tr>
                        <tr>
                          <td>TPSA</td>
                          <td>{data.metrics.TPSA.toFixed(1)} Å²</td>
                          <td>≤ 140 Å²</td>
                          <td>{data.metrics.TPSA <= 140 ? '✅ Pass' : '❌ Fail'}</td>
                        </tr>
                        <tr>
                          <td>Rotatable Bonds</td>
                          <td>{data.metrics.RotatableBonds}</td>
                          <td>≤ 10</td>
                          <td>{data.metrics.RotatableBonds <= 10 ? '✅ Pass' : '❌ Fail'}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div className="docs-section">
                    <h3>4. Feature Impact Analysis</h3>
                    <p>Top molecular features contributing to the toxicity prediction, ranked by absolute impact:</p>
                    <table className="docs-table">
                      <thead>
                        <tr><th>#</th><th>Feature</th><th>Impact Value</th><th>Direction</th></tr>
                      </thead>
                      <tbody>
                        {data.insights.map((item, i) => (
                          <tr key={i}>
                            <td>{i + 1}</td>
                            <td style={{ fontWeight: 600 }}>{item.feat}</td>
                            <td>{item.val.toFixed(5)}</td>
                            <td style={{ color: item.val > 0 ? '#dc2626' : '#059669', fontWeight: 700 }}>
                              {item.val > 0 ? '↑ Toward Toxic' : '↓ Toward Safe'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {data.wellness && data.wellness.risk_factors.length > 0 && (
                    <div className="docs-section">
                      <h3>5. Identified Risk Factors</h3>
                      <ul>
                        {data.wellness.risk_factors.map((r, i) => <li key={i}>{r}</li>)}
                      </ul>
                    </div>
                  )}

                  {data.wellness && (
                    <>
                      <div className="docs-section">
                        <h3>6. Toxicity Cure &amp; Wellness Protocol</h3>
                        <p>{data.wellness.summary}</p>
                      </div>

                      {data.wellness.medicine.length > 0 && (
                        <div className="docs-section">
                          <h3>6a. Recommended Medicine &amp; Supplements</h3>
                          <ul>
                            {data.wellness.medicine.map((m, i) => <li key={i}>{m}</li>)}
                          </ul>
                        </div>
                      )}

                      {data.wellness.home_remedies.length > 0 && (
                        <div className="docs-section">
                          <h3>6b. Home Remedies</h3>
                          <ul>
                            {data.wellness.home_remedies.map((m, i) => <li key={i}>{m}</li>)}
                          </ul>
                        </div>
                      )}

                      {data.wellness.foods.length > 0 && (
                        <div className="docs-section">
                          <h3>6c. Foods &amp; Nutrition Plan</h3>
                          <ul>
                            {data.wellness.foods.map((m, i) => <li key={i}>{m}</li>)}
                          </ul>
                        </div>
                      )}

                      {data.wellness.exercise.length > 0 && (
                        <div className="docs-section">
                          <h3>6d. Exercise &amp; Physical Activity</h3>
                          <ul>
                            {data.wellness.exercise.map((m, i) => <li key={i}>{m}</li>)}
                          </ul>
                        </div>
                      )}

                      {data.wellness.lifestyle && data.wellness.lifestyle.length > 0 && (
                        <div className="docs-section">
                          <h3>6e. Lifestyle Adjustments</h3>
                          <ul>
                            {data.wellness.lifestyle.map((m, i) => <li key={i}>{m}</li>)}
                          </ul>
                        </div>
                      )}
                    </>
                  )}

                  <div className="divider" />

                  <p style={{ fontSize: '0.82rem', color: '#94a3b8', lineHeight: 1.6, marginBottom: '1rem' }}>
                    This report was generated by MOLECURE using a Random Forest model trained on the Tox21 dataset
                    (7,800+ compounds, NR-AR endpoint). Feature impacts are calculated via SHAP / Feature Importance.
                    Wellness recommendations are based on molecular property analysis and are for informational purposes only.
                    Always consult a qualified medical professional before acting on these suggestions.
                  </p>

                  <button className="btn-download pdf-hide" onClick={async () => {
                    const el = document.getElementById('docs-content');
                    el.querySelectorAll('.pdf-hide').forEach(n => n.style.display = 'none');
                    const canvas = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff', logging: false });
                    el.querySelectorAll('.pdf-hide').forEach(n => n.style.display = '');
                    const imgData = canvas.toDataURL('image/png');
                    const pdf = new jsPDF('p', 'mm', 'a4');
                    const w = pdf.internal.pageSize.getWidth();
                    const h = (canvas.height * w) / canvas.width;
                    let left = h;
                    let pos = 0;
                    const pageH = pdf.internal.pageSize.getHeight();
                    pdf.addImage(imgData, 'PNG', 0, pos, w, h);
                    left -= pageH;
                    while (left > 0) {
                      pos = left - h;
                      pdf.addPage();
                      pdf.addImage(imgData, 'PNG', 0, pos, w, h);
                      left -= pageH;
                    }
                    pdf.save(`MOLECURE_Report_${data.smiles.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 20)}.pdf`);
                  }}>
                    <Download size={18} /> Download Full Report as PDF
                  </button>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showHistory && (
          <motion.div
            className="docs-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => e.target === e.currentTarget && setShowHistory(false)}
          >
            <motion.div
              className="docs-panel"
              initial={{ opacity: 0, y: 40, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.97 }}
              transition={{ duration: 0.35 }}
            >
              <button className="docs-close" onClick={() => setShowHistory(false)}>
                <X size={18} />
              </button>

              <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <Clock size={28} color="#0d9488" /> Analysis History
              </h2>
              <p className="docs-subtitle">
                All compounds you have analyzed in this session
              </p>

              {history.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem 2rem' }}>
                  <Clock size={48} color="#cbd5e1" style={{ marginBottom: '1rem' }} />
                  <p style={{ color: '#94a3b8', fontSize: '1.05rem' }}>No analyses yet. Start by entering a SMILES string.</p>
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <span style={{ color: '#64748b', fontSize: '0.9rem' }}>{history.length} compound{history.length !== 1 ? 's' : ''} analyzed</span>
                    <button
                      onClick={() => saveHistory([])}
                      style={{ background: 'none', border: '1px solid #fecaca', color: '#dc2626', padding: '0.4rem 0.8rem', borderRadius: '8px', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                    >
                      <Trash2 size={14} /> Clear All
                    </button>
                  </div>

                  <table className="docs-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>SMILES</th>
                        <th>Result</th>
                        <th>Confidence</th>
                        <th>QED</th>
                        <th>Time</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.map((item, i) => (
                        <tr key={i}>
                          <td>{i + 1}</td>
                          <td style={{ fontFamily: 'monospace', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.smiles}</td>
                          <td>
                            <span className={`badge ${item.toxic ? 'risk' : 'ok'}`} style={{ marginBottom: 0, padding: '0.3rem 0.6rem', fontSize: '0.7rem' }}>
                              {item.toxic ? 'Toxic' : 'Safe'}
                            </span>
                          </td>
                          <td style={{ fontWeight: 700 }}>{(item.score * 100).toFixed(1)}%</td>
                          <td>{item.metrics.QED.toFixed(3)}</td>
                          <td style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                            {new Date(item.timestamp).toLocaleTimeString()}
                          </td>
                          <td>
                            <button
                              onClick={() => { setData(item); setSmiles(item.smiles); setShowHistory(false); }}
                              style={{ background: '#f0fdfa', border: '1px solid #99f6e4', color: '#0d9488', padding: '0.3rem 0.7rem', borderRadius: '8px', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 700 }}
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default App;
