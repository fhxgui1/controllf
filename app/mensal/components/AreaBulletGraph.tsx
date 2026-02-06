"use client";

import Link from "next/link";
import { AreaSummary, AREA_COLORS } from "@/lib/utils/financeProcessing";
import { cn } from "@/lib/utils";
import { ChevronRight } from "lucide-react";

interface AreaBulletGraphProps {
    data: AreaSummary;
    totalIncome: number;
}

export function AreaBulletGraph({ data, totalIncome }: AreaBulletGraphProps) {
    const spent = data.total;
    const limit = totalIncome > 0 ? (totalIncome * data.targetPercent) / 100 : 0;

    const maxScale = Math.max(limit * 1.25, spent * 1.25, 100);

    const spentPct = (spent / maxScale) * 100;
    const limitPct = (limit / maxScale) * 100;
    const plannedPct = (data.planned / maxScale) * 100;
    const executedPct = (data.executed / maxScale) * 100;

    // Route encoding
    const route = `/mensal/${encodeURIComponent(data.area)}`;

    // Color logic
    // If spent > limit, maybe warn? But user defined colors.
    // I'll stick to the area color but maybe saturate if over limit.
    // Actually, Bullet graphs usually use one color for the bar. I'll use the area color.
    // Extract bg color class from the definition string (it has text colors too)
    // The string in financeProcessing is "bg-red-500". Perfect.

    return (
        <Link href={route} className="block group">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 md:p-6 transition-all duration-300 hover:shadow-md hover:border-emerald-500/30 h-full flex flex-col justify-between relative overflow-hidden">

                {/* Header */}
                <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-2">
                        <span className="text-xl md:text-2xl">{data.icon}</span>
                        <div>
                            <h3 className="text-xs md:text-sm font-bold text-zinc-100 line-clamp-1 group-hover:text-emerald-500 transition-colors">
                                {data.area}
                            </h3>
                            <p className="text-[10px] md:text-xs text-zinc-500">
                                Máximo: {data.targetPercent}%
                            </p>
                        </div>
                    </div>
                    {/* Arrow on hover */}
                    <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-emerald-500 opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0 absolute top-4 right-4" />
                </div>

                {/* Values breakdown (Planned vs Executed) */}
                <div className="mb-4 flex gap-4">
                    <div>
                        <span className="text-xs text-zinc-400 uppercase font-bold tracking-wider">Executado</span>
                        <div className="text-lg md:text-xl font-black text-zinc-100 block">
                            {data.executed.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                        </div>
                    </div>
                    <div>
                        <span className="text-xs text-zinc-400 uppercase font-bold tracking-wider">Planejado</span>
                        <div className="text-lg md:text-xl font-black text-zinc-400 block">
                            {data.planned.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                        </div>
                    </div>
                </div>

                {/* Bullet Graph Visualization - Double Bar */}
                <div className="relative h-10 w-full bg-gray-100 dark:bg-zinc-800 rounded-sm flex flex-col gap-[1px]">

                    {/* Limit Line (Spans height) */}
                    <div
                        className="absolute top-0 h-full w-0.5 bg-black/50 dark:bg-white/50 z-20 dashed"
                        style={{ left: `${limitPct}%` }}
                    />

                    {/* Bar 1: Planned (Top) */}
                    <div className="relative h-full w-full bg-lime-800/50 rounded-t-sm overflow-hidden">
                        <div
                            className={cn(
                                "absolute top-0 left-0 h-full transition-all duration-500",
                                data.planned > limit ? "bg-red-600" : "bg-lime-800"
                            )}
                            style={{ width: `${plannedPct}%` }}
                        />
                    </div>

                    {/* Bar 2: Executed (Bottom) */}
                    <div className="relative h-full w-full bg-zinc-800/50 rounded-b-sm overflow-hidden">
                        <div
                            className={cn(
                                "absolute top-0 left-0 h-full transition-all duration-500",
                                data.color
                            )}
                            style={{ width: `${executedPct}%` }}
                        />
                    </div>

                </div>
            </div>
        </Link>
    );
}
