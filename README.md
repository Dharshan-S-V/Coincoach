# ◈ CoinCoach — AI Personal Finance Tracker

## Deploy to Vercel (5 minutes)

### Step 1 — Push to GitHub
```bash
git init
git add .
git commit -m "initial commit"
git remote add origin https://github.com/YOUR_USERNAME/coincoach.git
git push -u origin main
```

### Step 2 — Import to Vercel
1. Go to **vercel.com** → New Project
2. Import your GitHub repo
3. **Root Directory**: `./` (leave as default)
4. **Framework Preset**: Vite
5. **Build Command**: `npm run build`
6. **Output Directory**: `dist`

### Step 3 — Add Environment Variables
In Vercel → Settings → Environment Variables, add these (get your real values from your `.env` file — **never paste real keys here in README**):

| Name | Description |
|------|-------------|
| `DATABASE_URL` | Your Neon PostgreSQL connection string |
| `JWT_SECRET` | A long random secret string |
| `JWT_EXPIRES_IN` | `7d` |
| `BCRYPT_ROUNDS` | `12` |
| `GROQ_API_KEY` | Your Groq API key from console.groq.com |
| `NODE_ENV` | `production` |

> ⚠️ Your actual keys are in your local `.env` file — copy values from there into Vercel. Never commit real keys to GitHub.

### Step 4 — Deploy
Click Deploy. Your app will be live at `https://yourproject.vercel.app`

---

## Run Locally

```bash
npm install
npm run dev
```
Open http://localhost:5173

---

## Project Structure

```
coincoach/
├── api/                  ← Vercel serverless functions (auto-detected)
│   ├── [...slug].js      ← routes all /api/* requests
│   ├── _db.js            ← Neon PostgreSQL connection
│   ├── _auth.js          ← JWT verification
│   ├── _cors.js          ← CORS headers
│   ├── auth/             ← register, login, logout, me
│   ├── entries/          ← save, list, summary
│   └── chat/             ← Groq AI
├── src/                  ← React frontend
│   ├── components/
│   ├── hooks/
│   ├── utils/
│   └── styles/
├── index.html
├── vite.config.js
├── package.json
└── vercel.json
```

## Features
- 💬 AI chat — tell your day in plain words
- 📊 Live donut chart & financial health score
- 📅 Day → Week → Month → Year tracking
- 🔧 Smart corrections — no double counting
- 🎯 50/30/20 saving plan
- 🔒 JWT auth + Neon PostgreSQL cloud storage
