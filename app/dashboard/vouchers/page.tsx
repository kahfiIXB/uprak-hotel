import { requireRole } from "@/src/lib/auth/authorization";
import { prisma } from "@/src/lib/prisma";
import { VoucherManagement } from "@/src/components/dashboard/voucher-management";

export const instant = false;

export default async function VouchersPage() {
  await requireRole(["ADMIN", "MANAGER"]);
  const vouchers = await prisma.voucher.findMany({ orderBy: { startsAt: "desc" } });
  return <VoucherManagement initialVouchers={vouchers.map((voucher) => ({
    id: voucher.id,
    code: voucher.code,
    description: voucher.description,
    discountType: voucher.discountType,
    discountValue: voucher.discountValue.toNumber(),
    maxDiscount: voucher.maxDiscount?.toNumber() ?? null,
    minSpend: voucher.minSpend.toNumber(),
    usageLimit: voucher.usageLimit,
    usedCount: voucher.usedCount,
    startsAt: voucher.startsAt.toISOString(),
    expiresAt: voucher.expiresAt.toISOString(),
    active: voucher.active,
  }))} />;
}
