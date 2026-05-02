import { Router } from 'express';
import { findById, findMany } from '../data/store.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/overview', requireAuth, (req, res) => {
  const orgId = req.user.organizationId;
  const org = findById('organizations', orgId);

  const assets = findMany('assets', (a) => a.organizationId === orgId);
  const risks = findMany('risks', (r) => r.organizationId === orgId);
  const assessments = findMany('assessments', (a) => a.organizationId === orgId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const assetsByType = assets.reduce((acc, a) => {
    acc[a.type] = (acc[a.type] || 0) + 1;
    return acc;
  }, {});

  const bySeverity = { critical: 0, high: 0, medium: 0, low: 0 };
  risks.forEach((r) => {
    if (bySeverity[r.severity] !== undefined) bySeverity[r.severity]++;
  });

  const openRisks = risks.filter((r) => r.status === 'open' || r.status === 'in_progress');
  const criticalOpen = risks.filter((r) => r.severity === 'critical' && r.status !== 'closed' && r.status !== 'mitigated');

  const latestAssessment = assessments[0] || null;
  const maturityScore = latestAssessment?.score || 0;
  const maturityLevel = latestAssessment?.maturityLevel || deriveMaturityLevel(maturityScore);

  const shadowITCount = assets.filter((a) => a.isShadowIT).length;
  const compromisedCount = assets.filter((a) => a.status === 'compromised').length;
  const riskPenalty = Math.min(40, bySeverity.critical * 10 + bySeverity.high * 5);
  const shadowPenalty = Math.min(20, shadowITCount * 4);
  const securityScore = Math.max(0, Math.min(100, maturityScore + 20 - riskPenalty - shadowPenalty));

  return res.json({
    data: {
      organization: {
        name: org?.name || 'Your Organization',
        cisScore: org?.cisScore || maturityScore,
        owaspScore: org?.owaspScore || Math.max(0, maturityScore - 4),
      },
      securityScore: Math.round(securityScore),
      maturityScore,
      maturityLevel,
      assets: {
        total: assets.length,
        shadowIT: shadowITCount,
        compromised: compromisedCount,
        byType: assetsByType,
      },
      risks: {
        total: risks.length,
        open: openRisks.length,
        critical: criticalOpen.length,
        bySeverity,
      },
      latestAssessment: latestAssessment
        ? {
            categoryScores: latestAssessment.categoryScores,
            recommendations: latestAssessment.recommendations,
            createdAt: latestAssessment.createdAt,
          }
        : null,
    },
  });
});

function deriveMaturityLevel(score) {
  if (score >= 81) return 'optimizing';
  if (score >= 61) return 'managed';
  if (score >= 41) return 'defined';
  if (score >= 21) return 'developing';
  return 'initial';
}

export default router;
