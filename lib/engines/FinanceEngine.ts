
import { PlannedPurchase, EstadoCompra } from "@/lib/domain/types";

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export interface KPIResult {
    futureVal: number;
    committedVal: number;
    incomePct: number;
    freeMargin: number;
    riskLevel: RiskLevel;
}

export class FinanceEngine {

    static calculateKPIs(
        totalMonthlyIncome: number,
        items: PlannedPurchase[]
    ): KPIResult {

        // Filter active payments (Status = Pagando or Status = Comprado + Parcelado logic if needed)
        // For simplicity, we trust the caller to pass 'active' items for committedVal calculation
        // But normally we iterate and check dates. Let's assume 'items' are ALL plan/purchases.

        let committedVal = 0;
        let futureVal = 0;

        const now = new Date();
        const currentMonthKey = `${now.getFullYear()}-${now.getMonth()}`;

        items.forEach(item => {
            if (item.estado === EstadoCompra.COMPRADO || item.estado === 'pagando') {
            
                if (item.forma_pagamento === 'parcelado') {
                    const installmentValue = item.valor_estimado / (item.numero_parcelas || 1);
                    committedVal += installmentValue;
                } else {
                    // One-off purchase this month?
                    // If bought this month, it counts.
                }
            } else if (item.estado === EstadoCompra.PLANEJADO || item.estado === EstadoCompra.APROVADO) {
                futureVal += item.valor_estimado;
            }
        });

        const incomePct = totalMonthlyIncome > 0 ? (committedVal / totalMonthlyIncome) * 100 : 0;
        const freeMargin = totalMonthlyIncome - committedVal;

        let riskLevel: RiskLevel = 'LOW';
        if (incomePct > 50) riskLevel = 'HIGH';
        else if (incomePct > 30) riskLevel = 'MEDIUM';

        return {
            futureVal,
            committedVal,
            incomePct,
            freeMargin,
            riskLevel
        };
    }

    /**
     * Projects cashflow for a specific year, supporting Simulation items.
     */

    static projectCashflow(
        items: PlannedPurchase[],
        year: number,
        simulationItems: PlannedPurchase[] = []
    ) {
        const monthlyData: Record<string, { total: number, categories: Record<string, number> }> = {};
        const getMonthKey = (y: number, m: number) => `${y}-${String(m + 1).padStart(2, '0')}`;

        // Initialize buckets
        for (let i = 0; i < 12; i++) {
            monthlyData[getMonthKey(year, i)] = { total: 0, categories: {} };
        }

        const allItems = [...items, ...simulationItems];

        allItems.forEach(item => {
            // Logic adapted from Repository to be pure here
            const startDate = new Date(item.data_planejada_compra);
            const refDate = (item.estado === EstadoCompra.COMPRADO && item.data_criacao)
                ? new Date(item.data_criacao)
                : startDate;

            const value = parseFloat(String(item.valor_estimado));

            let installments = 1;
            if (item.forma_pagamento === 'parcelado' && (item.numero_parcelas || 1) > 1) {
                installments = item.numero_parcelas || 1;
            }

            const monthlyValue = value / installments;

            for (let i = 0; i < installments; i++) {
                const currentDate = new Date(refDate.getFullYear(), refDate.getMonth() + i, 1);
                // Only track for the requested year
                if (currentDate.getFullYear() === year) {
                    const key = getMonthKey(currentDate.getFullYear(), currentDate.getMonth());

                    if (monthlyData[key]) {
                        monthlyData[key].total += monthlyValue;
                        monthlyData[key].categories[item.categoria] = (monthlyData[key].categories[item.categoria] || 0) + monthlyValue;
                    }
                }
            }
        });

        return monthlyData;
    }

    /**
     * Calculates a Discipline Score (0-100) based on user history.
     */

    
    static calculateDisciplineScore(items: PlannedPurchase[]): { score: number, breakdown: string[] } {
        const purchased = items.filter(i => i.estado === EstadoCompra.COMPRADO);
        const cancelled = items.filter(i => i.estado === EstadoCompra.CANCELADO);
        const planned = items.filter(i => i.estado === EstadoCompra.PLANEJADO || i.estado === EstadoCompra.APROVADO);

        let score = 80; // Base score
        const breakdown: string[] = ["Base Score: 80"];

        // 1. Accuracy of Value (Drift)
        if (purchased.length > 0) {
            let driftSum = 0;
            purchased.forEach(p => {
                const estimated = p.valor_estimado;
                const real = p.valor_real || estimated;
                const drift = Math.abs((real - estimated) / estimated);
                driftSum += drift;
            });
            const avgDrift = driftSum / purchased.length;

            if (avgDrift < 0.05) {
                score += 10;
                breakdown.push("Alta precisão de valores (+10)");
            } else if (avgDrift > 0.20) {
                score -= 10;
                breakdown.push("Baixa precisão de valores (-10)");
            }
        }

        // 2. Stagnation Penalty
        const now = new Date();
        let stagnantCount = 0;
        planned.forEach(p => {
            const diffTime = Math.abs(now.getTime() - new Date(p.data_planejada_compra).getTime());
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            if (diffDays > 90) stagnantCount++;
        });

        if (stagnantCount > 3) {
            score -= 10;
            breakdown.push("Muitos itens estagnados no planejamento (-10)");
        }

        return { score: Math.max(0, Math.min(100, score)), breakdown };
    }

    /**
     * Calculates Planned vs Realized comparison
     */
    static calculatePlanVsRealized(items: PlannedPurchase[], year: number) {
        const data: Record<string, { planned: number, realized: number }> = {};

        // Init 12 months
        for (let i = 0; i < 12; i++) {
            const key = `${year}-${String(i + 1).padStart(2, '0')}`;
            data[key] = { planned: 0, realized: 0 };
        }

        items.forEach(item => {
            const date = new Date(item.data_planejada_compra);
            if (date.getFullYear() !== year) return;

            const key = `${year}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            if (!data[key]) return;

            // Define "Planned" as original estimated value on the planned date
            data[key].planned += item.valor_estimado;

            // Define "Realized" only if bought
            if (item.estado === EstadoCompra.COMPRADO) {
                // Use valor_real if present
                data[key].realized += (item.valor_real || item.valor_estimado);
            }
        });

        return data;
    }

    /**
     * Generates a Priority Score for items
     */
    static calculatePrioritization(items: PlannedPurchase[], monthlyIncome: number) {
        // We only rank "Planejado" or "Aprovado"
        const candidates = items.filter(i => i.estado === EstadoCompra.PLANEJADO || i.estado === EstadoCompra.APROVADO);

        return candidates.map(item => {
            let score = 0;
            const reasons: string[] = [];

            // 1. User Priority (1-5)
            // Assuming higher number is higher priority? Or 1 is high? 
            // Usually 1=High. Let's assume user field 'prioridade' 1=High, 5=Low.
            // Inversion: (6 - prioridade) * 10. Max 50 points.
            const pPoints = (6 - item.prioridade) * 10;
            score += pPoints;
            reasons.push(`Prioridade Manual ${item.prioridade} (+${pPoints})`);

            // 2. Category Weight
            // Casa/Saude/Necessidade = High
            if (['casa', 'saude', 'necessidade'].includes(item.categoria) || item.tipo_gasto === 'necessidade') {
                score += 20;
                reasons.push("Categoria Essencial (+20)");
            }

            // 3. Impact relative to Income
            const impact = item.valor_estimado / monthlyIncome;
            if (impact < 0.10) {
                // Low impact, easier to buy
                score += 5;
                reasons.push("Baixo impacto no orçamento (+5)");
            } else if (impact > 0.50) {
                // High impact, maybe lower priority unless essential?
                // Let's bias towards "Feasible" items for now OR "Critical" items.
                // Usually prioritization means "What SHOULD I buy".
                // We'll leave it neutral for now.
            }

            // Return enriched object
            // Note: We need to cast or extend the type if TS complains, but for now we return a fresh object 
            // that the caller (Service) will simply pass to frontend.
            return {
                ...item,
                ai_score: score,
                ai_reasoning: reasons
            };
        }).sort((a, b) => b.ai_score - a.ai_score);
    }

    /**
     * Generates Smart Alerts
     */
    static generateSmartAlerts(items: PlannedPurchase[], monthlyData: any, monthlyIncome: number): string[] {
        const alerts: string[] = [];

        // 1. Check for months with > 80% income committed
        Object.entries(monthlyData).forEach(([month, data]: [string, any]) => {
            if (monthlyIncome > 0 && data.total > (monthlyIncome * 0.8)) {
                alerts.push(`Mês ${month}: Comprometimento crítico detectado (${Math.round((data.total / monthlyIncome) * 100)}% da renda).`);
            }
        });

        // 3. Check for Stagnant Items
        const now = new Date();
        items.forEach(item => {
            if (item.estado === EstadoCompra.PLANEJADO) {
                const diffTime = Math.abs(now.getTime() - new Date(item.data_planejada_compra).getTime());
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                if (diffDays > 90) {
                    alerts.push(`Item "${item.nome}" está estagnado há > 90 dias.`);
                }
            }
        });

        return alerts;
    }
}
