"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Config, PublicState } from "@/lib/types";

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [adults, setAdults] = useState("");
  const [children, setChildren] = useState("");
  const [state, setState] = useState<PublicState | null>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [unlockAdults, setUnlockAdults] = useState(false);
  const [unlockChildren, setUnlockChildren] = useState(false);

  async function loadAll() {
    const res = await fetch("/api/admin/config", { cache: "no-store" });
    if (res.status === 401) { setAuthed(false); return; }
    if (!res.ok) throw new Error();
    const data = (await res.json()) as Config;
    setAdults(data.adults.join("\n"));
    setChildren(data.children.join("\n"));
    setAuthed(true);
    const st = await fetch("/api/state", { cache: "no-store" });
    if (st.ok) setState((await st.json()) as PublicState);
  }

  useEffect(() => {
    let active = true;
    (async () => {
      try { await loadAll(); }
      catch { if (active) setErr("Falha ao carregar."); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    const res = await fetch("/api/admin/login", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) { const d = (await res.json().catch(() => ({}))) as { error?: string }; setErr(d.error || "Senha inválida."); return; }
    setPassword(""); await loadAll();
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const parse = (v: string) => v.split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean);
    const nextAdults = parse(adults);
    const nextChildren = parse(children);
    const adultsChanged = JSON.stringify(nextAdults) !== JSON.stringify(state?.adults.map((p) => p.name) ?? []);
    const childrenChanged = JSON.stringify(nextChildren) !== JSON.stringify(state?.children.map((p) => p.name) ?? []);
    const affected: string[] = [];
    if (adultsChanged) affected.push("adultos");
    if (childrenChanged) affected.push("crianças");
    const confirmMsg = affected.length
      ? `Salvar vai resetar APENAS o sorteio de ${affected.join(" e ")}. O outro grupo não será mexido. Continuar?`
      : "Nenhuma mudança detectada. Salvar mesmo assim?";
    if (!confirm(confirmMsg)) return;
    setMsg(""); setErr("");
    const res = await fetch("/api/admin/config", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ adults: nextAdults, children: nextChildren }),
    });
    const data = (await res.json().catch(() => ({}))) as Config & { error?: string };
    if (!res.ok) return setErr(data.error || "Falha ao salvar.");
    setAdults(data.adults.join("\n")); setChildren(data.children.join("\n"));
    setMsg(affected.length ? `Listas salvas. Sorteio resetado apenas para: ${affected.join(" e ")}.` : "Listas salvas.");
    await loadAll();
  }

  async function drawNow(group?: "adults" | "children") {
    setMsg(""); setErr("");
    const res = await fetch("/api/admin/draw", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(group ? { group } : {}) });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return setErr(data.error || "Falha ao sortear.");
    setMsg(group ? `Sorteio de ${group === "adults" ? "adultos" : "crianças"} gerado.` : "Sorteio gerado com sucesso.");
    await loadAll();
  }

  async function logout() { await fetch("/api/admin/logout", { method: "POST" }); setAuthed(false); }

  async function copyReminder(group: "adults" | "children") {
    if (!state) return;
    const list = group === "adults" ? state.adults : state.children;
    const pending = list.filter((p) => !p.claimed).map((p) => p.name);
    const text = pending.length
      ? `Oi! Falta confirmar o Amigo Oculto da Casa da Vovó: ${pending.join(", ")}. É só entrar no site, clicar no seu nome e colocar o email.`
      : "Todo mundo desse grupo já confirmou! 🎉";
    await navigator.clipboard.writeText(text);
    setMsg(pending.length ? "Lembrete copiado!" : "Grupo completo - mensagem copiada.");
  }

  if (loading) return <div className="flex min-h-screen items-center justify-center text-stone-500">Carregando...</div>;

  const stats = (list: PublicState["adults"] | undefined) => {
    const total = list?.length ?? 0;
    const done = list?.filter((p) => p.claimed).length ?? 0;
    return { total, done, pending: total - done, pct: total ? Math.round((done / total) * 100) : 0 };
  };
  const a = stats(state?.adults); const c = stats(state?.children);

  return (
    <div className="flex min-h-screen flex-col justify-between">
      <div className="h-2 w-full bg-gradient-to-r from-terracotta-500 via-amber-500 to-sage-600" />
      <main className="mx-auto w-full max-w-5xl flex-grow px-4 py-10">
        <div className="mb-8 text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-200/80 bg-amber-100/80 px-4 py-1.5 text-xs font-semibold text-amber-900">🔒 Área do Organizador</div>
          <h1 className="font-serif text-3xl font-bold text-stone-900 sm:text-4xl">Painel de Controle</h1>
          <p className="mt-2 text-sm text-stone-600">Gerencie as listas, acompanhe confirmações e o sorteio.</p>
        </div>

        {!authed ? (
          <form onSubmit={login} className="card-shadow mx-auto max-w-md rounded-3xl border border-stone-200/80 bg-white p-6 sm:p-7">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-stone-600" htmlFor="pw">Senha do organizador</label>
            <input id="pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm outline-none focus:border-terracotta-500 focus:ring-2 focus:ring-terracotta-500/20" />
            {err && <p className="mt-3 text-sm font-medium text-red-600">{err}</p>}
            <button className="mt-4 w-full rounded-xl bg-stone-900 px-6 py-3 text-sm font-semibold text-white hover:bg-stone-800">Entrar no Painel</button>
          </form>
        ) : (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="card-shadow rounded-2xl border border-stone-200/80 bg-white p-5"><p className="text-xs font-bold uppercase tracking-wider text-stone-500">Adultos</p><p className="mt-1 font-serif text-3xl font-bold text-terracotta-600">{a.done}/{a.total}</p><p className="text-xs text-stone-500">{a.pending} pendente(s)</p></div>
              <div className="card-shadow rounded-2xl border border-stone-200/80 bg-white p-5"><p className="text-xs font-bold uppercase tracking-wider text-stone-500">Crianças</p><p className="mt-1 font-serif text-3xl font-bold text-sage-600">{c.done}/{c.total}</p><p className="text-xs text-stone-500">{c.pending} pendente(s)</p></div>
              <div className="card-shadow rounded-2xl border border-stone-200/80 bg-white p-5"><p className="text-xs font-bold uppercase tracking-wider text-stone-500">Sorteio</p><p className={`mt-1 font-serif text-2xl font-bold ${state?.drawn ? "text-sage-600" : "text-amber-600"}`}>{state?.drawn ? "Completo" : "Parcial"}</p><p className="text-xs text-stone-500">Adultos: {state?.drawnAdults ? "ok" : "pendente"} · Crianças: {state?.drawnChildren ? "ok" : "pendente"}</p></div>
            </div>

            <div className="card-shadow rounded-3xl border border-stone-200/80 bg-white p-6 sm:p-8">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif text-xl font-bold text-stone-900">Status dos participantes</h2>
                <div className="flex gap-2">
                  <button type="button" onClick={() => copyReminder("adults")} className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold hover:bg-stone-50">Copiar lembrete adultos</button>
                  <button type="button" onClick={() => copyReminder("children")} className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold hover:bg-stone-50">Copiar lembrete crianças</button>
                </div>
              </div>
              <div className="grid gap-6 md:grid-cols-2">
                {[{ title: "☕ Adultos", list: state?.adults ?? [], color: "bg-terracotta-500" }, { title: "🎈 Crianças", list: state?.children ?? [], color: "bg-sage-600" }].map((g) => (
                  <div key={g.title}>
                    <p className="mb-2 text-sm font-bold text-stone-700">{g.title}</p>
                    <div className="space-y-1.5">{g.list.map((p) => (
                      <div key={p.name} className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${p.claimed ? "bg-sage-50 text-sage-700" : "bg-amber-50 text-amber-800"}`}>
                        <span>{p.name}</span><span className="text-xs font-semibold">{p.claimed ? "✓ confirmado" : "pendente"}</span>
                      </div>
                    ))}{g.list.length === 0 && <p className="text-sm text-stone-400">Sem participantes.</p>}</div>
                  </div>
                ))}
              </div>
            </div>

            <form onSubmit={save} className="card-shadow rounded-3xl border border-stone-200/80 bg-white p-6 sm:p-8">
              <h2 className="mb-4 font-serif text-xl font-bold text-stone-900">Editar listas</h2>
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-700" htmlFor="adults"><span>☕</span> Adultos (um por linha)</label>
                    {state?.drawnAdults && !unlockAdults && <button type="button" onClick={() => setUnlockAdults(confirm("Desbloquear adultos? Editar esse grupo vai resetar só o sorteio/confirmações de adultos."))} className="text-[11px] font-semibold text-amber-700 hover:underline">Desbloquear</button>}
                    {unlockAdults && <span className="text-[11px] font-semibold text-amber-700">desbloqueado</span>}
                  </div>
                  <textarea id="adults" value={adults} onChange={(e) => setAdults(e.target.value)} disabled={Boolean(state?.drawnAdults) && !unlockAdults} className="min-h-56 w-full rounded-xl border border-stone-300 p-4 text-sm outline-none focus:border-terracotta-500 focus:ring-2 focus:ring-terracotta-500/20 disabled:bg-stone-100 disabled:text-stone-500" />
                  {state?.drawnAdults && !unlockAdults && <p className="mt-1 text-[11px] text-stone-500">Adultos travados para proteger o sorteio já confirmado.</p>}
                </div>
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-700" htmlFor="children"><span>🎈</span> Crianças (um por linha)</label>
                    {state?.drawnChildren && !unlockChildren && <button type="button" onClick={() => setUnlockChildren(confirm("Desbloquear crianças? Editar esse grupo vai resetar só o sorteio/confirmações de crianças."))} className="text-[11px] font-semibold text-amber-700 hover:underline">Desbloquear</button>}
                    {unlockChildren && <span className="text-[11px] font-semibold text-amber-700">desbloqueado</span>}
                  </div>
                  <textarea id="children" value={children} onChange={(e) => setChildren(e.target.value)} disabled={Boolean(state?.drawnChildren) && !unlockChildren} className="min-h-56 w-full rounded-xl border border-stone-300 p-4 text-sm outline-none focus:border-sage-600 focus:ring-2 focus:ring-sage-600/20 disabled:bg-stone-100 disabled:text-stone-500" />
                  {state?.drawnChildren && !unlockChildren && <p className="mt-1 text-[11px] text-stone-500">Crianças travadas para proteger o sorteio já confirmado.</p>}
                </div>
              </div>
              {msg && <p className="mt-4 rounded-xl border border-sage-600/30 bg-sage-50 px-4 py-3 text-sm text-sage-700">{msg}</p>}
              {err && <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</p>}
              <div className="mt-5 flex flex-wrap gap-3">
                <button type="submit" className="rounded-xl bg-terracotta-500 px-6 py-3 text-sm font-semibold text-white shadow-md hover:bg-terracotta-600">Salvar listas</button>
                <button type="button" onClick={() => drawNow("adults")} className="rounded-xl bg-sage-600 px-6 py-3 text-sm font-semibold text-white shadow-md hover:bg-sage-700">Sortear adultos</button>
                <button type="button" onClick={() => drawNow("children")} className="rounded-xl bg-amber-600 px-6 py-3 text-sm font-semibold text-white shadow-md hover:bg-amber-700">Sortear crianças</button>
                <button type="button" onClick={logout} className="rounded-xl border border-stone-300 px-6 py-3 text-sm font-semibold text-stone-700 hover:bg-stone-50">Sair</button>
              </div>
              <p className="mt-4 text-xs text-stone-500">Listas independentes: editar/salvar um grupo afeta só ele. Grupos já sorteados ficam travados por padrão; desbloqueie só se realmente precisar alterar esse grupo (isso reseta só o sorteio/confirmações desse grupo).</p>
            </form>
          </div>
        )}
      </main>
      <footer className="mx-auto w-full max-w-5xl px-4 py-6 text-center text-xs text-stone-500"><Link href="/" className="hover:text-stone-800">← Voltar para a página principal</Link></footer>
    </div>
  );
}
