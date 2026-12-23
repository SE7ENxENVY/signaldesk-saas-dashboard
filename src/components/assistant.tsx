"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUp, Bot, BrainCircuit, ChevronRight, MessageSquare, Sparkles, Square, UserRound } from "lucide-react";
import { apiRequest, useWorkspace } from "./workspace-context";
import { ErrorPanel, LoadingPanel } from "./ui";

type Message = { role: "user" | "assistant"; text: string; mode?: string };
const suggestions = ["Summarize this period", "Which projects are at risk?", "What are our top projects?"];
export function AssistantPage() {
  const { data, range, error, refresh } = useWorkspace();
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState(""), [busy, setBusy] = useState(false), [chatError, setChatError] = useState("");
  const [semantic, setSemantic] = useState<"off" | "loading" | "ready" | "error">("off");
  const [matches, setMatches] = useState<{ id: string; score: number }[]>([]);
  const worker = useRef<Worker | null>(null), abort = useRef<AbortController | null>(null), end = useRef<HTMLDivElement>(null);
  useEffect(() => () => { worker.current?.terminate(); abort.current?.abort(); }, []);
  useEffect(() => { if (messages.length) end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [messages]);
  function semanticSearch(q: string) {
    if (!data) return;
    setSemantic("loading"); setMatches([]);
    if (!worker.current) {
      worker.current = new Worker(new URL("../lib/semantic.worker.ts", import.meta.url), { type: "module" });
      worker.current.onmessage = (e: MessageEvent<{ type: string; matches?: { id: string; score: number }[] }>) => {
        if (e.data.type === "results") { setMatches(e.data.matches ?? []); setSemantic("ready"); }
        if (e.data.type === "error") setSemantic("error");
      };
      worker.current.onerror = () => setSemantic("error");
    }
    worker.current.postMessage({ question: q, projects: data.projects.map(p => ({ id: p.id, text: `${p.name}, ${p.client}, ${p.status}, revenue ${p.revenue}` })) });
  }
  async function send(q: string) {
    q = q.trim();
    if (q.length < 3 || busy) return;
    setQuestion(""); setChatError(""); setBusy(true);
    setMessages(old => [...old, { role: "user", text: q }, { role: "assistant", text: "" }]);
    abort.current = new AbortController();
    try {
      const response = await apiRequest("/api/assistant", { method: "POST", body: JSON.stringify({ question: q, range }), signal: abort.current.signal });
      const mode = response.headers.get("X-Assistant-Mode") === "openai" ? "OpenAI" : "Workspace insights";
      const reader = response.body?.getReader(), decoder = new TextDecoder();
      if (!reader) throw new Error("No response received.");
      let text = "";
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        text += decoder.decode(chunk.value, { stream: true });
        setMessages(old => [...old.slice(0, -1), { role: "assistant", text, mode }]);
      }
      if (semantic === "ready") semanticSearch(q);
    } catch (e) {
      if (!(e instanceof Error && e.name === "AbortError")) setChatError(e instanceof Error ? e.message : "Assistant request failed.");
      setMessages(old => old[old.length-1]?.text ? old : old.slice(0, -1));
    } finally { setBusy(false); }
  }
  function submit(e: FormEvent) { e.preventDefault(); void send(question); }
  return <><div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> INTELLIGENCE</div><h1>AI assistant</h1><p>Ask questions about your workspace and explore relevant projects.</p></div></div>
    {error ? <ErrorPanel message={error} retry={refresh}/> : !data ? <LoadingPanel/> :
      <div className="assistant-layout">
        <section className="card chat-card">
          <div className="chat-header"><span className="metric-icon mint"><Sparkles size={20}/></span><div><h2>Signal AI</h2><p>{data.aiConfigured ? "Connected to OpenAI" : "Workspace insights mode"}</p></div></div>
          <div className="chat-messages">
            {!messages.length && <div className="chat-welcome"><span className="welcome-icon"><Bot size={28}/></span><h2>What would you like to explore?</h2><p>Get a summary of performance or find projects that need attention.</p>
              <div className="suggestions">{suggestions.map(s => <button key={s} onClick={() => void send(s)}><MessageSquare size={16}/>{s}<ChevronRight size={15}/></button>)}</div></div>}
            {messages.map((m, i) => <div className={`message ${m.role}`} key={i}><span className="message-icon">{m.role === "user" ? <UserRound size={17}/> : <Sparkles size={17}/>}</span><div><strong>{m.role === "user" ? "You" : "Signal AI"}</strong><p>{m.text || "Thinking…"}</p>{m.mode && <small>{m.mode}</small>}</div></div>)}
            <div ref={end}/>
          </div>
          <form className="chat-form" onSubmit={submit}><label className="sr-only" htmlFor="question">Ask about your workspace</label><input id="question" placeholder="Ask about your workspace…" value={question} maxLength={1000} onChange={e => setQuestion(e.target.value)}/>
            {busy ? <button className="button primary" type="button" aria-label="Stop response" onClick={() => abort.current?.abort()}><Square size={16}/></button> : <button className="button primary" disabled={question.trim().length < 3} aria-label="Send question"><ArrowUp size={18}/></button>}
          </form>{chatError && <p className="form-error" role="alert">{chatError}</p>}
        </section>
        <aside className="card semantic-card"><span className="metric-icon violet"><BrainCircuit size={20}/></span><h2>Semantic project search</h2><p>Use a local language model to match your question to relevant projects. The model downloads to your browser on first use.</p>
          <button className="button secondary" disabled={semantic === "loading"} onClick={() => semanticSearch(question.trim() || messages.filter(m => m.role === "user").at(-1)?.text || "Projects that need attention")}>
            {semantic === "loading" ? "Loading model…" : semantic === "ready" ? "Find matches" : "Enable local AI"}</button>
          {semantic === "error" && <p className="form-error" role="alert">The model could not load. Check your connection and retry.</p>}
          {semantic === "ready" && <div className="match-list"><strong>Closest matches</strong>{matches.map(m => <div key={m.id}><span>{data.projects.find(p => p.id === m.id)?.name}</span><small>{Math.round(m.score * 100)}% similarity</small></div>)}</div>}
        </aside>
      </div>}
  </>;
}
