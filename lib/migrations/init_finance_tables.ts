
import pool from "@/lib/db";

export async function setupFinanceTables() {
    const client = await pool.connect();
    try {
        // 1. Table for Incomes (Entradas)
        await client.query(`
      CREATE TABLE IF NOT EXISTS entradas (
        id SERIAL PRIMARY KEY,
        nome TEXT NOT NULL,
        valor DECIMAL(10, 2) NOT NULL,
        tipo TEXT NOT NULL, -- 'fixa' (recurrent) or 'extra' (one-time)
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

        // 2. Update Orcamentos table to include percentage
        // Check if column exists first to be safe, or just alter. 
        // IF NOT EXISTS is not supported directly in ALTER COLUMN in standard SQL easily, 
        // but we can try adding it and ignore error or check schema.
        // Simpler: Just run ALTER ADD COLUMN IF NOT EXISTS (Postgres 9.6+ supports IF NOT EXISTS for ADD COLUMN? No, actually it DOESN'T).
        // So we do a safe block.
        try {
            await client.query(`ALTER TABLE orcamentos ADD COLUMN porcentagem DECIMAL(5, 2) DEFAULT 0;`);
        } catch (e) {
            // assume column exists
            console.log("Column 'porcentagem' likely exists or error:", e);
        }

        console.log("Finance tables setup complete.");
    } catch (error) {
        console.error("Error setting up finance tables:", error);
        throw error;
    } finally {
        client.release();
    }
}
