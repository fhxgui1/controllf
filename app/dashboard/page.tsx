"use client";

import { useEffect, useState } from "react";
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
    Cell
} from "recharts";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowLeft, ArrowUpRight, ArrowDownRight, Calendar, TrendingUp, DollarSign, Wallet } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface DashboardData {
    currentTotal: number;
    previousTotal: number;
    difference: number;
    percentageChange: number;
    byArea: { area: string; total: number }[];
    daily: { day: string; total: number }[];
    availableMonths: string[];
}

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#6366f1'];

export default function Dashboard() {
    const [data, setData] = useState<DashboardData | null>(null);
    const [selectedDate, setSelectedDate] = useState<string>(format(new Date(), 'yyyy-MM'));
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        fetchData(selectedDate);
    }, [selectedDate]);

    const fetchData = async (date: string) => {
        setIsLoading(true);
        try {
            const res = await fetch(`/api/dashboard?date=${date}`);
            const json = await res.json();
            if (json.success) {
                setData(json.data);
            }
        } catch (error) {
            console.error("Failed to fetch dashboard data", error);
        } finally {
            setIsLoading(false);
        }
    };

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(value);
    };

    if (isLoading && !data) {
        return (
            <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-emerald-500"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-zinc-950 text-zinc-100 p-4 md:p-8 font-sans">
            <div className="max-w-6xl mx-auto space-y-8">

                {/* Header */}
                <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <Link href="/" className="p-2 bg-zinc-900 rounded-full hover:bg-zinc-800 transition-colors border border-zinc-800">
                            <ArrowLeft className="w-5 h-5 text-zinc-400" />
                        </Link>
                        <div>
                            <h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
                                Dashboard Financeiro
                            </h1>
                            <p className="text-zinc-400 text-sm">Visão geral dos seus gastos</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <Link href="/mensal" className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-sm font-medium text-emerald-400 rounded-lg transition-colors border border-zinc-700">
                            Relatório Mensal de Áreas
                        </Link>
                        <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-lg p-1.5 self-start md:self-auto">
                            <Calendar className="w-4 h-4 text-zinc-500 ml-2" />
                            <select
                                value={selectedDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                                className="bg-transparent text-sm text-zinc-200 outline-none cursor-pointer py-1 pr-2"
                            >
                                {data?.availableMonths && data.availableMonths.length > 0 ? (
                                    data.availableMonths.map(month => (
                                        <option key={month} value={month} className="bg-zinc-900">
                                            {format(parseISO(`${month}-01`), 'MMMM yyyy', { locale: ptBR })}
                                        </option>
                                    ))
                                ) : (
                                    <option value={format(new Date(), 'yyyy-MM')} className="bg-zinc-900">
                                        {format(new Date(), 'MMMM yyyy', { locale: ptBR })}
                                    </option>
                                )}
                            </select>
                        </div>
                    </div>
                </header>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Total Spent */}
                    <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                            <Wallet className="w-16 h-16 text-emerald-500" />
                        </div>
                        <p className="text-zinc-400 text-sm font-medium">Gasto Total ({format(parseISO(`${selectedDate}-01`), 'MMM', { locale: ptBR })})</p>
                        <h3 className="text-3xl font-bold text-white mt-2 mb-4">
                            {formatCurrency(data?.currentTotal || 0)}
                        </h3>
                    </div>

                    {/* Comparison */}
                    <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl">
                        <p className="text-zinc-400 text-sm font-medium">Comparativo (Mês Anterior)</p>
                        <div className="flex items-end gap-3 mt-2">
                            <h3 className="text-3xl font-bold text-white">
                                {formatCurrency(data?.previousTotal || 0)}
                            </h3>
                            {data?.percentageChange !== undefined && (
                                <span className={cn(
                                    "flex items-center text-sm font-medium px-2 py-1 rounded-full mb-1",
                                    data.percentageChange > 0
                                        ? "bg-red-500/10 text-red-500"
                                        : data.percentageChange < 0
                                            ? "bg-emerald-500/10 text-emerald-500"
                                            : "bg-zinc-500/10 text-zinc-500"
                                )}>
                                    {data.percentageChange > 0 ? <ArrowUpRight className="w-3 h-3 mr-1" /> : <ArrowDownRight className="w-3 h-3 mr-1" />}
                                    {Math.abs(data.percentageChange).toFixed(1)}%
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-zinc-500 mt-2">
                            {formatCurrency(Math.abs(data?.difference || 0))} {data?.difference && data.difference > 0 ? "a mais" : "a menos"} que o mês passado.
                        </p>
                    </div>

                    <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl flex flex-col justify-center">
                        <div className="flex items-center gap-3">
                            <div className="p-3 bg-emerald-500/10 rounded-full">
                                <DollarSign className="w-6 h-6 text-emerald-500" />
                            </div>
                            <div>
                                <p className="text-sm text-zinc-400">Média Diária</p>
                                <p className="text-xl font-bold text-white">
                                    {formatCurrency((data?.currentTotal || 0) / new Date(parseISO(`${selectedDate}-01`).getFullYear(), parseISO(`${selectedDate}-01`).getMonth() + 1, 0).getDate())}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Charts Section */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

                    {/* Daily Trend */}
                    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
                        <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-emerald-500" />
                            Gastos por Dia
                        </h3>
                        <div className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={data?.daily || []}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                                    <XAxis
                                        dataKey="day"
                                        stroke="#71717a"
                                        fontSize={12}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <YAxis
                                        stroke="#71717a"
                                        fontSize={12}
                                        tickLine={false}
                                        axisLine={false}
                                        tickFormatter={(value) => `R$${value}`}
                                    />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px' }}
                                        itemStyle={{ color: '#e4e4e7' }}
                                        formatter={(value: number | undefined) => [formatCurrency(value || 0), 'Gasto']}
                                    />
                                    <Bar dataKey="total" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={50} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Category Breakdown */}
                    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
                        <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                            <PieChart className="w-5 h-5 text-emerald-500" /> // Icon from Recharts confusingly named same as component, using generic icon logic
                            Distribuição por Área
                        </h3>
                        <div className="h-[300px] flex items-center justify-center relative">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={data?.byArea || []}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={100}
                                        paddingAngle={5}
                                        dataKey="total"
                                        nameKey="area"
                                    >
                                        {(data?.byArea || []).map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="none" />
                                        ))}
                                    </Pie>
                                    <Tooltip
                                        contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px' }}
                                        itemStyle={{ color: '#e4e4e7' }}
                                        formatter={(value: number | undefined) => [formatCurrency(value || 0), '']}
                                    />
                                </PieChart>
                            </ResponsiveContainer>

                            {/* Center Text (Total) */}
                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                <span className="text-zinc-500 text-xs uppercase tracking-wider">Total</span>
                                <span className="text-white font-bold text-lg">{formatCurrency(data?.currentTotal || 0)}</span>
                            </div>
                        </div>

                        {/* Legend */}
                        <div className="grid grid-cols-2 gap-2 mt-4">
                            {data?.byArea.map((item, index) => (
                                <div key={item.area} className="flex items-center gap-2">
                                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                                    <span className="text-sm text-zinc-300 capitalize flex-1">{item.area}</span>
                                    <span className="text-sm font-medium text-white">{formatCurrency(item.total)}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
