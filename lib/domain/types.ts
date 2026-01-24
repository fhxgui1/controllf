
export enum CategoriaCompra {
    ROUPAS = 'roupas',
    MOVEIS = 'moveis',
    COSMETICOS = 'cosmeticos',
    ELETRONICOS = 'eletronicos',
    CASA = 'casa',
    LAZER = 'lazer',
    SAUDE = 'saude',
    OUTROS = 'outros'
}

export enum TipoGasto {
    NECESSIDADE = 'necessidade',
    DESEJO = 'desejo',
    INVESTIMENTO_PESSOAL = 'investimento_pessoal'
}

export enum Recorrencia {
    UNICO = 'unico',
    ESPORADICO = 'esporadico',
    RECORRENTE_PLANEJADO = 'recorrente_planejado'
}

export enum FormaPagamento {
    AVISTA = 'avista',
    PARCELADO = 'parcelado'
}

export enum EstadoCompra {
    PLANEJADO = 'planejado',
    APROVADO = 'aprovado',
    PAGANDO = 'pagando',
    COMPRADO = 'comprado',
    CANCELADO = 'cancelado'
}

export interface PlannedPurchase {
    id?: number;
    nome: string;
    categoria: CategoriaCompra;
    tipo_gasto: TipoGasto;
    valor_estimado: number;
    valor_real?: number;
    prioridade: number; // 1-5
    recorrencia: Recorrencia;
    forma_pagamento: FormaPagamento;
    numero_parcelas?: number;
    data_planejada_compra: Date | string;
    pode_adiar: boolean;
    estado: EstadoCompra;
    data_criacao?: Date | string;
}
