"use client";

import { Eye, EyeOff, ArrowUpCircle, ArrowDownCircle } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface HeaderSummaryProps {
    income: number;
    expenses: number;
    futureIncome: number;
    futureExpenses: number;
}

export function HeaderSummary({ income, expenses, futureIncome, futureExpenses }: HeaderSummaryProps) {
    const [showFuture, setShowFuture] = useState(false);

    const balance = income - expenses;
    const expensePct = income > 0 ? (expenses / income) * 100 : 0;

    // Safety check for bar overflow
    const barWidth = Math.min(Math.max(expensePct, 0), 100);

    return (
        <div className="w-full bg-zinc-900 rounded-2xl shadow-lg border border-zinc-800 overflow-hidden mb-8">
            <div className="p-8">
                <div className="flex justify-between items-start mb-2">
                    <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400">Saldo Disponível</h2>
                </div>

                <div className="flex flex-col md:flex-row items-baseline gap-2 mb-6">
                    <span className={cn(
                        "text-5xl font-extrabold tracking-tight",
                        balance >= 0 ? "text-zinc-100" : "text-red-500"
                    )}>
                        {balance.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </span>
                    {balance < 0 && (
                        <span className="text-sm font-medium text-red-500 bg-red-500/10 px-2 py-1 rounded-full">
                            Negativo
                        </span>
                    )}
                </div>

                {/* Progress Bar */}
                <div className="relative h-4 w-full bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden mb-8">
                    <div
                        className={cn("absolute top-0 left-0 h-full transition-all duration-500 ease-out rounded-full",
                            expensePct > 90 ? "bg-red-500" :
                                expensePct > 70 ? "bg-yellow-500" :
                                    "bg-emerald-500"
                        )}
                        style={{ width: `${barWidth}%` }}
                    />
                </div>

                {/* Footer Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-gray-100 dark:border-zinc-800">

                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-green-500/10 rounded-full">
                            <ArrowUpCircle className="w-5 h-5 text-green-500" />
                        </div>
                        <div>
                            <p className="text-xs text-zinc-400 uppercase font-medium">Entradas</p>
                            <p className="text-lg font-bold text-zinc-100">
                                {(income / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}k
                                <span className="text-xs text-zinc-500 font-normal ml-1">
                                    ({income.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })})
                                </span>
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-red-500/10 rounded-full">
                            <ArrowDownCircle className="w-5 h-5 text-red-500" />
                        </div>
                        <div>
                            <p className="text-xs text-zinc-400 uppercase font-medium">Saídas</p>
                            <p className="text-lg font-bold text-zinc-100">
                                {expenses.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center justify-between md:justify-start gap-4 p-3 bg-zinc-800/50 rounded-xl transition-all">
                        <div>
                            <p className="text-xs text-zinc-400 uppercase font-medium">Futuro (Previsto)</p>

                            {showFuture ? (
                                <div className="animate-in fade-in slide-in-from-top-1 text-sm text-zinc-300">
                                    <span className="text-green-500 font-semibold">+{futureIncome.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                                    <span className="mx-1">/</span>
                                    <span className="text-red-500 font-semibold">-{futureExpenses.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                                </div>
                            ) : (
                                <p className="text-sm font-semibold text-gray-400 italic">Oculto</p>
                            )}
                        </div>
                        <button
                            onClick={() => setShowFuture(!showFuture)}
                            className="p-2 hover:bg-gray-200 dark:hover:bg-zinc-700 rounded-full transition-colors"
                        >
                            {showFuture ? <EyeOff className="w-5 h-5 text-gray-500" /> : <Eye className="w-5 h-5 text-gray-500" />}
                        </button>
                    </div>

                </div>
            </div>
        </div>
    );
}
