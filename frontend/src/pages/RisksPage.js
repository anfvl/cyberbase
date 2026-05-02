import React, { useState, useEffect } from 'react';
import { risksAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const SEVERITIES = ['low', 'medium', 'high', 'critical'];
const STATUSES = ['open', 'in_progress', 'mitigated', 'accepted', 'closed'];
const CATEGORIES = ['access_control', 'network_security', 'data_protection', 'vulnerability', 'compliance', 'physical', 'third_party', 'operational'];
const IMPACT = ['low', 'medium', 'high', 'critical'];
const LIKELIHOOD = ['rare', 'unlikely', 'possible', 'likely', 'certain'];

const SEV_COLORS = { low: '#00ff94', medium: '#ffd700', high: '#ff6b35', critical: '#ff3366' };
const SEV_DIM = { low: 'rgba(0,255,148,0.1)', medium: 'rgba(255,215,0,0.1)', high: 'rgba(255,107,53,0.1)', critical: 'rgba(255,51,102,0.1)' };
const STATUS_COLORS = { open: '#ff3366', in_progress: '#ffd700', mitigated: '#00d4ff', accepted: '#8b5cf6', closed: '#00ff94' };

const MOCK_RISKS = [
  { _id: '1', title: 'Unpatched Web Server (CVE-2024-1182)', severity: 'critical', status: 'open', category: 'vulnerability', impact: 'critical', likelihood: 'likely', description: 'Production web server running outdated Apache with known RCE vulnerability. No patch schedule defined.', affectedAssets: ['Web Server 01'], owner: 'IT Ops', dueDate: '2024-02-15' },
  { _id: '2', title: 'Shadow IT SaaS Data Exposure', severity: 'high', status: 'open', category: 'data_protection', impact: 'high', likelihood: 'possible', description: 'Marketing team using unauthorized Dropbox for client PII. No DLP controls. Potential GDPR violation.', affectedAssets: ['Dropbox Business'], owner: 'CISO', dueDate: '2024-02-20' },
  { _id: '3', title: 'Weak Admin Password Policy', severity: 'high', status: 'in_progress', category: 'access_control', impact: 'critical', likelihood: 'likely', description: 'Multiple admin accounts with passwords not rotated in 180+ days. No MFA enforced on privileged accounts.', affectedAssets: ['HR Database', 'Web Server 01'], owner: 'IT Security', dueDate: '2024-03-01' },
  { _id: '4', title: 'Abandoned Print Server', severity: 'medium', status: 'open', category: 'network_security', impact: 'medium', likelihood: 'possible', description: 'Decommissioned server still connected to network with open ports. Potential lateral movement pivot.', affectedAssets: ['Old Print Server'], owner: 'IT Ops', dueDate: '2024-02-28' },
  { _id: '5', title: 'Missing Incident Response Plan', severity: 'high', status: 'open', category: 'operational', impact: 'high', likelihood: 'likely', description: 'No documented IR procedure. Average detection time unknown. Breach notification obligations at risk.', affectedAssets: [], owner: 'CISO', dueDate: '2024-03-15' },
  { _id: '6', title: 'IoT Devices on Main Network', severity: 'medium', status: 'accepted', category: 'network_security', impact: 'medium', likelihood: 'possible', description: 'Security cameras on same VLAN as corporate assets. No network segmentation.', affectedAssets: ['Security Camera Hub'], owner: 'Facilities', dueDate: null },
  { _id: '7', title: 'Third-Party Vendor Access Review', severity: 'low', status: 'in_progress', category: 'third_party', impact: 'medium', likelihood: 'unlikely', description: 'No formal vendor access review process. 3 vendors have persistent access credentials.', affectedAssets: [], owner: 'Procurement', dueDate: '2024-04-01' },
];

const BLANK_FORM = { title: '', severity: 'medium', status: 'open', category: 'vulnerability', impact: 'medium', likelihood: 'possible', description: '', owner: '', dueDate: '', affectedAssets: '' };

// Risk score matrix: likelihood x impact
const RISK_MATRIX = [
  [1, 2, 3, 4],
  [2, 4, 6, 8],
  [3, 6, 9, 12],
  [4, 8, 12, 16],
  [5, 10, 15, 20],
];

function matrixColor(val) {
  if (val >= 15) return '#ff3366';
  if (val >= 9) return '#ff6b35';
  if (val >= 4) return '#ffd700';
  return '#00ff94';
}

export default function RisksPage() {
  const [risks, setRisks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ severity: '', status: '', category: '' });
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editRisk, setEditRisk] = useState(null);
  const [form, setForm] = useState(BLANK_FORM);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('list'); // 'list' | 'matrix'
  const { user } = useAuth();

  useEffect(() => {
    risksAPI.getAll()
      .then(r => setRisks(r.data.data || []))
      .catch(() => setRisks(MOCK_RISKS))
      .finally(() => setLoading(false));
  }, []);

  const filtered = risks.filter(r => {
    if (filter.severity && r.severity !== filter.severity) return false;
    if (filter.status && r.status !== filter.status) return false;
    if (filter.category && r.category !== filter.category) return false;
    if (search && !`${r.title} ${r.description} ${r.owner}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const openCreate = () => { setEditRisk(null); setForm(BLANK_FORM); setShowModal(true); };
  const openEdit = (r) => { setEditRisk(r); setForm({ ...r, affectedAssets: Array.isArray(r.affectedAssets) ? r.affectedAssets.join(', ') : '' }); setShowModal(true); };

  const handleSave = async () => {
    setSaving(true);
    const payload = { ...form, affectedAssets: form.affectedAssets.split(',').map(s => s.trim()).filter(Boolean) };
    try {
      if (editRisk) {
        await risksAPI.update(editRisk._id, payload).catch(() => {});
        setRisks(prev => prev.map(r => r._id === editRisk._id ? { ...editRisk, ...payload } : r));
      } else {
        const r = await risksAPI.create(payload).catch(() => ({ data: { data: { ...payload, _id: Date.now().toString() } } }));
        setRisks(prev => [...prev, r.data?.data || { ...payload, _id: Date.now().toString() }]);
      }
      setShowModal(false);
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this risk?')) return;
    await risksAPI.delete(id).catch(() => {});
    setRisks(prev => prev.filter(r => r._id !== id));
  };

  const canEdit = user?.role === 'ciso' || user?.role === 'analyst' || user?.role === 'admin';

  const counts = { critical: risks.filter(r => r.severity === 'critical' && r.status === 'open').length, high: risks.filter(r => r.severity === 'high' && r.status === 'open').length, open: risks.filter(r => r.status === 'open').length, inProgress: risks.filter(r => r.status === 'in_progress').length };

  return (
    <div style={{ padding: '32px 40px', animation: 'fadeIn 0.4s ease' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent-red)', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 6 }}>⬡ RISK INTELLIGENCE</div>
          <h1 style={{ fontSize: 30, fontWeight: 800, letterSpacing: '-0.03em' }}>Risk <span style={{ color: 'var(--accent-red)' }}>Matrix</span></h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: 4, fontSize: 13 }}>Map, score, and remediate your organization's exposure</p>
        </div>
        {canEdit && <button className="btn btn-primary" onClick={openCreate} style={{ background: 'var(--accent-red)', color: 'white' }}>+ Log Risk</button>}
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'Critical Open', val: counts.critical, color: 'var(--accent-red)', flash: counts.critical > 0 },
          { label: 'High Open', val: counts.high, color: 'var(--accent-orange)' },
          { label: 'Total Open', val: counts.open, color: 'var(--accent-yellow)' },
          { label: 'In Progress', val: counts.inProgress, color: 'var(--accent-cyan)' },
        ].map(({ label, val, color, flash }) => (
          <div key={label} className="card" style={{ padding: '16px 20px', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: color, animation: flash ? 'pulse 2s ease infinite' : 'none' }}></div>
            <div style={{ fontSize: 32, fontWeight: 800, fontFamily: 'var(--font-display)', color, lineHeight: 1 }}>{val}</div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 4 }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 20, background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)', padding: 4, width: 'fit-content' }}>
        {[{ k: 'list', label: '☰ Risk Register' }, { k: 'matrix', label: '⬡ Heatmap' }].map(({ k, label }) => (
          <button key={k} onClick={() => setActiveTab(k)} style={{ padding: '8px 20px', borderRadius: 'var(--radius-sm)', background: activeTab === k ? 'var(--bg-card)' : 'transparent', border: activeTab === k ? '1px solid var(--border-accent)' : '1px solid transparent', color: activeTab === k ? 'var(--accent-cyan)' : 'var(--text-secondary)', fontSize: 13, fontWeight: 500, transition: 'all 0.15s' }}>{label}</button>
        ))}
      </div>

      {activeTab === 'list' && (
        <>
          {/* Filters */}
          <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search risks..." style={{ width: 220, background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '8px 14px', fontSize: 13 }} />
            {[
              { k: 'severity', opts: SEVERITIES, label: 'All Severities' },
              { k: 'status', opts: STATUSES, label: 'All Statuses' },
              { k: 'category', opts: CATEGORIES, label: 'All Categories' },
            ].map(({ k, opts, label }) => (
              <select key={k} value={filter[k]} onChange={e => setFilter(f => ({ ...f, [k]: e.target.value }))}
                style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', color: 'var(--text-secondary)', padding: '8px 12px', fontSize: 12, fontFamily: 'var(--font-mono)', minWidth: 140 }}>
                <option value="">{label}</option>
                {opts.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
              </select>
            ))}
            {Object.values(filter).some(Boolean) && (
              <button className="btn btn-ghost" style={{ fontSize: 12 }} onClick={() => setFilter({ severity: '', status: '', category: '' })}>✕ Clear</button>
            )}
            <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{filtered.length} risks</span>
          </div>

          {/* Risk cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {loading ? (
              <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-secondary)' }}>
                <div style={{ width: 32, height: 32, border: '2px solid var(--accent-cyan)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }}></div>
              </div>
            ) : filtered.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: 60, color: 'var(--text-secondary)' }}>
                <div style={{ fontSize: 32, marginBottom: 12 }}>⬡</div>
                <p>No risks found. Log your first risk to begin tracking exposure.</p>
                {canEdit && <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={openCreate}>Log First Risk</button>}
              </div>
            ) : filtered.map(risk => (
              <RiskCard key={risk._id} risk={risk} canEdit={canEdit} onEdit={() => openEdit(risk)} onDelete={() => handleDelete(risk._id)} />
            ))}
          </div>
        </>
      )}

      {activeTab === 'matrix' && (
        <RiskHeatmap risks={risks} />
      )}

      {/* Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(7,11,20,0.88)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20, backdropFilter: 'blur(4px)' }}
          onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="card" style={{ width: '100%', maxWidth: 580, maxHeight: '90vh', overflowY: 'auto', animation: 'fadeIn 0.2s ease' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
              <h2 style={{ fontSize: 18, fontFamily: 'var(--font-display)' }}>{editRisk ? 'Edit Risk' : 'Log New Risk'}</h2>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: 20 }}>✕</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <MF label="Risk Title" value={form.title} onChange={v => setForm(f => ({ ...f, title: v }))} placeholder="e.g. Unpatched critical server" />
              <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Describe the risk, potential impact, and context..." rows={3}
                style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)', padding: '10px 14px', fontSize: 14, resize: 'vertical', fontFamily: 'var(--font-body)', outline: 'none', width: '100%' }} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <MS label="Severity" value={form.severity} opts={SEVERITIES} onChange={v => setForm(f => ({ ...f, severity: v }))} />
                <MS label="Status" value={form.status} opts={STATUSES} onChange={v => setForm(f => ({ ...f, status: v }))} />
                <MS label="Category" value={form.category} opts={CATEGORIES} onChange={v => setForm(f => ({ ...f, category: v }))} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <MS label="Impact" value={form.impact} opts={IMPACT} onChange={v => setForm(f => ({ ...f, impact: v }))} />
                <MS label="Likelihood" value={form.likelihood} opts={LIKELIHOOD} onChange={v => setForm(f => ({ ...f, likelihood: v }))} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <MF label="Risk Owner" value={form.owner} onChange={v => setForm(f => ({ ...f, owner: v }))} placeholder="IT Ops / CISO" />
                <MF label="Due Date" value={form.dueDate} onChange={v => setForm(f => ({ ...f, dueDate: v }))} type="date" />
              </div>
              <MF label="Affected Assets (comma-separated)" value={form.affectedAssets} onChange={v => setForm(f => ({ ...f, affectedAssets: v }))} placeholder="Web Server 01, HR Database" />
              <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                <button className="btn btn-ghost" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setShowModal(false)}>Cancel</button>
                <button className="btn btn-primary" style={{ flex: 2, justifyContent: 'center', background: 'var(--accent-red)', color: 'white' }} onClick={handleSave} disabled={saving || !form.title}>
                  {saving ? 'Saving...' : editRisk ? 'Update Risk' : 'Log Risk'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
        @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.3; } }
      `}</style>
    </div>
  );
}

function RiskCard({ risk, canEdit, onEdit, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const sColor = SEV_COLORS[risk.severity] || '#8892a4';
  const sDim = SEV_DIM[risk.severity] || 'transparent';

  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden', borderColor: risk.severity === 'critical' ? 'rgba(255,51,102,0.25)' : 'var(--border)', transition: 'all 0.2s' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 0, cursor: 'pointer' }} onClick={() => setExpanded(!expanded)}>
        {/* Severity strip */}
        <div style={{ width: 4, alignSelf: 'stretch', background: sColor, flexShrink: 0 }}></div>
        <div style={{ flex: 1, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)', marginBottom: 4 }}>{risk.title}</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <span className={`badge badge-${risk.severity}`}>{risk.severity}</span>
              <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: STATUS_COLORS[risk.status], background: `${STATUS_COLORS[risk.status]}18`, padding: '2px 8px', borderRadius: 4, border: `1px solid ${STATUS_COLORS[risk.status]}30` }}>{risk.status?.replace('_', ' ')}</span>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{risk.category?.replace('_', ' ')}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 20, alignItems: 'center', fontSize: 12, color: 'var(--text-secondary)' }}>
            {risk.owner && <span>👤 {risk.owner}</span>}
            {risk.dueDate && <span style={{ color: new Date(risk.dueDate) < new Date() ? 'var(--accent-red)' : 'var(--text-secondary)' }}>📅 {new Date(risk.dueDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</span>}
          </div>
          <span style={{ fontSize: 12, color: 'var(--text-muted)', transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', flexShrink: 0 }}>▼</span>
        </div>
      </div>

      {expanded && (
        <div style={{ padding: '0 20px 20px 24px', borderTop: '1px solid var(--border)', background: 'var(--bg-elevated)', animation: 'fadeIn 0.2s ease' }}>
          <div style={{ paddingTop: 16, display: 'flex', gap: 24, flexWrap: 'wrap' }}>
            {risk.description && (
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7, flex: 2, minWidth: 200 }}>{risk.description}</p>
            )}
            <div style={{ flex: 1, minWidth: 160, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <DetailRow label="Impact" val={risk.impact} />
              <DetailRow label="Likelihood" val={risk.likelihood} />
              {risk.affectedAssets?.length > 0 && (
                <div>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase' }}>Affected Assets</span>
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 4 }}>
                    {risk.affectedAssets.map(a => <span key={a} style={{ fontSize: 11, background: 'var(--bg-card)', border: '1px solid var(--border)', padding: '2px 8px', borderRadius: 4, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>{a}</span>)}
                  </div>
                </div>
              )}
            </div>
            {canEdit && (
              <div style={{ display: 'flex', gap: 8, alignSelf: 'flex-start' }}>
                <button className="btn btn-ghost" style={{ fontSize: 12, padding: '6px 14px' }} onClick={onEdit}>Edit</button>
                <button className="btn btn-danger" style={{ fontSize: 12, padding: '6px 14px' }} onClick={onDelete}>Delete</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function DetailRow({ label, val }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
      <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', fontSize: 10 }}>{label}</span>
      <span style={{ color: 'var(--text-primary)', textTransform: 'capitalize' }}>{val}</span>
    </div>
  );
}

function RiskHeatmap({ risks }) {
  const LIKELIHOODS = ['Rare', 'Unlikely', 'Possible', 'Likely', 'Certain'];
  const IMPACTS = ['Low', 'Medium', 'High', 'Critical'];

  const countAt = (li, im) => {
    return risks.filter(r => {
      const lIdx = LIKELIHOOD.indexOf(r.likelihood);
      const iIdx = IMPACT.indexOf(r.impact);
      return lIdx === li && iIdx === im;
    }).length;
  };

  return (
    <div className="card">
      <h3 style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 24 }}>Risk Heatmap — Likelihood × Impact</h3>
      <div style={{ overflowX: 'auto' }}>
        <div style={{ minWidth: 500 }}>
          {/* Y-axis label */}
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 0, marginBottom: 8 }}>
            <div style={{ width: 80 }}></div>
            {IMPACTS.map(im => (
              <div key={im} style={{ flex: 1, textAlign: 'center', fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase', paddingBottom: 8 }}>{im}</div>
            ))}
          </div>
          {LIKELIHOODS.map((lh, li) => (
            <div key={lh} style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: 6 }}>
              <div style={{ width: 80, fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase', textAlign: 'right', paddingRight: 12 }}>{lh}</div>
              {IMPACTS.map((im, ii) => {
                const val = RISK_MATRIX[li][ii];
                const cnt = countAt(li, ii);
                const c = matrixColor(val);
                return (
                  <div key={im} style={{ flex: 1, aspectRatio: '1', margin: 3, borderRadius: 8, background: `${c}18`, border: `1px solid ${c}30`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', position: 'relative', transition: 'all 0.2s', cursor: cnt > 0 ? 'pointer' : 'default' }}
                    onMouseEnter={e => { e.currentTarget.style.background = `${c}30`; e.currentTarget.style.borderColor = `${c}60`; }}
                    onMouseLeave={e => { e.currentTarget.style.background = `${c}18`; e.currentTarget.style.borderColor = `${c}30`; }}>
                    <div style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: c, opacity: 0.5 }}>{val}</div>
                    {cnt > 0 && (
                      <div style={{ marginTop: 2, width: 22, height: 22, borderRadius: '50%', background: c, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#0a0e1a', boxShadow: `0 0 10px ${c}80` }}>
                        {cnt}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
          {/* Legend */}
          <div style={{ display: 'flex', gap: 20, marginTop: 24, paddingTop: 16, borderTop: '1px solid var(--border)', justifyContent: 'center', flexWrap: 'wrap' }}>
            {[['#00ff94', 'Low (1-3)'], ['#ffd700', 'Medium (4-8)'], ['#ff6b35', 'High (9-14)'], ['#ff3366', 'Critical (15-20)']].map(([c, l]) => (
              <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text-secondary)' }}>
                <div style={{ width: 12, height: 12, borderRadius: 3, background: `${c}30`, border: `1px solid ${c}60` }}></div>
                <span>{l}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function MF({ label, value, onChange, placeholder, type = 'text' }) {
  return (
    <div>
      <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', marginBottom: 6 }}>{label}</label>
      <input type={type} value={value || ''} onChange={e => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

function MS({ label, value, opts, onChange }) {
  return (
    <div>
      <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', marginBottom: 6 }}>{label}</label>
      <select value={value} onChange={e => onChange(e.target.value)}>
        {opts.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
      </select>
    </div>
  );
}

