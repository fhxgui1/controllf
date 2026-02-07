
"use client";

import { useEffect, useState } from "react";
import { PlannedPurchase, EstadoCompra } from "@/lib/domain/types";
import { PlannedPurchaseModal } from "@/components/planned-purchase-modal";
import { Plus, LayoutGrid, List as ListIcon, Loader2, CheckCircle2, Clock, AlertCircle, ShoppingBag, XCircle, TrendingUp, TrendingDown, ShieldAlert, Target, BrainCircuit, Wallet, PieChart as PieChartIcon, ArrowRight, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { calculateFinancialAreas } from "@/lib/utils/financeProcessing";
import { HeaderSummary } from "@/app/mensal/components/HeaderSummary";
import { AreaBulletGraph } from "@/app/mensal/components/AreaBulletGraph";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Legend,
    ReferenceLine,
    LineChart,
    Line
} from "recharts";

// Mock or Fetch Types
type DashboardMetrics = {
    monthlyImpact: any[];
    kpis: {
        futureVal: number;
        committedVal: number;
        incomePct: number;
        freeMargin: number;
        riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
    };
    discipline: {
        score: number;
        breakdown: string[];
    };
    insights: string[];
    budgets: Record<string, number>;
    planVsRealized: any[];
    prioritization: any[];
};

// Chart Colors
const CATEGORY_COLORS: Record<string, string> = {
    roupas: '#ec4899',
    moveis: '#8b5cf6',
    cosmeticos: '#f43f5e',
    eletronicos: '#3b82f6',
    casa: '#10b981',
    lazer: '#f59e0b',
    saude: '#ef4444',
    outros: '#6b7280'
};

export default function PlanejamentoPage() {
    const [purchases, setPurchases] = useState<PlannedPurchase[]>([]);
    const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
    const [entradas, setEntradas] = useState<any[]>([]);
    const [activeView, setActiveView] = useState<'planning' | 'monthly'>('monthly');
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<PlannedPurchase | null>(null);
    const [confirmationData, setConfirmationData] = useState<{ id: number, nome: string } | null>(null);
    const [selectedSource, setSelectedSource] = useState('planejado');
    const [isDetailedMode, setIsDetailedMode] = useState(false);
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

    useEffect(() => {
        fetchData();
        fetchFinanceData();
    }, []);

    useEffect(() => {
        fetchMetrics();
    }, [selectedSource, selectedYear]);

    const fetchData = async () => {
        try {
            const res = await fetch("/api/planejamento");
            const json = await res.json();
            if (json.success) setPurchases(json.data);
        } catch (e) {
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };

    const fetchFinanceData = async () => {
        try {
            const res = await fetch("/api/financas");
            const json = await res.json();
            if (json.success && json.data.entradas) {
                setEntradas(json.data.entradas);
            }
        } catch (e) {
            console.error("Error fetching finance data", e);
        }
    };

    const fetchMetrics = async () => {
        try {
            const res = await fetch(`/api/planejamento/dashboard?source=${selectedSource}&year=${selectedYear}`);
            const json = await res.json();
            if (json.success) setMetrics(json.data);
        } catch (e) { console.error(e); }
    };

    // ... handling funcs (handleSave, handleAction, getDisplayState, handleConfirmPurchase) from previous file ...
    // Note: I will copy them back to ensure file integrity or just use the diff properly around the component return.
    // To minimize replacement size, I will assume handle* funcs are unchanged and only replace the top component and Return JSX.

    // Actually, I need to look at the 'return' block for UI changes.

    /* Skipping middle functions to focus on UI Replacement in next block */

    // UI Replacement
    /* ... */


    const handleSave = async (data: Partial<PlannedPurchase>) => {
        const method = editingItem ? "PUT" : "POST";
        const url = editingItem ? `/api/planejamento/${editingItem.id}` : "/api/planejamento";

        await fetch(url, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });

        setEditingItem(null);
        fetchData();
        fetchMetrics();
    };

    const handleAction = async (id: number, action: 'approve' | 'cancel') => {
        setIsLoading(true);
        try {
            await fetch(`/api/planejamento/${id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action })
            });
            fetchData();
            fetchMetrics();
        } catch (e) { console.error(e); } finally { setIsLoading(false); }
    };

    const getDisplayState = (item: PlannedPurchase): string => {
        if (item.estado === EstadoCompra.COMPRADO) {
            const itemDate = new Date(item.data_planejada_compra);
            const now = new Date();
            const itemMonth = itemDate.getFullYear() * 12 + itemDate.getMonth();
            const nowMonth = now.getFullYear() * 12 + now.getMonth();

            if (item.forma_pagamento === 'parcelado') {
                if (itemMonth > nowMonth) {
                    return 'pagando';
                }
                return 'comprado';
            }
            return 'comprado';
        }
        return item.estado;
    };

    const handleConfirmPurchase = async (finalValue: number, dataReal: Date) => {
        if (!confirmationData) return;

        setIsLoading(true);
        try {
            await fetch(`/api/planejamento/${confirmationData.id}/comprar`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ finalValue, dataReal })
            });
            fetchData();
            fetchMetrics();
            setConfirmationData(null);
        } catch (e) {
            alert("Erro ao confirmar compra.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm("Tem certeza que deseja apagar este item? esta ação não pode ser desfeita.")) return;

        try {
            setIsLoading(true);
            const res = await fetch(`/api/planejamento/${id}`, {
                method: 'DELETE'
            });
            if (res.ok) {
                fetchData();
                fetchMetrics();
            } else {
                alert("Erro ao deletar item.");
            }
        } catch (e) {
            alert("Erro ao deletar item.");
        } finally {
            setIsLoading(false);
        }
    };

    const cols = ['planejado', 'aprovado', 'pagando', 'comprado'];
    const totalBudget = metrics?.budgets ? Object.values(metrics.budgets).reduce((a, b) => a + b, 0) : 0;

    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    // Swipe Detection
    const [touchStart, setTouchStart] = useState<number | null>(null);
    const [touchEnd, setTouchEnd] = useState<number | null>(null);
    const minSwipeDistance = 50;

    const onTouchStart = (e: React.TouchEvent) => {
        setTouchEnd(null);
        setTouchStart(e.targetTouches[0].clientX);
    }

    const onTouchMove = (e: React.TouchEvent) => setTouchEnd(e.targetTouches[0].clientX);

    const onTouchEnd = () => {
        if (!touchStart || !touchEnd) return;
        const distance = touchStart - touchEnd;
        const isLeftSwipe = distance > minSwipeDistance;
        const isRightSwipe = distance < -minSwipeDistance;

        if (isRightSwipe) {
            if (isSidebarOpen) {
            } else {

                if (activeView === 'planning') {
                    setActiveView('monthly');
                } else {
                    setIsSidebarOpen(true);
                }
            }
        }
        if (isLeftSwipe) {
            if (isSidebarOpen) {
                setIsSidebarOpen(false);
            } else {
                if (activeView === 'monthly') {
                    setActiveView('planning');
                }
            }
        }
    }

    // Prepare Monthly Data
    const currentMonth = new Date().getMonth();
    const currentYearVal = new Date().getFullYear();

    const monthIncome = entradas.reduce((acc, item) => {
        const itemDate = item.created_at ? new Date(item.created_at) : new Date();
        const isCurrentMonth = itemDate.getMonth() === currentMonth && itemDate.getFullYear() === currentYearVal;
        if (item.tipo === 'fixa') return acc + item.valor;
        if (item.tipo === 'extra' && isCurrentMonth) return acc + item.valor;
        return acc;
    }, 0);

    const futureIncome = entradas.reduce((acc, item) => {
        if (item.tipo === 'fixa') return acc + item.valor;
        return acc;
    }, 0);

    const currentMonthExpensesItems = purchases.filter(item => {
        const date = new Date(item.data_planejada_compra);
        return date.getMonth() === currentMonth && date.getFullYear() === currentYearVal;
    });

    const futureExpensesItems = purchases.filter(item => {
        const date = new Date(item.data_planejada_compra);
        return date > new Date() && (date.getMonth() !== currentMonth || date.getFullYear() !== currentYearVal);
    });

    const totalOutput = currentMonthExpensesItems.reduce((acc, item) => acc + Number(item.valor_estimado), 0);
    const totalFutureOutput = futureExpensesItems.reduce((acc, item) => acc + Number(item.valor_estimado), 0);

    const monthlyAreas = calculateFinancialAreas(currentMonthExpensesItems);

    return (
        <div
            className="min-h-screen bg-zinc-950 text-zinc-100 p-4 md:p-8 font-sans overflow-x-hidden"
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
        >
            {/* Mobile Sidebar */}
            <div className={cn(
                "fixed inset-y-0 left-0 z-50 w-64 bg-zinc-900 border-r border-zinc-800 transform transition-transform duration-300 ease-in-out p-6 shadow-2xl",
                isSidebarOpen ? "translate-x-0" : "-translate-x-full"
            )}>
                <div className="flex justify-between items-center mb-8">
                    <h2 className="text-lg font-bold text-white">Filtros</h2>
                    <button onClick={() => setIsSidebarOpen(false)} className="p-2 hover:bg-zinc-800 rounded-full">
                        <XCircle className="w-6 h-6 text-zinc-500" />
                    </button>
                </div>

                <div className="space-y-6">
                    <div>
                        <label className="text-xs text-zinc-500 uppercase font-bold mb-2 block">Ano</label>
                        <div className="flex flex-col gap-2 bg-zinc-950 rounded-lg p-2">
                            {[selectedYear - 1, selectedYear, selectedYear + 1].map(y => (
                                <button
                                    key={y}
                                    onClick={() => { setSelectedYear(y); setIsSidebarOpen(false); }}
                                    className={cn(
                                        "px-3 py-2 text-sm font-medium rounded-md text-left",
                                        selectedYear === y ? "bg-zinc-800 text-white" : "text-zinc-400"
                                    )}
                                >
                                    {y}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <label className="text-xs text-zinc-500 uppercase font-bold mb-2 block">Visualização</label>
                        <div className="flex flex-col gap-2 bg-zinc-950 rounded-lg p-2">
                            {['planejado', 'aprovado', 'pagando', 'comprado'].map(s => (
                                <button
                                    key={s}
                                    onClick={() => { setSelectedSource(s); setIsSidebarOpen(false); }}
                                    className={cn(
                                        "px-3 py-2 text-sm font-medium rounded-md capitalize text-left",
                                        selectedSource === s ? "bg-zinc-800 text-white" : "text-zinc-400"
                                    )}
                                >
                                    {s}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Backdrop */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}

            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header */}
                <header className="flex flex-row items-center justify-between gap-6 relative">
                    <div>
                        <button
                            onClick={() => setIsSidebarOpen(true)}
                            className="md:hidden absolute -left-2 top-1 p-2 text-zinc-400 hover:text-white"
                        >
                            <ListIcon className="w-6 h-6" />
                        </button>
                        <div className="pl-8 md:pl-0">
                            <h1 className="text-xl md:text-2xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
                                Planejamento
                            </h1>
                            <p className="text-zinc-400 text-xs md:text-sm">Organize seus desejos futuros</p>
                        </div>
                    </div>

                    {/* Desktop Filters (Hidden on Mobile) */}
                    <div className="hidden md:flex flex-col md:flex-row gap-4 w-full xl:w-auto">
                        <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-lg p-1 w-full md:w-auto overflow-x-auto">
                            {[selectedYear - 1, selectedYear, selectedYear + 1].map(y => (
                                <button
                                    key={y}
                                    onClick={() => setSelectedYear(y)}
                                    className={cn(
                                        "px-3 py-1.5 text-xs font-medium rounded-md transition-colors flex-1 md:flex-none whitespace-nowrap",
                                        selectedYear === y ? "bg-zinc-800 text-white shadow-sm" : "text-zinc-400 hover:text-zinc-200"
                                    )}
                                >
                                    {y}
                                </button>
                            ))}
                        </div>

                        <div className="flex items-center gap-3">
                            <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-1 flex">
                                {['planejado', 'aprovado', 'pagando', 'comprado'].map(s => (
                                    <button
                                        key={s}
                                        onClick={() => setSelectedSource(s)}
                                        className={cn(
                                            "px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap",
                                            selectedSource === s ? "bg-zinc-800 text-white shadow-sm" : "text-zinc-400 hover:text-zinc-200"
                                        )}
                                    >
                                        {s}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                        {/* View Toggle (Desktop) */}
                        <button
                            onClick={() => setActiveView(v => v === 'planning' ? 'monthly' : 'planning')}
                            className="hidden md:flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-emerald-400 border border-emerald-900/50 rounded-lg hover:bg-emerald-900/20 transition-colors"
                        >
                            {activeView === 'planning' ? (
                                <><span>Ver Mensal</span> <ArrowRight className="w-4 h-4" /></>
                            ) : (
                                <><ArrowRight className="w-4 h-4 rotate-180" /> <span>Ver Planejamento</span></>
                            )}
                        </button>

                        <Link href="/" className="hidden md:inline px-3 py-1.5 text-sm font-medium text-zinc-500 hover:text-white transition-colors border border-transparent hover:border-zinc-700 rounded-lg">
                            Voltar
                        </Link>
                        <button
                            onClick={() => { setEditingItem(null); setIsModalOpen(true); }}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-2 md:py-1.5 rounded-lg flex items-center gap-2 font-medium transition-colors text-sm whitespace-nowrap shadow-lg shadow-emerald-900/20"
                        >
                            <Plus className="w-4 h-4" /> <span className="hidden sm:inline">Nova Compra</span>
                        </button>
                    </div>
                </header>

                {/* View Container with Slide Effect */}
                <div className="relative overflow-hidden w-full">
                    <div
                        className="flex transition-transform duration-500 ease-in-out w-[200%]"
                        style={{ transform: activeView === 'planning' ? 'translateX(-50%)' : 'translateX(0)' }}
                    >
                        {/* Monthly View (Left) */}
                        <div className="w-[50%] shrink-0 pr-0 md:pr-4 transition-opacity duration-300"
                            style={{ opacity: activeView === 'monthly' ? 1 : 0.3 }}
                        >
                            <div className="space-y-8">
                                <HeaderSummary
                                    income={monthIncome}
                                    expenses={totalOutput}
                                    futureIncome={futureIncome}
                                    futureExpenses={totalFutureOutput}
                                />
                                <section>
                                    <h2 className="text-lg font-bold text-zinc-100 mb-4">Áreas da Vida (Mês Atual)</h2>
                                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-6">
                                        {monthlyAreas.map((area) => (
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

                        {/* Planning View (Right) */}
                        <div className="w-[50%] shrink-0 pl-0 md:pl-4 transition-opacity duration-300"
                            style={{ opacity: activeView === 'planning' ? 1 : 0.3 }}
                        >
                            {metrics && (
                                <div className="space-y-6">

                                    {/* Mobile Consolidated Views */}
                                    <div className="block md:hidden space-y-4">
                                        {/* Card 1: Values */}
                                        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 relative overflow-hidden">
                                            <div className="flex items-center gap-2 mb-4">
                                                <div className="p-2 bg-zinc-800 rounded-lg"><Wallet className="w-5 h-5 text-emerald-400" /></div>
                                                <h3 className="text-zinc-300 font-semibold">Resumo Financeiro</h3>
                                            </div>
                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <p className="text-xs text-zinc-500 uppercase">Planejado</p>
                                                    <p className="text-lg font-bold text-white">
                                                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: "compact" }).format(metrics.kpis.futureVal)}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-zinc-500 uppercase">Livre</p>
                                                    <p className="text-lg font-bold text-emerald-400">
                                                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: "compact" }).format(metrics.kpis.freeMargin)}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="mt-4 pt-4 border-t border-zinc-800">
                                                <div className="flex justify-between items-center text-sm">
                                                    <span className="text-zinc-400">Comprometido</span>
                                                    <span className="text-white font-medium">{metrics.kpis.incomePct.toFixed(0)}% da renda</span>
                                                </div>
                                                <div className="w-full bg-zinc-800 h-1.5 rounded-full mt-2 overflow-hidden">
                                                    <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${Math.min(metrics.kpis.incomePct, 100)}%` }} />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Card 2: Health */}
                                        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 flex items-center justify-between">
                                            <div>
                                                <p className="text-xs text-zinc-500 uppercase font-bold mb-1">Saúde do Plano</p>
                                                <div className="flex items-center gap-2">
                                                    <ShieldAlert className={cn("w-5 h-5",
                                                        metrics.kpis.riskLevel === 'HIGH' ? "text-red-500" :
                                                            metrics.kpis.riskLevel === 'MEDIUM' ? "text-yellow-500" :
                                                                "text-emerald-500"
                                                    )} />
                                                    <span className={cn("text-xl font-bold",
                                                        metrics.kpis.riskLevel === 'HIGH' ? "text-red-400" :
                                                            metrics.kpis.riskLevel === 'MEDIUM' ? "text-yellow-400" :
                                                                "text-emerald-400"
                                                    )}>
                                                        {metrics.kpis.riskLevel === 'HIGH' ? "ALTO" : metrics.kpis.riskLevel === 'MEDIUM' ? "MÉDIO" : "BAIXO"}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-xs text-zinc-500 uppercase font-bold mb-1">Disciplina</p>
                                                <p className="text-xl font-bold text-white">{Math.round(metrics.discipline.score)}/100</p>
                                            </div>
                                        </div>
                                    </div>


                                    {/* Desktop KPI Grid (Hidden on Mobile) */}
                                    <div className="hidden md:grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4">
                                        <KPI_Card
                                            title="Planejado"
                                            value={metrics.kpis.futureVal}
                                            icon={<Target className="w-4 h-4 text-cyan-400" />}
                                        />
                                        <KPI_Card
                                            title="Comprometido"
                                            value={metrics.kpis.committedVal}
                                            icon={<Wallet className="w-4 h-4 text-emerald-400" />}
                                            sub={`~${metrics.kpis.incomePct.toFixed(1)}%`}
                                        />
                                        <KPI_Card
                                            title="Margem Livre"
                                            value={metrics.kpis.freeMargin}
                                            icon={<TrendingUp className="w-4 h-4 text-violet-400" />}
                                        />

                                        {/* Risk Indicator */}
                                        <div className={cn("p-4 md:p-6 rounded-2xl border flex flex-col justify-between relative overflow-hidden col-span-2 sm:col-span-1",
                                            metrics.kpis.riskLevel === 'HIGH' ? "bg-red-950/20 border-red-900/50" :
                                                metrics.kpis.riskLevel === 'MEDIUM' ? "bg-yellow-950/20 border-yellow-900/50" :
                                                    "bg-emerald-950/20 border-emerald-900/50"
                                        )}>
                                            <div className="flex justify-between items-start z-10">
                                                <span className="text-zinc-400 text-[10px] md:text-xs font-medium uppercase tracking-wider">Risco</span>
                                                <ShieldAlert className={cn("w-4 h-4 md:w-5 md:h-5",
                                                    metrics.kpis.riskLevel === 'HIGH' ? "text-red-500" :
                                                        metrics.kpis.riskLevel === 'MEDIUM' ? "text-yellow-500" :
                                                            "text-emerald-500"
                                                )} />
                                            </div>
                                            <div className="z-10 mt-2">
                                                <span className={cn("text-xl md:text-2xl font-bold",
                                                    metrics.kpis.riskLevel === 'HIGH' ? "text-red-400" :
                                                        metrics.kpis.riskLevel === 'MEDIUM' ? "text-yellow-400" :
                                                            "text-emerald-400"
                                                )}>
                                                    {metrics.kpis.riskLevel === 'HIGH' ? "ALTO" : metrics.kpis.riskLevel === 'MEDIUM' ? "MÉDIO" : "BAIXO"}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Discipline Score */}
                                        <div className="bg-zinc-900 border border-zinc-800 p-4 md:p-6 rounded-2xl flex flex-col justify-between col-span-2 sm:col-span-1">
                                            <span className="text-zinc-400 text-[10px] md:text-xs font-medium uppercase">Disciplina</span>
                                            <div className="flex items-end gap-2 mt-2">
                                                <span className={cn("text-2xl md:text-3xl font-bold",
                                                    metrics.discipline.score >= 80 ? "text-emerald-400" :
                                                        metrics.discipline.score >= 50 ? "text-yellow-400" : "text-red-400"
                                                )}>
                                                    {Math.round(metrics.discipline.score)}
                                                </span>
                                                <span className="text-zinc-500 text-xs md:text-sm mb-1">/ 100</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* 2. Charts Row */}
                                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                        {/* Main Cashflow */}
                                        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl col-span-2 relative min-h-[300px] md:min-h-[400px]">
                                            <div className="flex items-center justify-between mb-6">
                                                <h3 className="text-zinc-300 font-medium capitalize flex items-center gap-2">
                                                    <TrendingUp className="w-4 h-4" /> Fluxo de Caixa
                                                </h3>
                                                <div className="hidden md:flex items-center gap-2">
                                                    <button
                                                        onClick={() => setIsDetailedMode(!isDetailedMode)}
                                                        className={cn("text-xs px-2 py-1 rounded border transition-colors", isDetailedMode ? "bg-emerald-900/30 border-emerald-800 text-emerald-400" : "border-zinc-700 text-zinc-500")}
                                                    >
                                                        {isDetailedMode ? "Agrupado" : "Detalhado"}
                                                    </button>
                                                </div>
                                            </div>
                                            <div className="h-[200px] md:h-[300px] w-full -ml-4 md:ml-0">
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <BarChart data={metrics.monthlyImpact || []}>
                                                        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                                                        <XAxis
                                                            dataKey="month"
                                                            stroke="#71717a"
                                                            fontSize={10}
                                                            tickFormatter={v => format(new Date(v + '-01'), 'MMM', { locale: ptBR })}
                                                        />
                                                        <YAxis
                                                            stroke="#71717a"
                                                            fontSize={10}
                                                            tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
                                                            width={30}
                                                        />
                                                        <Tooltip
                                                            contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', color: '#e4e4e7', fontSize: '12px' }}
                                                            formatter={(value: any) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(Number(value))}
                                                        />
                                                        <ReferenceLine y={totalBudget} stroke="#eab308" strokeDasharray="3 3" />
                                                        {isDetailedMode ? (
                                                            Object.keys(CATEGORY_COLORS).map(cat => (
                                                                <Bar key={cat} dataKey={cat} stackId="a" fill={CATEGORY_COLORS[cat]} name={cat} />
                                                            ))
                                                        ) : (
                                                            <Bar dataKey="total" fill="#10b981" radius={[4, 4, 0, 0]} name="Total" />
                                                        )}
                                                    </BarChart>
                                                </ResponsiveContainer>
                                            </div>
                                        </div>

                                        {/* Plan vs Realized & Insights */}
                                        <div className="space-y-6">
                                            {/* Plan vs Actual Mini Chart */}
                                            <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl h-[250px]">
                                                <h3 className="text-zinc-300 font-medium mb-4 text-sm flex items-center gap-2">
                                                    <Target className="w-4 h-4 text-zinc-500" /> Planejado x Realizado
                                                </h3>
                                                <div className="h-[180px] w-full -ml-2">
                                                    <ResponsiveContainer width="100%" height="100%">
                                                        <LineChart data={metrics.planVsRealized}>
                                                            <XAxis dataKey="month" hide />
                                                            <Tooltip contentStyle={{ backgroundColor: '#18181b', fontSize: '12px' }} />
                                                            <Line type="monotone" dataKey="planned" stroke="#71717a" strokeDasharray="3 3" dot={false} strokeWidth={2} />
                                                            <Line type="monotone" dataKey="realized" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
                                                        </LineChart>
                                                    </ResponsiveContainer>
                                                </div>
                                            </div>

                                            {/* Smart Alerts */}
                                            <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl flex-1">
                                                <h3 className="text-zinc-300 font-medium mb-3 text-sm flex items-center gap-2">
                                                    <BrainCircuit className="w-4 h-4 text-purple-400" /> Insights IA
                                                </h3>
                                                <div className="space-y-2 max-h-[150px] overflow-y-auto pr-1 custom-scrollbar">
                                                    {metrics.insights.length > 0 ? metrics.insights.map((alert, i) => (
                                                        <div key={i} className="flex gap-2 items-start text-xs text-zinc-400 bg-zinc-950/50 p-2 rounded border border-zinc-800/50">
                                                            <AlertCircle className="w-3 h-3 text-yellow-500 shrink-0 mt-0.5" />
                                                            <span>{alert}</span>
                                                        </div>
                                                    )) : (
                                                        <p className="text-zinc-600 text-xs italic">Nenhum alerta crítico.</p>
                                                    )}
                                                    {metrics.discipline.breakdown.map((txt, i) => (
                                                        <div key={`d-${i}`} className="flex gap-2 items-start text-xs text-zinc-500">
                                                            <CheckCircle2 className="w-3 h-3 text-emerald-500/50 shrink-0 mt-0.5" />
                                                            <span>{txt}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* 3. Intelligent Prioritization */}
                                    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
                                        <div className="p-4 border-b border-zinc-800 bg-zinc-900/50 flex justify-between items-center">
                                            <h3 className="text-zinc-300 font-medium flex items-center gap-2">
                                                <BrainCircuit className="w-4 h-4 text-purple-500" /> Sugestão de Priorização (IA)
                                            </h3>
                                        </div>
                                        <div className="overflow-x-auto">
                                            <div className="flex gap-4 p-4">
                                                {metrics.prioritization.slice(0, 5).map((item: any, i: number) => (
                                                    <div key={item.id} className="min-w-[200px] bg-zinc-950 border border-zinc-800 rounded-xl p-4 flex flex-col gap-2 relative group">
                                                        <div className="absolute top-2 right-2 text-[10px] font-mono text-zinc-600">#{i + 1}</div>
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <div className={cn("w-1.5 h-1.5 rounded-full", i === 0 ? "bg-emerald-500" : "bg-zinc-600")} />
                                                            <span className="text-xs font-bold text-zinc-200 truncate max-w-[120px]">{item.nome}</span>
                                                        </div>
                                                        <div className="text-lg font-bold text-zinc-300">
                                                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.valor_estimado)}
                                                        </div>
                                                        <div className="text-[10px] text-zinc-500 border-t border-zinc-900 pt-2 mt-auto">
                                                            {item.ai_reasoning?.[0] || 'Recomendado'}
                                                        </div>
                                                    </div>
                                                ))}
                                                {metrics.prioritization.length === 0 && (
                                                    <p className="text-zinc-500 text-sm p-2">Sem itens para priorizar.</p>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Kanban / List Board (Moved Inside Planning View) */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 overflow-x-auto pb-4 snap-x snap-mandatory md:snap-none mt-8">
                                        {cols.map(status => {
                                            const items = purchases.filter(p => getDisplayState(p) === status);
                                            return (
                                                <div key={status} className="min-w-[85vw] md:min-w-[280px] space-y-4 snap-center">
                                                    <div className="flex items-center justify-between pb-2 border-b-2 border-zinc-800"
                                                        style={{ borderColor: getStatusColor(status) }}
                                                    >
                                                        <h3 className="capitalize font-semibold text-zinc-300">
                                                            {status.replace('_', ' ')}
                                                        </h3>
                                                        <span className="bg-zinc-800 text-xs px-2 py-1 rounded-full text-zinc-400">
                                                            {items.length}
                                                        </span>
                                                    </div>

                                                    <div className="space-y-3">
                                                        {items.map(item => (
                                                            <div key={item.id} className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl hover:border-zinc-700 transition-colors group relative">
                                                                <div className="flex justify-between items-start mb-2">
                                                                    <span className="text-xs font-medium text-emerald-500 tracking-wider uppercase">{item.categoria}</span>
                                                                    {item.prioridade >= 4 && <AlertCircle className="w-4 h-4 text-red-500" />}
                                                                </div>
                                                                <h4 className="font-medium text-white mb-1">{item.nome}</h4>
                                                                <div className="text-2xl font-bold text-zinc-200 mb-4">
                                                                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.valor_estimado)}
                                                                </div>

                                                                <div className="flex items-center justify-between text-xs text-zinc-500">
                                                                    <span className="flex items-center gap-1">
                                                                        <Clock className="w-3 h-3" /> {format(new Date(item.data_planejada_compra), 'dd MMM')}
                                                                    </span>
                                                                    <span>{item.forma_pagamento === 'parcelado' ? `${item.numero_parcelas}x` : 'À Vista'}</span>
                                                                </div>

                                                                {/* Actions Overlay */}
                                                                <div className="absolute inset-x-0 bottom-0 p-3 bg-zinc-900/90 backdrop-blur opacity-0 group-hover:opacity-100 transition-opacity flex justify-end gap-2 rounded-b-xl z-20">
                                                                    <button
                                                                        onClick={() => { setEditingItem(item); setIsModalOpen(true); }}
                                                                        className="px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-xs rounded text-white"
                                                                    >
                                                                        Editar
                                                                    </button>

                                                                    {/* State Transitions */}
                                                                    {status === 'planejado' && (
                                                                        <button
                                                                            onClick={() => handleAction(item.id!, 'approve')}
                                                                            className="px-3 py-1 bg-emerald-600/20 text-emerald-500 hover:bg-emerald-600/30 text-xs rounded border border-emerald-600/50"
                                                                        >
                                                                            Aprovar
                                                                        </button>
                                                                    )}

                                                                    {status === 'aprovado' && (
                                                                        <button
                                                                            onClick={() => setConfirmationData({ id: item.id!, nome: item.nome })}
                                                                            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-xs rounded text-white flex items-center gap-1"
                                                                        >
                                                                            <CheckCircle2 className="w-3 h-3" /> Comprar
                                                                        </button>
                                                                    )}

                                                                    {/* Delete Action (Planned/Approved) */}
                                                                    {['planejado', 'aprovado'].includes(status) && (
                                                                        <button
                                                                            onClick={() => handleDelete(item.id!)}
                                                                            className="p-1.5 bg-red-600/10 text-red-500 hover:bg-red-600/20 rounded border border-red-900/50"
                                                                            title="Apagar"
                                                                        >
                                                                            <Trash2 className="w-3 h-3" />
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        ))}
                                                        {items.length === 0 && (
                                                            <div className="h-24 border border-dashed border-zinc-800 rounded-xl flex items-center justify-center text-zinc-600 text-sm">
                                                                Vazio
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>)}
                        </div>


                    </div>
                </div>

            </div>
            <PlannedPurchaseModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={handleSave}
                initialData={editingItem} />

            {/* Simple Purchase Confirmation Modal */}
            {confirmationData && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 w-full max-w-sm space-y-4">
                        <h3 className="text-lg font-bold text-white">Confirmar Compra</h3>
                        <p className="text-sm text-zinc-400">
                            Confirmar a compra de <span className="text-white font-medium">{confirmationData.nome}</span>?
                            Isso irá gerar os lançamentos financeiros automaticamente.
                        </p>

                        <div className="space-y-4 pt-2">
                            <div>
                                <label className="text-xs text-zinc-500 uppercase font-bold">Valor Final Real</label>
                                <input
                                    id="confirm-valor"
                                    type="number"
                                    step="0.01"
                                    defaultValue={purchases.find(p => p.id === confirmationData.id)?.valor_estimado}
                                    className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-white mt-1"
                                />
                            </div>
                            <div>
                                <label className="text-xs text-zinc-500 uppercase font-bold">Data da Compra</label>
                                <input
                                    id="confirm-date"
                                    type="date"
                                    defaultValue={new Date().toISOString().split('T')[0]}
                                    className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-white mt-1 [color-scheme:dark]"
                                />
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 pt-2">
                            <button onClick={() => setConfirmationData(null)} className="text-zinc-400 hover:text-white text-sm">Cancelar</button>
                            <button
                                onClick={() => {
                                    const val = parseFloat((document.getElementById('confirm-valor') as HTMLInputElement).value);
                                    const date = new Date((document.getElementById('confirm-date') as HTMLInputElement).value);
                                    handleConfirmPurchase(val, date);
                                }}
                                className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded text-sm font-medium"
                            >
                                Confirmar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function getStatusColor(status: string) {
    switch (status) {
        case 'planejado': return '#3f3f46'; // zinc-700
        case 'pagando': return '#eab308'; // yellow-500
        case 'aprovado': return '#10b981'; // emerald-500
        case 'comprado': return '#3b82f6'; // blue-500
        default: return '#3f3f46';
    }
}

function KPI_Card({ title, value, icon, sub }: { title: string, value: number, icon: React.ReactNode, sub?: string }) {
    return (
        <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between hover:border-zinc-700 transition-colors">
            <div className="flex justify-between items-start mb-2">
                <span className="text-zinc-500 text-xs font-medium uppercase tracking-wider">{title}</span>
                {icon}
            </div>
            <div>
                <div className="text-xl font-bold text-zinc-100">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)}
                </div>
                {sub && <div className="text-xs text-zinc-500 mt-1">{sub}</div>}
            </div>
        </div>
    );
}
