// backend/src/elastic.ts
import { Client } from "@elastic/elasticsearch";
import dotenv from "dotenv";
dotenv.config();

const ES_HOST = process.env.ES_HOST || "http://localhost:9200";
export const es = new Client({ node: ES_HOST });

export async function ensureIndexes() {
  // Emails index with dense_vector for embedding
  const exists = await es.indices.exists({ index: "emails" });
  if (!exists) {
    await es.indices.create({
      index: "emails",
      body: {
        mappings: {
          properties: {
            subject: { type: "text" },
            from: { type: "text" },
            to: { type: "text" },
            date: { type: "date" },
            folder: { type: "keyword" },
            account: { type: "keyword" },
            body: { type: "text" },
            categories: { type: "keyword" },
            embedding: { type: "dense_vector", dims: Number(process.env.EMBEDDING_DIM || 1536) }
          }
        }
      }
    }as any);
    console.log("Created index: emails");
  }

  // KB index for RAG (product/outreach agenda)
  const kbExists = await es.indices.exists({ index: "kb" });
  if (!kbExists) {
    await es.indices.create({
      index: "kb",
      body: {
        mappings: {
          properties: {
            title: { type: "text" },
            content: { type: "text" },
            embedding: { type: "dense_vector", dims: Number(process.env.EMBEDDING_DIM || 1536) }
          }
        }
      }
    } as any);
    console.log("Created index: kb");
  }
}
