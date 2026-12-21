const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'LaundryKu API berjalan' });
});

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;