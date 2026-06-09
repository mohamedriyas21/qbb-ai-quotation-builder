const router = require('express').Router();
const { dbInstance: db } = require('../db/database');
const auth = require('../middleware/auth');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

function recalcTotal(quotationId) {
  const items = db.prepare('SELECT total FROM quotation_items WHERE quotation_id=?').all(quotationId);
  const total = items.reduce((s, i) => s + (i.total || 0), 0);
  db.prepare('UPDATE quotations SET total_amount=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(total, quotationId);
  return total;
}

// List
router.get('/', auth, (req, res) => {
  const rows = db.prepare(`
    SELECT q.*, c.name AS client_name, c.company AS client_company
    FROM quotations q LEFT JOIN clients c ON q.client_id=c.id
    ORDER BY q.created_at DESC
  `).all();
  res.json(rows);
});

// Get single with items
router.get('/:id', auth, (req, res) => {
  const q = db.prepare(`
    SELECT q.*, c.name AS client_name, c.company AS client_company, c.email AS client_email, c.phone AS client_phone
    FROM quotations q LEFT JOIN clients c ON q.client_id=c.id WHERE q.id=?
  `).get(req.params.id);
  if (!q) return res.status(404).json({ error: 'Not found' });
  const items = db.prepare('SELECT * FROM quotation_items WHERE quotation_id=? ORDER BY id').all(req.params.id);
  res.json({ ...q, items });
});

// Create
router.post('/', auth, (req, res) => {
  const { client_id, title, status, language, notes } = req.body;
  if (!title) return res.status(400).json({ error: 'Title required' });
  const r = db.prepare('INSERT INTO quotations (client_id,title,status,language,notes) VALUES (?,?,?,?,?)').run(client_id||null, title, status||'Draft', language||'en', notes||null);
  res.status(201).json(db.prepare('SELECT * FROM quotations WHERE id=?').get(r.lastInsertRowid));
});

// Update
router.put('/:id', auth, (req, res) => {
  if (!db.prepare('SELECT id FROM quotations WHERE id=?').get(req.params.id)) return res.status(404).json({ error: 'Not found' });
  const { client_id, title, status, language, notes } = req.body;
  db.prepare('UPDATE quotations SET client_id=?,title=?,status=?,language=?,notes=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(client_id||null, title, status||'Draft', language||'en', notes||null, req.params.id);
  res.json(db.prepare('SELECT * FROM quotations WHERE id=?').get(req.params.id));
});

// Delete
router.delete('/:id', auth, (req, res) => {
  if (!db.prepare('SELECT id FROM quotations WHERE id=?').get(req.params.id)) return res.status(404).json({ error: 'Not found' });
  db.prepare('DELETE FROM quotations WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// Add item
router.post('/:id/items', auth, (req, res) => {
  if (!db.prepare('SELECT id FROM quotations WHERE id=?').get(req.params.id)) return res.status(404).json({ error: 'Quotation not found' });
  const { title, description, quantity, unit_price, estimated_hours } = req.body;
  if (!title) return res.status(400).json({ error: 'Title required' });
  const qty = parseFloat(quantity) || 1;
  const price = parseFloat(unit_price) || 0;
  const r = db.prepare('INSERT INTO quotation_items (quotation_id,title,description,quantity,unit_price,total,estimated_hours) VALUES (?,?,?,?,?,?,?)').run(req.params.id, title, description||null, qty, price, qty*price, estimated_hours||null);
  recalcTotal(req.params.id);
  res.status(201).json(db.prepare('SELECT * FROM quotation_items WHERE id=?').get(r.lastInsertRowid));
});

// Update item
router.put('/:id/items/:itemId', auth, (req, res) => {
  if (!db.prepare('SELECT id FROM quotation_items WHERE id=? AND quotation_id=?').get(req.params.itemId, req.params.id)) return res.status(404).json({ error: 'Item not found' });
  const { title, description, quantity, unit_price, estimated_hours } = req.body;
  const qty = parseFloat(quantity) || 1;
  const price = parseFloat(unit_price) || 0;
  db.prepare('UPDATE quotation_items SET title=?,description=?,quantity=?,unit_price=?,total=?,estimated_hours=? WHERE id=?').run(title, description||null, qty, price, qty*price, estimated_hours||null, req.params.itemId);
  recalcTotal(req.params.id);
  res.json(db.prepare('SELECT * FROM quotation_items WHERE id=?').get(req.params.itemId));
});

// Delete item
router.delete('/:id/items/:itemId', auth, (req, res) => {
  if (!db.prepare('SELECT id FROM quotation_items WHERE id=? AND quotation_id=?').get(req.params.itemId, req.params.id)) return res.status(404).json({ error: 'Not found' });
  db.prepare('DELETE FROM quotation_items WHERE id=?').run(req.params.itemId);
  recalcTotal(req.params.id);
  res.json({ message: 'Deleted' });
});

// AI Draft
router.post('/ai-draft', auth, async (req, res) => {
  const { client_request, language } = req.body;
  if (!client_request) return res.status(400).json({ error: 'client_request is required' });

  let systemPrompt = 'You are a professional quotation assistant. Return ONLY valid JSON.';
  try {
    systemPrompt = fs.readFileSync(path.join(__dirname, '../prompts/quotation-draft.md'), 'utf-8');
  } catch {}

  const lang = language === 'ar' ? 'Arabic' : 'English';
  const userPrompt = `Client Request: "${client_request}"\nLanguage: ${lang}\n\nRespond ONLY with this JSON structure:\n{\n  "project_type": "string",\n  "suggested_items": [\n    {"title":"string","description":"string","quantity":1,"unit_price":null,"estimated_hours":0}\n  ],\n  "questions_to_ask_client": ["string"],\n  "summary": "string"\n}\n\nRules: unit_price must always be null. If language is Arabic, write titles/descriptions/summary in Arabic. Return ONLY the JSON, no markdown.`;

  try {
    const groqRes = await axios.post('https://api.groq.com/openai/v1/chat/completions', {
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
      max_tokens: 1500,
      temperature: 0.3
    }, {
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
      timeout: 30000
    });

    const raw = groqRes.data.choices[0].message.content.trim().replace(/^```json\s*/i,'').replace(/^```\s*/i,'').replace(/```\s*$/i,'').trim();
    const parsed = JSON.parse(raw);

    if (!Array.isArray(parsed.suggested_items)) throw new Error('Missing suggested_items');

    parsed.suggested_items = parsed.suggested_items.map(item => ({
      title: item.title || 'Untitled',
      description: item.description || '',
      quantity: typeof item.quantity === 'number' ? item.quantity : 1,
      unit_price: null,
      estimated_hours: typeof item.estimated_hours === 'number' ? item.estimated_hours : null
    }));

    db.prepare('INSERT INTO ai_logs (input_text,output_json,status) VALUES (?,?,?)').run(client_request, JSON.stringify(parsed), 'success');
    res.json(parsed);

  } catch (err) {
    db.prepare('INSERT INTO ai_logs (input_text,status,error_message) VALUES (?,?,?)').run(client_request, 'error', err.message);
    res.status(502).json({ error: 'AI service failed. Please try again or add items manually.', detail: err.message });
  }
});

// Approve + n8n webhook
router.post('/:id/approve', auth, async (req, res) => {
  const q = db.prepare('SELECT q.*, c.name AS client_name, c.email AS client_email FROM quotations q LEFT JOIN clients c ON q.client_id=c.id WHERE q.id=?').get(req.params.id);
  if (!q) return res.status(404).json({ error: 'Not found' });

  db.prepare('UPDATE quotations SET status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run('Approved', req.params.id);

  let webhook = { sent: false, message: 'N8N_WEBHOOK_URL not configured' };
  if (process.env.N8N_WEBHOOK_URL) {
    try {
      const items = db.prepare('SELECT * FROM quotation_items WHERE quotation_id=?').all(req.params.id);
      await axios.post(process.env.N8N_WEBHOOK_URL, {
        event: 'quotation_approved',
        quotation_id: q.id,
        title: q.title,
        total_amount: q.total_amount,
        client_name: q.client_name,
        client_email: q.client_email,
        approved_at: new Date().toISOString(),
        items_count: items.length
      }, { timeout: 10000 });
      webhook = { sent: true, message: 'n8n webhook triggered' };
    } catch (err) {
      webhook = { sent: false, message: `Webhook failed: ${err.message}` };
    }
  }

  res.json({ quotation: db.prepare('SELECT * FROM quotations WHERE id=?').get(req.params.id), webhook });
});

module.exports = router;
