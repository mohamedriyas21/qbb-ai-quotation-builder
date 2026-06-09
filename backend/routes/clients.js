const router = require('express').Router();
const { dbInstance: db } = require('../db/database');
const auth = require('../middleware/auth');

router.get('/', auth, (req, res) => {
  try {
    res.json(db.prepare('SELECT * FROM clients ORDER BY created_at DESC').all());
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/:id', auth, (req, res) => {
  try {
    const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(req.params.id);
    if (!client) return res.status(404).json({ error: 'Client not found' });
    res.json(client);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', auth, (req, res) => {
  try {
    const { name, company, email, phone, notes } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });
    const r = db.prepare('INSERT INTO clients (name,company,email,phone,notes) VALUES (?,?,?,?,?)').run(name, company||null, email||null, phone||null, notes||null);
    res.status(201).json(db.prepare('SELECT * FROM clients WHERE id=?').get(r.lastInsertRowid));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', auth, (req, res) => {
  try {
    const { name, company, email, phone, notes } = req.body;
    if (!db.prepare('SELECT id FROM clients WHERE id=?').get(req.params.id)) return res.status(404).json({ error: 'Not found' });
    db.prepare('UPDATE clients SET name=?,company=?,email=?,phone=?,notes=? WHERE id=?').run(name, company||null, email||null, phone||null, notes||null, req.params.id);
    res.json(db.prepare('SELECT * FROM clients WHERE id=?').get(req.params.id));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', auth, (req, res) => {
  try {
    if (!db.prepare('SELECT id FROM clients WHERE id=?').get(req.params.id)) return res.status(404).json({ error: 'Not found' });
    db.prepare('DELETE FROM clients WHERE id=?').run(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
