
import { NextRequest, NextResponse } from "next/server";
import { FinanceService } from "@/lib/services/FinanceService";

const service = new FinanceService();

export async function GET() {
    try {
        const data = await service.getDashboardData();
        return NextResponse.json({ success: true, data });
    } catch (error: any) {
        return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();

        if (body.action === 'add_entrada') {
            const res = await service.addEntrada({
                nome: body.nome,
                valor: body.valor,
                tipo: body.tipo
            });
            return NextResponse.json({ success: true, data: res });
        }

        if (body.action === 'update_dist') {
            await service.updateDistribution(body.items);
            return NextResponse.json({ success: true });
        }

        return NextResponse.json({ success: false, message: 'Invalid action' }, { status: 400 });

    } catch (error: any) {
        return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const id = searchParams.get('id');
        if (!id) throw new Error("ID required");

        await service.deleteEntrada(Number(id));
        return NextResponse.json({ success: true });
    } catch (error: any) {
        return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }
}
