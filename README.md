# 🍽️ AI Smart Food & Recipe Cataloger

An AI-powered web app that identifies food from images/text, generates recipes with nutritional info, and builds a searchable recipe catalog.

## Features

- **🔬 AI Food Analysis** — Upload a food photo or describe a dish. Gemini AI identifies it, extracts ingredients, nutrition, recipe steps, and dietary labels. Supports 4 modes: Image, Text, Combined, and Batch.
- **📚 Recipe Catalog** — Browse, search, and filter your saved recipes by cuisine, meal type, dietary preference, and status.
- **🌍 Discover** — Search published recipes from all users. If none exist, AI generates one for you.
- **💬 Chef AI** — Real-time ChatGPT-style cooking assistant. Ask follow-up questions while cooking.
- **🔐 JWT Authentication** — Register/login with email and password. Each user has their own private recipe catalog.
- **✏️ Inline Editing** — Edit AI-generated recipes before publishing.
- **📊 Dashboard Stats** — Live stats showing total recipes, published, drafts, and cuisine distribution.

## Tech Stack

- **Frontend:** React 19 + Vite + Tailwind CSS + Framer Motion
- **Backend:** Node.js + Express.js
- **Database:** MongoDB 7.0 + Mongoose ODM
- **AI:** Google Gemini API (gemini-3.5-flash-lite)
- **Auth:** JWT (JSON Web Tokens) + bcrypt

## Setup

### Prerequisites
- Node.js 20+
- MongoDB 7.0 (install via `brew install mongodb-community@7.0`)
- Gemini API key from https://aistudio.google.com/apikey

### 1. Clone the repo
```bash
git clone https://github.com/YOUR_USERNAME/ai-recipe-cataloger.git
cd ai-recipe-cataloger
```

### 2. Backend setup
```bash
cd backend
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY
npm install
```

### 3. Frontend setup
```bash
cd frontend
npm install
```

### 4. Start MongoDB
```bash
brew services start mongodb-community@7.0
```

### 5. Run the app
```bash
# Terminal 1 — Backend
cd backend && npm run dev

# Terminal 2 — Frontend
cd frontend && npm run dev
```

Open **http://localhost:5173** in your browser.

## Project Structure

```
├── backend/
│   ├── index.js                 # Express server
│   ├── routes/auth.js           # Register/Login API
│   ├── routes/catalog.js        # Recipe CRUD + AI analysis API
│   ├── services/db.js           # MongoDB connection + Recipe schema
│   ├── services/gemini.js       # Gemini AI integration
│   ├── services/auth.js         # User model + JWT
│   ├── middleware/auth.js       # JWT auth middleware
│   └── config/prompts.js        # AI prompt templates
└── frontend/
    ├── src/App.jsx              # Main app with routing + auth
    ├── src/api.js               # API client
    ├── src/index.css            # Neubrutalist theme
    └── src/components/
        ├── AuthPage.jsx         # Login/Register
        ├── Navbar.jsx           # Navigation
        ├── StatsBar.jsx         # Dashboard stats
        ├── AnalyzePanel.jsx     # 4-mode AI analysis
        ├── CatalogList.jsx      # Recipe grid + search/filter
        ├── EntryDetail.jsx      # Full recipe view + inline edit
        ├── ChatPanel.jsx        # AI cooking assistant
        └── PublicSearch.jsx     # Discover published recipes
```
