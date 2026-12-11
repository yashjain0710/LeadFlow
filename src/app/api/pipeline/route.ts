export const dynamic = 'force-dynamic';
import { NextResponse } from "next/server";
import { getSalesPipeline } from "@/lib/store";

export async function GET() {
  try {
    const pipeline = await getSalesPipeline();
    return NextResponse.json({ pipeline });
  } catch (e: unknown) {
    return NextResponse.json({ error: (e instanceof Error ? e.message : null) || "Failed to fetch pipeline" }, { status: 500 });
  }
}


