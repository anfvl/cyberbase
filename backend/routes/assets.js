import { Router } from 'express';
import { findMany, findById, insert, update, remove } from '../data/store.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', (req, res) => {
  const orgId = req.user.organizationId;
  const assets = findMany('assets', (a) => a.organizationId === orgId);
  return res.json({ data: assets });
});

router.get('/:id', (req, res) => {
  const asset = findById('assets', req.params.id);
  if (!asset || asset.organizationId !== req.user.organizationId) {
    return res.status(404).json({ message: 'Asset not found' });
  }
  return res.json({ data: asset });
});

router.post('/', (req, res) => {
  if (req.user.role === 'viewer') {
    return res.status(403).json({ message: 'Viewer role cannot create assets' });
  }
  const payload = sanitize(req.body);
  if (!payload.name) return res.status(400).json({ message: 'Asset name is required' });

  const asset = insert('assets', { ...payload, organizationId: req.user.organizationId });
  return res.status(201).json({ data: asset });
});

router.put('/:id', (req, res) => {
  if (req.user.role === 'viewer') {
    return res.status(403).json({ message: 'Viewer role cannot edit assets' });
  }
  const existing = findById('assets', req.params.id);
  if (!existing || existing.organizationId !== req.user.organizationId) {
    return res.status(404).json({ message: 'Asset not found' });
  }
  const updated = update('assets', req.params.id, sanitize(req.body));
  return res.json({ data: updated });
});

router.delete('/:id', (req, res) => {
  if (req.user.role === 'viewer') {
    return res.status(403).json({ message: 'Viewer role cannot delete assets' });
  }
  const existing = findById('assets', req.params.id);
  if (!existing || existing.organizationId !== req.user.organizationId) {
    return res.status(404).json({ message: 'Asset not found' });
  }
  remove('assets', req.params.id);
  return res.json({ data: { _id: req.params.id, deleted: true } });
});

function sanitize(body) {
  const allowed = ['name', 'type', 'status', 'criticality', 'ipAddress', 'owner', 'location', 'isShadowIT', 'tags'];
  const out = {};
  allowed.forEach((k) => {
    if (body[k] !== undefined) out[k] = body[k];
  });
  if (typeof out.tags === 'string') {
    out.tags = out.tags.split(',').map((t) => t.trim()).filter(Boolean);
  }
  return out;
}

export default router;
