export const dynamic = 'force-dynamic';
import { NextResponse } from "next/server";
import { getDataSource } from "@/lib/store";

export async function GET() {
  return NextResponse.json({
    ok: true,
    dataSource: getDataSource(),
    supabaseConfigured: !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    timestamp: new Date().toISOString(),
  });
}


