# My Approach & What I Would Improve

## How I Built It
- Split into two parts: **backend* (Node.js) and **frontend** (React)
- Backend handles all logic and AI calls — API key is never exposed to browser
- Used SQLite as the database — simple, no extra setup needed
- AI draft works by sending the client request to Groq API from the backend
- When a quotation is approved, backend triggers n8n webhook automatically
- App supports English and Arabic with RTL layout

## What I Would Improve in Production
1. **Database** — Switch SQLite to PostgreSQL for better performance
2. **Auth** — Add user registration and password reset
3. **AI** — Add retry logic and fallback to second AI provider if Groq fails
4. **PDF Export** — Let users download the quotation as a PDF
5. **Email** — Send quotation directly to client from the app
6. **Deploy** — Host on Vercel and Railway so it works without localhost
7. **Security** — Add rate limiting and HTTPS
8. **Tests** — Add automated tests for the API