"use client";

import { useState, useRef } from "react";
import { Mic, Square, Save, Loader2, DollarSign, Tag, FileText, Layers } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Home() {
  const [isRecording, setIsRecording] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [formData, setFormData] = useState({
    area: "alimentacao",
    valor: "",
    titulo: "",
    descricao: "",
  });

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      chunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: "audio/mp3" });
        await sendAudio(audioBlob);

        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      setStatusMessage("Gravando... Fale os detalhes da despesa.");
    } catch (err) {
      console.error("Error accessing microphone:", err);
      setStatusMessage("Erro ao acessar o microfone. Verifique as permissões.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setStatusMessage("Processando áudio...");
    }
  };

  const sendAudio = async (audioBlob: Blob) => {
    setIsLoading(true);
    const form = new FormData();
    form.append("file", audioBlob, "recording.mp3");

    try {
      const response = await fetch("/api/registro", {
        method: "POST",
        body: form,
      });

      if (!response.ok) throw new Error("Falha ao enviar áudio");

      const result = await response.json();
      if (result.success) {
        setStatusMessage(`Salvo! ${result.data.titulo} - R$ ${result.data.valor}`);
        setFormData({
          area: "alimentacao",
          valor: "",
          titulo: "",
          descricao: "",
        });
      } else {
        setStatusMessage("Erro ao processar áudio: " + result.message);
      }
    } catch (error) {
      console.error(error);
      setStatusMessage("Erro ao enviar. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setStatusMessage("Enviando...");

    try {
      const form = new FormData();
      form.append("data", JSON.stringify(formData));

      const response = await fetch("/api/registro", {
        method: "POST",
        body: form,
      });

      if (!response.ok) {
        const result = await response.json().catch(() => ({ message: "Falha ao salvar (Erro desconhecido)" }));
        throw new Error(result.message || "Falha ao salvar");
      }

      const result = await response.json();
      if (result.success) {
        setStatusMessage("Registro salvo com sucesso!");
        setFormData({ area: "alimentacao", valor: "", titulo: "", descricao: "" });
      } else {
        setStatusMessage("Erro ao salvar: " + result.message);
      }
    } catch (error) {
      console.error(error);
      setStatusMessage("Erro de conexão.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl shadow-xl overflow-hidden">
        {/* Header */}
        <header className="bg-zinc-900 border-b border-zinc-800 p-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
              Registro Financeiro
            </h1>
            <p className="text-zinc-400 text-sm mt-1">Adicione gastos ou use sua voz</p>
          </div>
          <div className="flex gap-4">
            <a href="/entradas" className="text-sm font-medium text-emerald-400 hover:text-emerald-300 transition-colors">
              Entradas
            </a>
            <a href="/planejamento" className="text-sm font-medium text-emerald-400 hover:text-emerald-300 transition-colors">
              Planejamento
            </a>
            <a href="/mensal" className="text-sm font-medium text-emerald-400 hover:text-emerald-300 transition-colors">
              Relatório Mensal
            </a>
            <a href="/dashboard" className="text-sm font-medium text-emerald-400 hover:text-emerald-300 transition-colors">
              Dashboard
            </a>
          </div>
        </header>

        <div className="p-6 space-y-6">
          {/* Audio Section */}
          <div className="flex flex-col items-center justify-center p-6 bg-zinc-950/50 rounded-xl border border-dashed border-zinc-800 hover:border-zinc-700 transition-colors">
            <div className="relative group">
              <button
                onClick={isRecording ? stopRecording : startRecording}
                disabled={isLoading}
                className={cn(
                  "w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg",
                  isRecording
                    ? "bg-red-500 hover:bg-red-600 animate-pulse"
                    : "bg-zinc-800 hover:bg-zinc-700 text-emerald-400 border border-zinc-700"
                )}
              >
                {isRecording ? <Square className="w-6 h-6 fill-current" /> : <Mic className="w-8 h-8" />}
              </button>
            </div>
            <p className={cn("mt-4 text-sm font-medium transition-colors", isRecording ? "text-red-400" : "text-zinc-500")}>
              {isRecording ? "Gravando... Toque para parar" : "Toque n o microfone para gravar"}
            </p>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-zinc-800" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-zinc-900 px-2 text-zinc-500">Ou preencha manualmente</span>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300 flex items-center gap-2">
                <Layers className="w-4 h-4 text-zinc-500" /> Área
              </label>
              <select
                name="area"
                value={formData.area}
                onChange={handleInputChange}
                className="w-full h-12 bg-zinc-950 border border-zinc-800 rounded-lg px-3 text-zinc-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all appearance-none"
              >
                <option value="alimentacao">Alimentação</option>
                <option value="transporte">Transporte</option>
                <option value="lazer">Lazer</option>
                <option value="saude">Saúde</option>
                <option value="educacao">Educação</option>
                <option value="contas">Contas Fixas</option>
                <option value="outros">Outros</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Value */}
              <div className="space-y-2 col-span-1">
                <label className="text-sm font-medium text-zinc-300 flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-zinc-500" /> Valor
                </label>
                <input
                  type="number"
                  name="valor"
                  step="0.01"
                  placeholder="0.00"
                  value={formData.valor}
                  onChange={handleInputChange}
                  className="w-full h-12 bg-zinc-950 border border-zinc-800 rounded-lg px-3 text-zinc-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all placeholder:text-zinc-700"
                />
              </div>

              {/* Title */}
              <div className="space-y-2 col-span-1">
                <label className="text-sm font-medium text-zinc-300 flex items-center gap-2">
                  <Tag className="w-4 h-4 text-zinc-500" /> Título
                </label>
                <input
                  type="text"
                  name="titulo"
                  placeholder="Ex: Almoço"
                  value={formData.titulo}
                  onChange={handleInputChange}
                  className="w-full h-12 bg-zinc-950 border border-zinc-800 rounded-lg px-3 text-zinc-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all placeholder:text-zinc-700"
                />
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300 flex items-center gap-2">
                <FileText className="w-4 h-4 text-zinc-500" /> Descrição
              </label>
              <textarea
                name="descricao"
                rows={3}
                placeholder="Detalhes opcionais..."
                value={formData.descricao}
                onChange={handleInputChange}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-zinc-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all placeholder:text-zinc-700 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Processando...
                </>
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  Salvar Registro
                </>
              )}
            </button>
          </form>
        </div>

        {/* Status Bar */}
        <div className="bg-zinc-950 p-4 border-t border-zinc-800 min-h-[3.5rem] flex items-center justify-center text-center">
          {statusMessage && (
            <p className="text-sm text-emerald-400 animate-in fade-in slide-in-from-bottom-2">
              {statusMessage}
            </p>
          )}
        </div>
      </div >
    </div >
  );
}
