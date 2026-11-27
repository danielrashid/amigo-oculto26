"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Group, PublicState } from "@/lib/types";

type Msg = { type: "ok" | "err"; text: string } | null;
interface PrankMessage { badge: string; title: string; sub: string; }

const PRANK_MESSAGES: PrankMessage[] = [
  { badge: "🚨 PASSOU PERTO!", title: "Você quase ganhou um iPhone 18 Pro Max!", sub: "Faltou só 1 pixel! Mas seu amigo secreto real já está no seu e-mail! 📩" },
  { badge: "💸 QUASE MILIONÁRIO", title: "Você quase ganhou um PIX de R$ 10.000!", sub: "O sistema travou no prêmio e sobrou o amigo oculto. Corre no seu e-mail! 😂" },
  { badge: "✈️ QUASE FÉRIAS", title: "Você quase ganhou 1 semana em Noronha!", sub: "A vovó não patrocinou, mas enviamos seu amigo secreto por e-mail. Confere lá! 🌴" },
  { badge: "🚗 CHEIRO DE CARRO NOVO", title: "Você quase ganhou um carro 0km!", sub: "Passou raspando! Seu amigo secreto verdadeiro já chegou no seu e-mail! 🎁" },
  { badge: "🥩 CHURRASCO GARANTIDO", title: "Você quase ganhou 1 ano de picanha grátis!", sub: "Hoje não deu, mas o nome do seu amigo secreto já foi pro seu e-mail! 🔥" },
  { badge: "👑 PRÊMIO MÁXIMO", title: "Você quase ganhou o Chalé da Vovó!", sub: "Calma que ela tá usando ainda! Olha seu e-mail pra descobrir quem você tirou. ❤️" },
];

function PrankScratchCard({ prank, userEmail }: { prank: PrankMessage; userEmail: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [revealed, setRevealed] = useState(false);
  const drawing = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    const grad = ctx.createLinearGradient(0, 0, rect.width, rect.height);
    grad.addColorStop(0, "#F59E0B"); grad.addColorStop(0.5, "#FDE68A"); grad.addColorStop(1, "#D97706");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, rect.width, rect.height);
    ctx.fillStyle = "rgba(255,255,255,0.2)";
    for (let i = 0; i < rect.width; i += 14) ctx.fillRect(i, 0, 2, rect.height);
    ctx.fillStyle = "#78350F"; ctx.font = "800 15px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("✨ RASPE COM O DEDO ✨", rect.width / 2, rect.height / 2 - 8);
    ctx.font = "600 11px system-ui, sans-serif"; ctx.fillStyle = "#92400E";
    ctx.fillText("Descubra o que você ganhou", rect.width / 2, rect.height / 2 + 12);
  }, [prank]);

  const scratch = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath(); ctx.arc(clientX - rect.left, clientY - rect.top, 26, 0, Math.PI * 2); ctx.fill();
    if (navigator.vibrate) navigator.vibrate(8);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let clear = 0;
    for (let i = 3; i < img.length; i += 16) if (img[i] < 128) clear++;
    if (clear / (img.length / 16) > 0.45) {
      setRevealed(true);
      if (navigator.vibrate) navigator.vibrate([40, 30, 90]);
    }
  };

  return (
    <div className="relative w-full min-h-[175px] rounded-2xl overflow-hidden select-none shadow-inner border-2 border-amber-300/80 bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50 flex flex-col items-center justify-center p-4 text-center">
      <div className="flex flex-col items-center justify-center">
        <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-900 text-[10px] font-black tracking-wider uppercase mb-1.5">{prank.badge}</span>
        <p className="text-lg font-black text-stone-900 leading-tight">{prank.title}</p>
        <p className="text-xs text-stone-600 mt-1.5 leading-snug max-w-[280px]">{prank.sub}</p>
        <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full">✉️ Enviado para: {userEmail}</span>
      </div>
      <canvas ref={canvasRef} style={{ touchAction: "none" }}
        onPointerDown={(e) => { drawing.current = true; scratch(e.clientX, e.clientY); }}
        onPointerMove={(e) => { if (drawing.current) scratch(e.clientX, e.clientY); }}
        onPointerUp={() => { drawing.current = false; }} onPointerLeave={() => { drawing.current = false; }}
        className={`absolute inset-0 w-full h-full cursor-pointer transition-opacity duration-500 ${revealed ? "opacity-0 pointer-events-none" : "opacity-100"}`} />
    </div>
  );
}

export default function Home() {
  const [state, setState] = useState<PublicState | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Group>("adults");
  const [selected, setSelected] = useState<{ group: Group; name: string } | null>(null);
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [activePrank, setActivePrank] = useState<PrankMessage | null>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [suggestions, setSuggestions] = useState<Record<string, string>>({});
  const [savingSuggestion, setSavingSuggestion] = useState<string | null>(null);
  const [viewSuggestion, setViewSuggestion] = useState<{ name: string; suggestion: string } | null>(null);

  useEffect(() => {
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.gamma != null && e.beta != null) setTilt({ x: Math.max(-14, Math.min(14, e.gamma / 2.5)), y: Math.max(-14, Math.min(14, (e.beta - 45) / 2.5)) });
    };
    window.addEventListener("deviceorientation", onOrient);
    return () => window.removeEventListener("deviceorientation", onOrient);
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (!res.ok) throw new Error();
      setState((await res.json()) as PublicState);
    } catch { setMsg({ type: "err", text: "Não foi possível carregar a lista. Tente novamente." }); }
    finally { setLoading(false); }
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
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setMsg({ type: "err", text: "Informe um email válido." }); return; }
    setSubmitting(true);
    try {
      const res = await fetch("/api/claim", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ group: selected.group, name: selected.name, email }) });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Falha ao enviar.");
      setActivePrank(PRANK_MESSAGES[Math.floor(Math.random() * PRANK_MESSAGES.length)]);
      if (navigator.vibrate) navigator.vibrate([30, 40, 60]);
      await load();
    } catch (err) { setMsg({ type: "err", text: err instanceof Error ? err.message : "Erro ao enviar." }); }
    finally { setSubmitting(false); }
  }

  async function saveSuggestion(group: Group, name: string) {
    const suggestion = (suggestions[name] || "").trim();
    if (!suggestion) { setMsg({ type: "err", text: "Escreva uma sugestão de presente." }); return; }
    setSavingSuggestion(name);
    setMsg(null);
    try {
      const res = await fetch("/api/suggestion", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ group, name, suggestion }) });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Falha ao salvar sugestão.");
      setSuggestions((prev) => ({ ...prev, [name]: "" }));
      await load();
    } catch (err) { setMsg({ type: "err", text: err instanceof Error ? err.message : "Erro ao salvar." }); }
    finally { setSavingSuggestion(null); }
  }

  function closeSheet() { setSelected(null); setActivePrank(null); setEmail(""); setMsg(null); }

  const groups: { key: Group; title: string; emoji: string; list: PublicState["adults"] }[] = state ? [
    { key: "adults", title: "Turma dos Adultos", emoji: "☕", list: state.adults },
    { key: "children", title: "Turma das Crianças", emoji: "🎈", list: state.children },
  ] : [];
  const visibleGroups = groups.filter((g) => filter === g.key);

  return (
    <main className="min-h-dvh bg-[#FAF6F0] text-stone-900 relative overflow-x-hidden pb-16 selection:bg-orange-200">
      <div aria-hidden style={{ transform: `translate3d(${tilt.x * 1.5}px, ${tilt.y * 1.5}px, 0)` }} className="pointer-events-none fixed -top-24 -left-20 w-72 h-72 rounded-full bg-orange-300/35 blur-3xl transition-transform duration-300 ease-out" />
      <div aria-hidden style={{ transform: `translate3d(${-tilt.x * 1.5}px, ${-tilt.y * 1.5}px, 0)` }} className="pointer-events-none fixed top-1/2 -right-24 w-80 h-80 rounded-full bg-amber-300/30 blur-3xl transition-transform duration-300 ease-out" />

      <div className="relative z-10 max-w-md mx-auto px-4 pt-8">
        <header className="text-center mb-6">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/10 text-orange-700 text-xs font-bold tracking-wide mb-3">🎄 Natal 2026 • Casa da Vovó</span>
          <h1 className="text-3xl font-black tracking-tight leading-tight text-stone-900">
            Amigo Oculto de <span className="bg-gradient-to-r from-orange-600 via-amber-500 to-rose-600 bg-clip-text text-transparent">Natal</span>
          </h1>
          <p className="text-sm text-stone-600 mt-2">Escolha seu nome, confirme seu e-mail e raspe seu bilhete premiado.</p>
        </header>

        <section className="bg-white/85 backdrop-blur-md border border-white rounded-2xl p-4 shadow-sm mb-5">
          <div className="flex justify-between items-center text-xs font-bold mb-2">
            <span className="text-stone-700">🎁 Família confirmada</span>
            <span className="text-orange-600">{confirmed} de {total} ({pct}%)</span>
          </div>
          <div className="w-full h-2.5 bg-stone-200/80 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-orange-500 via-amber-500 to-emerald-500 rounded-full transition-all duration-700 ease-out" style={{ width: `${pct}%` }} />
          </div>
        </section>

        <div className="grid grid-cols-2 gap-1.5 bg-stone-200/60 p-1 rounded-xl mb-4 text-xs font-bold">
          {([{ id: "adults", label: "☕ Adultos" }, { id: "children", label: "🎈 Crianças" }] as const).map((tab) => (
            <button key={tab.id} type="button" onClick={() => setFilter(tab.id)} className={`py-2 rounded-lg transition-all ${filter === tab.id ? "bg-white text-stone-900 shadow-sm" : "text-stone-600 hover:text-stone-900"}`}>{tab.label}</button>
          ))}
        </div>

        {msg && <div className={`mb-4 rounded-2xl border px-4 py-3 text-sm ${msg.type === "ok" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-700"}`}>{msg.text}</div>}
        {loading ? <p className="py-16 text-center text-stone-500">Carregando lista...</p>
          : !state || total === 0 ? <div className="rounded-3xl border border-stone-200/80 bg-white p-10 text-center text-stone-500 shadow-sm">O organizador ainda não cadastrou os participantes.</div>
          : visibleGroups.map((g) => (
            <section key={g.key} className="mb-5">
              <div className="flex items-center justify-between mb-2 px-1"><h2 className="text-sm font-black text-stone-700">{g.emoji} {g.title}</h2><span className="text-xs font-bold text-stone-500">{g.list.filter(p=>p.claimed).length}/{g.list.length}</span></div>
              <ul className="space-y-2.5">
                {g.list.map((p) => {
                  const hasSuggestion = Boolean(p.suggestion?.trim());
                  return (
                    <li key={p.name}>
                      {p.claimed && hasSuggestion ? (
                        <button type="button" onClick={() => setViewSuggestion({ name: p.name, suggestion: p.suggestion || "" })}
                          className="w-full flex items-center justify-between p-3.5 rounded-2xl border text-left transition-all active:scale-[0.98] bg-emerald-50/85 border-emerald-200/80">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-xl flex items-center justify-center font-extrabold text-base shrink-0 bg-emerald-500 text-white">✓</div>
                            <div>
                              <p className="font-bold text-stone-900 text-[15px] flex items-center gap-2">{p.name} <span title="Sugestão de presente">🎁</span></p>
                              <p className="text-xs text-emerald-700 font-medium">Clique para ver a sugestão</p>
                            </div>
                          </div>
                          <span className="px-3 py-1.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold shrink-0">🎁 Ver</span>
                        </button>
                      ) : p.claimed ? (
                        <div className="w-full p-3.5 rounded-2xl border bg-emerald-50/85 border-emerald-200/80">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-xl flex items-center justify-center font-extrabold text-base shrink-0 bg-emerald-500 text-white">✓</div>
                            <div>
                              <p className="font-bold text-stone-900 text-[15px]">{p.name}</p>
                              <p className="text-xs text-stone-500">Email confirmado - adicione sugestão de presente</p>
                            </div>
                          </div>
                          <div className="mt-3 flex gap-2">
                            <input value={suggestions[p.name] || ""} onChange={(e) => setSuggestions((prev) => ({ ...prev, [p.name]: e.target.value }))} maxLength={200} placeholder="Sugestão de presente para quem te tirou..." className="flex-1 px-3 py-2 rounded-xl bg-white border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
                            <button type="button" disabled={savingSuggestion === p.name} onClick={() => saveSuggestion(g.key, p.name)} className="px-3 py-2 rounded-xl bg-stone-900 text-white text-xs font-bold disabled:opacity-60">{savingSuggestion === p.name ? "..." : "Salvar"}</button>
                          </div>
                        </div>
                      ) : (
                        <button type="button" onClick={() => { if (navigator.vibrate) navigator.vibrate(12); setSelected({ group: g.key, name: p.name }); setEmail(""); setMsg(null); setActivePrank(null); }}
                          className="w-full flex items-center justify-between p-3.5 rounded-2xl border text-left transition-all active:scale-[0.98] bg-white/95 backdrop-blur-sm border-white shadow-sm hover:border-orange-200">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-xl flex items-center justify-center font-extrabold text-base shrink-0 bg-gradient-to-br from-orange-100 to-amber-100 text-orange-700">{p.name.charAt(0).toUpperCase()}</div>
                            <div><p className="font-bold text-stone-900 text-[15px]">{p.name}</p><p className="text-xs text-stone-500">Toque para confirmar o e-mail</p></div>
                          </div>
                          <span className="px-3.5 py-1.5 rounded-full bg-stone-900 text-white text-xs font-bold shrink-0">Entrar →</span>
                        </button>
                      )}
                    </li>
                  );
                })}
                {g.list.length === 0 && <li className="text-sm text-stone-400 px-1">Nenhum participante.</li>}
              </ul>
            </section>
          ))}

        <footer className="mt-8 text-center text-xs text-stone-500">
          <p>Feito com carinho para o Natal da família ❤️</p>
          <a href="/admin" className="inline-block mt-2 px-3 py-1.5 rounded-xl hover:bg-stone-200/60 hover:text-stone-800">Área do Organizador</a>
        </footer>
      </div>

      {viewSuggestion && (
        <div className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setViewSuggestion(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl text-center">
            <div className="text-4xl mb-3">🎁</div>
            <h3 className="text-xl font-black text-stone-900">Sugestão de {viewSuggestion.name}</h3>
            <p className="mt-3 text-stone-700 bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm">{viewSuggestion.suggestion}</p>
            <button type="button" onClick={() => setViewSuggestion(null)} className="mt-5 w-full py-3 rounded-xl bg-stone-900 text-white font-bold">Fechar</button>
          </div>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-xs flex items-end justify-center" onClick={closeSheet}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-white rounded-t-3xl p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl">
            <div className="w-10 h-1.5 bg-stone-300 rounded-full mx-auto mb-5" />
            {!activePrank ? (
              <form onSubmit={submit} className="space-y-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-orange-600">Confirmar participação</span>
                  <h2 className="text-2xl font-black text-stone-900 mt-0.5">Olá, {selected.name}! 👋</h2>
                  <p className="text-sm text-stone-500 mt-1">Digite seu e-mail e clique no botão abaixo para receber seu bilhete dourado e quem você tirou.</p>
                </div>
                <div>
                  <label htmlFor="email" className="block text-xs font-bold text-stone-700 mb-1.5">Seu melhor e-mail</label>
                  <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nada de htinhabsb@yahoo.com.br" className="w-full px-4 py-3.5 rounded-xl bg-stone-100 border border-stone-200 text-[16px] focus:outline-none focus:ring-2 focus:ring-orange-500 focus:bg-white" />
                </div>
                {msg?.type === "err" && <p className="text-xs font-semibold text-rose-600 bg-rose-50 px-3 py-2 rounded-lg">{msg.text}</p>}
                <button type="submit" disabled={submitting} className="w-full py-4 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 text-white font-extrabold text-base shadow-lg shadow-orange-500/25 active:scale-[0.98] transition-transform disabled:opacity-60">{submitting ? "Sorteando e enviando..." : "Receber email e meu bilhete 🎁"}</button>
              </form>
            ) : (
              <div className="space-y-4 text-center">
                <div>
                  <h2 className="text-xl font-black text-stone-900">Bilhete liberado, {selected.name}! 🎉</h2>
                  <p className="text-xs text-stone-500 mt-0.5">Passe o dedo no cartão dourado abaixo para revelar seu prêmio:</p>
                </div>
                <PrankScratchCard prank={activePrank} userEmail={email} />
                <button type="button" onClick={closeSheet} className="w-full py-3.5 rounded-xl bg-stone-900 text-white font-bold text-sm active:scale-[0.98] transition-transform">Fechar e ir pro meu e-mail</button>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
