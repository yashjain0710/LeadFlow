export const dynamic = 'force-dynamic';
import { NextResponse } from "next/server";
import { completeFollowUp, deleteFollowUp } from "@/lib/store";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const followup = await completeFollowUp(id, body.completed !== undefined ? !!body.completed : true);
    return NextResponse.json({ followup });
  } catch (e: unknown) {
    return NextResponse.json({ error: (e instanceof Error ? e.message : null) || "Failed to update follow-up" }, { status: 400 });
  }
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await deleteFollowUp(id);
    return NextResponse.json({ ok: true });
  } catch (e: unknown) {
    return NextResponse.json({ error: (e instanceof Error ? e.message : null) || "Failed to delete follow-up" }, { status: 400 });
  }
}


