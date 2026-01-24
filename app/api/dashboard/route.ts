
import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { startOfMonth, endOfMonth, subMonths, format, parseISO } from "date-fns";

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const dateParam = searchParams.get("date"); // YYYY-MM

        // Default to current month if no date provided
        const currentDate = dateParam ? parseISO(`${dateParam}-01`) : new Date();

        const startCurrent = startOfMonth(currentDate);
        const endCurrent = endOfMonth(currentDate);

        const startPrevious = startOfMonth(subMonths(currentDate, 1));
        const endPrevious = endOfMonth(subMonths(currentDate, 1));

        if (!process.env.DATABASE_URL) {
            return NextResponse.json({ success: false, message: "Database not configured" }, { status: 500 });
        }

        const client = await pool.connect();

        try {
            // 1. Total spent for current month
            const currentTotalRes = await client.query(
                `SELECT SUM(valor) as total FROM registros WHERE created_at >= $1 AND created_at <= $2`,
                [startCurrent.toISOString(), endCurrent.toISOString()]
            );
            const currentTotal = parseFloat(currentTotalRes.rows[0].total || "0");

            // 2. Total spent for previous month (for comparison)
            const previousTotalRes = await client.query(
                `SELECT SUM(valor) as total FROM registros WHERE created_at >= $1 AND created_at <= $2`,
                [startPrevious.toISOString(), endPrevious.toISOString()]
            );
            const previousTotal = parseFloat(previousTotalRes.rows[0].total || "0");

            // 3. Spending by Area (Current Month)
            const byAreaRes = await client.query(
                `SELECT area, SUM(valor) as total 
         FROM registros 
         WHERE created_at >= $1 AND created_at <= $2 
         GROUP BY area 
         ORDER BY total DESC`,
                [startCurrent.toISOString(), endCurrent.toISOString()]
            );
            const byArea = byAreaRes.rows.map(row => ({
                area: row.area,
                total: parseFloat(row.total)
            }));

            // 4. Daily spending (Current Month) - for Bar Chart
            const dailyRes = await client.query(
                `SELECT DATE(created_at) as day, SUM(valor) as total 
         FROM registros 
         WHERE created_at >= $1 AND created_at <= $2 
         GROUP BY DATE(created_at) 
         ORDER BY day ASC`,
                [startCurrent.toISOString(), endCurrent.toISOString()]
            );
            const daily = dailyRes.rows.map(row => ({
                day: format(new Date(row.day), 'dd/MM'),
                total: parseFloat(row.total)
            }));

            // 5. Get available months (for selector)
            const monthsRes = await client.query(
                `SELECT DISTINCT TO_CHAR(created_at, 'YYYY-MM') as month_year 
         FROM registros 
         ORDER BY month_year DESC`
            );
            const availableMonths = monthsRes.rows.map(r => r.month_year);

            return NextResponse.json({
                success: true,
                data: {
                    currentTotal,
                    previousTotal,
                    difference: currentTotal - previousTotal,
                    percentageChange: previousTotal === 0 ? 0 : ((currentTotal - previousTotal) / previousTotal) * 100,
                    byArea,
                    daily,
                    availableMonths
                }
            });

        } finally {
            client.release();
        }

    } catch (error: any) {
        console.error("Dashboard API Error:", error);
        return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }
}

