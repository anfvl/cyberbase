import React, { useState, useEffect } from 'react';
import { assetsAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const ASSET_TYPES = ['server', 'workstation', 'network_device', 'cloud_service', 'iot_device', 'mobile', 'saas_app', 'database'];
const ASSET_STATUSES = ['active', 'inactive', 'compromised', 'decommissioned'];
const CRITICALITY = ['low', 'medium', 'high', 'critical'];

const TYPE_ICONS = {
  server: '⬡', workstation: '◈', network_device: '◉', cloud_service: '☁',
  iot_device: '⬢', mobile: '◎', saas_app: '⬟', database: '◫',
};

const STATUS_COLORS = {
  active: '#00ff94', inactive: '#8892a4', compromised: '#ff3366', decommissioned: '#4a5568'
};

const CRIT_COLORS = {
  low: '#00ff94', medium: '#ffd700', high: '#ff6b35', critical: '#ff3366'
};

const MOCK_ASSETS = [
  { _id: '1', name: 'Web Server 01', type: 'server', status: 'active', criticality: 'critical', ipAddress: '10.0.1.5', owner: 'IT Ops', isShadowIT: false, location: 'DC-Main', tags: ['production', 'public-facing'] },
  { _id: '2', name: 'Personal NAS', type: 'network_device', status: 'active', criticality: 'high', ipAddress: '192.168.1.42', owner: 'Unknown', isShadowIT: true, location: 'Office', tags: ['unmanaged'] },
  { _id: '3', name: 'Dropbox Business', type: 'saas_app', status: 'active', criticality: 'medium', ipAddress: null, owner: 'Marketing', isShadowIT: true, location: 'Cloud', tags: ['shadow-it', 'data-storage'] },
  { _id: '4', name: 'HR Database', type: 'database', status: 'active', criticality: 'critical', ipAddress: '10.0.2.20', owner: 'HR Dept', isShadowIT: false, location: 'DC-Main', tags: ['pii', 'regulated'] },
  { _id: '5', name: 'Dev Laptop MK', type: 'workstation', status: 'active', criticality: 'medium', ipAddress: '10.0.3.88', owner: 'M. Karim', isShadowIT: false, location: 'Remote', tags: ['developer'] },
  { _id: '6', name: 'AWS Lambda Prod', type: 'cloud_service', status: 'active', criticality: 'high', ipAddress: null, owner: 'DevOps', isShadowIT: false, location: 'AWS eu-west', tags: ['production'] },
  { _id: '7', name: 'Old Print Server', type: 'server', status: 'inactive', criticality: 'low', ipAddress: '10.0.1.99', owner: 'Unknown', isShadowIT: true, location: 'Office', tags: ['abandoned'] },
  { _id: '8', name: 'Security Camera Hub', type: 'iot_device', status: 'active', criticality: 'high', ipAddress: '192.168.2.10', owner: 'Facilities', isShadowIT: false, location: 'Office', tags: ['iot', 'physical-security'] },
];

const BLANK_FORM = { name: '', type: 'server', status: 'active', criticality: 'medium', ipAddress: '', owner: '', location: '', isShadowIT: false, tags: '' };

export default function AssetsPage() {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ type: '', status: '', criticality: '', shadow: '' });
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editAsset, setEditAsset] = useState(null);
  const [form, setForm] = useState(BLANK_FORM);
  const [saving, setSaving] = useState(false);
  const [view, setView] = useState('table'); // 'table' | 'grid'
  const { user } = useAuth();

  useEffect(() => {
    assetsAPI.getAll()
      .then(r => setAssets(r.data.data || []))
      .catch(() => setAssets(MOCK_ASSETS))
      .finally(() => setLoading(false));
  }, []);

  const filtered = assets.filter(a => {
    if (filter.type && a.type !== filter.type) return false;
    if (filter.status && a.status !== filter.status) return false;
    if (filter.criticality && a.criticality !== filter.criticality) return false;
    if (filter.shadow === 'yes' && !a.isShadowIT) return false;
    if (filter.shadow === 'no' && a.isShadowIT) return false;
    if (search && !`${a.name} ${a.owner} ${a.ipAddress}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const shadowCount = assets.filter(a => a.isShadowIT).length;
  const criticalCount = assets.filter(a => a.criticality === 'critical').length;
  const compromisedCount = assets.filter(a => a.status === 'compromised').length;

  const openCreate = () => { setEditAsset(null); setForm(BLANK_FORM); setShowModal(true); };
  const openEdit = (a) => { setEditAsset(a); setForm({ ...a, tags: Array.isArray(a.tags) ? a.tags.join(', ') : '' }); setShowModal(true); };

  const handleSave = async () => {
    setSaving(true);
    const payload = { ...form, tags: form.tags.split(',').map(t => t.trim()).filter(Boolean) };
    try {
      if (editAsset) {
        const r = await assetsAPI.update(editAsset._id, payload).catch(() => ({ data: { data: { ...editAsset, ...payload } } }));
        setAssets(prev => prev.map(a => a._id === editAsset._id ? (r.data.data || { ...editAsset, ...payload }) : a));
      } else {
        const r = await assetsAPI.create(payload).catch(() => ({ data: { data: { ...payload, _id: Date.now().toString() } } }));
        setAssets(prev => [...prev, r.data.data || { ...payload, _id: Date.now().toString() }]);
      }
      setShowModal(false);
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this asset?')) return;
    await assetsAPI.delete(id).catch(() => {});
    setAssets(prev => prev.filter(a => a._id !== id));
  };

  const canEdit = user?.role === 'ciso' || user?.role === 'analyst' || user?.role === 'admin';

  const Select = ({ k, opts, label }) => (
    <select value={filter[k]} onChange={e => setFilter(f => ({ ...f, [k]: e.target.value }))}
      style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', color: filter[k] ? 'var(--text-primary)' : 'var(--text-secondary)', padding: '8px 12px', fontSize: 12, fontFamily: 'var(--font-mono)', cursor: 'pointer', minWidth: 130 }}>
      <option value="">{label}</option>
      {opts.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
    </select>
  );

  return (
    <div style={{ padding: '32px 40px', animation: 'fadeIn 0.4s ease' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent-cyan)', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 6 }}>◉ ASSET INTELLIGENCE</div>
          <h1 style={{ fontSize: 30, fontWeight: 800, letterSpacing: '-0.03em' }}>Asset <span style={{ color: 'var(--accent-cyan)' }}>Map</span></h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: 4, fontSize: 13 }}>Discover, track, and manage your entire digital footprint</p>
        </div>
        {canEdit && (
          <button className="btn btn-primary" onClick={openCreate}>+ Register Asset</button>
        )}
      </div>

      {/* Stats strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'Total Assets', val: assets.length, color: 'var(--accent-cyan)', icon: '◈' },
          { label: 'Shadow IT', val: shadowCount, color: 'var(--accent-red)', icon: '⚠', warn: shadowCount > 0 },
          { label: 'Critical Assets', val: criticalCount, color: 'var(--accent-orange)', icon: '⬡' },
          { label: 'Compromised', val: compromisedCount, color: compromisedCount > 0 ? 'var(--accent-red)' : 'var(--text-muted)', icon: '◎' },
        ].map(({ label, val, color, icon, warn }) => (
          <div key={label} className="card" style={{ padding: '16px 20px', position: 'relative', overflow: 'hidden', cursor: warn ? 'pointer' : 'default' }}
            onClick={() => warn && setFilter(f => ({ ...f, shadow: 'yes' }))}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: color, opacity: warn ? 1 : 0.5 }}></div>
            {warn && <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: color, animation: 'pulse 2s ease infinite' }}></div>}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 20, color }}>{icon}</span>
              <div>
                <div style={{ fontSize: 26, fontWeight: 800, fontFamily: 'var(--font-display)', color, lineHeight: 1 }}>{val}</div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>{label}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Shadow IT alert */}
      {shadowCount > 0 && (
        <div style={{ background: 'rgba(255,107,53,0.06)', border: '1px solid rgba(255,107,53,0.25)', borderRadius: 'var(--radius-md)', padding: '14px 20px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ fontSize: 22 }}>⚠</span>
          <div>
            <span style={{ color: 'var(--accent-orange)', fontWeight: 600, fontSize: 14 }}>Shadow IT Detected — </span>
            <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
              {shadowCount} unmanaged assets found outside IT governance. These are your biggest blind spots and primary breach vectors.
            </span>
          </div>
          <button className="btn btn-ghost" style={{ marginLeft: 'auto', fontSize: 12, borderColor: 'rgba(255,107,53,0.3)', color: 'var(--accent-orange)' }}
            onClick={() => setFilter(f => ({ ...f, shadow: 'yes' }))}>View Shadow IT</button>
        </div>
      )}

      {/* Filters + search */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search assets..." style={{ width: 220, background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '8px 14px', fontSize: 13 }} />
        <Select k="type" opts={ASSET_TYPES} label="All Types" />
        <Select k="status" opts={ASSET_STATUSES} label="All Statuses" />
        <Select k="criticality" opts={CRITICALITY} label="All Criticality" />
        <select value={filter.shadow} onChange={e => setFilter(f => ({ ...f, shadow: e.target.value }))}
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', color: 'var(--text-secondary)', padding: '8px 12px', fontSize: 12, fontFamily: 'var(--font-mono)' }}>
          <option value="">All Assets</option>
          <option value="yes">Shadow IT Only</option>
          <option value="no">Managed Only</option>
        </select>
        {Object.values(filter).some(Boolean) && (
          <button className="btn btn-ghost" style={{ fontSize: 12 }} onClick={() => setFilter({ type: '', status: '', criticality: '', shadow: '' })}>✕ Clear Filters</button>
        )}
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
          {['table', 'grid'].map(v => (
            <button key={v} onClick={() => setView(v)} style={{ padding: '8px 14px', background: view === v ? 'var(--accent-cyan-dim)' : 'transparent', border: `1px solid ${view === v ? 'var(--border-accent)' : 'var(--border)'}`, borderRadius: 'var(--radius-sm)', color: view === v ? 'var(--accent-cyan)' : 'var(--text-secondary)', fontSize: 12, fontFamily: 'var(--font-mono)' }}>
              {v === 'table' ? '☰ Table' : '⊞ Grid'}
            </button>
          ))}
        </div>
        <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{filtered.length} results</span>
      </div>

      {/* Table view */}
      {view === 'table' && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Asset', 'Type', 'Status', 'Criticality', 'IP / Location', 'Owner', 'Tags', ''].map(h => (
                  <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ padding: 40, textAlign: 'center', color: 'var(--text-secondary)' }}>
                  <div style={{ width: 32, height: 32, border: '2px solid var(--accent-cyan)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }}></div>
                </td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} style={{ padding: 40, textAlign: 'center', color: 'var(--text-secondary)', fontSize: 14 }}>No assets found. Register your first asset →</td></tr>
              ) : filtered.map(asset => (
                <tr key={asset._id} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.15s' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-elevated)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 18, color: asset.isShadowIT ? 'var(--accent-orange)' : 'var(--text-muted)' }}>{TYPE_ICONS[asset.type] || '◈'}</span>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)' }}>{asset.name}</div>
                        {asset.isShadowIT && <div style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--accent-orange)', marginTop: 2 }}>⚠ SHADOW IT</div>}
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)', background: 'var(--bg-elevated)', padding: '3px 8px', borderRadius: 4 }}>{asset.type?.replace('_', ' ')}</span>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: STATUS_COLORS[asset.status] }}>
                      <span style={{ width: 7, height: 7, borderRadius: '50%', background: STATUS_COLORS[asset.status], boxShadow: asset.status === 'active' ? `0 0 6px ${STATUS_COLORS[asset.status]}` : 'none' }}></span>
                      {asset.status}
                    </span>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <span className={`badge badge-${asset.criticality}`}>{asset.criticality}</span>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-secondary)' }}>{asset.ipAddress || '—'}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{asset.location}</div>
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: 13, color: 'var(--text-secondary)' }}>{asset.owner || '—'}</td>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      {(asset.tags || []).slice(0, 2).map(t => (
                        <span key={t} style={{ fontSize: 10, fontFamily: 'var(--font-mono)', background: 'var(--bg-elevated)', border: '1px solid var(--border)', padding: '2px 6px', borderRadius: 3, color: 'var(--text-muted)' }}>{t}</span>
                      ))}
                    </div>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    {canEdit && (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-ghost" style={{ padding: '5px 10px', fontSize: 11 }} onClick={() => openEdit(asset)}>Edit</button>
                        <button className="btn btn-danger" style={{ padding: '5px 10px', fontSize: 11 }} onClick={() => handleDelete(asset._id)}>Del</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Grid view */}
      {view === 'grid' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
          {filtered.map(asset => (
            <div key={asset._id} className="card" style={{ position: 'relative', overflow: 'hidden', borderColor: asset.isShadowIT ? 'rgba(255,107,53,0.3)' : asset.status === 'compromised' ? 'rgba(255,51,102,0.3)' : 'var(--border)' }}>
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: CRIT_COLORS[asset.criticality] }}></div>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
                <span style={{ fontSize: 28, color: asset.isShadowIT ? 'var(--accent-orange)' : 'var(--text-muted)' }}>{TYPE_ICONS[asset.type] || '◈'}</span>
                <span className={`badge badge-${asset.criticality}`}>{asset.criticality}</span>
              </div>
              <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{asset.name}</div>
              {asset.isShadowIT && <div style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--accent-orange)', marginBottom: 8 }}>⚠ SHADOW IT — UNMANAGED</div>}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Status</span>
                  <span style={{ color: STATUS_COLORS[asset.status] }}>● {asset.status}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Owner</span><span style={{ color: 'var(--text-primary)' }}>{asset.owner || 'Unknown'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Location</span><span>{asset.location || '—'}</span>
                </div>
                {asset.ipAddress && <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>IP</span><span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{asset.ipAddress}</span>
                </div>}
              </div>
              {canEdit && (
                <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                  <button className="btn btn-ghost" style={{ flex: 1, justifyContent: 'center', fontSize: 12 }} onClick={() => openEdit(asset)}>Edit</button>
                  <button className="btn btn-danger" style={{ padding: '8px 14px', fontSize: 12 }} onClick={() => handleDelete(asset._id)}>✕</button>
                </div>
              )}
            </div>
          ))}
          {canEdit && (
            <div onClick={openCreate} className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 180, border: '1px dashed var(--border)', cursor: 'pointer', color: 'var(--text-muted)', transition: 'all 0.2s' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent-cyan)'; e.currentTarget.style.color = 'var(--accent-cyan)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-muted)'; }}>
              <span style={{ fontSize: 32, marginBottom: 8 }}>+</span>
              <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)' }}>Register Asset</span>
            </div>
          )}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(7,11,20,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20, backdropFilter: 'blur(4px)' }}
          onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="card" style={{ width: '100%', maxWidth: 560, maxHeight: '90vh', overflowY: 'auto', animation: 'fadeIn 0.2s ease' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
              <h2 style={{ fontSize: 18, fontFamily: 'var(--font-display)' }}>{editAsset ? 'Edit Asset' : 'Register New Asset'}</h2>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: 20, lineHeight: 1 }}>✕</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <ModalField label="Asset Name" value={form.name} onChange={v => setForm(f => ({ ...f, name: v }))} placeholder="e.g. Production Web Server" />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <ModalSelect label="Type" value={form.type} opts={ASSET_TYPES} onChange={v => setForm(f => ({ ...f, type: v }))} />
                <ModalSelect label="Status" value={form.status} opts={ASSET_STATUSES} onChange={v => setForm(f => ({ ...f, status: v }))} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <ModalSelect label="Criticality" value={form.criticality} opts={CRITICALITY} onChange={v => setForm(f => ({ ...f, criticality: v }))} />
                <ModalField label="IP Address" value={form.ipAddress} onChange={v => setForm(f => ({ ...f, ipAddress: v }))} placeholder="192.168.1.1" />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <ModalField label="Owner / Department" value={form.owner} onChange={v => setForm(f => ({ ...f, owner: v }))} placeholder="IT Ops" />
                <ModalField label="Location" value={form.location} onChange={v => setForm(f => ({ ...f, location: v }))} placeholder="DC-Main / Cloud / Office" />
              </div>

              <ModalField label="Tags (comma-separated)" value={form.tags} onChange={v => setForm(f => ({ ...f, tags: v }))} placeholder="production, public-facing, pii" />

              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', padding: '12px 14px', background: form.isShadowIT ? 'rgba(255,107,53,0.08)' : 'var(--bg-elevated)', border: `1px solid ${form.isShadowIT ? 'rgba(255,107,53,0.3)' : 'var(--border)'}`, borderRadius: 'var(--radius-sm)', transition: 'all 0.2s' }}>
                <input type="checkbox" checked={form.isShadowIT} onChange={e => setForm(f => ({ ...f, isShadowIT: e.target.checked }))} style={{ width: 16, height: 16, accentColor: 'var(--accent-orange)', cursor: 'pointer' }} />
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: form.isShadowIT ? 'var(--accent-orange)' : 'var(--text-primary)' }}>Shadow IT / Unmanaged Asset</div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>Not governed by IT policy — high risk vector</div>
                </div>
              </label>

              <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                <button className="btn btn-ghost" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setShowModal(false)}>Cancel</button>
                <button className="btn btn-primary" style={{ flex: 2, justifyContent: 'center' }} onClick={handleSave} disabled={saving || !form.name}>
                  {saving ? 'Saving...' : editAsset ? 'Update Asset' : 'Register Asset'}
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

function ModalField({ label, value, onChange, placeholder, type = 'text' }) {
  return (
    <div>
      <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', marginBottom: 6 }}>{label}</label>
      <input type={type} value={value || ''} onChange={e => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

function ModalSelect({ label, value, opts, onChange }) {
  return (
    <div>
      <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', marginBottom: 6 }}>{label}</label>
      <select value={value} onChange={e => onChange(e.target.value)}>
        {opts.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
      </select>
    </div>
  );
}
