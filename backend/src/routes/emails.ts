// backend/src/routes/emails.ts
import express from "express";
import { es } from "../elastic";
import { suggestReply } from "../rag";

const router = express.Router();

// search endpoint using Elasticsearch full-text + filters
router.get("/search", async (req, res) => {
  const q = req.query.q as string || "";
  const account = req.query.account as string | undefined;
  const folder = req.query.folder as string | undefined;

  const must:any[] = [];
  if (q) must.push({ multi_match: { query: q, fields: ["subject","body","from","to"] } });
  if (account) must.push({ term: { account } });
  if (folder) must.push({ term: { folder } });

  const resp = await es.search({
    index: "emails",
    size: 50,
    body: { query: { bool: { must: must.length ? must : [{ match_all: {} }] } } }
  });
  res.json(resp.hits.hits.map((h:any)=> h._source));
});

// endpoint for suggested reply
router.post("/suggest", async (req, res) => {
  const { emailText } = req.body;
  const suggestion = await suggestReply(emailText);
  res.json({ suggestion });
});

export default router;
