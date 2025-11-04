// frontend/src/services/api.ts
import axios from "axios";
const API = "http://localhost:4000/api";

export async function searchEmails(q?:string, account?:string, folder?:string) {
  const params:any = {};
  if (q) params.q = q;
  if (account) params.account = account;
  if (folder) params.folder = folder;
  const r = await axios.get(`${API}/emails/search`, { params });
  return r.data;
}

export async function getSuggestion(emailText: string) {
  const r = await axios.post(`${API}/emails/suggest`, { emailText });
  return r.data;
}
export default { searchEmails, getSuggestion };
