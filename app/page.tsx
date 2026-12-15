"use client";

import { useEffect, useState } from "react";
import type { Format, Output } from "@/lib/format";

type HistoryItem = { id: number; text: string; output: Output };

const STORAGE_KEY = "notes-history";

const FORMAT_LABELS: Record<Format, string> = {
  "action-items": "Action Items",
  summary: "Executive Summary",
  email: "Follow-up Email",
};

function outputToText(out: Output): string {
  switch (out.format) {
    case "action-items":
      return out.result.items.map((item, i) => `${i + 1}. ${item}`).join("\n");
    case "summary":
      return (
        out.result.summary +
        (out.result.keyPoints.length
          ? "\n\nKey points:\n" +
            out.result.keyPoints.map((p) => `- ${p}`).join("\n")
          : "")
      );
    case "email":
      return `Subject: ${out.result.subject}\n\n${out.result.body}`;
  }
}

function OutputView({ output }: { output: Output }) {
  if (output.format === "action-items") {
    return (
      <ul className="list-disc pl-5 space-y-1 text-sm">
        {output.result.items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    );
  }

  if (output.format === "summary") {
    return (
      <div className="text-sm space-y-3">
        <p>{output.result.summary}</p>
        {output.result.keyPoints.length > 0 && (
          <ul className="list-disc pl-5 space-y-1">
            {output.result.keyPoints.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div className="text-sm">
      <p className="font-medium mb-2">Subject: {output.result.subject}</p>
      <p className="whitespace-pre-line">{output.result.body}</p>
    </div>
  );
}

export default function Home() {
  const [text, setText] = useState("");
  const [format, setFormat] = useState<Format>("action-items");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [output, setOutput] = useState<Output | null>(null);
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) setHistory(JSON.parse(saved));
  }, []);

  function saveToHistory(out: Output) {
    const item: HistoryItem = { id: Date.now(), text, output: out };
    const updated = [item, ...history].slice(0, 3);
    setHistory(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }

  function loadFromHistory(item: HistoryItem) {
    setText(item.text);
    setFormat(item.output.format);
    setOutput(item.output);
    setError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!text.trim()) {
      setError("Please paste some text first.");
      return;
    }

    setLoading(true);
    setError("");
    setOutput(null);

    try {
      const res = await fetch("/api/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, format }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Something went wrong.");
        return;
      }
      setOutput(data);
      saveToHistory(data);
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!output) return;
    await navigator.clipboard.writeText(outputToText(output));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900 px-4 py-10">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-semibold mb-1">Notes Processor</h1>
        <p className="text-sm text-gray-500 mb-6">
          Paste meeting notes or a customer message and pick an output.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={8}
            placeholder="Paste your notes here..."
            className="w-full border border-gray-300 rounded-md p-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <div className="flex gap-3">
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as Format)}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm bg-white"
            >
              {Object.entries(FORMAT_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>

            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md text-sm hover:bg-blue-700 disabled:opacity-60"
            >
              {loading && (
                <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              )}
              {loading ? "Processing..." : "Generate"}
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-4 p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        {output && !loading && (
          <div className="mt-6 bg-white border border-gray-200 rounded-md p-4">
            <div className="flex justify-between items-center mb-3">
              <h2 className="font-medium">{FORMAT_LABELS[output.format]}</h2>
              <button
                onClick={handleCopy}
                className="text-sm border border-gray-300 rounded px-3 py-1 hover:bg-gray-100"
              >
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
            <OutputView output={output} />
          </div>
        )}

        {history.length > 0 && (
          <div className="mt-10">
            <h2 className="text-sm font-medium text-gray-500 mb-2">
              Recent results
            </h2>
            <div className="space-y-2">
              {history.map((item) => (
                <button
                  key={item.id}
                  onClick={() => loadFromHistory(item)}
                  className="w-full text-left bg-white border border-gray-200 rounded-md p-3 hover:border-blue-400"
                >
                  <span className="text-xs text-blue-600">
                    {FORMAT_LABELS[item.output.format]}
                  </span>
                  <p className="text-sm text-gray-700 truncate">{item.text}</p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
