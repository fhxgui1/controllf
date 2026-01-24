
import { FinanceRepository, Entrada, OrcamentoConfig } from "@/lib/repositories/FinanceRepository";

export class FinanceService {
    private repo: FinanceRepository;

    constructor() {
        this.repo = new FinanceRepository();
    }

    async getDashboardData() {
        const entradas = await this.repo.getEntradas();
        const orcamentos = await this.repo.getOrcamentos();
        const totalReceita = await this.repo.getTotalReceitaRecorrente();

        // Calculate absolute values for display
        const distribution = orcamentos.map(o => ({
            ...o,
            valor_calculado: totalReceita * (o.porcentagem / 100)
        }));

        return {
            entradas,
            orcamentos: distribution,
            totalReceita
        };
    }

    async addEntrada(data: Omit<Entrada, 'id'>) {
        return this.repo.addEntrada(data);
    }

    async deleteEntrada(id: number) {
        return this.repo.deleteEntrada(id);
    }

    async updateDistribution(items: { categoria: string; porcentagem: number }[]) {
        // Also update the static 'valor_mensal' in DB for backward compatibility 
        // with the Planner repository that reads 'valor_mensal'? 
        // Actually, I should update Planner Repo to read percentages. 
        // But for robustness, let's update 'valor_mensal' here too.

        const totalReceita = await this.repo.getTotalReceitaRecorrente();

        // This loop is fine for small number of categories (8)
        for (const item of items) {
            await this.repo.updateOrcamento(item.categoria, item.porcentagem);
            // Optional: update 'valor_mensal' column for redundancy if needed, 
            // but I will primary switch the read logic.
        }
        return true;
    }
}
