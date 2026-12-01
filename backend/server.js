// Entry point. Vercel's Express detection looks for a file that imports express,
// so keep this require here even though the app itself is built in api/index.js.
// eslint-disable-next-line no-unused-vars
const express = require('express');
const app = require('./api/index');

const PORT = process.env.PORT || 5001;

if (process.env.VERCEL !== '1') {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server ${PORT} portunda çalışıyor`);
  });
}

module.exports = app;
