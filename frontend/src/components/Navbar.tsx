import React from "react";

const Navbar = () => {
  return (
    <header className="bg-white border-b">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center">
          <div className="h-8 w-8 bg-gradient-to-br from-indigo-600 to-indigo-400 rounded-md flex items-center justify-center text-white font-bold">
            O
          </div>
          <h1 className="ml-3 text-lg font-semibold text-gray-800">
            Onebox — Email Aggregator
          </h1>
          <p className="ml-4 text-sm text-gray-500">
            Real-time sync · Elastic-Search · AI categorization · Slack and
            WebHook Integration · RAG replies
          </p>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
