
import { NextRequest, NextResponse } from "next/server";
import { PlannedPurchaseService } from "@/lib/services/PlannedPurchaseService";

const service = new PlannedPurchaseService();

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const source = searchParams.get("source") || undefined;
        // Default year to current date if not provided is handled by Repo, but passing explicit is fine
        const yearParam = searchParams.get("year");
        const year = yearParam ? parseInt(yearParam) : undefined;

        const data = await service.getDashboardData(source, year);
        return NextResponse.json({ success: true, data });
    } catch (error: any) {
        return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }
}
