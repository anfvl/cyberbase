import React, { useState, useEffect } from 'react';
import { assessmentsAPI } from '../utils/api';
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer } from 'recharts';
import { useAuth } from '../context/AuthContext';

const CIS_QUESTIONS = [
  // Asset Management
  { id: 'cis_1', category: 'Asset Management', framework: 'CIS', control: 'CIS 1', weight: 2, text: 'Do you maintain an up-to-date inventory of all hardware assets (servers, workstations, network devices, IoT)?', options: [{ val: 0, label: 'No inventory exists' }, { val: 1, label: 'Partial, manually maintained' }, { val: 2, label: 'Complete, regularly updated' }, { val: 3, label: 'Automated discovery with continuous monitoring' }] },
  { id: 'cis_2', category: 'Asset Management', framework: 'CIS', control: 'CIS 2', weight: 2, text: 'Do you maintain an inventory of authorized software across all systems?', options: [{ val: 0, label: 'No software inventory' }, { val: 1, label: 'Known software only, incomplete' }, { val: 2, label: 'Full inventory with authorization process' }, { val: 3, label: 'Automated software allowlisting enforced' }] },

  // Access Control
  { id: 'cis_3', category: 'Access Control', framework: 'CIS', control: 'CIS 5', weight: 3, text: 'Is multi-factor authentication (MFA) enforced for all privileged accounts and remote access?', options: [{ val: 0, label: 'No MFA anywhere' }, { val: 1, label: 'MFA on some accounts only' }, { val: 2, label: 'MFA on all privileged accounts' }, { val: 3, label: 'MFA on all accounts, phishing-resistant' }] },
  { id: 'cis_4', category: 'Access Control', framework: 'CIS', control: 'CIS 6', weight: 2, text: 'Do you enforce the principle of least privilege — users only have access required for their role?', options: [{ val: 0, label: 'No access control policy' }, { val: 1, label: 'Informal, role-based' }, { val: 2, label: 'Formal RBAC with regular review' }, { val: 3, label: 'Zero-trust with continuous validation' }] },

  // Vulnerability Management
  { id: 'cis_5', category: 'Vulnerability Management', framework: 'CIS', control: 'CIS 7', weight: 3, text: 'How regularly do you perform vulnerability scans on your assets?', options: [{ val: 0, label: 'Never or only after incidents' }, { val: 1, label: 'Ad-hoc / annual' }, { val: 2, label: 'Monthly automated scans' }, { val: 3, label: 'Continuous scanning with SLA-based patching' }] },
  { id: 'cis_6', category: 'Vulnerability Management', framework: 'CIS', control: 'CIS 7', weight: 2, text: 'Do you have a defined patch management process with SLAs based on severity?', options: [{ val: 0, label: 'No formal patching process' }, { val: 1, label: 'Best effort, no SLAs' }, { val: 2, label: 'Defined SLAs for critical patches' }, { val: 3, label: 'Automated patching with compliance tracking' }] },

  // Network Security
  { id: 'cis_7', category: 'Network Security', framework: 'CIS', control: 'CIS 12', weight: 2, text: 'Is your network segmented to prevent lateral movement between sensitive and general systems?', options: [{ val: 0, label: 'Flat network, no segmentation' }, { val: 1, label: 'Basic VLAN separation' }, { val: 2, label: 'Tiered segmentation with DMZ' }, { val: 3, label: 'Micro-segmentation with zero-trust networking' }] },
  { id: 'cis_8', category: 'Network Security', framework: 'CIS', control: 'CIS 13', weight: 2, text: 'Do you monitor network traffic for anomalies and potential intrusions (IDS/IPS/SIEM)?', options: [{ val: 0, label: 'No network monitoring' }, { val: 1, label: 'Basic firewall logs only' }, { val: 2, label: 'IDS/IPS deployed with alerts' }, { val: 3, label: 'Full SIEM with 24/7 SOC monitoring' }] },

  // Incident Response
  { id: 'cis_9', category: 'Incident Response', framework: 'CIS', control: 'CIS 17', weight: 3, text: 'Do you have a documented and tested Incident Response Plan (IRP)?', options: [{ val: 0, label: 'No IR plan exists' }, { val: 1, label: 'Draft plan, never tested' }, { val: 2, label: 'Documented and reviewed annually' }, { val: 3, label: 'Tested quarterly with tabletop exercises' }] },
  { id: 'cis_10', category: 'Incident Response', framework: 'CIS', control: 'CIS 11', weight: 2, text: 'Are critical systems and data backed up with a tested recovery procedure?', options: [{ val: 0, label: 'No backup strategy' }, { val: 1, label: 'Backups exist but untested' }, { val: 2, label: 'Regular backups with documented recovery' }, { val: 3, label: 'Automated backups, tested RPO/RTO validated' }] },

  // Governance
  { id: 'cis_11', category: 'Governance', framework: 'CIS', control: 'CIS 14', weight: 2, text: 'Do you have a formal security awareness training program for all employees?', options: [{ val: 0, label: 'No security training' }, { val: 1, label: 'Ad-hoc training only' }, { val: 2, label: 'Annual mandatory training' }, { val: 3, label: 'Role-based training with phishing simulation' }] },
  { id: 'cis_12', category: 'Governance', framework: 'CIS', control: 'CIS 18', weight: 2, text: 'Is there a defined and communicated security policy governing acceptable use, data handling, and third-party access?', options: [{ val: 0, label: 'No security policies' }, { val: 1, label: 'Some policies, informal' }, { val: 2, label: 'Documented policies, communicated to staff' }, { val: 3, label: 'Policies with evidence of compliance' }] },
];

const CATEGORIES = [...new Set(CIS_QUESTIONS.map(q => q.category))];

const MATURITY_BANDS = [
  { min: 0, max: 20, level: 'Initial', color: '#ff3366', desc: 'Cybersecurity is ad-hoc. Significant blind spots in all domains. Immediate action required.' },
  { min: 21, max: 40, level: 'Developing', color: '#ff6b35', desc: 'Some controls exist but are inconsistent. Basic hygiene gaps create serious exposure.' },
  { min: 41, max: 60, level: 'Defined', color: '#ffd700', desc: 'Policies exist and are followed in most areas. Improvements needed in monitoring and response.' },
  { min: 61, max: 80, level: 'Managed', color: '#00d4ff', desc: 'Security is measured and managed. Focus on automation and continuous improvement.' },
  { min: 81, max: 100, level: 'Optimizing', color: '#00ff94', desc: 'Industry-leading security posture. Continuous improvement and proactive threat management.' },
];

function getMaturityBand(score) {
  return MATURITY_BANDS.find(b => score >= b.min && score <= b.max) || MATURITY_BANDS[0];
}

function calcScore(answers) {
  if (!Object.keys(answers).length) return 0;
  const total = CIS_QUESTIONS.reduce((sum, q) => sum + q.weight * 3, 0);
  const achieved = CIS_QUESTIONS.reduce((sum, q) => sum + (answers[q.id] ?? 0) * q.weight, 0);
  return Math.round((achieved / total) * 100);
}

function calcCategoryScores(answers) {
  return CATEGORIES.map(cat => {
    const qs = CIS_QUESTIONS.filter(q => q.category === cat);
    const total = qs.reduce((s, q) => s + q.weight * 3, 0);
    const achieved = qs.reduce((s, q) => s + (answers[q.id] ?? 0) * q.weight, 0);
    return { subject: cat.split(' ')[0], fullName: cat, value: Math.round((achieved / total) * 100) };
  });
}

function generateRecs(answers) {
  const recs = [];
  CIS_QUESTIONS.forEach(q => {
    const val = answers[q.id] ?? -1;
    if (val === -1) return;
    if (val === 0) recs.push({ priority: 'critical', control: q.control, category: q.category, title: `Implement ${q.category}: ${q.control}`, description: `You have no control for: "${q.text.slice(0, 80)}..." — this is a fundamental gap.` });
    else if (val === 1) recs.push({ priority: 'high', control: q.control, category: q.category, title: `Strengthen ${q.control} Controls`, description: `Partial implementation detected. Formalize and expand your approach to "${q.text.slice(0, 70)}..."` });
  });
  return recs.sort((a, b) => (a.priority === 'critical' ? -1 : 1)).slice(0, 8);
}

export default function AssessmentPage() {
  const [answers, setAnswers] = useState({});
  const [phase, setPhase] = useState('intro'); // intro | questions | results
  const [currentQ, setCurrentQ] = useState(0);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    assessmentsAPI.getAll()
      .then(r => setHistory(r.data.data || []))
      .catch(() => {})
      .finally(() => setLoadingHistory(false));
  }, []);

  const score = calcScore(answers);
  const catScores = calcCategoryScores(answers);
  const maturity = getMaturityBand(score);
  const recs = generateRecs(answers);
  const answered = Object.keys(answers).length;

  const handleAnswer = (qId, val) => {
    setAnswers(prev => ({ ...prev, [qId]: val }));
    setTimeout(() => {
      if (currentQ < CIS_QUESTIONS.length - 1) setCurrentQ(q => q + 1);
      else setPhase('results');
    }, 300);
  };

  const handleSubmit = async () => {
    const payload = {
      type: 'cis_controls',
      answers: CIS_QUESTIONS.map(q => ({ questionId: q.id, score: answers[q.id] ?? 0 })),
      maturityScore: score,
      maturityLevel: maturity.level.toLowerCase(),
      categoryScores: Object.fromEntries(catScores.map(c => [c.fullName, c.value])),
      recommendations: recs,
    };
    await assessmentsAPI.create(payload).catch(() => {});
    setHistory(prev => [{ ...payload, createdAt: new Date().toISOString() }, ...prev]);
  };

  const reset = () => { setAnswers({}); setCurrentQ(0); setPhase('intro'); };

  return (
    <div style={{ padding: '32px 40px', animation: 'fadeIn 0.4s ease', maxWidth: 1100, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent-green)', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 6 }}>◎ MATURITY ASSESSMENT</div>
        <h1 style={{ fontSize: 30, fontWeight: 800, letterSpacing: '-0.03em' }}>Security <span style={{ color: 'var(--accent-green)' }}>Assessment</span></h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: 4, fontSize: 13 }}>Evaluate your posture against CIS Controls v8 — get actionable guidance without the jargon</p>
      </div>

      {phase === 'intro' && <IntroPhase onStart={() => setPhase('questions')} history={history} loading={loadingHistory} user={user} />}

      {phase === 'questions' && (
        <QuestionsPhase
          questions={CIS_QUESTIONS}
          currentQ={currentQ}
          answers={answers}
          onAnswer={handleAnswer}
          onBack={() => currentQ > 0 ? setCurrentQ(q => q - 1) : setPhase('intro')}
          onJump={setCurrentQ}
          onFinish={() => setPhase('results')}
        />
      )}

      {phase === 'results' && (
        <ResultsPhase
          score={score}
          maturity={maturity}
          catScores={catScores}
          recs={recs}
          answered={answered}
          total={CIS_QUESTIONS.length}
          onReset={reset}
          onSave={handleSubmit}
          onReview={() => setPhase('questions')}
        />
      )}

      <style>{`
        @keyframes fadeIn { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
        @keyframes slideIn { from { opacity:0; transform:translateX(20px); } to { opacity:1; transform:translateX(0); } }
        @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.5; } }
      `}</style>
    </div>
  );
}

function IntroPhase({ onStart, history, loading, user }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
      <div>
        <div className="card" style={{ marginBottom: 20, background: 'linear-gradient(135deg, rgba(0,255,148,0.06) 0%, var(--bg-card) 100%)', borderColor: 'rgba(0,255,148,0.15)' }}>
          <div style={{ fontSize: 36, marginBottom: 16 }}>◎</div>
          <h2 style={{ fontSize: 22, marginBottom: 12, fontFamily: 'var(--font-display)' }}>CIS Controls Assessment</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.7, marginBottom: 20 }}>
            Answer <strong style={{ color: 'var(--text-primary)' }}>{CIS_QUESTIONS.length} questions</strong> across {CATEGORIES.length} security domains based on CIS Controls v8. Get your maturity score, radar chart, and prioritized remediation roadmap — in plain language.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 }}>
            {CATEGORIES.map(cat => (
              <div key={cat} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent-green)', flexShrink: 0 }}></span>
                <span style={{ color: 'var(--text-secondary)' }}>{cat}</span>
              </div>
            ))}
          </div>
          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '14px', fontSize: 15, background: 'var(--accent-green)', color: '#0a0e1a' }} onClick={onStart}>
            Start Assessment →
          </button>
        </div>

        {/* Maturity levels legend */}
        <div className="card">
          <h3 style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 16 }}>Maturity Scale</h3>
          {MATURITY_BANDS.map(b => (
            <div key={b.level} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 12 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: b.color, flexShrink: 0, marginTop: 5, boxShadow: `0 0 6px ${b.color}` }}></div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: b.color }}>{b.level} <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 11 }}>({b.min}–{b.max}%)</span></div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{b.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <h3 style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Assessment History</h3>
          </div>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>Loading...</div>
          ) : history.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>
              <div style={{ fontSize: 32, marginBottom: 12, opacity: 0.3 }}>◎</div>
              <p style={{ fontSize: 13 }}>No assessments completed yet.<br />Start your first assessment to baseline your security posture.</p>
            </div>
          ) : history.slice(0, 5).map((h, i) => {
            const band = getMaturityBand(h.maturityScore || 0);
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '14px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', marginBottom: 10, border: '1px solid var(--border)' }}>
                <div style={{ width: 44, height: 44, borderRadius: '50%', border: `2px solid ${band.color}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 15, color: band.color }}>{h.maturityScore || 0}</span>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 13, color: band.color }}>{band.level} Maturity</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                    {new Date(h.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </div>
                </div>
                <div style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase' }}>{h.type?.replace('_', ' ')}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function QuestionsPhase({ questions, currentQ, answers, onAnswer, onBack, onJump, onFinish }) {
  const q = questions[currentQ];
  const progress = ((currentQ + 1) / questions.length) * 100;
  const answeredCount = Object.keys(answers).length;

  return (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      {/* Progress bar */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent-green)' }}>Question {currentQ + 1} of {questions.length}</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>{answeredCount} answered · {Math.round(progress)}% complete</span>
        </div>
        <div style={{ height: 4, background: 'var(--bg-elevated)', borderRadius: 2, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${progress}%`, background: 'linear-gradient(90deg, var(--accent-green), var(--accent-cyan))', borderRadius: 2, transition: 'width 0.4s ease' }}></div>
        </div>
        {/* Category dots */}
        <div style={{ display: 'flex', gap: 4, marginTop: 10, flexWrap: 'wrap' }}>
          {questions.map((qi, i) => (
            <button key={i} onClick={() => onJump(i)}
              style={{ width: 24, height: 24, borderRadius: 4, border: `1px solid ${i === currentQ ? 'var(--accent-green)' : answers[qi.id] !== undefined ? 'rgba(0,255,148,0.3)' : 'var(--border)'}`, background: i === currentQ ? 'rgba(0,255,148,0.2)' : answers[qi.id] !== undefined ? 'rgba(0,255,148,0.1)' : 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontFamily: 'var(--font-mono)', color: i === currentQ ? 'var(--accent-green)' : answers[qi.id] !== undefined ? 'rgba(0,255,148,0.7)' : 'var(--text-muted)', cursor: 'pointer', transition: 'all 0.15s', padding: 0 }}>
              {i + 1}
            </button>
          ))}
        </div>
      </div>

      {/* Question card */}
      <div key={currentQ} className="card" style={{ animation: 'slideIn 0.25s ease', marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 20 }}>
          <div style={{ background: 'var(--accent-green-dim)', border: '1px solid rgba(0,255,148,0.2)', borderRadius: 'var(--radius-sm)', padding: '4px 10px', fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--accent-green)', textTransform: 'uppercase', flexShrink: 0 }}>{q.category}</div>
          <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '4px 10px', fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', flexShrink: 0 }}>{q.control}</div>
          {q.weight === 3 && <div style={{ background: 'rgba(255,51,102,0.1)', border: '1px solid rgba(255,51,102,0.2)', borderRadius: 'var(--radius-sm)', padding: '4px 10px', fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--accent-red)', flexShrink: 0 }}>HIGH WEIGHT</div>}
        </div>

        <h2 style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.4, marginBottom: 28, fontFamily: 'var(--font-display)' }}>{q.text}</h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {q.options.map((opt, i) => {
            const isSelected = answers[q.id] === opt.val;
            const levelColors = ['#ff3366', '#ff6b35', '#ffd700', '#00ff94'];
            const c = levelColors[i];
            return (
              <button key={opt.val} onClick={() => onAnswer(q.id, opt.val)}
                style={{ textAlign: 'left', padding: '14px 18px', background: isSelected ? `${c}18` : 'var(--bg-elevated)', border: `1px solid ${isSelected ? c : 'var(--border)'}`, borderRadius: 'var(--radius-sm)', color: isSelected ? c : 'var(--text-secondary)', fontSize: 14, lineHeight: 1.5, transition: 'all 0.15s', display: 'flex', alignItems: 'center', gap: 14 }}
                onMouseEnter={e => { if (!isSelected) { e.currentTarget.style.borderColor = `${c}60`; e.currentTarget.style.color = 'var(--text-primary)'; } }}
                onMouseLeave={e => { if (!isSelected) { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-secondary)'; } }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', border: `2px solid ${isSelected ? c : 'var(--border)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: isSelected ? `${c}30` : 'transparent', transition: 'all 0.15s' }}>
                  <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: isSelected ? c : 'var(--text-muted)', fontWeight: 700 }}>{opt.val}</span>
                </div>
                <span style={{ fontWeight: isSelected ? 600 : 400 }}>{opt.label}</span>
                {isSelected && <span style={{ marginLeft: 'auto', color: c, fontSize: 18 }}>✓</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Navigation */}
      <div style={{ display: 'flex', gap: 12, justifyContent: 'space-between' }}>
        <button className="btn btn-ghost" onClick={onBack}>← Back</button>
        <div style={{ display: 'flex', gap: 12 }}>
          {answers[q.id] === undefined && currentQ < questions.length - 1 && (
            <button className="btn btn-ghost" style={{ fontSize: 12 }} onClick={() => onJump(currentQ + 1)}>Skip →</button>
          )}
          {Object.keys(answers).length >= 6 && (
            <button className="btn btn-primary" style={{ background: 'var(--accent-green)', color: '#0a0e1a' }} onClick={onFinish}>View Results →</button>
          )}
        </div>
      </div>
    </div>
  );
}

function ResultsPhase({ score, maturity, catScores, recs, answered, total, onReset, onSave, onReview }) {
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    await onSave();
    setSaved(true);
  };

  return (
    <div style={{ animation: 'fadeIn 0.4s ease' }}>
      {/* Score hero */}
      <div className="card" style={{ background: `linear-gradient(135deg, ${maturity.color}12 0%, var(--bg-card) 60%)`, borderColor: `${maturity.color}30`, marginBottom: 24, padding: '32px 40px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 40, flexWrap: 'wrap' }}>
          <div style={{ textAlign: 'center', flexShrink: 0 }}>
            <svg width={140} height={140} viewBox="0 0 140 140">
              <circle cx={70} cy={70} r={58} fill="none" stroke="var(--bg-elevated)" strokeWidth={10} />
              <circle cx={70} cy={70} r={58} fill="none" stroke={maturity.color} strokeWidth={10}
                strokeDasharray={`${(score / 100) * (2 * Math.PI * 58)} ${2 * Math.PI * 58}`}
                strokeDashoffset={2 * Math.PI * 58 * 0.25} strokeLinecap="round"
                style={{ filter: `drop-shadow(0 0 12px ${maturity.color}80)`, transition: 'stroke-dasharray 1.5s ease' }} />
              <text x={70} y={62} textAnchor="middle" fill={maturity.color} fontSize={28} fontWeight={800} fontFamily="var(--font-display)">{score}</text>
              <text x={70} y={80} textAnchor="middle" fill="var(--text-secondary)" fontSize={11} fontFamily="var(--font-mono)">/ 100</text>
            </svg>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 8 }}>Your Maturity Level</div>
            <h2 style={{ fontSize: 36, fontWeight: 800, color: maturity.color, marginBottom: 12 }}>{maturity.level}</h2>
            <p style={{ fontSize: 15, color: 'var(--text-secondary)', lineHeight: 1.7, maxWidth: 500, marginBottom: 20 }}>{maturity.desc}</p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '8px 16px', fontSize: 13 }}>
                <span style={{ color: 'var(--text-muted)' }}>Questions answered: </span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{answered}/{total}</span>
              </div>
              <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '8px 16px', fontSize: 13 }}>
                <span style={{ color: 'var(--text-muted)' }}>Critical gaps: </span>
                <span style={{ color: 'var(--accent-red)', fontWeight: 600 }}>{recs.filter(r => r.priority === 'critical').length}</span>
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flexShrink: 0 }}>
            {!saved ? (
              <button className="btn btn-primary" style={{ background: 'var(--accent-green)', color: '#0a0e1a', minWidth: 160, justifyContent: 'center' }} onClick={handleSave}>💾 Save Results</button>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--accent-green)', fontSize: 13, padding: '10px 16px', background: 'var(--accent-green-dim)', border: '1px solid rgba(0,255,148,0.2)', borderRadius: 'var(--radius-sm)' }}>✓ Results Saved</div>
            )}
            <button className="btn btn-ghost" style={{ minWidth: 160, justifyContent: 'center' }} onClick={onReview}>← Review Answers</button>
            <button className="btn btn-ghost" style={{ minWidth: 160, justifyContent: 'center' }} onClick={onReset}>↺ New Assessment</button>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 24 }}>
        {/* Radar chart */}
        <div className="card">
          <h3 style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 20 }}>Domain Coverage</h3>
          <ResponsiveContainer width="100%" height={260}>
            <RadarChart data={catScores} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
              <PolarGrid stroke="rgba(255,255,255,0.06)" />
              <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }} />
              <Radar dataKey="value" stroke={maturity.color} fill={maturity.color} fillOpacity={0.15} strokeWidth={2} />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        {/* Category scores */}
        <div className="card">
          <h3 style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 20 }}>Score by Domain</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {catScores.sort((a, b) => a.value - b.value).map(cat => {
              const band = getMaturityBand(cat.value);
              return (
                <div key={cat.fullName}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{cat.fullName}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: band.color, fontWeight: 700 }}>{cat.value}%</span>
                  </div>
                  <div style={{ height: 6, background: 'var(--bg-elevated)', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{ width: `${cat.value}%`, height: '100%', background: `linear-gradient(90deg, ${band.color}80, ${band.color})`, borderRadius: 3, transition: 'width 1s ease' }}></div>
                  </div>
                  <div style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: band.color, marginTop: 3 }}>{band.level}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recommendations */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700 }}>Remediation Roadmap</h3>
          <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{recs.length} action items</span>
        </div>
        {recs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 40, color: 'var(--accent-green)' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>✓</div>
            <p>Excellent! No critical gaps found. Focus on continuous improvement.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 14 }}>
            {recs.map((r, i) => (
              <div key={i} style={{ padding: '16px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', border: `1px solid ${r.priority === 'critical' ? 'rgba(255,51,102,0.2)' : 'rgba(255,107,53,0.15)'}` }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 10 }}>
                  <span className={`badge badge-${r.priority}`}>{r.priority}</span>
                  <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', background: 'var(--bg-card)', padding: '2px 8px', borderRadius: 3 }}>{r.control}</span>
                </div>
                <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)', marginBottom: 6 }}>{r.title}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{r.description}</div>
                <div style={{ marginTop: 10, fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Domain: {r.category}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
