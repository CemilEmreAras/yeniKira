// Local development entry point. Production (Vercel) uses api/index.js directly.
const app = require('./api/index');

const PORT = process.env.PORT || 5001;

if (process.env.VERCEL !== '1') {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server ${PORT} portunda çalışıyor`);
  });
}

module.exports = app;
