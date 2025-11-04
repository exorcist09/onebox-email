import React from "react";
import { format } from "date-fns";

export default function EmailList({ emails, onSelect }: { emails:any[], onSelect: (e:any)=>void }) {
  return (
    <div className="space-y-3">
      {emails.map((em:any, idx:number)=> (
        <div
          key={idx}
          onClick={()=>onSelect(em)}
          className="cursor-pointer bg-white shadow-sm border border-gray-100 hover:shadow-md transition p-4 rounded-lg"
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="text-sm font-medium text-gray-800 truncate">{em.subject || "(no subject)"}</h3>
              <p className="text-xs text-gray-500 mt-1 truncate">{em.from}</p>
            </div>
            <div className="ml-3 text-xs text-gray-400">{em.date ? format(new Date(em.date), "MMM d, yyyy HH:mm") : ""}</div>
          </div>

          <div className="mt-3 flex items-center justify-between">
            <div className="text-xs text-gray-600 line-clamp-2">
              { (em.body || "").slice(0,160) }{(em.body || "").length>160 ? "…" : ""}
            </div>
            <div className="ml-4">
              {(em.categories || []).map((c:string,i:number)=>(
                <span key={i} className="ml-1 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-600 border border-indigo-100">
                  {c}
                </span>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
