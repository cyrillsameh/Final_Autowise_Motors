import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";

const HINTS = [
  "What is the cheapest SUV?",
  "I have 1,500,000 EGP, what do you suggest?",
  "How much is an oil change?",
  "عربيتي بتطلع دخان من الشكمان، يعني إيه؟"
];

const WELCOME = "Hi! Ask me about our cars, prices, rentals, or car repairs and service. You can write in English or Arabic. Please do not type ID or card numbers.";

// Floating chat box. The answers come from Gemini on the server, using the real cars and prices of the site.
export default function Assistant() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);   // { role: "user" | "assistant", content, cars?, error? }
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const log = useRef(null);
  const input = useRef(null);

  useEffect(() => {
    if (open) input.current && input.current.focus();
  }, [open]);

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [items, busy, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // the box grows downward while the question gets longer (up to a limit), so the whole text stays visible
  useEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight + 2, 128) + "px";
  }, [text, open]);

  async function send(question) {
    const q = (question ?? text).trim();
    if (!q || busy) return;

    const next = [...items, { role: "user", content: q }];
    setItems(next);
    setText("");
    setBusy(true);

    try {
      // only real answers go back to the server as history, not error messages
      const history = next.filter((m) => !m.error).map((m) => ({ role: m.role, content: m.content }));
      const r = await api("/assistant", { method: "POST", body: { messages: history } });
      setItems((l) => [...l, { role: "assistant", content: r.reply, cars: r.cars }]);
    } catch (e) {
      setItems((l) => [...l, { role: "assistant", content: e.message, error: true }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className="chat-fab" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="chatbox">
        <span aria-hidden="true">💬</span> {open ? "Close" : "Ask Autowise AI"}
      </button>

      {open ? (
        <section id="chatbox" className="chat" aria-label="Autowise assistant">
          <header>
            <strong>Autowise AI</strong>
            <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label="Close the assistant">×</button>
          </header>

          <div className="chat-log" ref={log} role="log" aria-live="polite">
            <p className="bubble bot">{WELCOME}</p>

            {items.map((m, i) => (
              <div key={i} className={"msg " + (m.role === "user" ? "me" : "bot")}>
                <p className={"bubble " + (m.role === "user" ? "me" : "bot") + (m.error ? " err" : "")}>{m.content}</p>
                {m.cars && m.cars.length ? (
                  <div className="chat-cars">
                    {m.cars.map((c) => (
                      <button key={c.id} type="button" className="btn ghost small" onClick={() => { navigate("/?q=" + encodeURIComponent(c.name)); setOpen(false); }}>
                        View {c.name}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}

            {busy ? <p className="bubble bot"><span className="spinner" aria-hidden="true" /> Thinking...</p> : null}

            {!items.length ? (
              <div className="chat-hints">
                {HINTS.map((h) => <button key={h} type="button" className="chip" onClick={() => send(h)}>{h}</button>)}
              </div>
            ) : null}
          </div>

          <form className="chat-form" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <label htmlFor="chat-input" className="sr-only">Your question</label>
            <textarea
              id="chat-input"
              ref={input}
              rows={1}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                // Enter sends, Shift+Enter makes a new line (and Enter while typing with an IME is left alone)
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); }
              }}
              maxLength={500}
              placeholder="Ask about a car or a repair..."
              autoComplete="off"
            />
            <button className="btn" type="submit" disabled={busy || !text.trim()}>Send</button>
          </form>
          <p className="chat-note">AI answers can be wrong. Confirm prices and repairs with the dealership.</p>
        </section>
      ) : null}
    </>
  );
}
