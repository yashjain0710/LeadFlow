export const dynamic = 'force-dynamic';
import { NextResponse } from "next/server";
import { createCompany, listCompanies } from "@/lib/store";

export async function GET() {
  try {
    const companies = await listCompanies();
    return NextResponse.json({ companies });
  } catch (e: unknown) {
    return NextResponse.json({ error: (e instanceof Error ? e.message : null) || "Failed to fetch companies" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.company_name?.trim()) return NextResponse.json({ error: "company_name is required" }, { status: 400 });
    const company = await createCompany(body);
    return NextResponse.json({ company }, { status: 201 });
  } catch (e: unknown) {
    return NextResponse.json({ error: (e instanceof Error ? e.message : null) || "Failed to create company" }, { status: 400 });
  }
}


