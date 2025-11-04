import React, { useEffect, useState } from "react";
import EmailList from "./components/EmailList";
import api from "./services/api";
import { io } from "socket.io-client";
import Navbar from "./components/Navbar";

export default function App() {
  const [emails, setEmails] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [q, setQ] = useState("");
  const [suggestion, setSuggestion] = useState<string>("");
  const [loadingSuggestion, setLoadingSuggestion] = useState(false);

  useEffect(()=> {
    (async()=> {
      const res = await api.searchEmails();
      setEmails(res);
    })();

    const socket = io("http://localhost:4000");
    socket.on("new_email", (data:any) => {
      // prepend the new email for visibility
      setEmails(prev => [{ subject:data.subject, from:data.from, date:new Date().toISOString(), categories:data.categories, account:data.account, body: data.snippet || "" }, ...prev]);
    });

    return ()=> { socket.disconnect(); }
  }, []);

  async function doSearch() {
    const res = await api.searchEmails(q);
    setEmails(res);
  }

  async function askSuggestion() {
    if (!selected) return;
    setLoadingSuggestion(true);
    try {
      const r = await api.getSuggestion(selected.body || (selected.subject + "\n\n" + selected.from));
      setSuggestion(r.suggestion);
    } finally {
      setLoadingSuggestion(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar/>
      <main className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-12 gap-6">
        <aside className="col-span-4">
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="flex items-center space-x-2">
              <input
                className="flex-1 border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                value={q}
                onChange={(e)=>setQ(e.target.value)}
                placeholder="Search emails (subject, from, body)..."
              />
              <button onClick={doSearch} className="bg-indigo-600 text-white px-3 py-2 rounded text-sm hover:bg-indigo-500">Search</button>
            </div>

            <div className="mt-4">
              <h4 className="text-xs text-gray-500 uppercase tracking-wide">Inbox</h4>
              <div className="mt-3">
                <EmailList emails={emails} onSelect={(e)=>setSelected(e)} />
              </div>
            </div>
          </div>
        </aside>


        <section className="col-span-8">
          <div className="bg-white p-6 rounded-lg shadow-sm">
            {!selected ? (
              <div className="text-center py-20 text-gray-400">
                <p className="text-lg">Select an email to view details</p>
                <p className="text-sm mt-2">New Interested emails will also appear here in real time.</p>
              </div>
            ) : (
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-xl font-semibold text-gray-800">{selected.subject}</h2>
                    <p className="text-sm text-gray-500 mt-1">{selected.from} • {selected.account}</p>
                    <div className="mt-3 space-x-2">
                      {(selected.categories || []).map((c:string,i:number)=>(
                        <span key={i} className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-600 border border-indigo-100">
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-sm text-gray-400">{new Date(selected.date || Date.now()).toLocaleString()}</div>
                    <button
                      onClick={askSuggestion}
                      className="mt-3 inline-flex items-center px-3 py-2 bg-green-600 text-white rounded hover:bg-green-500 text-sm"
                    >
                      {loadingSuggestion ? "Generating…" : "Suggest Reply"}
                    </button>
                  </div>
                </div>

                <div className="mt-6 prose max-w-none break-words">
                  <pre className="whitespace-pre-wrap text-sm bg-gray-50 p-4 rounded">{selected.body || "(no body available)"}</pre>
                </div>

                {suggestion && (
                  <div className="mt-6 bg-gray-50 p-4 rounded border">
                    <h4 className="text-sm text-gray-600 mb-2">Suggested Reply</h4>
                    <div className="bg-white p-4 rounded shadow-sm">{suggestion}</div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
