"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Config } from "@/lib/types";

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [adults, setAdults] = useState("");
  const [children, setChildren] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function loadConfig() {
    const res = await fetch("/api/admin/config", { cache: "no-store" });
    if (res.status === 401) { setAuthed(false); return; }
    if (!res.ok) throw new Error();
    const data = (await res.json()) as Config;
    setAdults(data.adults.join("\n"));
    setChildren(data.children.join("\n"));
    setAuthed(true);
  }

  useEffect(() => {
    let active = true;
    (async () => {
      try { await loadConfig(); }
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
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setErr(data.error || "Senha inválida."); return;
    }
    setPassword(""); await loadConfig();
  }

  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg(""); setErr("");
    const parse = (v: string) => v.split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean);
    const res = await fetch("/api/admin/config", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ adults: parse(adults), children: parse(children) }),
    });
    const data = (await res.json().catch(() => ({}))) as Config & { error?: string };
    if (!res.ok) return setErr(data.error || "Falha ao salvar.");
    setAdults(data.adults.join("\n")); setChildren(data.children.join("\n"));
    setMsg("Listas salvas. Sorteio resetado e será gerado na próxima participação.");
  }

  async function drawNow() {
    setMsg(""); setErr("");
    const res = await fetch("/api/admin/draw", { method: "POST" });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return setErr(data.error || "Falha ao sortear.");
    setMsg("Sorteio gerado com sucesso.");
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" }); setAuthed(false);
  }

  if (loading) return <div className="flex min-h-screen items-center justify-center text-stone-500">Carregando...</div>;

  return (
    <div className="flex min-h-screen flex-col justify-between">
      <div className="h-2 w-full bg-gradient-to-r from-terracotta-500 via-amber-500 to-sage-600" />
      <main className="mx-auto w-full max-w-4xl flex-grow px-4 py-10">
        <div className="mb-8 text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-200/80 bg-amber-100/80 px-4 py-1.5 text-xs font-semibold text-amber-900">
            🔒 Área do Organizador
          </div>
          <h1 className="font-serif text-3xl font-bold text-stone-900 sm:text-4xl">Painel de Controle</h1>
          <p className="mt-2 text-sm text-stone-600">Gerencie as listas e o sorteio do amigo oculto.</p>
        </div>

        {!authed ? (
          <form onSubmit={login} className="card-shadow mx-auto max-w-md rounded-3xl border border-stone-200/80 bg-white p-6 sm:p-7">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-stone-600" htmlFor="pw">Senha do organizador</label>
            <input id="pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm outline-none focus:border-terracotta-500 focus:ring-2 focus:ring-terracotta-500/20" />
            {err && <p className="mt-3 text-sm font-medium text-red-600">{err}</p>}
            <button className="mt-4 w-full rounded-xl bg-stone-900 px-6 py-3 text-sm font-semibold text-white hover:bg-stone-800">Entrar no Painel</button>
          </form>
        ) : (
          <form onSubmit={save} className="card-shadow rounded-3xl border border-stone-200/80 bg-white p-6 sm:p-8">
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <label className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-700" htmlFor="adults">
                  <span className="text-base">☕</span> Adultos (um por linha)
                </label>
                <textarea id="adults" value={adults} onChange={(e) => setAdults(e.target.value)}
                  className="min-h-64 w-full rounded-xl border border-stone-300 p-4 text-sm outline-none focus:border-terracotta-500 focus:ring-2 focus:ring-terracotta-500/20" />
              </div>
              <div>
                <label className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-700" htmlFor="children">
                  <span className="text-base">🎈</span> Crianças (um por linha)
                </label>
                <textarea id="children" value={children} onChange={(e) => setChildren(e.target.value)}
                  className="min-h-64 w-full rounded-xl border border-stone-300 p-4 text-sm outline-none focus:border-sage-600 focus:ring-2 focus:ring-sage-600/20" />
              </div>
            </div>

            {msg && <p className="mt-4 rounded-xl border border-sage-600/30 bg-sage-50 px-4 py-3 text-sm text-sage-700">{msg}</p>}
            {err && <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</p>}

            <div className="mt-5 flex flex-wrap gap-3">
              <button type="submit" className="rounded-xl bg-terracotta-500 px-6 py-3 text-sm font-semibold text-white shadow-md hover:bg-terracotta-600">Salvar listas</button>
              <button type="button" onClick={drawNow} className="rounded-xl bg-sage-600 px-6 py-3 text-sm font-semibold text-white shadow-md hover:bg-sage-700">Gerar sorteio agora</button>
              <button type="button" onClick={logout} className="rounded-xl border border-stone-300 px-6 py-3 text-sm font-semibold text-stone-700 hover:bg-stone-50">Sair</button>
            </div>
            <p className="mt-4 text-xs text-stone-500">Salvar listas limpa seleções e sorteio anterior. Adultos e crianças são sorteados separadamente.</p>
          </form>
        )}
      </main>
      <footer className="mx-auto w-full max-w-4xl px-4 py-6 text-center text-xs text-stone-500">
        <Link href="/" className="hover:text-stone-800">← Voltar para a página principal</Link>
      </footer>
    </div>
  );
}
