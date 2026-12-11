export const dynamic = 'force-dynamic';
import { NextResponse } from "next/server";
import { createFollowUp, listFollowUps } from "@/lib/store";

export async function GET() {
  try {
    const followups = await listFollowUps();
    return NextResponse.json({ followups });
  } catch (e: unknown) {
    return NextResponse.json({ error: (e instanceof Error ? e.message : null) || "Failed to fetch follow-ups" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const followup = await createFollowUp(body);
    return NextResponse.json({ followup }, { status: 201 });
  } catch (e: unknown) {
    return NextResponse.json({ error: (e instanceof Error ? e.message : null) || "Failed to create follow-up" }, { status: 400 });
  }
}


