"use client";

import confetti from "canvas-confetti";
import { useCallback, useEffect, useState } from "react";
import type { Group, PublicState } from "@/lib/types";

type Msg = { type: "ok" | "err"; text: string } | null;

function fireConfetti() {
  const end = Date.now() + 1400;
  const frame = () => {
    confetti({ particleCount: 4, angle: 60, spread: 70, origin: { x: 0, y: 0.75 }, colors: ["#c85a32", "#4a6b53", "#f59e0b"] });
    confetti({ particleCount: 4, angle: 120, spread: 70, origin: { x: 1, y: 0.75 }, colors: ["#c85a32", "#4a6b53", "#f59e0b"] });
    if (Date.now() < end) requestAnimationFrame(frame);
  };
  frame();
}

function IconCheck() {
  return <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M20 6 9 17l-5-5" /></svg>;
}
function IconChevron() {
  return <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="m9 18 6-6-6-6" /></svg>;
}
function IconX() {
  return <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12" /></svg>;
}
function IconMail() {
  return <svg className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></svg>;
}

export default function Home() {
  const [state, setState] = useState<PublicState | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<{ group: Group; name: string } | null>(null);
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [success, setSuccess] = useState<{ name: string; email: string; sent: boolean; devReceiver?: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (!res.ok) throw new Error();
      setState((await res.json()) as PublicState);
    } catch {
      setMsg({ type: "err", text: "Não foi possível carregar a lista. Tente novamente." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void (async () => { await load(); })(); }, [load]);

  const all = state ? [...state.adults, ...state.children] : [];
  const total = all.length;
  const confirmed = all.filter((p) => p.claimed).length;
  const pct = total ? Math.round((confirmed / total) * 100) : 0;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setMsg(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setMsg({ type: "err", text: "Informe um email válido." });
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/claim", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ group: selected.group, name: selected.name, email }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; sent?: boolean; devReceiver?: string };
      if (!res.ok) throw new Error(data.error || "Falha ao enviar.");
      setSuccess({ name: selected.name, email, sent: Boolean(data.sent), devReceiver: data.devReceiver });
      setSelected(null);
      setEmail("");
      fireConfetti();
      await load();
    } catch (err) {
      setMsg({ type: "err", text: err instanceof Error ? err.message : "Erro ao enviar." });
    } finally {
      setSubmitting(false);
    }
  }

  function renderGroup(group: Group, title: string, emoji: string, list: PublicState["adults"]) {
    const groupConfirmed = list.filter((p) => p.claimed).length;
    const isAdults = group === "adults";
    return (
      <section className="card-shadow flex flex-col rounded-3xl border border-stone-200/80 bg-white p-6 transition-transform duration-200 hover:-translate-y-0.5">
        <div className="mb-4 flex items-center justify-between border-b border-cream-200 pb-4">
          <div className="flex items-center gap-3">
            <div className={`flex h-11 w-11 items-center justify-center rounded-2xl text-xl ${isAdults ? "bg-terracotta-500/10" : "bg-sage-600/10"}`}>{emoji}</div>
            <div>
              <h2 className="font-serif text-xl font-bold text-stone-900">{title}</h2>
              <p className="text-xs text-stone-500">Toque no seu nome para participar</p>
            </div>
          </div>
          <span className="rounded-full bg-cream-100 px-2.5 py-1 text-xs font-bold text-stone-600">{groupConfirmed}/{list.length}</span>
        </div>
        <div className="flex-grow space-y-2.5">
          {list.length === 0 && <p className="py-8 text-center text-sm text-stone-400">Nenhum participante cadastrado.</p>}
          {list.map((p) => p.claimed ? (
            <div key={p.name} className="flex w-full items-center justify-between rounded-2xl border border-stone-200/80 bg-stone-100 p-3.5 text-stone-400 select-none">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-200 text-sm font-bold">{p.name.charAt(0).toUpperCase()}</div>
                <div><span className="block text-sm font-semibold line-through decoration-stone-300">{p.name}</span><span className="text-[11px]">Segredo já enviado</span></div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-stone-200/80 px-2.5 py-1 text-xs font-semibold"><IconCheck /> Confirmado</span>
            </div>
          ) : (
            <button key={p.name} type="button" onClick={() => { setSelected({ group, name: p.name }); setEmail(""); setMsg(null); }}
              className={`group flex w-full items-center justify-between rounded-2xl border border-stone-200 bg-cream-50/70 p-3.5 text-stone-800 transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99] ${isAdults ? "hover:border-terracotta-500 hover:bg-terracotta-500/5" : "hover:border-sage-600 hover:bg-sage-600/5"}`}>
              <div className="flex items-center gap-3">
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold transition-transform group-hover:scale-105 ${isAdults ? "bg-terracotta-500/15 text-terracotta-700" : "bg-sage-600/15 text-sage-700"}`}>{p.name.charAt(0).toUpperCase()}</div>
                <div className="text-left"><span className="block text-sm font-bold">{p.name}</span><span className="text-[11px] text-stone-500">Receber por email</span></div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 transition-colors group-hover:border-stone-900 group-hover:bg-stone-900 group-hover:text-white">Participar <IconChevron /></span>
            </button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <div className="flex min-h-screen flex-col justify-between overflow-x-hidden">
      <div className="h-2 w-full bg-gradient-to-r from-terracotta-500 via-amber-500 to-sage-600" />
      <header className="mx-auto w-full max-w-5xl px-4 pt-8 pb-4 text-center sm:pt-12">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-200/80 bg-amber-100/80 px-4 py-1.5 text-xs font-semibold text-amber-900 shadow-sm sm:text-sm">
          <span>🎄</span><span>Edição Especial da Família - Casa da Vovó</span>
        </div>
        <h1 className="mb-3 font-serif text-4xl font-bold leading-tight tracking-tight text-stone-900 sm:text-6xl">
          Amigo Oculto da <span className="text-terracotta-600 underline decoration-amber-300 decoration-4 underline-offset-4">Casa da Vovó</span>
        </h1>
        <p className="mx-auto max-w-2xl text-sm leading-relaxed text-stone-600 sm:text-lg">
          Cada um escolhe seu nome, coloca o email e recebe o segredo na hora. Simples, rápido e sem estragar a surpresa.
        </p>
        <div className="mx-auto mt-8 grid max-w-3xl gap-3 sm:grid-cols-3">
          {[{ n: "1", t: "Escolha seu nome", d: "Ache seu nome na lista" }, { n: "2", t: "Coloque seu email", d: "Só você vai receber" }, { n: "3", t: "Receba o segredo", d: "Guarde até a troca" }].map((s) => (
            <div key={s.n} className="card-shadow rounded-2xl border border-stone-200/70 bg-white/90 p-4 text-left">
              <div className="mb-2 flex h-7 w-7 items-center justify-center rounded-full bg-terracotta-500 text-xs font-bold text-white">{s.n}</div>
              <p className="text-sm font-bold text-stone-800">{s.t}</p><p className="text-xs text-stone-500">{s.d}</p>
            </div>
          ))}
        </div>
        <div className="card-shadow mx-auto mt-6 max-w-md rounded-2xl border border-stone-200/80 bg-white p-4">
          <div className="mb-2 flex items-center justify-between text-xs font-semibold text-stone-600">
            <span>🎁 Família confirmada</span><span className="font-bold text-terracotta-600">{confirmed} de {total} ({pct}%)</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-cream-200">
            <div className="h-3 rounded-full bg-gradient-to-r from-terracotta-500 via-amber-500 to-sage-600 transition-all duration-700" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-grow px-4 py-6">
        {msg && <div className={`mb-6 rounded-2xl border px-4 py-3 text-sm ${msg.type === "ok" ? "border-sage-600/30 bg-sage-50 text-sage-700" : "border-red-200 bg-red-50 text-red-700"}`}>{msg.text}</div>}
        {loading ? <p className="py-16 text-center text-stone-500">Carregando lista...</p>
          : !state || total === 0 ? <div className="card-shadow rounded-3xl border border-stone-200/80 bg-white p-10 text-center text-stone-500">O organizador ainda não cadastrou os participantes.</div>
          : <div className="grid grid-cols-1 gap-6 md:grid-cols-2 sm:gap-8">{renderGroup("adults", "Turma dos Adultos", "☕", state.adults)}{renderGroup("children", "Turma das Crianças", "🎈", state.children)}</div>}
        <div className="mt-8 flex flex-col items-center gap-4 rounded-2xl border border-cream-200 bg-cream-100/80 p-5 text-center sm:flex-row sm:text-left">
          <div className="shrink-0 text-4xl">👵❤️</div>
          <div className="text-sm text-stone-600"><p className="font-bold text-stone-800">Recadinho da Vovó:</p><p>Depois que você cadastrar seu email, seu nome fica cinza para ninguém clicar no seu lugar. O segredo chega no seu email — não conta pra ninguém!</p></div>
        </div>
      </main>

      <footer className="mx-auto mt-6 flex w-full max-w-5xl flex-col items-center justify-between gap-4 border-t border-stone-200/60 px-4 py-6 text-xs text-stone-500 sm:flex-row">
        <p>Feito com carinho para o encontro da família ❤️</p>
        <a href="/admin" className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 transition-colors hover:bg-stone-200/60 hover:text-stone-800">
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
          Área do Organizador
        </a>
      </footer>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4 backdrop-blur-sm">
          <div className="card-shadow w-full max-w-md rounded-3xl border border-stone-100 bg-white p-6 sm:p-7">
            <div className="mb-4 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className={`flex h-12 w-12 items-center justify-center rounded-2xl font-serif text-xl font-bold text-white shadow-md ${selected.group === "adults" ? "bg-terracotta-500" : "bg-sage-600"}`}>{selected.name.charAt(0).toUpperCase()}</div>
                <div>
                  <span className="rounded-md bg-cream-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-stone-600">{selected.group === "adults" ? "Turma dos Adultos" : "Turma das Crianças"}</span>
                  <h3 className="font-serif text-2xl font-bold text-stone-900">{selected.name}</h3>
                </div>
              </div>
              <button onClick={() => setSelected(null)} className="rounded-full p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-700"><IconX /></button>
            </div>
            <p className="mb-5 text-sm leading-relaxed text-stone-600">Oi, <strong className="text-stone-800">{selected.name}</strong>! Digite o email onde você quer receber quem tirou no amigo oculto.</p>
            <form onSubmit={submit} className="space-y-4">
              <div>
                <label htmlFor="email" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-stone-600">Seu Melhor Email</label>
                <div className="relative"><IconMail /><input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="exemplo@email.com" className="w-full rounded-xl border border-stone-300 py-3 pr-4 pl-11 text-sm text-stone-800 outline-none transition-all focus:border-terracotta-500 focus:ring-2 focus:ring-terracotta-500/20" /></div>
              </div>
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50 p-3 text-xs text-amber-900"><span className="mt-0.5 shrink-0">⚠️</span><span>Confira bem o email! Depois de confirmar, seu nome fica cinza na lista.</span></div>
              {msg?.type === "err" && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{msg.text}</p>}
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setSelected(null)} className="flex-1 rounded-xl border border-stone-300 px-4 py-3 text-sm font-semibold text-stone-700 hover:bg-stone-50">Cancelar</button>
                <button type="submit" disabled={submitting} className="flex-1 rounded-xl bg-terracotta-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-terracotta-500/30 hover:bg-terracotta-600 disabled:opacity-60">{submitting ? "Enviando..." : "Confirmar e Receber 🎁"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {success && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/55 p-4 backdrop-blur-sm">
          <div className="card-shadow w-full max-w-md rounded-3xl border border-stone-100 bg-white p-7 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-sage-100 text-3xl">🎉</div>
            <h3 className="font-serif text-3xl font-bold text-stone-900">Tudo certo, {success.name}!</h3>
            <p className="mt-3 text-sm leading-relaxed text-stone-600">
              {success.sent
                ? <>Enviamos seu amigo oculto para <strong className="text-stone-800">{success.email}</strong>. Confira a caixa de entrada e o spam.</>
                : <><span className="font-semibold text-amber-700">Modo teste (sem Brevo):</span> você tirou <strong className="text-terracotta-600">{success.devReceiver}</strong>.</>}
            </p>
            <div className="mt-5 rounded-2xl bg-cream-100 p-4 text-sm text-stone-700">🤫 Guarde segredo até a hora da troca na casa da vovó!</div>
            <button onClick={() => setSuccess(null)} className="mt-6 w-full rounded-xl bg-stone-900 px-6 py-3 text-sm font-semibold text-white hover:bg-stone-800">Fechar</button>
          </div>
        </div>
      )}
    </div>
  );
}
