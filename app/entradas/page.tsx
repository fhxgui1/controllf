
"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, Save, ArrowRight, DollarSign, RefreshCw, Wallet, List as ListIcon, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import Link from "next/link";

type Entrada = {
    id: number;
    nome: string;
    valor: number;
    tipo: 'fixa' | 'extra';
};

type Orcamento = {
    categoria: string;
    porcentagem: number;
    valor_calculado: number;
};

export default function EntradasPage() {
    const [entradas, setEntradas] = useState<Entrada[]>([]);
    const [orcamentos, setOrcamentos] = useState<Orcamento[]>([]);
    const [totalReceita, setTotalReceita] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    // Form
    const [newName, setNewName] = useState("");
    const [newValue, setNewValue] = useState("");
    const [newType, setNewType] = useState<'fixa' | 'extra'>('fixa');

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const res = await fetch("/api/financas");
            const json = await res.json();
            if (json.success) {
                setEntradas(json.data.entradas);
                setOrcamentos(json.data.orcamentos);
                setTotalReceita(json.data.totalReceita);
            }
        } catch (e) { console.error(e); } finally { setIsLoading(false); }
    };

    const handleAddEntrada = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newName || !newValue) return;

        try {
            const res = await fetch("/api/financas", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: 'add_entrada',
                    nome: newName,
                    valor: parseFloat(newValue),
                    tipo: newType
                })
            });
            if (res.ok) {
                setNewName("");
                setNewValue("");
                fetchData();
            }
        } catch (e) {
            alert("Erro ao adicionar entrada");
        }
    };

    const handleDeleteEntrada = async (id: number) => {
        if (!confirm("Remover esta entrada?")) return;
        try {
            await fetch(`/api/financas?id=${id}`, { method: "DELETE" });
            fetchData();
        } catch (e) { alert("Erro ao deletar"); }
    };

    const handleBudgetChange = (cat: string, pct: number) => {
        setOrcamentos(prev => prev.map(o => {
            if (o.categoria === cat) {
                return { ...o, porcentagem: pct, valor_calculado: totalReceita * (pct / 100) };
            }
            return o;
        }));
    };

    const handleSaveBudget = async () => {
        setIsSaving(true);
        try {
            await fetch("/api/financas", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: 'update_dist',
                    items: orcamentos.map(o => ({ categoria: o.categoria, porcentagem: o.porcentagem }))
                })
            });
            alert("Distribuição salva com sucesso!");
        } catch (e) {
            alert("Erro ao salvar");
        } finally {
            setIsSaving(false);
        }
    };

    const totalPorcentagem = orcamentos.reduce((acc, curr) => acc + curr.porcentagem, 0);

    return (
        <div className="min-h-screen bg-zinc-950 text-zinc-100 p-4 md:p-8 font-sans">
            <div className="max-w-7xl mx-auto space-y-8">

                {/* Header */}
                <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
                            Gestão de Entradas
                        </h1>
                        <p className="text-zinc-400 text-sm">Defina sua renda recorrente e distribua seu orçamento</p>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="bg-zinc-900 border border-zinc-700 px-4 py-2 rounded-lg flex items-center gap-3">
                            <div className="p-2 bg-emerald-500/10 text-emerald-500 rounded-full">
                                <Wallet className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-xs text-zinc-500 uppercase font-bold">Renda Vital Recorrente</p>
                                <p className="text-xl font-bold text-emerald-400">
                                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalReceita)}
                                </p>
                            </div>
                        </div>

                        <Link href="/planejamento" className="bg-zinc-800 hover:bg-zinc-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium transition-colors text-sm">
                            Ir para Planejamento <ArrowRight className="w-4 h-4" />
                        </Link>
                        <Link href="/" className="bg-zinc-800 hover:bg-zinc-700 text-white px-4 py-2 rounded-lg font-medium transition-colors text-sm">
                            Voltar
                        </Link>
                    </div>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Left: Incomes */}
                    <div className="space-y-6">
                        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
                            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                                <DollarSign className="text-emerald-500" /> Novas Entradas
                            </h3>

                            <form onSubmit={handleAddEntrada} className="flex flex-col gap-4 mb-8 border-b border-zinc-800 pb-8">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <input
                                        type="text" placeholder="Descrição (ex: Salário)"
                                        value={newName} onChange={e => setNewName(e.target.value)}
                                        className="bg-zinc-950 border border-zinc-700 rounded p-2 text-sm text-white focus:border-emerald-500 outline-none"
                                    />
                                    <input
                                        type="number" step="0.01" placeholder="Valor (R$)"
                                        value={newValue} onChange={e => setNewValue(e.target.value)}
                                        className="bg-zinc-950 border border-zinc-700 rounded p-2 text-sm text-white focus:border-emerald-500 outline-none"
                                    />
                                    <select
                                        value={newType} onChange={e => setNewType(e.target.value as 'fixa' | 'extra')}
                                        className="bg-zinc-950 border border-zinc-700 rounded p-2 text-sm text-white focus:border-emerald-500 outline-none"
                                    >
                                        <option value="fixa">Recorrente (Mensal)</option>
                                        <option value="extra">Pontual (Extra)</option>
                                    </select>
                                </div>
                                <button className="self-end bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2">
                                    <Plus className="w-4 h-4" /> Adicionar
                                </button>
                            </form>

                            <div className="space-y-2">
                                <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Histórico de Entradas</h4>
                                {entradas.length === 0 ? (
                                    <p className="text-zinc-500 text-sm italic">Nenhuma entrada registrada.</p>
                                ) : (
                                    entradas.map(e => (
                                        <div key={e.id} className="flex items-center justify-between p-3 bg-zinc-950/50 rounded-lg border border-zinc-800 hover:border-zinc-700 transition-colors">
                                            <div className="flex items-center gap-3">
                                                <div className={cn("p-2 rounded-full", e.tipo === 'fixa' ? "bg-blue-500/10 text-blue-400" : "bg-purple-500/10 text-purple-400")}>
                                                    {e.tipo === 'fixa' ? <RefreshCw className="w-4 h-4" /> : <DollarSign className="w-4 h-4" />}
                                                </div>
                                                <div>
                                                    <p className="font-medium text-zinc-200">{e.nome}</p>
                                                    <p className="text-xs text-zinc-500 capitalize">{e.tipo === 'fixa' ? 'Recorrente' : 'Extra'}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-4">
                                                <span className="font-mono text-emerald-400 font-medium">
                                                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(e.valor)}
                                                </span>
                                                <button onClick={() => handleDeleteEntrada(e.id)} className="text-zinc-600 hover:text-red-400 transition-colors">
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right: Budget Distribution */}
                    <div className="space-y-6">
                        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 h-full flex flex-col">
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-lg font-bold flex items-center gap-2">
                                    <ListIcon className="text-cyan-500" /> Distribuição do Orçamento
                                </h3>
                                <div className={cn("text-sm font-bold px-3 py-1 rounded-full", totalPorcentagem > 100 ? "bg-red-500/10 text-red-500" : "bg-emerald-500/10 text-emerald-500")}>
                                    Total: {totalPorcentagem.toFixed(0)}%
                                </div>
                            </div>

                            <div className="flex-1 space-y-6 overflow-y-auto max-h-[600px] pr-2 custom-scrollbar">
                                {orcamentos.map(orc => (
                                    <div key={orc.categoria} className="space-y-2">
                                        <div className="flex justify-between items-end">
                                            <span className="text-sm font-medium capitalize text-zinc-300">{orc.categoria}</span>
                                            <div className="text-right">
                                                <span className="text-sm font-bold text-white block">{orc.porcentagem}%</span>
                                                <span className="text-xs text-zinc-500 block">
                                                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(orc.valor_calculado)}
                                                </span>
                                            </div>
                                        </div>
                                        <input
                                            type="range" min="0" max="100" step="5"
                                            value={orc.porcentagem}
                                            onChange={(e) => handleBudgetChange(orc.categoria, Number(e.target.value))}
                                            className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-500 hover:accent-cyan-400"
                                        />
                                    </div>
                                ))}
                            </div>

                            <div className="mt-8 pt-6 border-t border-zinc-800 flex justify-end">
                                <button
                                    onClick={handleSaveBudget}
                                    disabled={isSaving}
                                    className="bg-cyan-600 hover:bg-cyan-500 text-white px-8 py-3 rounded-xl font-bold shadow-lg shadow-cyan-900/20 flex items-center gap-2 transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:scale-100"
                                >
                                    {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                                    Salvar Distribuição
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
