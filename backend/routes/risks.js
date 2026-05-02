import { Router } from 'express';
import { findMany, findById, insert, update, remove } from '../data/store.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', (req, res) => {
  const orgId = req.user.organizationId;
  const risks = findMany('risks', (r) => r.organizationId === orgId);
  return res.json({ data: risks });
});

router.get('/:id', (req, res) => {
  const r = findById('risks', req.params.id);
  if (!r || r.organizationId !== req.user.organizationId) {
    return res.status(404).json({ message: 'Risk not found' });
  }
  return res.json({ data: r });
});

router.post('/', (req, res) => {
  if (req.user.role === 'viewer') {
    return res.status(403).json({ message: 'Viewer role cannot create risks' });
  }
  const payload = sanitize(req.body);
  if (!payload.title) return res.status(400).json({ message: 'Risk title is required' });

  const risk = insert('risks', { ...payload, organizationId: req.user.organizationId });
  return res.status(201).json({ data: risk });
});

router.put('/:id', (req, res) => {
  if (req.user.role === 'viewer') {
    return res.status(403).json({ message: 'Viewer role cannot edit risks' });
  }
  const existing = findById('risks', req.params.id);
  if (!existing || existing.organizationId !== req.user.organizationId) {
    return res.status(404).json({ message: 'Risk not found' });
  }
  const updated = update('risks', req.params.id, sanitize(req.body));
  return res.json({ data: updated });
});

router.delete('/:id', (req, res) => {
  if (req.user.role === 'viewer') {
    return res.status(403).json({ message: 'Viewer role cannot delete risks' });
  }
  const existing = findById('risks', req.params.id);
  if (!existing || existing.organizationId !== req.user.organizationId) {
    return res.status(404).json({ message: 'Risk not found' });
  }
  remove('risks', req.params.id);
  return res.json({ data: { _id: req.params.id, deleted: true } });
});

function sanitize(body) {
  const allowed = ['title', 'severity', 'status', 'category', 'impact', 'likelihood', 'description', 'owner', 'dueDate', 'affectedAssets'];
  const out = {};
  allowed.forEach((k) => {
    if (body[k] !== undefined) out[k] = body[k];
  });
  if (typeof out.affectedAssets === 'string') {
    out.affectedAssets = out.affectedAssets.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return out;
}

export default router;
