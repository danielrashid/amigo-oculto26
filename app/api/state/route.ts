import { NextResponse } from "next/server";
import { getPublicState } from "@/lib/store";

export async function GET() {
  try {
    const state = await getPublicState();
    return NextResponse.json(state);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Falha ao carregar estado." }, { status: 500 });
  }
}
