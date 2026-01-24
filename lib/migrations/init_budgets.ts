
import pool from "@/lib/db";

export async function createBudgetsTable() {
    const client = await pool.connect();
    try {
        await client.query(`
      CREATE TABLE IF NOT EXISTS orcamentos (
        categoria TEXT PRIMARY KEY,
        valor_mensal DECIMAL(10, 2) DEFAULT 0
      );
    `);

        // Seed default categories if empty
        const res = await client.query("SELECT count(*) FROM orcamentos");
        if (parseInt(res.rows[0].count) === 0) {
            const categories = ['roupas', 'moveis', 'cosmeticos', 'eletronicos', 'casa', 'lazer', 'saude', 'outros'];
            for (const cat of categories) {
                await client.query("INSERT INTO orcamentos (categoria, valor_mensal) VALUES ($1, 0)", [cat]);
            }
        }

        console.log("Table 'orcamentos' ensured.");
    } catch (error) {
        console.error("Error creating table:", error);
        throw error;
    } finally {
        client.release();
    }
}




