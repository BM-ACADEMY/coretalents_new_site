import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { sendLeadCopy } from '../lib/mail.js';

const router = Router();
const limit = rateLimit({ windowMs: 10 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });

// The site posts here after it has sent the lead to n8n. Failure here never affects n8n.
router.post('/', limit, async (req, res) => {
  const data = req.body;
  if (!data || typeof data !== 'object' || Array.isArray(data) || data.website_url) return res.json({ ok: true });
  try {
    const sent = await sendLeadCopy(data);
    res.json({ ok: true, sent });
  } catch (err) {
    console.error('[lead-copy] mail failed:', err.message);
    res.status(502).json({ error: 'Mail failed' });
  }
});

export default router;
