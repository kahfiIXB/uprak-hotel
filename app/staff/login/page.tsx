import Link from "next/link";
import { AuthForm } from "@/src/components/auth/auth-form";
import { AuthPageShell } from "@/src/components/auth/auth-page-shell";

export default function StaffLoginPage() {
  return (
    <AuthPageShell
      eyebrow="Panel internal"
      title="Masuk ke panel staf"
      description="Akses khusus untuk ADMIN, MANAGER, dan STAFF hotel."
      asideDescription="Gunakan panel internal untuk mengelola operasional hotel sesuai peran akses Anda."
    >
      <AuthForm endpoint="/api/auth/login" mode="staff-login" />
      <Link href="/login" className="mt-5 block text-center text-sm text-taupe hover:text-forest">
        Masuk sebagai customer
      </Link>
    </AuthPageShell>
  );
}
