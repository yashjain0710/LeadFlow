export const dynamic = 'force-dynamic';
import { NextResponse } from "next/server";
import { createLead, listLeads } from "@/lib/store";

export async function GET() {
  try {
    const leads = await listLeads();
    return NextResponse.json({ leads });
  } catch (e: unknown) {
    return NextResponse.json({ error: (e instanceof Error ? e.message : null) || "Failed to fetch leads" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const lead = await createLead(body);
    return NextResponse.json({ lead }, { status: 201 });
  } catch (e: unknown) {
    return NextResponse.json({ error: (e instanceof Error ? e.message : null) || "Failed to create lead" }, { status: 400 });
  }
}


