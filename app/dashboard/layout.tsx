import type { ReactNode } from "react";
import { requireRole } from "@/src/lib/auth/authorization";
import { DashboardSidebar } from "@/src/components/dashboard/sidebar";
import { DashboardHeader } from "@/src/components/dashboard/header";

export const instant = false;

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await requireRole(["ADMIN", "MANAGER", "STAFF"]);

  return (
    <div className="min-h-screen bg-ivory lg:grid lg:grid-cols-[248px_1fr]">
      <DashboardSidebar role={session.role} />
      <div className="min-w-0">
        <DashboardHeader name={session.name} role={session.role} />
        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
