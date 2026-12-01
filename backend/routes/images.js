const express = require('express');
const axios = require('axios');
const router = express.Router();

// Image proxy endpoint - SSL sertifika sorunlarını çözmek için
router.get('/proxy', async (req, res) => {
  try {
    const { url } = req.query;
    
    if (!url) {
      return res.status(400).json({ error: 'URL parameter is required' });
    }
    
    // URL'i decode et
    const imageUrl = decodeURIComponent(url);
    console.log('🖼️ Image proxy request:', imageUrl);
    
    // Güvenlik: Sadece izin verilen domain'lerden image'ler alınsın (hostname doğrulaması)
    const allowedHosts = [process.env.TUREV_API_URL, process.env.TUREV_IMAGE_BASE_URL]
      .filter(Boolean)
      .map((u) => { try { return new URL(u).hostname; } catch { return null; } })
      .filter(Boolean);
    let parsedUrl;
    try {
      parsedUrl = new URL(imageUrl);
    } catch {
      return res.status(400).json({ error: 'Malformed image URL' });
    }

    if (!allowedHosts.includes(parsedUrl.hostname)) {
      console.error('❌ Image proxy: Invalid host:', parsedUrl.hostname);
      return res.status(403).json({ error: 'Invalid image source' });
    }
    
    // HTTP kullan (SSL sertifika sorunu olmadığı için)
    parsedUrl.protocol = 'http:';
    const httpUrl = parsedUrl.toString();
    console.log('🖼️ Image proxy: Fetching from:', httpUrl);
    
    try {
      // Image'i HTTP üzerinden çek
      const response = await axios.get(httpUrl, {
        responseType: 'arraybuffer',
        timeout: 15000, // Timeout'u 15 saniyeye çıkar
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'image/webp,image/apng,image/*,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Referer': process.env.FRONTEND_URL || ''
        },
        maxRedirects: 0, // never follow redirects off the allowed host
        maxContentLength: 5 * 1024 * 1024,
        validateStatus: (status) => status >= 200 && status < 300
      });
      
      console.log('✅ Image proxy: Image fetched successfully, size:', response.data.length, 'bytes');
      
      // Only pass images through (never HTML/JS from the upstream host)
      const contentType = String(response.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      if (!/^image\/(jpeg|png|webp|gif|avif)$/.test(contentType)) {
        return res.status(415).json({ error: 'Not an image' });
      }
      
      // CORS headers ekle
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
      res.setHeader('Content-Length', response.data.length);
      
      // Image'i gönder
      res.send(response.data);
    } catch (error) {
      console.error('❌ Image proxy error:', error.message);
      console.error('❌ Image proxy error details:', {
        code: error.code,
        status: error.response?.status,
        statusText: error.response?.statusText,
        url: httpUrl
      });
      
      // Daha açıklayıcı hata mesajı
      if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
        return res.status(504).json({ error: 'Image server unreachable' });
      } else if (error.response?.status === 404) {
        return res.status(404).json({ error: 'Image not found' });
      } else {
        return res.status(502).json({ error: 'Failed to fetch image' });
      }
    }
  } catch (error) {
    console.error('❌ Image proxy request error:', error.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

