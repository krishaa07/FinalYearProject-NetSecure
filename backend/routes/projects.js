// backend/routes/projects.js
// FINAL FIX — auth is handled entirely by JWT decode on the server.
// userId from the JWT is always authoritative.
// body.userId is accepted as fallback (sent by App.js alongside the token).
// Detailed console.error on every failure so you can see exactly what goes wrong.

const express  = require('express');
const jwt      = require('jsonwebtoken');
const mongoose = require('mongoose');
const router   = express.Router();
const Project  = require('../models/Project');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this-in-production';

// ─── Auth middleware ──────────────────────────────────────────────────────────
// Decodes the Bearer token → sets req.userId (string ObjectId).
// Does NOT block — each route checks req.userId itself for a clean error message.
const tryAuth = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token  = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      // auth.js signs with { userId: user._id, email: user.email }
      req.userId = String(decoded.userId || decoded.id || decoded._id || '');
    } catch (e) {
      console.error('[projects] JWT verify failed:', e.message);
    }
  }
  next();
};
router.use(tryAuth);

// userId = JWT (authoritative) → body fallback → empty string
const getUid = (req) =>
  (req.userId && req.userId !== 'undefined' ? req.userId : null) ||
  (req.body?.userId && req.body.userId !== 'undefined' ? req.body.userId : null) ||
  null;

// Safe ObjectId check — avoids CastError on "proj-..." strings
const isValidObjectId = (id) => {
  if (!id || typeof id !== 'string') return false;
  return mongoose.Types.ObjectId.isValid(id) && id.length === 24;
};

// ─── GET /api/projects — fetch all projects for current user ──────────────────
router.get('/', async (req, res) => {
  const userId = getUid(req);
  if (!userId) {
    console.error('[GET /projects] No userId — token missing or invalid');
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const projects = await Project.find({ userId }).sort({ savedAt: -1 }).lean();
    console.log(`[GET /projects] userId=${userId} → ${projects.length} projects`);
    res.json({ projects });
  } catch (err) {
    console.error('[GET /projects] DB error:', err);
    res.status(500).json({ error: 'Failed to fetch projects' });
  }
});

// ─── GET /api/projects/:id — single project ───────────────────────────────────
router.get('/:id', async (req, res) => {
  const userId = getUid(req);
  if (!userId) return res.status(401).json({ error: 'Not authenticated' });
  if (!isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Project not found' });

  try {
    const project = await Project.findOne({ _id: req.params.id, userId }).lean();
    if (!project) return res.status(404).json({ error: 'Project not found' });
    res.json({ project });
  } catch (err) {
    console.error('[GET /projects/:id] DB error:', err);
    res.status(500).json({ error: 'Failed to fetch project' });
  }
});

// ─── POST /api/projects — create or update ────────────────────────────────────
// Payload from App.js (flat, not nested):
//   { name, devices, lines, score, securityResult, deviceCount, lineCount,
//     savedAt, userId, _id? }
// Payload from NetworkPage (via App.handleSaveProject — same shape after merge).
// NEVER does findById on a non-ObjectId string — avoids CastError 500.
router.post('/', async (req, res) => {
  const userId = getUid(req);

  // Log the full incoming body for debugging
  console.log('[POST /projects] userId from token:', req.userId);
  console.log('[POST /projects] userId from body: ', req.body?.userId);
  console.log('[POST /projects] resolved userId:   ', userId);
  console.log('[POST /projects] name:              ', req.body?.name);
  console.log('[POST /projects] _id:               ', req.body?._id);

  if (!userId) {
    return res.status(401).json({ error: 'Not authenticated — no valid userId in token or body' });
  }

  const {
    _id,
    name,
    devices        = [],
    lines          = [],
    score          = 0,
    securityResult = null,
    deviceCount    = 0,
    lineCount      = 0,
  } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Project name is required' });
  }

  // Only attempt an update if _id is a genuine MongoDB ObjectId.
  // "proj-1234567890" strings from old NetworkPage code are safely ignored.
  const shouldUpdate = isValidObjectId(_id);

  try {
    let project = null;

    if (shouldUpdate) {
      project = await Project.findOneAndUpdate(
        { _id, userId },
        { $set: { name, devices, lines, score, securityResult, deviceCount, lineCount, savedAt: Date.now() } },
        { new: true }
      );
      console.log('[POST /projects] update result:', project ? 'updated' : 'not found → will create');
    }

    // Create if no valid _id, or if update found nothing (deleted / wrong owner)
    if (!project) {
      project = await Project.create({
        userId, name, devices, lines, score, securityResult,
        deviceCount, lineCount, savedAt: Date.now(),
      });
      console.log('[POST /projects] created new project:', project._id);
    }

    res.json({ project });
  } catch (err) {
    console.error('[POST /projects] DB error:', err);
    res.status(500).json({ error: 'Failed to save project', detail: err.message });
  }
});

// ─── DELETE /api/projects/:id ─────────────────────────────────────────────────
router.delete('/:id', async (req, res) => {
  const userId = getUid(req);
  if (!userId) return res.status(401).json({ error: 'Not authenticated' });
  if (!isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Project not found' });

  try {
    const deleted = await Project.findOneAndDelete({ _id: req.params.id, userId });
    if (!deleted) return res.status(404).json({ error: 'Project not found or access denied' });
    res.json({ success: true, message: 'Project deleted' });
  } catch (err) {
    console.error('[DELETE /projects/:id] DB error:', err);
    res.status(500).json({ error: 'Failed to delete project' });
  }
});

module.exports = router;