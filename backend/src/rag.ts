import { es } from "./elastic.js";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
});

/**
 * Index a Knowledge Base (KB) item into Elasticsearch with an embedding.
 */
export async function indexKBItem(title: string, content: string): Promise<void> {
  // Generate embedding using OpenAI
  const embResp = await openai.embeddings.create({
    model: process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-small",
    input: content,
  });

  const embedding = embResp.data[0].embedding;

  // Index document in Elasticsearch (ES v9+ uses `document` instead of `body`)
  await es.index({
    index: "kb",
    document: {
      title,
      content,
      embedding,
    },
  } as any);
}

/**
 * Suggest a short, polite reply to an email using KB context + LLM.
 */
export async function suggestReply(emailText: string): Promise<string> {
  // Generate embedding for the input email
  const embResp = await openai.embeddings.create({
    model: process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-small",
    input: emailText,
  });

  const qEmb = embResp.data[0].embedding;

  // Perform vector similarity search in Elasticsearch
  const resp = await es.search({
    index: "kb",
    size: 3,
    query: {
      script_score: {
        query: { match_all: {} },
        script: {
          source: "cosineSimilarity(params.query_vector, 'embedding') + 1.0",
          params: { query_vector: qEmb },
        },
      },
    },
  } as any);

  // Combine the top KB hits into a single context string
  const hits = (resp.hits.hits as any[])
    .map((h) => h._source.content)
    .join("\n\n");

  // Construct LLM prompt
  const prompt = `You are an assistant. Use the following knowledge base (product + outreach agenda) to craft a short, polite reply to the email below. If the lead is interested, include the meeting booking link: https://cal.com/example.

Knowledge base:
${hits}

Email:
${emailText}

Reply:
`;

  // Generate AI-based reply using OpenAI Chat API
  const gresp = await openai.chat.completions.create({
    model: process.env.OPENAI_COMPLETION_MODEL || "gpt-3.5-turbo",
    messages: [{ role: "user", content: prompt }],
    max_tokens: 200,
  });

  return gresp.choices[0].message?.content || "";
}
