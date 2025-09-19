"use client";

import { useEffect, useState } from "react";

const BACKEND = process.env.NEXT_PUBLIC_BACKEND || "http://localhost:3001";

export default function Home() {
  const [userId, setUserId] = useState("user-1");
  const [connected, setConnected] = useState(false);
  const [messages, setMessages] = useState<{ from: "me" | "agent"; text: string }[]>([]);
  const [input, setInput] = useState("");

  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (e.data?.type === "oauth-success") {
        setConnected(true);
        setMessages((m) => [...m, { from: "agent", text: "Google connected!" }]);
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  const connect = async () => {
    const res = await fetch(`${BACKEND}/auth/google/url?userId=${encodeURIComponent(userId)}`);
    const data = await res.json();
    window.open(data.url, "popup", "width=600,height=700");
  };

  const sendMessage = async () => {
    if (!input.trim()) return;
    const text = input.trim();
    setMessages((m) => [...m, { from: "me", text }]);
    setInput("");

    const res = await fetch(`${BACKEND}/agent/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, message: text }),
    });
    const data = await res.json();
    const reply = data?.reply ?? JSON.stringify(data);
    setMessages((m) => [...m, { from: "agent", text: reply }]);
  };

  return (
    <div style={{ maxWidth: 700, margin: "40px auto", fontFamily: "Inter, system-ui, sans-serif" }}>
      <h1>Email Agent Chat</h1>

      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <label>UserId:</label>
        <input value={userId} onChange={(e) => setUserId(e.target.value)} />
        <button onClick={connect}>Connect Google</button>
        <span style={{ color: connected ? "green" : "tomato" }}>
          {connected ? "Connected" : "Not connected"}
        </span>
      </div>

      <div style={{ border: "1px solid #ddd", borderRadius: 8, marginTop: 16, padding: 12, minHeight: 280 }}>
        {messages.map((m, i) => (
          <div key={i} style={{ textAlign: m.from === "me" ? "right" : "left", margin: "8px 0" }}>
            <span
              style={{
                display: "inline-block",
                padding: "8px 12px",
                borderRadius: 12,
                background: m.from === "me" ? "#111" : "#f3f4f6",
                color: m.from === "me" ? "#fff" : "#111",
              }}
            >
              {m.text}
            </span>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 10, display: "flex", gap: 8 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Hỏi agent (vd: đọc thư hôm nay)"
          style={{ flex: 1 }}
        />
        <button onClick={sendMessage}>Send</button>
      </div>
    </div>
  );
}
