const bcrypt = require('bcryptjs');
const { getDB } = require('./database');

async function seed() {
  console.log('🌱 Seeding database...');
  const db = await getDB();
  const { dbInstance } = require('./database');
  const d = dbInstance;

  const existing = d.prepare('SELECT id FROM users WHERE email = ?').get('admin@example.com');
  if (!existing) {
    const hashed = bcrypt.hashSync('password123', 10);
    d.prepare('INSERT INTO users (name, email, password) VALUES (?, ?, ?)').run('Admin', 'admin@example.com', hashed);
    console.log('✅ User created: admin@example.com / password123');
  } else {
    console.log('ℹ️  Admin user already exists');
  }

  const count = d.prepare('SELECT COUNT(*) as c FROM clients').get();
  if (!count || count.c === 0) {
    d.prepare('INSERT INTO clients (name, company, email, phone, notes) VALUES (?, ?, ?, ?, ?)').run('Ahmed Al-Rashid', 'TechCorp BH', 'ahmed@techcorp.bh', '+973 33000001', 'Prefers Arabic');
    d.prepare('INSERT INTO clients (name, company, email, phone, notes) VALUES (?, ?, ?, ?, ?)').run('Sarah Johnson', 'Global Solutions', 'sarah@globalsolutions.com', '+1 555 0102', 'USD invoices');
    console.log('✅ Sample clients created');
  }

  console.log('🎉 Seed complete!');
  process.exit(0);
}

seed().catch(e => { console.error(e); process.exit(1); });
