import { FinanceRepository } from "@/lib/repositories/FinanceRepository";
import { PlannedPurchaseRepository } from "@/lib/repositories/PlannedPurchaseRepository";
import { calculateFinancialAreas } from "@/lib/utils/financeProcessing";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Calendar } from "lucide-react";
import { HeaderSummary } from "./components/HeaderSummary";
import { AreaBulletGraph } from "./components/AreaBulletGraph";

export default async function MonthlyControlPage() {
    const financeRepo = new FinanceRepository();
    const plannedRepo = new PlannedPurchaseRepository();

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    // Fetch Data
    const [entradas, dashboardMetrics] = await Promise.all([
        financeRepo.getEntradas(),
        plannedRepo.getDashboardMetrics('planejado', currentYear)
    ]);

    // Process Income (Current Month)
    // Fixa counts every month. Extra counts if month matches.
    const monthIncome = entradas.reduce((acc, item) => {
        const itemDate = item.created_at ? new Date(item.created_at) : new Date();
        // Since 'fixa' entries don't have a date (they are recurring), we assume they exist now.
        // 'extra' needs check.
        const isCurrentMonth = itemDate.getMonth() === currentMonth && itemDate.getFullYear() === currentYear;

        if (item.tipo === 'fixa') return acc + item.valor;
        if (item.tipo === 'extra' && isCurrentMonth) return acc + item.valor;
        return acc;
    }, 0);

    // Future Income (Recurring)
    const futureIncome = entradas.reduce((acc, item) => {
        if (item.tipo === 'fixa') return acc + item.valor;
        return acc;
    }, 0);

    // Process Expenses (Saídas)
    const currentMonthExpenses = dashboardMetrics.allItems.filter((item: any) => {
        const date = new Date(item.data_planejada_compra);
        return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
    });

    const futureExpensesItems = dashboardMetrics.allItems.filter((item: any) => {
        const date = new Date(item.data_planejada_compra);
        return date > now && (date.getMonth() !== currentMonth || date.getFullYear() !== currentYear);
    });

    const totalOutput = currentMonthExpenses.reduce((acc: number, item: any) => acc + Number(item.valor_estimado), 0);
    const totalFutureOutput = futureExpensesItems.reduce((acc: number, item: any) => acc + Number(item.valor_estimado), 0);

    // Group by Areas
    const areas = calculateFinancialAreas(currentMonthExpenses);

    return (
        <div className="min-h-screen bg-zinc-950 text-zinc-100 p-4 md:p-12 font-sans">
            <div className="max-w-7xl mx-auto space-y-8">

                {/* Header Title (Minimalist) */}
                <header className="flex items-center justify-between mb-4">
                    <div>
                        <h1 className="text-xl md:text-3xl font-bold tracking-tight text-zinc-100">
                            Controle Mensal
                        </h1>
                        <p className="text-zinc-400 text-xs md:text-sm capitalize flex items-center gap-2 mt-1">
                            <Calendar className="w-3 h-3" />
                            {format(now, "MMMM 'de' yyyy", { locale: ptBR })}
                        </p>
                    </div>
                </header>

                {/* Unified Header Card */}
                <HeaderSummary
                    income={monthIncome}
                    expenses={totalOutput}
                    futureIncome={futureIncome}
                    futureExpenses={totalFutureOutput}
                />

                {/* Bullet Graphs Grid */}
                <section>
                    <h2 className="text-lg font-bold text-zinc-100 mb-4">Áreas da Vida</h2>
                    {/* The layout asks for 3 columns on mobile "mais ou menos" */}
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-6">
                        {areas.map((area) => (
                            <AreaBulletGraph
                                key={area.area}
                                data={area}
                                totalIncome={monthIncome}
                            />
                        ))}
                    </div>
                </section>
            </div>
        </div>
    );
}
