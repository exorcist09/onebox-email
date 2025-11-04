// scripts/indexTrainingData.ts
import fs from "fs";
import OpenAI from "openai";
import dotenv from "dotenv";
import { es } from "../src/elastic.js";

dotenv.config();
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

async function indexTrainingData() {
  const data = JSON.parse(fs.readFileSync("training_data.json", "utf-8"));

  for (const item of data) {
    const emb = await client.embeddings.create({
      model: process.env.OPENAI_EMBEDDING_MODEL!,
      input: item.text
    });

    await es.index({
      index: "knowledge",
      id: item.id,
      document: {
        text: item.text,
        embedding: emb.data[0].embedding
      }
    });
  }

  await es.indices.refresh({ index: "knowledge" });
  console.log("✅ Training data indexed successfully!");
}

indexTrainingData().catch(console.error);
