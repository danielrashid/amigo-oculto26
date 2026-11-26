import { NextResponse } from "next/server";
import { ensureDrawn, getClaim, getConfig, isNameInGroup, setClaim } from "@/lib/store";
import { sendAssignmentEmail } from "@/lib/email";
import { nameKey } from "@/lib/draw";
import type { Group } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const group = body?.group as Group;
    const name = typeof body?.name === "string" ? body.name : "";
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    if (group !== "adults" && group !== "children") {
      return NextResponse.json({ error: "Grupo inválido." }, { status: 400 });
    }
    if (!name.trim()) {
      return NextResponse.json({ error: "Selecione seu nome." }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Informe um email válido." }, { status: 400 });
    }

    const config = await getConfig();
    const canonical = isNameInGroup(config, group, name);
    if (!canonical) {
      return NextResponse.json({ error: "Nome não encontrado neste grupo." }, { status: 400 });
    }

    const existing = await getClaim(group, canonical);
    if (existing) {
      return NextResponse.json({ error: "Este nome já foi selecionado." }, { status: 409 });
    }

    const assignments = await ensureDrawn();
    const receiver = assignments[nameKey(canonical)];
    if (!receiver) {
      return NextResponse.json({ error: "Sorteio indisponível para este nome." }, { status: 500 });
    }

    const mail = await sendAssignmentEmail({ to: email, giver: canonical, receiver });

    const claim = await setClaim(group, canonical, email);
    if (!claim) {
      return NextResponse.json({ error: "Este nome já foi selecionado." }, { status: 409 });
    }

    return NextResponse.json({ ok: true, sent: mail.sent, devReceiver: mail.devReceiver });
  } catch (e) {
    console.error(e);
    const message = e instanceof Error ? e.message : "Falha ao processar.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
