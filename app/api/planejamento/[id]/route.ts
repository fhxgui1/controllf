
import { NextRequest, NextResponse } from "next/server";
import { PlannedPurchaseService } from "@/lib/services/PlannedPurchaseService";

const service = new PlannedPurchaseService();

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const body = await req.json();
        const data = await service.update(parseInt(id), body);
        return NextResponse.json({ success: true, data });
    } catch (error: any) {
        return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const body = await req.json();
        // If this is a specific action like "cancel", we could use dedicated methods
        if (body.action === 'cancel') {
            const data = await service.cancelPurchase(parseInt(id));
            return NextResponse.json({ success: true, data });
        }
        if (body.action === 'approve') {
            const data = await service.approvePurchase(parseInt(id));
            return NextResponse.json({ success: true, data });
        }
        // Default patch behavior
        const data = await service.update(parseInt(id), body);
        return NextResponse.json({ success: true, data });
    } catch (error: any) {
        return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        await service.delete(parseInt(id));
        return NextResponse.json({ success: true });
    } catch (error: any) {
        return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }
}
