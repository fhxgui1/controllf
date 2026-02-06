
import { PlannedPurchaseRepository } from "@/lib/repositories/PlannedPurchaseRepository";
import { PlannedPurchase, EstadoCompra, FormaPagamento } from "@/lib/domain/types";
import pool from "@/lib/db";
import { addMonths } from "date-fns";
import { FinanceEngine } from "@/lib/engines/FinanceEngine";

export class PlannedPurchaseService {
    private repo: PlannedPurchaseRepository;

    constructor() {
        this.repo = new PlannedPurchaseRepository();
    }

    async create(data: PlannedPurchase) {
        // Business Rule: Defaults
        if (!data.numero_parcelas || data.numero_parcelas < 1) {
            data.numero_parcelas = 1;
        }
        if (data.forma_pagamento === FormaPagamento.AVISTA) {
            data.numero_parcelas = 1;
        }
        return this.repo.create(data);
    }

    async update(id: number, data: Partial<PlannedPurchase>) {
        return this.repo.update(id, data);
    }

    async getAll(filters?: { estado?: string; categoria?: string }) {
        return this.repo.findAll(filters);
    }



    async getDashboardData(source: string = 'planejado', year: number = new Date().getFullYear(), simulationItems: PlannedPurchase[] = []) {
        // 1. Fetch Raw Data
        const raw = await this.repo.getDashboardMetrics(source, year);

        // 2. Calculate KPIs (Engine)
        // Note: We use ALL items for Income Commitment logic, effectively calculating "Real Financial Health"
        const kpis = FinanceEngine.calculateKPIs(raw.totalIncome, raw.allItems);

        // 3. Project Cashflow (Charts)
        // Uses the VIEW filtered items + Simulation items
        const monthlyData = FinanceEngine.projectCashflow(raw.viewItems, year, simulationItems);

        // Transform for Recharts
        const sortedMonths = Object.keys(monthlyData).sort();
        const monthlyImpact = sortedMonths.map(month => ({
            month,
            total: monthlyData[month].total,
            ...monthlyData[month].categories,
            budget: raw.totalMonthlyBudget, // This is static per month
            categoryBudgets: raw.budgets
        }));

        // 4. Discipline Score
        const discipline = FinanceEngine.calculateDisciplineScore(raw.allItems);

        // 5. Insights & Alerts
        const alerts = FinanceEngine.generateSmartAlerts(raw.allItems, monthlyData, raw.totalIncome);
        const planVsRealized = FinanceEngine.calculatePlanVsRealized(raw.allItems, year);
        const prioritization = FinanceEngine.calculatePrioritization(raw.allItems, raw.totalIncome);

        return {
            monthlyImpact,
            kpis,
            discipline,
            insights: alerts,
            budgets: raw.budgets,
            planVsRealized: Object.entries(planVsRealized).map(([k, v]) => ({ month: k, ...v })),
            prioritization
        };
    }

    async approvePurchase(id: number) {
        return this.repo.update(id, { estado: EstadoCompra.APROVADO, exibir_dashboard: false } as any);
    }

    async markAsPurchased(id: number, finalValue: number, dataReal: Date) {
        const purchase = await this.repo.findById(id);
        if (!purchase) throw new Error("Compra não encontrada");

        if (purchase.estado === EstadoCompra.COMPRADO) {
            throw new Error("Compra já processada anteriormente.");
        }

        const client = await pool.connect();

        try {
            await client.query("BEGIN"); // Transaction start

            // 1. Update State
            // Rule: Always COMPRADO in DB, Frontend handles "Pagando" display logic
            await client.query(
                `UPDATE compras_planejadas 
         SET estado = $1, valor_real = $2, data_criacao = NOW() 
         WHERE id = $3`,
                [EstadoCompra.COMPRADO, finalValue, id]
            );

            // 2. Generate Ledgers (Registros)
            const numParcelas = purchase.forma_pagamento === FormaPagamento.PARCELADO ? (purchase.numero_parcelas || 1) : 1;
            const valorParcela = finalValue / numParcelas;

            for (let i = 0; i < numParcelas; i++) {
                const dataVencimento = addMonths(new Date(dataReal), i);
                const tituloParcela = numParcelas > 1
                    ? `${purchase.nome} (${i + 1}/${numParcelas})`
                    : purchase.nome;

                await client.query(
                    `INSERT INTO registros (titulo, descricao, valor, area, created_at) 
           VALUES ($1, $2, $3, $4, $5)`,
                    [
                        tituloParcela,
                        `Compra planejada (ID: ${purchase.id}) - ${purchase.tipo_gasto}`,
                        valorParcela,
                        purchase.categoria, // assuming categories match roughly, or use 'outros'
                        dataVencimento.toISOString()
                    ]
                );
            }

            await client.query("COMMIT");
            return true;

        } catch (error) {
            await client.query("ROLLBACK");
            console.error("Failed to process purchase:", error);
            throw error;
        } finally {
            client.release();
        }
    }

    async cancelPurchase(id: number) {
        return this.repo.update(id, { estado: EstadoCompra.CANCELADO });
    }

    async delete(id: number) {
        return this.repo.delete(id);
    }
}
