


"use client";

import { useEffect, useState } from "react";

const BACKEND = process.env.NEXT_PUBLIC_BACKEND || "http://localhost:3001";

// Tạo user-<random> ngắn, tránh đụng nhau
function genUserId() {
  // Ưu tiên crypto nếu có
  if (typeof crypto !== "undefined" && "getRandomValues" in crypto) {
    const arr = new Uint32Array(2);
    crypto.getRandomValues(arr);
    const a = arr[0].toString(36).slice(0, 4);
    const b = arr[1].toString(36).slice(0, 4);
    return `user-${a}${b}`;
  }
  // Fallback
  return `user-${Math.random().toString(36).slice(2, 10)}`;
}

export default function Home() {
  const [userId, setUserId] = useState<string>(""); // bỏ mặc định "user-1"
  const [connected, setConnected] = useState(false);
  const [messages, setMessages] = useState<{ from: "me" | "agent"; text: string }[]>([]);
  const [input, setInput] = useState("");

  // Khởi tạo userId theo tab:
  // 1) ?uid= trên URL (ưu tiên)
  // 2) sessionStorage (cùng tab)
  // 3) sinh ngẫu nhiên mới
  useEffect(() => {
    const url = new URL(window.location.href);
    const uidFromQuery = url.searchParams.get("uid");
    const KEY = "demo_user_id";

    let uid = uidFromQuery || sessionStorage.getItem(KEY);
    if (!uid) {
      uid = genUserId();
      sessionStorage.setItem(KEY, uid);
    }
    setUserId(uid);
  }, []);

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
    if (!userId) return;
    const res = await fetch(`${BACKEND}/auth/google/url?userId=${encodeURIComponent(userId)}`);
    const data = await res.json();
    window.open(data.url, "popup", "width=600,height=700");
  };

  const sendMessage = async () => {
    if (!input.trim() || !userId) return;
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

  // Đổi nhanh sang user ngẫu nhiên mới (mỗi tab riêng)
  const newRandomUser = () => {
    const KEY = "demo_user_id";
    const uid = genUserId();
    sessionStorage.setItem(KEY, uid);
    setUserId(uid);
    setConnected(false);
    setMessages((m) => [...m, { from: "agent", text: `Switched to ${uid}` }]);
  };

  return (
    <div style={{ maxWidth: 700, margin: "40px auto", fontFamily: "Inter, system-ui, sans-serif" }}>
      <h1>Email Agent Chat</h1>

      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <label>UserId:</label>
        <input value={userId} onChange={(e) => setUserId(e.target.value)} />
        <button onClick={newRandomUser} title="Generate a new random user id">New random</button>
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
        <button onClick={sendMessage} disabled={!userId}>Send</button>
      </div>
    </div>
  );
}
