import { requireRole } from "@/src/lib/auth/authorization";
import { prisma } from "@/src/lib/prisma";
import { CustomerManagement } from "@/src/components/dashboard/customer-management";

export const instant = false;

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string | string[] }>;
}) {
  await requireRole(["ADMIN", "MANAGER"]);
  const params = await searchParams;
  const search = typeof params.search === "string" ? params.search.trim() : "";
  const customers = await prisma.customer.findMany({
    where: {
      AND: [
        {
          OR: [
            { user: { is: null } },
            { user: { is: { status: { not: "DELETED" } } } },
          ],
        },
        ...(search ? [{
          OR: [
            { fullName: { contains: search } },
            { phone: { contains: search } },
            { email: { contains: search } },
            { user: { is: { email: { contains: search } } } },
          ],
        }] : []),
      ],
    },
    include: { user: { select: { email: true, status: true } }, _count: { select: { reservations: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return (
    <section className="space-y-5">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#80603D]">Database tamu</p>
        <h1 className="mt-2 text-2xl font-semibold text-espresso sm:text-3xl">Customer</h1>
        <p className="mt-2 text-sm text-taupe">Cari profil berdasarkan nama, email, atau nomor telepon.</p>
      </header>
      <div className="rounded-xl border border-[#E3DACD] bg-white p-4 sm:p-5">
        <form method="get" className="mb-5 flex flex-col gap-3 sm:flex-row">
          <label className="flex-1">
            <span className="sr-only">Cari customer</span>
            <input name="search" defaultValue={search} maxLength={100} placeholder="Cari nama, email, atau nomor" className="h-11 w-full rounded-md border border-[#D8CEBF] px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest" />
          </label>
          <button type="submit" className="min-h-11 rounded-md bg-forest px-5 text-sm font-semibold text-white hover:bg-[#1D3D32]">Cari customer</button>
        </form>
        <p className="mb-3 text-xs text-taupe">{customers.length === 200 ? "Menampilkan 200 hasil pertama." : `${customers.length} customer ditemukan.`}</p>
        <CustomerManagement initialCustomers={customers.map((customer) => ({
          id: customer.id,
          fullName: customer.fullName,
          phone: customer.phone,
          email: customer.email ?? customer.user?.email ?? "",
          identityType: customer.identityType,
          identityNo: customer.identityNo,
          address: customer.address,
          reservationCount: customer._count.reservations,
          accountStatus: customer.user?.status ?? null,
        }))} />
      </div>
    </section>
  );
}
