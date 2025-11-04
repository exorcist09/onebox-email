// src/rag.ts
import OpenAI from "openai";
import { es } from "./elastic.js";
import dotenv from "dotenv";

dotenv.config();
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

/**
 * Suggests a professional reply for a given email using RAG.
 * @param emailText - The incoming email content
 */
export async function suggestReply(emailText: string): Promise<string> {
  try {
    // 1️⃣ Get embedding for the incoming email
    const emb = await client.embeddings.create({
      model: process.env.OPENAI_EMBEDDING_MODEL!,
      input: emailText
    });
    const vector = emb.data[0].embedding;

    // 2️⃣ Retrieve relevant context from vector DB (Elasticsearch)
    const resp = await es.search({
      index: "knowledge",
      knn: {
        field: "embedding",
        query_vector: vector,
        k: 3,
        num_candidates: 3
      }
    });

    const context = resp.hits.hits.map((h: any) => h._source.text).join("\n");

    // 3️⃣ Use the LLM with retrieved context to generate a reply
    const prompt = `
You are a helpful assistant that writes short, polite, and professional email replies.
Use the context below to guide your response.

Context:
${context}

Email:
${emailText}

Write a concise and appropriate reply:
`;

    const completion = await client.chat.completions.create({
      model: process.env.OPENAI_COMPLETION_MODEL!,
      messages: [{ role: "user", content: prompt }]
    });

    return completion.choices[0].message?.content?.trim() || "No suggestion generated.";
  } catch (err) {
    console.error("Error in suggestReply:", err);
    return "Error generating suggestion.";
  }
}
