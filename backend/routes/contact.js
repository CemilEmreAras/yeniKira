const express = require('express');
const router = express.Router();
const mailService = require('../services/mailService');
const { rateLimit } = require('../services/rateLimit');

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]{1,64}@[^\s@<>()[\]\\,;:"]{1,255}\.[A-Za-z]{2,}$/;
const text = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max) : '');
const lang = (v) => (typeof v === 'string' && /^[a-z]{2}(-[A-Z]{2})?$/.test(v) ? v : 'en');

// Each form sends up to two emails (to us and an auto-reply), so keep the limit tight.
const formLimit = rateLimit({ name: 'contact', limit: 5, windowMs: 60 * 60 * 1000, message: 'Too many messages. Please try again later.' });

// @route   POST /api/contact
router.post('/', formLimit, async (req, res) => {
    try {
        const b = req.body || {};
        const name = text(b.name, 100);
        const email = text(b.email, 254);
        const subject = text(b.subject, 150);
        const message = text(b.message, 5000);

        if (!name || !subject || !message || b.privacyAccepted !== true) {
            return res.status(400).json({ error: 'Lütfen tüm alanları doldurun ve gizlilik politikasını kabul edin.' });
        }
        if (!EMAIL_RE.test(email)) {
            return res.status(400).json({ error: 'Lütfen geçerli bir e-posta adresi girin.' });
        }

        await mailService.sendContactEmail({ name, email, subject, message, language: lang(b.language) });
        return res.status(200).json({ success: true, message: 'Mesajınız başarıyla gönderildi.' });
    } catch (error) {
        console.error('Contact error:', error.message);
        return res.status(500).json({ error: 'Mesaj gönderilirken bir hata oluştu.' });
    }
});

// @route   POST /api/contact/franchise
router.post('/franchise', formLimit, async (req, res) => {
    try {
        const b = req.body || {};
        const fullName = text(b.fullName, 100);
        const email = text(b.email, 254);
        const companyName = text(b.companyName, 150);
        const location = text(b.location, 150);
        const fleetSize = text(String(b.fleetSize ?? ''), 40);

        if (!fullName || !companyName || !location || !fleetSize || b.privacyAccepted !== true) {
            return res.status(400).json({ error: 'Lütfen tüm zorunlu alanları doldurun ve gizlilik politikasını kabul edin.' });
        }
        if (!EMAIL_RE.test(email)) {
            return res.status(400).json({ error: 'Lütfen geçerli bir e-posta adresi girin.' });
        }

        await mailService.sendFranchiseEmail({ fullName, email, companyName, location, fleetSize, language: lang(b.language) });
        return res.status(200).json({ success: true, message: 'Bayilik başvurunuz başarıyla alındı. En kısa sürede sizinle iletişime geçeceğiz.' });
    } catch (error) {
        console.error('Franchise error:', error.message);
        return res.status(500).json({ error: 'Başvuru gönderilirken bir hata oluştu.' });
    }
});

module.exports = router;
