import { NextResponse } from "next/server";
import { getConfig, isNameInGroup, setSuggestion } from "@/lib/store";
import type { Group } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const group = body?.group as Group;
    const name = typeof body?.name === "string" ? body.name : "";
    const suggestion = typeof body?.suggestion === "string" ? body.suggestion.trim() : "";

    if (group !== "adults" && group !== "children") {
      return NextResponse.json({ error: "Grupo inválido." }, { status: 400 });
    }
    if (!name.trim()) return NextResponse.json({ error: "Nome inválido." }, { status: 400 });
    if (!suggestion) return NextResponse.json({ error: "Escreva uma sugestão de presente." }, { status: 400 });
    if (suggestion.length > 200) return NextResponse.json({ error: "Sugestão muito longa (máx. 200 caracteres)." }, { status: 400 });

    const config = await getConfig();
    const canonical = isNameInGroup(config, group, name);
    if (!canonical) return NextResponse.json({ error: "Nome não encontrado." }, { status: 400 });

    const updated = await setSuggestion(group, canonical, suggestion);
    if (!updated) return NextResponse.json({ error: "Confirme seu email antes de adicionar sugestão." }, { status: 400 });

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Falha ao salvar sugestão." }, { status: 500 });
  }
}