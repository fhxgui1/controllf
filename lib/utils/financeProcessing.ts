import { PlannedPurchase, CategoriaCompra, TipoGasto } from "@/lib/domain/types";

export type FinancialArea =
    | 'Sobrevivência'
    | 'Manutenção da vida'
    | 'Crescimento'
    | 'Experiência'
    | 'Dopamina / Supérfluo'
    | 'Outros';

export interface AreaSummary {
    area: FinancialArea;
    total: number;
    planned: number;
    executed: number;
    items: PlannedPurchase[];
    description: string;
    icon: string;
    color: string; // Tailwind bg color for the card/bar
    targetPercent: number; // Recommended % of income
}

export const AREA_DESCRIPTIONS: Record<FinancialArea, string> = {
    'Sobrevivência': 'Custo de existir',
    'Manutenção da vida': 'Qualidade / Funcional',
    'Crescimento': 'Futuro / Capacidade',
    'Experiência': 'Memória / Lazer',
    'Dopamina / Supérfluo': 'Supérfluo / Impulso',
    'Outros': 'Não categorizado'
};

export const AREA_ICONS: Record<FinancialArea, string> = {
    'Sobrevivência': '🏠',
    'Manutenção da vida': '🛠️',
    'Crescimento': '🚀',
    'Experiência': '🎉',
    'Dopamina / Supérfluo': '🍔',
    'Outros': '❓'
};

// Updated Colors to be more solid for graphs
export const AREA_COLORS: Record<FinancialArea, string> = {
    'Sobrevivência': 'bg-red-500',
    'Manutenção da vida': 'bg-blue-500',
    'Crescimento': 'bg-green-500',
    'Experiência': 'bg-purple-500',
    'Dopamina / Supérfluo': 'bg-yellow-500',
    'Outros': 'bg-gray-500'
};

// Recommended Budget Distribution (Heuristic)
export const AREA_TARGETS: Record<FinancialArea, number> = {
    'Sobrevivência': 50, // 50% for needs
    'Manutenção da vida': 10,
    'Crescimento': 20, // 20% savings/growth
    'Experiência': 10,
    'Dopamina / Supérfluo': 10, // Max 10% waste
    'Outros': 0
};

export function categorizeItem(item: PlannedPurchase): FinancialArea {
    if (item.tipo_gasto === TipoGasto.INVESTIMENTO_PESSOAL) return 'Crescimento';

    if (item.tipo_gasto === TipoGasto.NECESSIDADE) {
        if (['casa', 'outros'].includes(item.categoria)) return 'Sobrevivência';
        if (item.categoria === CategoriaCompra.SAUDE) return 'Manutenção da vida';
        if (['roupas', 'cosmeticos', 'moveis'].includes(item.categoria)) return 'Manutenção da vida';
        return 'Sobrevivência';
    }

    if (item.tipo_gasto === TipoGasto.DESEJO) {
        if (item.categoria === CategoriaCompra.LAZER) return 'Experiência';
        return 'Dopamina / Supérfluo';
    }

    return 'Outros';
}

export function calculateFinancialAreas(items: PlannedPurchase[]): AreaSummary[] {
    const map: Record<FinancialArea, AreaSummary> = {
        'Sobrevivência': { area: 'Sobrevivência', total: 0, planned: 0, executed: 0, items: [], description: AREA_DESCRIPTIONS['Sobrevivência'], icon: AREA_ICONS['Sobrevivência'], color: AREA_COLORS['Sobrevivência'], targetPercent: AREA_TARGETS['Sobrevivência'] },
        'Manutenção da vida': { area: 'Manutenção da vida', total: 0, planned: 0, executed: 0, items: [], description: AREA_DESCRIPTIONS['Manutenção da vida'], icon: AREA_ICONS['Manutenção da vida'], color: AREA_COLORS['Manutenção da vida'], targetPercent: AREA_TARGETS['Manutenção da vida'] },
        'Crescimento': { area: 'Crescimento', total: 0, planned: 0, executed: 0, items: [], description: AREA_DESCRIPTIONS['Crescimento'], icon: AREA_ICONS['Crescimento'], color: AREA_COLORS['Crescimento'], targetPercent: AREA_TARGETS['Crescimento'] },
        'Experiência': { area: 'Experiência', total: 0, planned: 0, executed: 0, items: [], description: AREA_DESCRIPTIONS['Experiência'], icon: AREA_ICONS['Experiência'], color: AREA_COLORS['Experiência'], targetPercent: AREA_TARGETS['Experiência'] },
        'Dopamina / Supérfluo': { area: 'Dopamina / Supérfluo', total: 0, planned: 0, executed: 0, items: [], description: AREA_DESCRIPTIONS['Dopamina / Supérfluo'], icon: AREA_ICONS['Dopamina / Supérfluo'], color: AREA_COLORS['Dopamina / Supérfluo'], targetPercent: AREA_TARGETS['Dopamina / Supérfluo'] },
        'Outros': { area: 'Outros', total: 0, planned: 0, executed: 0, items: [], description: AREA_DESCRIPTIONS['Outros'], icon: AREA_ICONS['Outros'], color: AREA_COLORS['Outros'], targetPercent: AREA_TARGETS['Outros'] }
    };

    items.forEach(item => {
        const area = categorizeItem(item);
        const val = Number(item.valor_estimado) || 0;
        map[area].total += val;
        map[area].items.push(item);

        // Breakdown Planned vs Executed
        if (item.estado === 'planejado') {
            map[area].planned += val;
        } else if (['aprovado', 'comprado', 'pagando'].includes(item.estado)) {
            map[area].executed += val;
        }
    });

    return Object.values(map);
}
/*


crie uma imagem que simbolize essa frase e coloque essa mesma frase na imagem:
Seja alguém que você admira. Faça coisas que provem, para você , o seu valor.
essa frase deve estar escrita como se fosse uma legenda de filme


crie uma imagem nessa estetica :(
deve passar a sensação de :
“Eu faço mesmo quando não tô motivado.”,
Rotina que ninguém vê
Nada “instagramável demais”
Disciplina é seca, não é chamativa.
Disciplina não é intensidade. É presença repetida.

Ambiente :
Pouca luz (amanhecer ou noite)
Escritorio de luxo vazio, 
relógio marcando 5–6h, 
notebook aberto e segundo monitor,
café ao lado, tela com código ou dashboard financeiro

Enquadramento ideal:
Plano médio  (não close no rosto)
Postura firme, concentrada

)

*/