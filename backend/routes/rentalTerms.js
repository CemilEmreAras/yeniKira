// Public: which countries have rental conditions, and the PDF itself.
const express = require('express');
const { listTerms, getTerms } = require('../services/rentalTermsStore');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const list = await listTerms();
    // Tiny list: always fresh, so a removed or newly uploaded PDF shows up at once.
    res.setHeader('Cache-Control', 'no-cache');
    res.json(list.map(({ key, country, updatedAt }) => ({ key, country, updatedAt })));
  } catch (e) {
    console.error('Kiralama koşulları listesi hatası:', e.message);
    res.json([]);
  }
});

router.get('/:key.pdf', async (req, res) => {
  try {
    const key = String(req.params.key || '').toLowerCase();
    if (!/^[a-z0-9-]{1,80}$/.test(key)) return res.status(404).json({ error: 'Not found' });
    const doc = await getTerms(key);
    if (!doc) return res.status(404).json({ error: 'Not found' });
    const safeName = (doc.fileName || `${key}.pdf`).replace(/[^\w.\- ]+/g, '_');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(doc.fileName || `${key}.pdf`)}`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=60');
    res.send(doc.data);
  } catch (e) {
    console.error('Kiralama koşulları PDF hatası:', e.message);
    res.status(404).json({ error: 'Not found' });
  }
});

module.exports = router;
