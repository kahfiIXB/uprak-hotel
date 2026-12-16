import { Suspense } from "react";
import Link from "next/link";
import { AuthForm } from "@/src/components/auth/auth-form";
import { AuthPageShell } from "@/src/components/auth/auth-page-shell";
import { getSafeCustomerReturnTo } from "@/src/lib/auth/return-to";

type ReturnToSearchParams = Promise<{ returnTo?: string | string[] }>;

function RegisterFallback() {
  return (
    <AuthPageShell
      eyebrow="Bergabung bersama kami"
      title="Daftar pelanggan"
      description="Buat akun untuk memulai reservasi dan mengelola detail masa inap Anda."
      asideDescription="Buat akun untuk mencari kamar, melakukan reservasi, dan mengelola detail masa inap Anda."
    >
      <p role="status">Memuat formulir pendaftaran...</p>
    </AuthPageShell>
  );
}

export default function CustomerRegisterPage({
  searchParams,
}: {
  searchParams: ReturnToSearchParams;
}) {
  return (
    <Suspense fallback={<RegisterFallback />}>
      <CustomerRegisterContent searchParams={searchParams} />
    </Suspense>
  );
}

async function CustomerRegisterContent({ searchParams }: { searchParams: ReturnToSearchParams }) {
  const params = await searchParams;
  const returnTo = getSafeCustomerReturnTo(
    typeof params.returnTo === "string" ? params.returnTo : null,
  );
  const loginHref = returnTo
    ? `/login?returnTo=${encodeURIComponent(returnTo)}`
    : "/login";

  return (
    <AuthPageShell
      eyebrow="Bergabung bersama kami"
      title="Daftar pelanggan"
      description="Buat akun untuk memulai reservasi dan mengelola detail masa inap Anda."
      asideDescription="Buat akun untuk mencari kamar, melakukan reservasi, dan mengelola detail masa inap Anda."
    >
      <AuthForm endpoint="/api/auth/customer/register" mode="customer-register" />
      <p className="mt-5 text-center text-sm text-taupe">
        Sudah punya akun?{" "}
        <Link href={loginHref} className="font-semibold text-forest underline">
          Masuk
        </Link>
      </p>
    </AuthPageShell>
  );
}
