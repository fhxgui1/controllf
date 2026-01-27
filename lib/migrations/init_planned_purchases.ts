
import pool from "@/lib/db";
import { PlannedPurchase } from "@/lib/domain/types";

export async function createPlannedPurchasesTable() {
    const client = await pool.connect();
    try {
        await client.query(`
      CREATE TABLE IF NOT EXISTS compras_planejadas (
        id SERIAL PRIMARY KEY,
        nome TEXT NOT NULL,
        categoria TEXT NOT NULL,
        tipo_gasto TEXT NOT NULL,
        valor_estimado DECIMAL(10, 2) NOT NULL,
        valor_real DECIMAL(10, 2),
        prioridade INT NOT NULL CHECK (prioridade BETWEEN 1 AND 5),
        recorrencia TEXT NOT NULL,
        forma_pagamento TEXT NOT NULL,
        numero_parcelas INT DEFAULT 1,
        data_planejada_compra DATE NOT NULL,
        pode_adiar BOOLEAN DEFAULT FALSE,
        estado TEXT NOT NULL DEFAULT 'planejado',
        data_criacao TIMESTAMP DEFAULT NOW()
      );
    `);
        console.log("Table 'compras_planejadas' created or already exists.");
    } catch (error) {
        console.error("Error creating table:", error);
        throw error;
    } finally {
        client.release();
    }
}
