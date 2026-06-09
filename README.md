# ⚡ QBB — AI Quotation Builder

A full-stack quotation management web application with AI-powered draft generation, bilingual support (English/Arabic), and n8n webhook integration.

---

## 🚀 Quick Start (Step by Step)

### Prerequisites
- [Node.js](https://nodejs.org) v18 or higher — download and install first
- A free [Groq API key](https://console.groq.com) — takes 1 minute to get

---

### Step 1 — Open the project in VS Code

1. Open VS Code
2. Click **Terminal → New Terminal** from the top menu

---

### Step 2 — Set up the Backend

Paste these commands **one by one** in the terminal:

```bash
cd QBB/backend
```

```bash
npm install
```

```bash
cp .env.example .env
```

Now open the file `QBB/backend/.env` in VS Code and fill in:

```
PORT=5000
JWT_SECRET=any_random_long_string_like_this_abc123xyz
GROQ_API_KEY=your_groq_api_key_here
N8N_WEBHOOK_URL=https://your-n8n-webhook-url-here
```

Then seed the database (creates admin user + sample data):

```bash
npm run seed
```

Start the backend:

```bash
npm run dev
```

✅ Backend is running at: http://localhost:5000

---

### Step 3 — Set up the Frontend

Open a **second terminal** (click the + icon in VS Code terminal panel):

```bash
cd QBB/frontend
```

```bash
npm install
```

```bash
npm start
```

✅ Frontend opens automatically at: http://localhost:3000

---

## 🔐 Login Credentials

| Field    | Value               |
|----------|---------------------|
| Email    | admin@example.com   |
| Password | password123         |

---

## 🤖 Getting a Free Groq API Key

1. Go to https://console.groq.com
2. Sign up (free)
3. Click **API Keys → Create API Key**
4. Copy it into `backend/.env` as `GROQ_API_KEY`

---

## 🔗 n8n Webhook Setup

1. Go to https://app.n8n.cloud and sign up (free trial)
2. Create a new workflow
3. Click **Import from file** and upload `n8n-workflow.json`
4. Activate the workflow
5. Copy the webhook URL and paste it into `backend/.env` as `N8N_WEBHOOK_URL`

When a quotation is approved in QBB, it automatically calls the n8n webhook.

---

## 📁 Project Structure

```
QBB/
├── backend/
│   ├── db/
│   │   ├── database.js      # SQLite setup & schema
│   │   └── seed.js          # Creates admin user
│   ├── middleware/
│   │   └── auth.js          # JWT middleware
│   ├── prompts/
│   │   └── quotation-draft.md  # AI system prompt
│   ├── routes/
│   │   ├── auth.js          # POST /api/auth/login
│   │   ├── clients.js       # CRUD /api/clients
│   │   └── quotations.js    # CRUD + AI + approve
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── api/axios.js     # Axios with JWT
│   │   ├── components/Layout.js
│   │   ├── context/AuthContext.js
│   │   ├── pages/
│   │   │   ├── Login.js
│   │   │   ├── Dashboard.js
│   │   │   ├── Clients.js
│   │   │   ├── Quotations.js
│   │   │   └── QuotationDetail.js
│   │   ├── App.js
│   │   ├── index.js
│   │   └── index.css
│   └── package.json
└── n8n-workflow.json
```

---

## 🌐 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/login | Login |
| GET | /api/clients | List clients |
| POST | /api/clients | Create client |
| PUT | /api/clients/:id | Update client |
| DELETE | /api/clients/:id | Delete client |
| GET | /api/quotations | List quotations |
| POST | /api/quotations | Create quotation |
| GET | /api/quotations/:id | Get quotation + items |
| PUT | /api/quotations/:id | Update quotation |
| DELETE | /api/quotations/:id | Delete quotation |
| POST | /api/quotations/:id/items | Add item |
| PUT | /api/quotations/:id/items/:itemId | Update item |
| DELETE | /api/quotations/:id/items/:itemId | Delete item |
| POST | /api/quotations/ai-draft | Generate AI draft |
| POST | /api/quotations/:id/approve | Approve + trigger n8n |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router v6 |
| Backend | Node.js, Express |
| Database | SQLite (via better-sqlite3) |
| Auth | JWT + bcryptjs |
| AI | Groq API (llama3-8b-8192) |
| Automation | n8n webhook |
| Languages | English + Arabic (RTL support) |

---

## 📝 Notes

- AI keys are stored in the backend `.env` — never exposed to the frontend
- AI prices (`unit_price`) are always returned as `null` — never invented
- AI prompt is stored in `/backend/prompts/quotation-draft.md`
- RTL/Arabic layout switches automatically when you select AR in the sidebar
- n8n webhook failure does not block quotation approval
- SQLite database file is created automatically at `backend/db/qbb.db`
