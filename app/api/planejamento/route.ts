
import { NextRequest, NextResponse } from "next/server";
import { PlannedPurchaseService } from "@/lib/services/PlannedPurchaseService";

const service = new PlannedPurchaseService();

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const estado = searchParams.get("estado") || undefined;
        const categoria = searchParams.get("categoria") || undefined;

        const data = await service.getAll({ estado, categoria });
        return NextResponse.json({ success: true, data });
    } catch (error: any) {
        return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const data = await service.create(body);
        return NextResponse.json({ success: true, data });
    } catch (error: any) {
        return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }
}
