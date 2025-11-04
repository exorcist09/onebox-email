# Onebox — Feature-Rich Email Aggregator (IMAP → Elasticsearch → UI + RAG)

**Author:** Adarsh Verma  
**Stack:** Node.js (Typescript), Vite React (Typescript), Elasticsearch (Docker), OpenAI , Socket.IO, Tailwind CSS

---

## Project summary

Onebox is an end-to-end email aggregator that:
- Syncs multiple IMAP accounts in **real-time** using persistent IMAP connections (IDLE).
- Indexes emails into **Elasticsearch** for full-text search and vector storage.
- Classifies emails into: `Interested`, `Meeting Booked`, `Not Interested`, `Spam`, `Out of Office` (OpenAI-powered or rule-based fallback).
- Sends Slack notifications and webhook triggers for `Interested` emails.
- Frontend built with **React + Vite + Tailwind**, real-time updates via Socket.IO.
- RAG (Retrieval-Augmented Generation) for **AI suggested replies** using OpenAI embeddings + Elasticsearch vectors.

> **Note:** This repo includes a local Docker Compose for Elasticsearch. For production we are using Elastic Cloud (managed) and secure deployments.

---

## Repo structure

```
onebox/
├─ docker-compose.yml (local dev)
├─ backend/
│ ├─ src/
│ └─ .env.example
├─ frontend/
│ ├─ src/
│ └─ tailwind.config.cjs
└─ README.md
```

## Prerequisites (local dev)

- Node.js 18+
- npm
- Docker Desktop
- Windows Terminal (recommended, commands below are Windows Terminal friendly)
- (Optional) OpenAI API key for better classification & embeddings

---

## Local setup — quick copy/paste (Windows Terminal)

1. Clone the repo:
```powershell
git clone https://github.com/<your-org>/<your-repo>.git
cd onebox
```

2. Start ElasticSearch
```
docker compose up -d
# visit http://localhost:9200 to verify
```

3. Backend
```
cd backend
cp .env.example .env
notepad .env   # edit values: OPENAI_API_KEY, WEBHOOK_INTEREST, SLACK_WEBHOOK_URL, IMAP_ACCOUNTS_JSON (or create imap_accounts.json)
npm install
npm run dev
```

4. Frontend
```
cd ../frontend
npm install
# If not already done: npm install -D tailwindcss postcss autoprefixer && npx tailwindcss init -p
npm run dev
# open the Vite URL (usually http://localhost:5173)
```


### Hosted on 

1. Frontend: Vercel / Netlify (static site from frontend/dist)

2. Backend: Render (using Dockerfile)

3. Elasticsearch: Elastic Cloud (managed) — recommended for production security & scale
