
import { NextResponse } from "next/server";
import { setupFinanceTables } from "@/lib/migrations/init_finance_tables";

export async function GET() {
    try {
        await setupFinanceTables();
        return NextResponse.json({ success: true, message: "Finance tables setup" });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
