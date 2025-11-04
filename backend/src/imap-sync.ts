// backend/src/imap-sync.ts
import Imap from "imap";
import { simpleParser, ParsedMail } from "mailparser";
import { es } from "./elastic.js";
import { classifyEmail } from "./classifier.js";
import { sendSlackMessage } from "./slack.js";
import { triggerWebhook } from "./webhook.js";
import dotenv from "dotenv";
dotenv.config();
import { Server } from "http";

type ImapAccount = {
  id: string;
  host: string;
  port: number;
  tls: boolean;
  user: string;
  password: string;
  folders?: string[];
};

export function startImapSync(accounts: ImapAccount[], socketServer: Server) {
  accounts.forEach((acc) => {
    startOne(acc, socketServer);
  });
}

async function startOne(acc: ImapAccount, socketServer: Server) {
const imap = new Imap({
  user: acc.user,
  password: acc.password,
  host: acc.host,
  port: acc.port,
  tls: acc.tls,
  tlsOptions: { rejectUnauthorized: false } 
});

  function openBox(cb: (err?: any) => void) {
    const folder = (acc.folders && acc.folders[0]) || "INBOX";
    imap.openBox(folder, true, cb);
  }

  imap.once("ready", async () => {
    console.log(`IMAP ready for ${acc.id}`);
    openBox(async (err) => {
      if (err) {
        console.error("OpenBox error", err);
        return;
      }
      // fetch last 30 days
      const sinceDate = new Date();
      sinceDate.setDate(sinceDate.getDate() - 30);
      imap.search([["SINCE", sinceDate.toDateString()]], (err, results) => {
        if (err) console.error(err);
        if (!results || results.length === 0) {
          console.log(`No recent emails for ${acc.id}`);
          return;
        }
        const f = imap.fetch(results, { bodies: "" });
        f.on("message", (msg) => {
          let buffer = "";
          msg.on("body", (stream) => {
            stream.on("data", (chunk) => (buffer += chunk.toString("utf8")));
            stream.on("end", async () => {
              const parsed = await simpleParser(buffer);
              await handleParsed(parsed, acc.id, "INBOX", socketServer);
            });
          });
        });
      });

      // Set up IDLE listeners
      imap.on("mail", (numNew: number) => {
        console.log(`New mail for ${acc.id}: ${numNew}`);
        // fetch last message(s)
        // we search for unseen
        imap.search(["UNSEEN"], (err, results) => {
          if (err) {
            console.error(err);
            return;
          }
          if (!results || results.length === 0) return;
          const f = imap.fetch(results, { bodies: "" });
          f.on("message", (msg) => {
            let buffer = "";
            msg.on("body", (stream) => {
              stream.on("data", (chunk) => (buffer += chunk.toString("utf8")));
              stream.on("end", async () => {
                const parsed = await simpleParser(buffer);
                await handleParsed(parsed, acc.id, "INBOX", socketServer);
              });
            });
          });
        });
      });
    });
  });

  (imap as any).on("error", (err: Error) => {
    console.error("IMAP error for", acc.id, err);
    setTimeout(() => {
      try {
        imap.end();
      } catch (e) {
        console.error("IMAP end failed:", e);
      }
      startOne(acc, socketServer);
    }, 5000);
  });

  imap.on("end", () => {
    console.log("IMAP connection ended for", acc.id);
    setTimeout(() => startOne(acc, socketServer), 3000);
  });

  imap.connect();
}

async function handleParsed(
  parsed: ParsedMail,
  accountId: string,
  folder: string,
  socketServer: Server
) {
  const subject = parsed.subject || "(no subject)";
  const from = parsed.from?.text || "";
  const to = (parsed.to as any)?.text || "";
  const date = parsed.date || new Date();
  const body = parsed.text || parsed.html || "";
  // categorize
  const categories = await classifyEmail(`${subject}\n\n${body}`).catch((e) => {
    console.error("classify failed", e);
    return ["Unknown"];
  });

  // optionally compute embedding (OpenAI)
  let embedding: number[] | undefined = undefined;
  try {
    const emb = await getEmbeddingForText(`${subject}\n\n${body}`);
    embedding = emb;
  } catch (e) {
    console.warn("embedding failed", e);
  }

  // index into elastic
  const doc: any = {
    subject,
    from,
    to,
    date,
    folder,
    account: accountId,
    body,
    categories,
  };
  if (embedding) doc.embedding = embedding;
  await es.index({
    index: "emails",
    body: doc,
  });

  // If Interested: send Slack & webhook
  if (categories.includes("Interested")) {
    try {
      await sendSlackMessage({
        subject,
        from,
        account: accountId,
        snippet: body.slice(0, 300),
      });
      await triggerWebhook(process.env.WEBHOOK_INTEREST || "", {
        subject,
        from,
        account: accountId,
      });
    } catch (e) {
      console.error("notify error", e);
    }
  }

  // notify frontend via socket.io
  try {
    socketServer.emit("new_email", {
      subject,
      from,
      account: accountId,
      date,
      categories,
    });
  } catch (e) {}

  console.log(`Indexed email [${accountId}] ${subject}`);
}

// helper: openai embedding call
import OpenAI from "openai";
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function getEmbeddingForText(
  text: string
): Promise<number[] | undefined> {
  if (!process.env.OPENAI_API_KEY) return undefined;
  const model = process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-small";
  const resp = await openai.embeddings.create({ model, input: text });
  // @ts-ignore
  return resp.data[0].embedding;
}
