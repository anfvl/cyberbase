import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { findOne, insert } from '../data/store.js';
import { requireAuth, signToken, publicUser } from '../middleware/auth.js';

const router = Router();

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, organizationName, industry, size } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const existing = findOne('users', (u) => u.email === email.toLowerCase());
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const org = insert('organizations', {
      name: organizationName || `${name}'s Organization`,
      industry: industry || 'other',
      size: size || 'small',
      cisScore: 0,
      owaspScore: 0,
    });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = insert('users', {
      name,
      email: email.toLowerCase(),
      passwordHash,
      role: role || 'ciso',
      organizationId: org._id,
    });

    const token = signToken(user._id);
    return res.status(201).json({ token, user: publicUser(user) });
  } catch (err) {
    console.error('[auth/register]', err);
    return res.status(500).json({ message: 'Registration failed' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    const user = findOne('users', (u) => u.email === email.toLowerCase());
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

    const token = signToken(user._id);
    return res.json({ token, user: publicUser(user) });
  } catch (err) {
    console.error('[auth/login]', err);
    return res.status(500).json({ message: 'Login failed' });
  }
});

router.get('/me', requireAuth, (req, res) => {
  return res.json({ user: publicUser(req.user) });
});

export default router;
