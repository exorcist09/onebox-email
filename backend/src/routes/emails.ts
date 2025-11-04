// backend/src/routes/emails.ts
import express from "express";
import { es } from "../elastic.js";
import { suggestReply } from "../rag.js";

const router = express.Router();

/**
 * 🩺 Health check endpoint
 * - Verifies backend and Elasticsearch connectivity
 * - Useful for Postman testing or Docker health probes
 */
router.get("/health", async (req, res) => {
  try {
    const esHealth = await es.info();
    res.json({
      status: "ok",
      elasticsearch: esHealth?.version?.number || "unknown",
      cluster: esHealth?.cluster_name || "not available"
    });
  } catch (err: any) {
    console.error("Health check error:", err.message);
    res.status(500).json({
      status: "error",
      message: "Cannot connect to Elasticsearch"
    });
  }
});

/**
 * 🔍 Search emails using Elasticsearch full-text and filters
 * Query params:
 *   - q: keyword to search (subject, body, from, to)
 *   - account: filter by IMAP account ID
 *   - folder: filter by folder name
 */
router.get("/search", async (req, res) => {
  try {
    const q = (req.query.q as string) || "";
    const account = req.query.account as string | undefined;
    const folder = req.query.folder as string | undefined;

    const must: any[] = [];

    if (q) {
      must.push({
        multi_match: {
          query: q,
          fields: ["subject", "body", "from", "to"],
          fuzziness: "AUTO"
        }
      });
    }

    if (account) must.push({ term: { account } });
    if (folder) must.push({ term: { folder } });

    const query =
      must.length > 0
        ? { bool: { must } }
        : { match_all: {} };

    const resp = await es.search({
      index: "emails",
      size: 50,
      query
    });

    const hits = resp.hits?.hits?.map((h: any) => h._source) || [];
    res.json(hits);
  } catch (err: any) {
    console.error("Search error:", err.message);
    res.status(500).json({ error: "Search failed" });
  }
});

/**
 * 🤖 AI Suggested Reply Endpoint
 * - Takes raw email text in body
 * - Returns an AI-generated reply suggestion (RAG model)
 */
router.post("/suggest", async (req, res) => {
  try {
    const { emailText } = req.body;
    if (!emailText) {
      return res.status(400).json({ error: "Missing emailText in body" });
    }

    const suggestion = await suggestReply(emailText);
    res.json({ suggestion });
  } catch (err: any) {
    console.error("Suggest error:", err.message);
    res.status(500).json({ error: "Failed to generate suggestion" });
  }
});

export default router;
