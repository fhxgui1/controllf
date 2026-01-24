
import { NextRequest, NextResponse } from "next/server";
import { PlannedPurchaseService } from "@/lib/services/PlannedPurchaseService";

const service = new PlannedPurchaseService();

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const { finalValue, dataReal } = await req.json();

        const result = await service.markAsPurchased(
            parseInt(id),
            parseFloat(finalValue),
            new Date(dataReal)
        );

        return NextResponse.json({ success: true, message: "Purchase processed successfully" });
    } catch (error: any) {
        return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }
}
