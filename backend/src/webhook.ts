// backend/src/webhook.ts
import axios from "axios";

export async function triggerWebhook(url: string, payload: any) {
  if (!url) return;
  try {
    await axios.post(url, payload);
  } catch (e) {
    console.error("webhook failed", e);
  }
}
