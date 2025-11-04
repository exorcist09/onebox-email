// backend/src/slack.ts
import axios from "axios";

export async function sendSlackMessage({ subject, from, account, snippet }: { subject:string, from:string, account:string, snippet?:string }) {
  const url = process.env.SLACK_WEBHOOK_URL;
  if (!url) return;
  const payload = {
    text: `*New Interested Email* from ${from}\nAccount: ${account}\nSubject: ${subject}\n${snippet || ""}`
  };
  await axios.post(url, payload);
}
