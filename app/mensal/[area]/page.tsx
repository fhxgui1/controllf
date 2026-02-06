import { FinanceRepository } from "@/lib/repositories/FinanceRepository";
import { PlannedPurchaseRepository } from "@/lib/repositories/PlannedPurchaseRepository";
import { calculateFinancialAreas, FinancialArea, AREA_COLORS, AREA_ICONS, AREA_DESCRIPTIONS } from "@/lib/utils/financeProcessing";
import { ArrowLeft, Calendar, Tag } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

interface PageProps {
    params: Promise<{ area: string }>;
}

export default async function AreaDetailPage({ params }: PageProps) {
    const { area: encodedArea } = await params;
    const areaName = decodeURIComponent(encodedArea) as FinancialArea;

    // Validate Area
    if (!AREA_ICONS[areaName]) {
        redirect('/mensal');
    }

    const financeRepo = new FinanceRepository();
    const plannedRepo = new PlannedPurchaseRepository();

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    // Fetch Data (Reusing logic for consistency, could refactor to service)
    const [entradas, dashboardMetrics] = await Promise.all([
        financeRepo.getEntradas(),
        plannedRepo.getDashboardMetrics('planejado', currentYear)
    ]);

    // Used Expenses (Current Month)
    const currentMonthExpenses = dashboardMetrics.allItems.filter((item: any) => {
        const date = new Date(item.data_planejada_compra);
        return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
    });

    const areas = calculateFinancialAreas(currentMonthExpenses);
    const targetArea = areas.find(a => a.area === areaName);

    if (!targetArea) {
        return <div className="p-8">Área não encontrada ou sem dados.</div>;
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-zinc-950 p-6 md:p-12 font-sans">
            <div className="max-w-4xl mx-auto space-y-8">

                {/* Header */}
                <div className="flex items-center gap-4">
                    <Link href="/mensal" className="p-2 bg-white dark:bg-zinc-900 rounded-full hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors shadow-sm border border-gray-200 dark:border-zinc-800">
                        <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                    </Link>
                    <div>
                        <div className="flex items-center gap-3">
                            <span className="text-3xl">{AREA_ICONS[areaName]}</span>
                            <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">{areaName}</h1>
                        </div>
                        <p className="text-gray-500 dark:text-gray-400 mt-1">{AREA_DESCRIPTIONS[areaName]}</p>
                    </div>
                </div>

                {/* Summary Card */}
                <div className={`p-6 rounded-2xl ${AREA_COLORS[areaName]} bg-opacity-10 dark:bg-opacity-20 border border-current`}>
                    <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
                        <div>
                            <p className="text-sm font-medium opacity-80 uppercase tracking-widest">Total Gasto (Mês)</p>
                            <p className="text-4xl font-black mt-1">
                                {targetArea.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                            </p>
                        </div>
                        <div className="text-sm opacity-90 max-w-md">
                            <p>Esta categoria representa consumo, manutenção ou investimento na sua vida. Acompanhe os itens abaixo.</p>
                        </div>
                    </div>
                </div>

                {/* Items List */}
                <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-800 overflow-hidden">
                    <div className="p-6 border-b border-gray-100 dark:border-zinc-800">
                        <h3 className="font-bold text-lg text-gray-900 dark:text-white">Detalhamento dos Itens</h3>
                    </div>
                    {targetArea.items.length === 0 ? (
                        <div className="p-12 text-center text-gray-400">Nenhum item encontrado nesta área.</div>
                    ) : (
                        <ul className="divide-y divide-gray-100 dark:divide-zinc-800">
                            {targetArea.items.map((item, idx) => (
                                <li key={idx} className="p-4 hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition-colors flex flex-col md:flex-row justify-between md:items-center gap-4">
                                    <div className="flex items-center gap-4">
                                        <div className="p-3 bg-gray-100 dark:bg-zinc-800 rounded-lg">
                                            <Tag className="w-5 h-5 text-gray-500" />
                                        </div>
                                        <div>
                                            <p className="font-bold text-gray-900 dark:text-white text-lg">{item.nome}</p>
                                            <div className="flex items-center gap-2 text-xs text-gray-500 uppercase tracking-wider">
                                                <span>{item.categoria}</span>
                                                <span className="w-1 h-1 bg-gray-300 rounded-full" />
                                                <span>{item.recorrencia}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex flex-col md:items-end">
                                        <span className="text-lg font-bold text-gray-900 dark:text-white block">
                                            {Number(item.valor_estimado).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                        </span>
                                        <div className="flex items-center gap-1 text-xs text-gray-400">
                                            <Calendar className="w-3 h-3" />
                                            {new Date(item.data_planejada_compra).toLocaleDateString('pt-BR')}
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

            </div>
        </div>
    );
}
