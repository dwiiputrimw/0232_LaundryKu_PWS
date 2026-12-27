const express = require('express');
const spec = require('../config/swagger');

const router = express.Router();

// Spesifikasi OpenAPI dalam bentuk JSON
router.get('/api-docs.json', (req, res) => {
  res.json(spec);
});

// Halaman Swagger UI (file CSS dan JS dimuat dari CDN)
router.get('/api-docs', (req, res) => {
  res.type('html').send(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>LaundryKu API Docs</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.css" />
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>
    window.onload = function () {
      window.ui = SwaggerUIBundle({
        url: '/api-docs.json',
        dom_id: '#swagger-ui',
        persistAuthorization: true
      });
    };
  </script>
</body>
</html>`);
});

module.exports = router;