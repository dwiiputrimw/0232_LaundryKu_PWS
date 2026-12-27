const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const docsRoutes = require('./routes/docsRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Dokumentasi harus didaftarkan sebelum notFound
app.use(docsRoutes);

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;