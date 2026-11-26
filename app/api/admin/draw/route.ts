import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { adminCookieName, verifySessionToken } from "@/lib/admin";
import { ensureDrawn } from "@/lib/store";

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get(adminCookieName())?.value;
  if (!verifySessionToken(token)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  try {
    await ensureDrawn();
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Falha ao sortear.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
