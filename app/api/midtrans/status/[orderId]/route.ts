import { prisma } from "@/src/lib/prisma";
import { requireApiRole } from "@/src/lib/api/authorization";
import { fetchMidtransStatus, isMidtransMockMode } from "@/src/lib/payments/midtrans";
import { processMidtransNotification } from "@/src/lib/payments/process-notification";

export async function POST(
  _request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const { orderId } = await context.params;
  const payment = await prisma.payment.findUnique({ where: { orderId } });
  if (!payment) return Response.json({ error: "Pembayaran tidak ditemukan" }, { status: 404 });

  if (isMidtransMockMode()) {
    return Response.json({
      mock: true,
      orderId,
      status: payment.status,
    });
  }

  try {
    const status = await fetchMidtransStatus(orderId);
    const result = await processMidtransNotification(status, "STATUS_CHECK");
    return Response.json({ success: true, ...result });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Verifikasi status gagal" }, { status: 502 });
  }
}
