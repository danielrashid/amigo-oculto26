import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { adminCookieName, verifySessionToken } from "@/lib/admin";
import { getConfig, saveConfig } from "@/lib/store";

async function requireAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get(adminCookieName())?.value;
  return verifySessionToken(token);
}

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  const config = await getConfig();
  return NextResponse.json(config);
}

export async function POST(request: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  const config = await saveConfig(body?.adults, body?.children);
  return NextResponse.json(config);
}
