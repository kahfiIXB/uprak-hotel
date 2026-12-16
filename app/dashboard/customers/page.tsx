import { requireRole } from "@/src/lib/auth/authorization";
import { StatusBadge } from "@/src/components/ui/status-badge";
import { prisma } from "@/src/lib/prisma";

export const instant = false;

export default async function CustomersPage() {
  await requireRole(["ADMIN", "MANAGER"]);
  const customers = await prisma.customer.findMany({
    include: { user: { select: { email: true } }, _count: { select: { reservations: true } } },
    orderBy: { createdAt: "desc" },
  });
  return (
    <section className="space-y-5">
      <div><p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">Database tamu</p><h1 className="mt-2 text-2xl font-semibold sm:text-3xl">Customer</h1></div>
      <div className="rounded-xl border border-[#E3DACD] bg-white p-4 sm:p-5">
        <input aria-label="Cari customer" placeholder="Cari nama, email, atau nomor" className="mb-4 h-10 w-full rounded-md border border-[#D8CEBF] px-3 text-sm sm:max-w-sm" />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="text-xs uppercase text-taupe"><tr className="border-b border-[#EEE8DE]"><th className="pb-3">Nama</th><th className="pb-3">Email</th><th className="pb-3">WhatsApp</th><th className="pb-3">Kunjungan</th><th className="pb-3">Status</th></tr></thead>
            <tbody>{customers.map((customer) => (
              <tr key={customer.id} className="border-b border-[#F1ECE4] last:border-0"><td className="py-4 font-semibold">{customer.fullName}</td><td className="py-4 text-taupe">{customer.user.email}</td><td className="py-4 text-taupe">{customer.phone}</td><td className="py-4">{customer._count.reservations}</td><td className="py-4"><StatusBadge tone="green">ACTIVE</StatusBadge></td></tr>
            ))}</tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
