
import pool from "@/lib/db";

export async function addDashboardFlagColumn() {
    const client = await pool.connect();
    try {
        await client.query(`
      ALTER TABLE compras_planejadas 
      ADD COLUMN IF NOT EXISTS exibir_dashboard BOOLEAN DEFAULT TRUE;
    `);
        console.log("Column 'exibir_dashboard' added.");
    } catch (error) {
        console.error("Error creating column:", error);
        throw error;
    } finally {
        client.release();
    }
}
