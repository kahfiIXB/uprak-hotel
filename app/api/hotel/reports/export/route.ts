import { requireApiRole } from "@/src/lib/api/authorization";
import { getHotelLocalDateString } from "@/src/lib/hotel/dates";
import { prisma } from "@/src/lib/prisma";

export const instant = false;

function csvCell(value: string | number) {
  const text = String(value);
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export async function GET() {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });

  const currentMonth = getHotelLocalDateString().slice(0, 7);
  const [year, month] = currentMonth.split("-").map(Number);
  const nextMonthKey = month === 12
    ? `${year + 1}-01-01`
    : `${year}-${String(month + 1).padStart(2, "0")}-01`;
  const start = new Date(`${currentMonth}-01T00:00:00.000+07:00`);
  const end = new Date(`${nextMonthKey}T00:00:00.000+07:00`);
  const payments = await prisma.payment.findMany({
    where: {
<<<<<<< HEAD
      provider: { not: "DEMO" },
=======
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
      status: { in: ["SETTLEMENT", "CAPTURE"] },
      paidAt: { gte: start, lt: end },
    },
    select: {
      orderId: true,
      status: true,
      grossAmount: true,
      paidAt: true,
      reservation: { select: { code: true } },
    },
    orderBy: { paidAt: "asc" },
  });
  const rows = [
    ["Tanggal pembayaran", "Order ID", "Kode reservasi", "Status", "Nominal (IDR)"],
    ...payments.map((payment) => [
      payment.paidAt?.toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) ?? "",
      payment.orderId,
      payment.reservation.code,
      payment.status,
      payment.grossAmount.toNumber(),
    ]),
  ];
  const csv = `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}`;

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="laporan-pembayaran-${currentMonth}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
