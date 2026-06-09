require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { getDB } = require('./db/database');

const app = express();
app.use(cors());
app.use(express.json());

// Init DB first, then start server
getDB().then(() => {
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/clients', require('./routes/clients'));
  app.use('/api/quotations', require('./routes/quotations'));

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use((req, res) => res.status(404).json({ error: 'Not found' }));
  app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Server error' }); });

  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`🚀 Backend running on http://localhost:${PORT}`));
}).catch(err => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});
