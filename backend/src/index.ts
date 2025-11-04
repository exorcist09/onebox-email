// backend/src/index.ts
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
dotenv.config();
import http from "http";
import { Server as IOServer } from "socket.io";
import { ensureIndexes } from "./elastic.js";
import emailRoutes from "./routes/emails.js";
import { startImapSync } from "./imap-sync.js";
import fs from "fs";

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/emails", emailRoutes);

const port = Number(process.env.PORT || 4000);
const server = http.createServer(app);
const io = new IOServer(server, { cors: { origin: "*" } });

// on client connection
io.on("connection", (socket) => {
  console.log("client connected");
});

(async () => {
  await ensureIndexes();

  // Read IMAP accounts config
  let accounts = [];
  try {
    const raw = process.env.IMAP_ACCOUNTS_JSON || fs.readFileSync("./imap_accounts.json", "utf-8");
    accounts = JSON.parse(raw);
  } catch (e) {
    console.error("Failed to load IMAP accounts JSON. Provide IMAP_ACCOUNTS_JSON in .env or imap_accounts.json file.");
  }

  // Start IMAP sync
  startImapSync(accounts, server);

  server.listen(port, () => {
    console.log(`Server listening on ${port}`);
  });
})();
