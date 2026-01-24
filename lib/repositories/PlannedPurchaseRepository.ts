import pool from "@/lib/db";
import { PlannedPurchase, EstadoCompra } from "@/lib/domain/types";

export class PlannedPurchaseRepository {

    async create(data: PlannedPurchase): Promise<PlannedPurchase> {
        const client = await pool.connect();
        try {
            const res = await client.query(
                `INSERT INTO compras_planejadas 
        (nome, categoria, tipo_gasto, valor_estimado, prioridade, recorrencia, forma_pagamento, numero_parcelas, data_planejada_compra, pode_adiar, estado) 
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) 
        RETURNING *`,
                [
                    data.nome,
                    data.categoria,
                    data.tipo_gasto,
                    data.valor_estimado,
                    data.prioridade,
                    data.recorrencia,
                    data.forma_pagamento,
                    data.numero_parcelas || 1,
                    data.data_planejada_compra,
                    data.pode_adiar,
                    data.estado || EstadoCompra.PLANEJADO
                ]
            );
            return res.rows[0];
        } finally {
            client.release();
        }
    }

    async update(id: number, data: Partial<PlannedPurchase>): Promise<PlannedPurchase> {
        const client = await pool.connect();
        try {
            // Build dynamic update query
            const fields = Object.keys(data).map((key, i) => `${key} = $${i + 2}`);
            const values = Object.values(data);

            const res = await client.query(
                `UPDATE compras_planejadas SET ${fields.join(", ")} WHERE id = $1 RETURNING *`,
                [id, ...values]
            );
            return res.rows[0];
        } finally {
            client.release();
        }
    }

    async findById(id: number): Promise<PlannedPurchase | null> {
        const client = await pool.connect();
        try {
            const res = await client.query(`SELECT * FROM compras_planejadas WHERE id = $1`, [id]);
            return res.rows[0] || null;
        } finally {
            client.release();
        }
    }

    async findAll(filters?: { estado?: string; categoria?: string }): Promise<PlannedPurchase[]> {
        const client = await pool.connect();
        try {
            let query = `SELECT * FROM compras_planejadas WHERE 1=1`;
            const values: any[] = [];
            let paramCount = 1;

            if (filters?.estado) {
                query += ` AND estado = $${paramCount++}`;
                values.push(filters.estado);
            }

            if (filters?.categoria) {
                query += ` AND categoria = $${paramCount++}`;
                values.push(filters.categoria);
            }

            query += ` ORDER BY data_planejada_compra ASC`;

            const res = await client.query(query, values);
            return res.rows;
        } finally {
            client.release();
        }
    }

    async delete(id: number): Promise<void> {
        const client = await pool.connect();
        try {
            await client.query(`DELETE FROM compras_planejadas WHERE id = $1`, [id]);
        } finally {
            client.release();
        }
    }

    async getDashboardMetrics(source: string = 'planejado', year: number = new Date().getFullYear()) {
        const client = await pool.connect();
        try {
            // 1. Fetch Budgets (Dynamic Calculation)
            let budgets: Record<string, number> = {};
            let totalMonthlyBudget = 0;
            let totalIncome = 0;
            try {
                const incRes = await client.query("SELECT SUM(valor) as total FROM entradas WHERE tipo = 'fixa'");
                totalIncome = parseFloat(incRes.rows[0].total || '0');

                const budgetsRes = await client.query("SELECT * FROM orcamentos");
                budgetsRes.rows.forEach(r => {
                    const pct = parseFloat(r.porcentagem || '0');
                    const val = totalIncome * (pct / 100);
                    budgets[r.categoria] = val;
                    totalMonthlyBudget += val;
                });
            } catch (e) { console.log("Orcamentos logic error", e); }

            // 2. Fetch Items based on Source
            // For Smart Dashboard, we might need ALL items to calculate KPIs (e.g. "Committed" needs 'pagando' even if view is 'planejado')
            // But for the specific "Impact Chart", we stick to the source filter?
            // CHANGE: We will fetch ALL items relevant to financial health, then filter in memory or return all.
            // To support "Risk Indicators", we need global context.

            const allItemsRes = await client.query("SELECT * FROM compras_planejadas");
            const allItems = allItemsRes.rows;

            // Filter for the specific VIEW (Chart)
            let viewItems = allItems;
            if (source === 'pagando') {
                viewItems = allItems.filter((i: any) => i.estado === 'comprado' && i.forma_pagamento === 'parcelado');
            } else if (source === 'comprado') {
                viewItems = allItems.filter((i: any) => i.estado === 'comprado');
            } else if (source === 'aprovado') {
                viewItems = allItems.filter((i: any) => i.estado === 'aprovado');
            } else {
                // Default Planejado (shows planned + approved + maybe active payments context?)
                // User requirement: "compras não concluídas" for "Total Planejado Futuro" KPI.
                viewItems = allItems.filter((i: any) => i.estado === 'planejado' && i.exibir_dashboard);
            }

            return {
                allItems, // Return ALL for KPIs
                viewItems, // Return filtered for Charts
                budgets,
                totalIncome,
                totalMonthlyBudget
            };

        } finally {
            client.release();
        }
    }
}
