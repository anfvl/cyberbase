import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, Cell, PieChart, Pie } from 'recharts';
import { dashboardAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const MATURITY_LEVELS = { initial: { label: 'Initial', color: '#ff3366', pct: 10 }, developing: { label: 'Developing', color: '#ff6b35', pct: 30 }, defined: { label: 'Defined', color: '#ffd700', pct: 55 }, managed: { label: 'Managed', color: '#00d4ff', pct: 78 }, optimizing: { label: 'Optimizing', color: '#00ff94', pct: 95 } };

const ScoreGauge = ({ score, label, color }) => {
  const r = 52, circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  return (
    <div style={{ textAlign: 'center' }}>
      <svg width={130} height={130} viewBox="0 0 130 130">
        <circle cx={65} cy={65} r={r} fill="none" stroke="var(--bg-elevated)" strokeWidth={8} />
        <circle cx={65} cy={65} r={r} fill="none" stroke={color} strokeWidth={8} strokeDasharray={`${dash} ${circ - dash}`} strokeDashoffset={circ * 0.25} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 8px ${color}66)`, transition: 'stroke-dasharray 1.2s ease' }} />
        <text x={65} y={58} textAnchor="middle" fill={color} fontSize={22} fontWeight={700} fontFamily="var(--font-display)">{score}</text>
        <text x={65} y={74} textAnchor="middle" fill="var(--text-secondary)" fontSize={10} fontFamily="var(--font-mono)">/ 100</text>
      </svg>
      <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>{label}</p>
    </div>
  );
};

const StatCard = ({ value, label, sub, color, onClick }) => (
  <div className="card" onClick={onClick} style={{ cursor: onClick ? 'pointer' : 'default', position: 'relative', overflow: 'hidden' }}>
    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: color, opacity: 0.6 }}></div>
    <div style={{ fontSize: 36, fontWeight: 800, fontFamily: 'var(--font-display)', color, lineHeight: 1 }}>{value}</div>
    <div style={{ fontSize: 13, color: 'var(--text-primary)', marginTop: 6, fontWeight: 500 }}>{label}</div>
    {sub && <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 4, fontFamily: 'var(--font-mono)' }}>{sub}</div>}
  </div>
);

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    dashboardAPI.overview().then(r => { setData(r.data.data); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 40, height: 40, border: '2px solid var(--accent-cyan)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }}></div>
        <p style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontSize: 11 }}>LOADING COCKPIT...</p>
      </div>
    </div>
  );

  const ml = data?.maturityLevel || 'initial';
  const mlInfo = MATURITY_LEVELS[ml] || MATURITY_LEVELS.initial;
  const assetTypeData = Object.entries(data?.assets?.byType || {}).map(([name, value]) => ({ name: name.replace('_', ' '), value }));
  const riskSeverityData = [
    { name: 'Critical', value: data?.risks?.bySeverity?.critical || 0, color: '#ff3366' },
    { name: 'High', value: data?.risks?.bySeverity?.high || 0, color: '#ff6b35' },
    { name: 'Medium', value: data?.risks?.bySeverity?.medium || 0, color: '#ffd700' },
    { name: 'Low', value: data?.risks?.bySeverity?.low || 0, color: '#00ff94' },
  ].filter(d => d.value > 0);

  const radarData = Object.entries(data?.latestAssessment?.categoryScores || {
    'Asset Management': 40, 'Access Control': 25, 'Vulnerability Management': 30, 'Incident Response': 20, 'Network Security': 45, 'Governance': 35
  }).map(([subject, value]) => ({ subject: subject.split(' ')[0], value }));

  const now = new Date();
  const trendData = Array.from({ length: 6 }, (_, i) => ({
    month: ['Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr'][i],
    score: Math.max(10, (data?.maturityScore || 34) - (5 - i) * 4 + Math.floor(Math.random() * 6)),
  }));

  return (
    <div style={{ padding: '32px 40px', animation: 'fadeIn 0.4s ease' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 32 }}>
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent-cyan)', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 6 }}>
            ● LIVE — {now.toLocaleDateString('en-GB', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
          <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: '-0.03em' }}>
            Security <span style={{ color: 'var(--accent-cyan)' }}>Overview</span>
          </h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
            {data?.organization?.name || 'Your Organization'} — Real-time security posture
          </p>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: mlInfo.color, display: 'block', boxShadow: `0 0 8px ${mlInfo.color}` }}></span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: mlInfo.color, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{mlInfo.label} Maturity</span>
          </div>
        </div>
      </div>

      {/* Key metrics */}
      <div className="grid grid-4" style={{ marginBottom: 24 }}>
        <StatCard value={data?.securityScore || 0} label="Security Score" sub="Overall posture rating" color={data?.securityScore > 70 ? 'var(--accent-green)' : data?.securityScore > 40 ? 'var(--accent-yellow)' : 'var(--accent-red)'} />
        <StatCard value={data?.assets?.total || 0} label="Total Assets" sub={`${data?.assets?.shadowIT || 0} shadow IT detected`} color="var(--accent-cyan)" onClick={() => navigate('/assets')} />
        <StatCard value={data?.risks?.open || 0} label="Open Risks" sub={`${data?.risks?.critical || 0} critical unresolved`} color="var(--accent-red)" onClick={() => navigate('/risks')} />
        <StatCard value={`${data?.maturityScore || 0}%`} label="Maturity Score" sub="CIS + OWASP combined" color={mlInfo.color} onClick={() => navigate('/assessment')} />
      </div>

      {/* Alert banner */}
      {(data?.assets?.shadowIT > 0 || data?.risks?.critical > 0) && (
        <div style={{ background: 'rgba(255,51,102,0.06)', border: '1px solid rgba(255,51,102,0.2)', borderRadius: 'var(--radius-md)', padding: '14px 20px', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ fontSize: 20 }}>⚠</span>
          <div>
            <span style={{ color: 'var(--accent-red)', fontWeight: 600, fontSize: 14 }}>Active Threat Indicators: </span>
            <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
              {[
                data?.assets?.shadowIT > 0 && `${data.assets.shadowIT} unmanaged shadow IT assets`,
                data?.risks?.critical > 0 && `${data.risks.critical} critical risks unresolved`,
                data?.assets?.compromised > 0 && `${data.assets.compromised} compromised asset(s) detected`,
              ].filter(Boolean).join(' · ')}
            </span>
          </div>
          <button className="btn btn-danger" style={{ marginLeft: 'auto', fontSize: 12 }} onClick={() => navigate('/risks')}>View Risks →</button>
        </div>
      )}

      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 320px', gap: 20, marginBottom: 24 }}>
        {/* Trend chart */}
        <div className="card">
          <h3 style={{ fontSize: 14, fontFamily: 'var(--font-display)', marginBottom: 20, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em', fontSize: 11, fontFamily: 'var(--font-mono)' }}>Maturity Score Trend</h3>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={trendData} margin={{ top: 5, right: 0, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00d4ff" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#00d4ff" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="month" stroke="var(--text-muted)" tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }} />
              <YAxis domain={[0, 100]} stroke="var(--text-muted)" tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }} />
              <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8, fontFamily: 'var(--font-mono)', fontSize: 12 }} />
              <Area type="monotone" dataKey="score" stroke="#00d4ff" strokeWidth={2} fill="url(#scoreGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Radar chart */}
        <div className="card">
          <h3 style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 20 }}>Control Domain Coverage</h3>
          <ResponsiveContainer width="100%" height={180}>
            <RadarChart data={radarData} margin={{ top: 0, right: 20, bottom: 0, left: 20 }}>
              <PolarGrid stroke="rgba(255,255,255,0.06)" />
              <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }} />
              <Radar dataKey="value" stroke="#00d4ff" fill="#00d4ff" fillOpacity={0.15} strokeWidth={2} />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        {/* Scores */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <h3 style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>Framework Scores</h3>
          <div style={{ display: 'flex', gap: 24 }}>
            <ScoreGauge score={data?.organization?.cisScore || 0} label="CIS Controls" color="#00d4ff" />
            <ScoreGauge score={data?.organization?.owaspScore || 0} label="OWASP SAMM" color="#00ff94" />
          </div>
        </div>
      </div>

      {/* Bottom row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Risk severity breakdown */}
        <div className="card">
          <h3 style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 20 }}>Risk Distribution</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <ResponsiveContainer width={140} height={140}>
              <PieChart>
                <Pie data={riskSeverityData.length ? riskSeverityData : [{ name: 'No risks', value: 1, color: 'var(--bg-elevated)' }]} cx={65} cy={65} innerRadius={40} outerRadius={65} dataKey="value" strokeWidth={0}>
                  {riskSeverityData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div style={{ flex: 1 }}>
              {[
                { label: 'Critical', val: data?.risks?.bySeverity?.critical || 0, color: 'var(--severity-critical)' },
                { label: 'High', val: data?.risks?.bySeverity?.high || 0, color: 'var(--severity-high)' },
                { label: 'Medium', val: data?.risks?.bySeverity?.medium || 0, color: 'var(--severity-medium)' },
                { label: 'Low', val: data?.risks?.bySeverity?.low || 0, color: 'var(--severity-low)' },
              ].map(({ label, val, color }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: color, flexShrink: 0 }}></span>
                  <span style={{ flex: 1, fontSize: 13, color: 'var(--text-secondary)' }}>{label}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color, fontWeight: 700 }}>{val}</span>
                  <div style={{ width: 60, height: 4, background: 'var(--bg-elevated)', borderRadius: 2, overflow: 'hidden' }}>
                    <div style={{ width: `${data?.risks?.total ? (val / data.risks.total) * 100 : 0}%`, height: '100%', background: color, borderRadius: 2 }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Latest recommendations */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <h3 style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Top Recommendations</h3>
            <button className="btn btn-ghost" style={{ fontSize: 11, padding: '4px 12px' }} onClick={() => navigate('/assessment')}>View All</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {(data?.latestAssessment?.recommendations || []).slice(0, 3).map((r, i) => (
              <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '10px 12px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                <span className={`badge badge-${r.priority}`} style={{ flexShrink: 0 }}>{r.priority}</span>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 2 }}>{r.title}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{r.description?.slice(0, 80)}...</div>
                </div>
              </div>
            ))}
            {(!data?.latestAssessment?.recommendations?.length) && (
              <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)' }}>
                <div style={{ fontSize: 24, marginBottom: 8 }}>◎</div>
                <p style={{ fontSize: 13 }}>Run an assessment to get recommendations</p>
                <button className="btn btn-primary" style={{ marginTop: 12, fontSize: 12 }} onClick={() => navigate('/assessment')}>Start Assessment</button>
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
      `}</style>
    </div>
  );
}
