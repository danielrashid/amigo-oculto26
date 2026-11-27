import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { adminCookieName, verifySessionToken } from "@/lib/admin";
import { ensureDrawn } from "@/lib/store";
import type { Group } from "@/lib/types";

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get(adminCookieName())?.value;
  if (!verifySessionToken(token)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  try {
    const body = await request.json().catch(() => null);
    const group = body?.group as Group | undefined;
    if (group === "adults" || group === "children") {
      await ensureDrawn(group);
    } else {
      await ensureDrawn("adults");
      await ensureDrawn("children");
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Falha ao sortear.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
