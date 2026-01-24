
import pool from "@/lib/db";

export type Entrada = {
    id: number;
    nome: string;
    valor: number;
    tipo: 'fixa' | 'extra';
    created_at?: Date;
};

export type OrcamentoConfig = {
    categoria: string;
    porcentagem: number;
    valor_calculado?: number; // Calculated on the fly
};

export class FinanceRepository {
    async getEntradas(): Promise<Entrada[]> {
        const client = await pool.connect();
        try {
            const res = await client.query("SELECT * FROM entradas ORDER BY id DESC");
            return res.rows.map(r => ({
                ...r,
                valor: parseFloat(r.valor)
            }));
        } finally {
            client.release();
        }
    }

    async addEntrada(data: Omit<Entrada, 'id'>): Promise<Entrada> {
        const client = await pool.connect();
        try {
            const res = await client.query(
                "INSERT INTO entradas (nome, valor, tipo) VALUES ($1, $2, $3) RETURNING *",
                [data.nome, data.valor, data.tipo]
            );
            return res.rows[0];
        } finally {
            client.release();
        }
    }

    async deleteEntrada(id: number): Promise<void> {
        const client = await pool.connect();
        try {
            await client.query("DELETE FROM entradas WHERE id = $1", [id]);
        } finally {
            client.release();
        }
    }

    async getOrcamentos(): Promise<OrcamentoConfig[]> {
        const client = await pool.connect();
        try {
            const res = await client.query("SELECT * FROM orcamentos ORDER BY categoria ASC");
            return res.rows.map(r => ({
                categoria: r.categoria,
                porcentagem: parseFloat(r.porcentagem || '0')
            }));
        } finally {
            client.release();
        }
    }

    async updateOrcamento(categoria: string, porcentagem: number) {
        const client = await pool.connect();
        try {
            await client.query(
                "UPDATE orcamentos SET porcentagem = $1 WHERE categoria = $2",
                [porcentagem, categoria]
            );
        } finally {
            client.release();
        }
    }

    async getTotalReceitaRecorrente(): Promise<number> {
        const client = await pool.connect();
        try {
            const res = await client.query("SELECT SUM(valor) as total FROM entradas WHERE tipo = 'fixa'");
            return parseFloat(res.rows[0].total || '0');
        } finally {
            client.release();
        }
    }
}
