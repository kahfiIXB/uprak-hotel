import { requireRole } from "@/src/lib/auth/authorization";
import { LogoutButton } from "@/src/components/auth/logout-button";

export const instant = false;

export default async function AccountPage() {
  const session = await requireRole(["CUSTOMER"]);

  return (
    <main className="min-h-screen px-6 py-10">
      <div className="mx-auto max-w-3xl rounded-xl border border-[#E3DACD] bg-white p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">Pelanggan</p>
            <h1 className="mt-2 text-3xl font-semibold">{session.name}</h1>
          </div>
          <LogoutButton />
        </div>
        <p className="mt-4 text-taupe">Sesi pelanggan berhasil diverifikasi.</p>
      </div>
    </main>
  );
}
