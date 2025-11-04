// backend/src/classifier.ts
import OpenAI from "openai";
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
import dotenv from "dotenv";
dotenv.config();

const LABELS = ["Interested","Meeting Booked","Not Interested","Spam","Out of Office"];

export async function classifyEmail(text: string): Promise<string[]> {
  if (!process.env.OPENAI_API_KEY) {
    // fallback rule-based
    const txt = text.toLowerCase();
    if (txt.includes("out of office") || txt.includes("oof")) return ["Out of Office"];
    if (txt.includes("spam") || txt.includes("unsubscribe") || txt.includes("buy now")) return ["Spam"];
    if (txt.includes("interested") || txt.includes("sounds good") || txt.includes("tell me more")) return ["Interested"];
    if (txt.includes("not interested") || txt.includes("no thanks")) return ["Not Interested"];
    if (txt.includes("schedule") || txt.includes("book") || txt.includes("interview")) return ["Meeting Booked"];
    return ["Not Interested"];
  }

  const prompt = `Classify the email into zero or more of these labels: ${LABELS.join(", ")}.
Return a JSON array of labels that apply.

Email:
"""${text}"""
`;
  const model = process.env.OPENAI_COMPLETION_MODEL || "gpt-3.5-turbo";
  const resp = await openai.chat.completions.create({
    model,
    messages: [{ role: "user", content: prompt }],
    max_tokens: 100
  } as any);

  const reply = resp.choices[0].message.content;
  try {
    const parsed = JSON.parse(reply);
    if (Array.isArray(parsed)) return parsed;
  } catch (e) {
    // simple parse fallback: find labels mentioned
    return LABELS.filter(l => reply.includes(l));
  }

  return ["Not Interested"];
}
