
import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import pool from "@/lib/db";

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY || "");

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();
        const file = formData.get("file") as File | null;
        const dataString = formData.get("data") as string | null;

        let expenseData = null;

        if (file) {
            // 1. Handle Audio with Google AI Studio
            if (!process.env.GEMINI_API_KEY && !process.env.NEXT_PUBLIC_GEMINI_API_KEY) {
                return NextResponse.json({ success: false, message: "API Key do Gemini não configurada." }, { status: 500 });
            }

            const arrayBuffer = await file.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            const base64Audio = buffer.toString("base64");

            const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

            const prompt = `
        Analise este áudio de uma despesa financeira.
        Extraia as seguintes informações em formato JSON estrito:
        - valor (número, ex: 10.50)
        - titulo (resumo curto)
        - descricao (detalhes)
        - area (uma destas opções: "alimentacao", "transporte", "lazer", "saude", "educacao", "contas", "outros"). Se não for claro, use "outros".

        Retorne APENAS o JSON, sem markdown code blocks.
      `;

            const result = await model.generateContent([
                prompt,
                {
                    inlineData: {
                        mimeType: file.type || "audio/mp3",
                        data: base64Audio
                    }
                }
            ]);

            const text = result.response.text();
            const jsonStr = text.replace(/```json|```/g, "").trim();

            try {
                expenseData = JSON.parse(jsonStr);
            } catch (e) {
                console.error("Failed to parse Gemini response:", text);
                return NextResponse.json({ success: false, message: "Não foi possível entender o áudio." });
            }

        } else if (dataString) {
            // 2. Handle Manual Data
            expenseData = JSON.parse(dataString);
        } else {
            return NextResponse.json({ success: false, message: "Nenhum dado enviado." }, { status: 400 });
        }

        // 3. Send to Neon Database
        if (expenseData) {
            const area = expenseData.area?.toLowerCase() || "outros";
            const valor = parseFloat(expenseData.valor) || 0;
            const titulo = expenseData.titulo || "Sem título";
            const descricao = expenseData.descricao || "";

            if (!process.env.DATABASE_URL) {
                return NextResponse.json({ success: false, message: "DATABASE_URL não configurada." }, { status: 500 });
            }

            const client = await pool.connect();

            try {
                // Ensure table exists (best effort for MVP)
                await client.query(`
                CREATE TABLE IF NOT EXISTS registros (
                    id SERIAL PRIMARY KEY,
                    titulo TEXT,
                    descricao TEXT,
                    valor DECIMAL(10, 2),
                    area TEXT,
                    created_at TIMESTAMP DEFAULT NOW()
                );
            `);

                const result = await client.query(
                    `INSERT INTO registros (titulo, descricao, valor, area) VALUES ($1, $2, $3, $4) RETURNING *`,
                    [titulo, descricao, valor, area]
                );

                const record = result.rows[0];

                // Synchronize with Planned Purchases (Mirroring)
                // Map 'area' (from audio/input) to 'categoria' (from PlannedPurchase types)
                const areaMap: Record<string, string> = {
                    'lazer': 'lazer',
                    'saude': 'saude',
                    'casa': 'casa',
                    'contas': 'casa',
                    'alimentacao': 'outros',
                    'transporte': 'outros',
                    'educacao': 'outros',
                    'outros': 'outros'
                };
                // Fallback to 'outros' if mapped key doesn't match
                let categoria = 'outros';
                if (areaMap[area]) categoria = areaMap[area];

                // If the expense comes from 'registro', we assume it's already realized (Comprado).
                await client.query(
                    `INSERT INTO compras_planejadas 
                     (nome, categoria, tipo_gasto, valor_estimado, valor_real, prioridade, recorrencia, forma_pagamento, numero_parcelas, data_planejada_compra, pode_adiar, estado, data_criacao)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), $10, $11, NOW())`,
                    [
                        titulo,
                        categoria,
                        'necessidade', // Default type
                        valor,
                        valor,
                        3, // Default priority
                        'unico',
                        'avista',
                        1,
                        false, // pode_adiar
                        'comprado'
                    ]
                );

                return NextResponse.json({ success: true, data: record });

            } finally {
                client.release();
            }
        }

        return NextResponse.json({ success: false, message: "Dados inválidos." });

    } catch (error: any) {
        console.error("API Error:", error);
        return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }
}
