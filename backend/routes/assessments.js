import { Router } from 'express';
import { findMany, findById, insert, update } from '../data/store.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const QUESTIONS = [
  { id: 'cis_1', category: 'Asset Management', framework: 'CIS', control: 'CIS 1', weight: 2, text: 'Do you maintain an up-to-date inventory of all hardware assets?' },
  { id: 'cis_2', category: 'Asset Management', framework: 'CIS', control: 'CIS 2', weight: 2, text: 'Do you maintain an inventory of authorized software?' },
  { id: 'cis_3', category: 'Access Control', framework: 'CIS', control: 'CIS 5', weight: 3, text: 'Is MFA enforced for all privileged accounts?' },
  { id: 'cis_4', category: 'Access Control', framework: 'CIS', control: 'CIS 6', weight: 2, text: 'Do you enforce least privilege?' },
  { id: 'cis_5', category: 'Vulnerability Management', framework: 'CIS', control: 'CIS 7', weight: 3, text: 'How regularly do you perform vulnerability scans?' },
  { id: 'cis_6', category: 'Vulnerability Management', framework: 'CIS', control: 'CIS 7', weight: 2, text: 'Do you have a defined patch management process with SLAs?' },
  { id: 'cis_7', category: 'Network Security', framework: 'CIS', control: 'CIS 12', weight: 2, text: 'Is your network segmented to prevent lateral movement?' },
  { id: 'cis_8', category: 'Network Security', framework: 'CIS', control: 'CIS 13', weight: 2, text: 'Do you monitor network traffic for anomalies (IDS/IPS/SIEM)?' },
  { id: 'cis_9', category: 'Incident Response', framework: 'CIS', control: 'CIS 17', weight: 3, text: 'Do you have a documented and tested IR Plan?' },
  { id: 'cis_10', category: 'Incident Response', framework: 'CIS', control: 'CIS 11', weight: 2, text: 'Are critical systems backed up with a tested recovery procedure?' },
  { id: 'cis_11', category: 'Governance', framework: 'CIS', control: 'CIS 14', weight: 2, text: 'Do you have a security awareness training program?' },
  { id: 'cis_12', category: 'Governance', framework: 'CIS', control: 'CIS 18', weight: 2, text: 'Is there a defined and communicated security policy?' },
];

router.get('/', (req, res) => {
  const list = findMany('assessments', (a) => a.organizationId === req.user.organizationId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return res.json({ data: list });
});

router.get('/questions', (_req, res) => {
  return res.json({ data: QUESTIONS });
});

router.get('/:id', (req, res) => {
  const a = findById('assessments', req.params.id);
  if (!a || a.organizationId !== req.user.organizationId) {
    return res.status(404).json({ message: 'Assessment not found' });
  }
  return res.json({ data: a });
});

router.post('/', (req, res) => {
  const { score, maturityLevel, categoryScores, recommendations, answers } = req.body;
  const orgId = req.user.organizationId;

  const assessment = insert('assessments', {
    organizationId: orgId,
    userId: req.user._id,
    score: score || 0,
    maturityLevel: maturityLevel || deriveMaturityLevel(score || 0),
    categoryScores: categoryScores || {},
    recommendations: recommendations || [],
    answers: answers || {},
  });

  update('organizations', orgId, {
    cisScore: score || 0,
    owaspScore: Math.max(0, (score || 0) - 4),
  });

  return res.status(201).json({ data: assessment });
});

function deriveMaturityLevel(score) {
  if (score >= 81) return 'optimizing';
  if (score >= 61) return 'managed';
  if (score >= 41) return 'defined';
  if (score >= 21) return 'developing';
  return 'initial';
}

export default router;
