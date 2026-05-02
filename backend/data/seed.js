import bcrypt from 'bcryptjs';
import { store, insert } from './store.js';

export async function seedDemoData() {
  const org = insert('organizations', {
    name: 'Acme Corp',
    industry: 'finance',
    size: 'medium',
    cisScore: 0,
    owaspScore: 0,
  });

  const password = await bcrypt.hash('password123', 10);

  // ---- Demo users — 3 roles only ---------------------------------------
  insert('users', { name: 'Sarah Chen',     email: 'ceo@acme.com',      passwordHash: password, role: 'ceo',        organizationId: org._id });
  insert('users', { name: 'Marcus Rivera',  email: 'itmanager@acme.com', passwordHash: password, role: 'it_manager', organizationId: org._id });
  insert('users', { name: 'Layla Kassem',   email: 'layla@acme.com',    passwordHash: password, role: 'employee',   organizationId: org._id });
  insert('users', { name: 'Tom Bennett',    email: 'tom@acme.com',      passwordHash: password, role: 'employee',   organizationId: org._id });
  insert('users', { name: 'Priya Sharma',   email: 'priya@acme.com',    passwordHash: password, role: 'employee',   organizationId: org._id });

  // ---- Assets ------------------------------------------------------------
  const seedAssets = [
    { name: 'Web Server 01',       type: 'server',         status: 'active',   criticality: 'critical', ipAddress: '10.0.1.5',     owner: 'IT Ops',     isShadowIT: false, location: 'DC-Main',    tags: ['production','public-facing'] },
    { name: 'Personal NAS',        type: 'network_device', status: 'active',   criticality: 'high',     ipAddress: '192.168.1.42', owner: 'Unknown',    isShadowIT: true,  location: 'Office',     tags: ['unmanaged'] },
    { name: 'Dropbox Business',    type: 'saas_app',       status: 'active',   criticality: 'medium',   ipAddress: null,           owner: 'Marketing',  isShadowIT: true,  location: 'Cloud',      tags: ['shadow-it','data-storage'] },
    { name: 'HR Database',         type: 'database',       status: 'active',   criticality: 'critical', ipAddress: '10.0.2.20',    owner: 'HR Dept',    isShadowIT: false, location: 'DC-Main',    tags: ['pii','regulated'] },
    { name: 'Dev Laptop MK',       type: 'workstation',    status: 'active',   criticality: 'medium',   ipAddress: '10.0.3.88',    owner: 'M. Karim',   isShadowIT: false, location: 'Remote',     tags: ['developer'] },
    { name: 'AWS Lambda Prod',     type: 'cloud_service',  status: 'active',   criticality: 'high',     ipAddress: null,           owner: 'DevOps',     isShadowIT: false, location: 'AWS eu-west',tags: ['production'] },
    { name: 'Old Print Server',    type: 'server',         status: 'inactive', criticality: 'low',      ipAddress: '10.0.1.99',    owner: 'Unknown',    isShadowIT: true,  location: 'Office',     tags: ['abandoned'] },
    { name: 'Security Camera Hub', type: 'iot_device',     status: 'active',   criticality: 'high',     ipAddress: '192.168.2.10', owner: 'Facilities', isShadowIT: false, location: 'Office',     tags: ['iot'] },
  ];
  seedAssets.forEach((a) => insert('assets', { ...a, organizationId: org._id }));

  // ---- Risks -------------------------------------------------------------
  const seedRisks = [
    { title: 'Unpatched Web Server (CVE-2024-1182)', severity: 'critical', status: 'open',        category: 'vulnerability',     impact: 'critical', likelihood: 'likely',   description: 'Production web server running outdated Apache with known RCE vulnerability.', affectedAssets: ['Web Server 01'], owner: 'IT Ops', dueDate: '2026-06-15' },
    { title: 'Shadow IT SaaS Data Exposure',         severity: 'high',     status: 'open',        category: 'data_protection',   impact: 'high',     likelihood: 'possible', description: 'Marketing using unauthorized Dropbox for client PII. Potential GDPR violation.', affectedAssets: ['Dropbox Business'], owner: 'CISO', dueDate: '2026-06-20' },
    { title: 'Weak Admin Password Policy',           severity: 'high',     status: 'in_progress', category: 'access_control',    impact: 'critical', likelihood: 'likely',   description: 'Admin accounts not rotated in 180+ days. No MFA enforced on privileged accounts.', affectedAssets: ['HR Database','Web Server 01'], owner: 'IT Security', dueDate: '2026-07-01' },
    { title: 'Abandoned Print Server',               severity: 'medium',   status: 'open',        category: 'network_security',  impact: 'medium',   likelihood: 'possible', description: 'Decommissioned server with open ports. Lateral movement risk.', affectedAssets: ['Old Print Server'], owner: 'IT Ops', dueDate: '2026-06-28' },
    { title: 'Missing Incident Response Plan',       severity: 'high',     status: 'open',        category: 'operational',       impact: 'high',     likelihood: 'likely',   description: 'No documented IR procedure. Breach notification obligations at risk.', affectedAssets: [], owner: 'CISO', dueDate: '2026-07-15' },
    { title: 'IoT Devices on Main Network',          severity: 'medium',   status: 'accepted',    category: 'network_security',  impact: 'medium',   likelihood: 'possible', description: 'Cameras on same VLAN as corporate assets. No segmentation.', affectedAssets: ['Security Camera Hub'], owner: 'Facilities', dueDate: null },
    { title: 'Third-Party Vendor Access Review',     severity: 'low',      status: 'in_progress', category: 'third_party',       impact: 'medium',   likelihood: 'unlikely', description: 'No formal vendor access review process.', affectedAssets: [], owner: 'Procurement', dueDate: '2026-08-01' },
  ];
  seedRisks.forEach((r) => insert('risks', { ...r, organizationId: org._id }));

  // ---- Pre-seeded employee assessments (so Layla and Tom already submitted) ---
  const employees = store.users.filter((u) => u.role === 'employee');

  // Layla — moderate awareness
  insert('assessments', {
    organizationId: org._id,
    userId: employees[0]._id,
    answers: { cis_1: 75, cis_2: 50, cis_3: 25, cis_4: 50, cis_5: 25, cis_6: 50, cis_7: 50, cis_8: 25, cis_9: 25, cis_10: 50, cis_11: 50, cis_12: 25 },
  });

  // Tom — slightly higher
  insert('assessments', {
    organizationId: org._id,
    userId: employees[1]._id,
    answers: { cis_1: 50, cis_2: 75, cis_3: 50, cis_4: 75, cis_5: 25, cis_6: 50, cis_7: 75, cis_8: 50, cis_9: 25, cis_10: 50, cis_11: 75, cis_12: 50 },
  });

  // Recompute org score from these (logic kept below)
  recomputeOrgScore(org._id);

  console.log(`[seed] organization: ${org.name}`);
  console.log(`[seed] users: ${store.users.length}`);
  console.log(`           CEO         → ceo@acme.com / password123`);
  console.log(`           IT Manager  → itmanager@acme.com / password123`);
  console.log(`           Employee    → layla@acme.com / password123  (already submitted)`);
  console.log(`           Employee    → tom@acme.com / password123    (already submitted)`);
  console.log(`           Employee    → priya@acme.com / password123  (not yet submitted)`);
  console.log(`[seed] assets: ${store.assets.length} | risks: ${store.risks.length} | assessments: ${store.assessments.length}`);
}

// Score recomputation lives here so seed and routes share it ----------------
import { QUESTIONS } from './questions.js';

export function recomputeOrgScore(organizationId) {
  const employees = store.users.filter((u) => u.role === 'employee' && u.organizationId === organizationId);
  if (!employees.length) return;

  const submissions = store.assessments.filter((a) =>
    a.organizationId === organizationId &&
    employees.some((e) => e._id === a.userId)
  );
  if (!submissions.length) return;

  // Average each question across all submissions
  const avgPerQuestion = {};
  QUESTIONS.forEach((q) => {
    const vals = submissions
      .map((s) => s.answers?.[q.id])
      .filter((v) => typeof v === 'number');
    avgPerQuestion[q.id] = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  });

  // Weighted score across all questions
  const totalWeight = QUESTIONS.reduce((s, q) => s + q.weight, 0);
  const weightedSum = QUESTIONS.reduce((s, q) => s + (avgPerQuestion[q.id] * q.weight), 0);
  const score = Math.round(weightedSum / totalWeight);

  // Per-category averages (for radar chart)
  const byCat = {};
  QUESTIONS.forEach((q) => {
    if (!byCat[q.category]) byCat[q.category] = [];
    byCat[q.category].push(avgPerQuestion[q.id]);
  });
  const categoryScores = {};
  Object.entries(byCat).forEach(([cat, arr]) => {
    categoryScores[cat] = Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);
  });

  // Recommendations: lowest-scoring categories
  const sortedCats = Object.entries(categoryScores).sort((a, b) => a[1] - b[1]);
  const recommendations = sortedCats.slice(0, 4).map(([cat, sc], i) => {
    const priority = sc < 30 ? 'critical' : sc < 50 ? 'high' : sc < 70 ? 'medium' : 'low';
    return {
      priority,
      category: cat,
      title: REC_TEMPLATES[cat]?.title || `Improve ${cat}`,
      description: REC_TEMPLATES[cat]?.desc || `Current score: ${sc}%. Prioritize this domain.`,
      control: REC_TEMPLATES[cat]?.control || 'CIS',
    };
  });

  // Update org
  const orgIdx = store.organizations.findIndex((o) => o._id === organizationId);
  if (orgIdx !== -1) {
    store.organizations[orgIdx] = {
      ...store.organizations[orgIdx],
      cisScore: score,
      owaspScore: Math.max(0, score - 4),
      maturityLevel: deriveMaturityLevel(score),
      categoryScores,
      recommendations,
      assessmentCount: submissions.length,
      updatedAt: new Date().toISOString(),
    };
  }
}

const REC_TEMPLATES = {
  'Asset Management':         { control: 'CIS 1',  title: 'Automate Asset Discovery',         desc: 'Manual inventory misses shadow IT. Deploy network scanning to surface unmanaged assets.' },
  'Access Control':           { control: 'CIS 5',  title: 'Implement MFA on Privileged Accounts', desc: 'No MFA detected on admin/root accounts. This is the single highest-impact control.' },
  'Vulnerability Management': { control: 'CIS 7',  title: 'Establish Patch SLAs',             desc: 'Define severity-based patch SLAs (critical: 7 days, high: 30 days) and track compliance.' },
  'Network Security':         { control: 'CIS 12', title: 'Segment Critical Networks',         desc: 'Separate IoT and guest traffic from corporate VLANs to limit lateral movement.' },
  'Incident Response':        { control: 'CIS 17', title: 'Document Incident Response Plan',  desc: 'No IR plan exists. Without it, any breach detection delay translates into exposure.' },
  'Governance':               { control: 'CIS 14', title: 'Roll Out Security Awareness Training', desc: 'Human factor is your weakest link. Quarterly phishing simulations recommended.' },
};

function deriveMaturityLevel(score) {
  if (score >= 81) return 'optimizing';
  if (score >= 61) return 'managed';
  if (score >= 41) return 'defined';
  if (score >= 21) return 'developing';
  return 'initial';
}