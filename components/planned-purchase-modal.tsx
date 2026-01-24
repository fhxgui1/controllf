
"use client";

import { useState, useEffect } from "react";
import { PlannedPurchase, CategoriaCompra, TipoGasto, Recorrencia, FormaPagamento } from "@/lib/domain/types";
import { X, Save, Loader2, DollarSign, Calendar as CalendarIcon, List, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: Partial<PlannedPurchase>) => Promise<void>;
    initialData?: PlannedPurchase | null;
}

export function PlannedPurchaseModal({ isOpen, onClose, onSave, initialData }: ModalProps) {
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState<Partial<PlannedPurchase>>({});

    useEffect(() => {
        if (isOpen) {
            if (initialData) {
                setFormData({ ...initialData, data_planejada_compra: initialData.data_planejada_compra ? new Date(initialData.data_planejada_compra).toISOString().split('T')[0] : '' });
            } else {
                setFormData({
                    prioridade: 3,
                    numero_parcelas: 1,
                    forma_pagamento: FormaPagamento.AVISTA,
                    estado: 'planejado' as any,
                    categoria: CategoriaCompra.OUTROS,
                    tipo_gasto: TipoGasto.DESEJO,
                    recorrencia: Recorrencia.UNICO
                });
            }
        }
    }, [isOpen, initialData]);

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            await onSave(formData);
            onClose();
        } catch (error) {
            console.error(error);
            alert("Erro ao salvar.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;

        if (type === 'number') {
            setFormData(prev => ({ ...prev, [name]: parseFloat(value) }));
        } else if (type === 'checkbox') {
            setFormData(prev => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl animate-in zoom-in-95">
                <header className="flex items-center justify-between p-6 border-b border-zinc-800 sticky top-0 bg-zinc-900 z-10">
                    <h2 className="text-xl font-bold text-white">
                        {initialData ? "Editar Planejamento" : "Nova Compra Planejada"}
                    </h2>
                    <button onClick={onClose} className="p-2 hover:bg-zinc-800 rounded-full transition-colors">
                        <X className="w-5 h-5 text-zinc-400" />
                    </button>
                </header>

                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Nome */}
                        <div className="md:col-span-2 space-y-2">
                            <label className="text-sm font-medium text-zinc-400">O que você quer comprar?</label>
                            <input
                                required
                                name="nome"
                                value={formData.nome || ''}
                                onChange={handleChange}
                                placeholder="Ex: Novo Notebook, Viagem de Férias..."
                                className="w-full h-12 bg-zinc-950 border border-zinc-800 rounded-lg px-4 text-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition-all"
                            />
                        </div>

                        {/* Valor Estimado */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-zinc-400 flex items-center gap-2">
                                <DollarSign className="w-4 h-4" /> Valor Estimado
                            </label>
                            <input
                                required
                                type="number"
                                name="valor_estimado"
                                step="0.01"
                                value={formData.valor_estimado || ''}
                                onChange={handleChange}
                                className="w-full h-12 bg-zinc-950 border border-zinc-800 rounded-lg px-4 text-white focus:border-emerald-500 outline-none"
                            />
                        </div>

                        {/* Data Planejada */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-zinc-400 flex items-center gap-2">
                                <CalendarIcon className="w-4 h-4" /> Data Planejada
                            </label>
                            <input
                                required
                                type="date"
                                name="data_planejada_compra"
                                value={formData.data_planejada_compra as string || ''}
                                onChange={handleChange}
                                className="w-full h-12 bg-zinc-950 border border-zinc-800 rounded-lg px-4 text-white focus:border-emerald-500 outline-none [color-scheme:dark]"
                            />
                        </div>

                        {/* Categoria */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-zinc-400">Categoria</label>
                            <select
                                name="categoria"
                                value={formData.categoria}
                                onChange={handleChange}
                                className="w-full h-12 bg-zinc-950 border border-zinc-800 rounded-lg px-4 text-white focus:border-emerald-500 outline-none"
                            >
                                {Object.values(CategoriaCompra).map(c => (
                                    <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                                ))}
                            </select>
                        </div>

                        {/* Tipo Gasto */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-zinc-400">Tipo de Gasto</label>
                            <select
                                name="tipo_gasto"
                                value={formData.tipo_gasto}
                                onChange={handleChange}
                                className="w-full h-12 bg-zinc-950 border border-zinc-800 rounded-lg px-4 text-white focus:border-emerald-500 outline-none"
                            >
                                <option value="necessidade">Necessidade</option>
                                <option value="desejo">Desejo</option>
                                <option value="investimento_pessoal">Investimento Pessoal</option>
                            </select>
                        </div>

                        {/* Forma Pagamento */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-zinc-400">Pagamento</label>
                            <select
                                name="forma_pagamento"
                                value={formData.forma_pagamento}
                                onChange={handleChange}
                                className="w-full h-12 bg-zinc-950 border border-zinc-800 rounded-lg px-4 text-white focus:border-emerald-500 outline-none"
                            >
                                <option value="avista">À Vista</option>
                                <option value="parcelado">Parcelado</option>
                            </select>
                        </div>

                        {/* Parcelas (Condicional) */}
                        {formData.forma_pagamento === 'parcelado' && (
                            <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                                <label className="text-sm font-medium text-zinc-400">Nº Parcelas</label>
                                <input
                                    type="number"
                                    name="numero_parcelas"
                                    min="2"
                                    max="60"
                                    value={formData.numero_parcelas || 2}
                                    onChange={handleChange}
                                    className="w-full h-12 bg-zinc-950 border border-zinc-800 rounded-lg px-4 text-white focus:border-emerald-500 outline-none"
                                />
                            </div>
                        )}

                        {/* Prioridade */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-zinc-400 flex items-center justify-between">
                                Prioridade (1-5)
                                <span className={cn(
                                    "text-xs font-bold px-2 py-0.5 rounded",
                                    (formData.prioridade || 0) >= 4 ? "bg-red-500/20 text-red-500" : "bg-emerald-500/20 text-emerald-500"
                                )}>{formData.prioridade}</span>
                            </label>
                            <input
                                type="range"
                                name="prioridade"
                                min="1"
                                max="5"
                                value={formData.prioridade || 3}
                                onChange={handleChange}
                                className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                            />
                            <div className="flex justify-between text-xs text-zinc-600">
                                <span>Baixa</span>
                                <span>Alta</span>
                            </div>
                        </div>
                    </div>

                    <div className="pt-4 border-t border-zinc-800 flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="px-6 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium flex items-center gap-2 transition-colors disabled:opacity-50"
                        >
                            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                            Salvar Planejamento
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
