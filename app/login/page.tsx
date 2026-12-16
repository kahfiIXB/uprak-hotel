import { Suspense } from "react";
import Link from "next/link";
import { AuthForm } from "@/src/components/auth/auth-form";
import { AuthPageShell } from "@/src/components/auth/auth-page-shell";
import { getSafeCustomerReturnTo } from "@/src/lib/auth/return-to";

type ReturnToSearchParams = Promise<{ returnTo?: string | string[] }>;

function LoginFallback() {
  return (
    <AuthPageShell
      eyebrow="Akun customer"
      title="Masuk ke akun"
      description="Lanjutkan untuk melihat reservasi atau merencanakan masa inap Anda."
      asideDescription="Kelola reservasi dan lanjutkan rencana menginap Anda."
    >
      <p role="status">Memuat formulir masuk...</p>
    </AuthPageShell>
  );
}

export default function CustomerLoginPage({
  searchParams,
}: {
  searchParams: ReturnToSearchParams;
}) {
  return (
    <Suspense fallback={<LoginFallback />}>
      <CustomerLoginContent searchParams={searchParams} />
    </Suspense>
  );
}

async function CustomerLoginContent({ searchParams }: { searchParams: ReturnToSearchParams }) {
  const params = await searchParams;
  const returnTo = getSafeCustomerReturnTo(
    typeof params.returnTo === "string" ? params.returnTo : null,
  );
  const registrationHref = returnTo
    ? `/register?returnTo=${encodeURIComponent(returnTo)}`
    : "/register";

  return (
    <AuthPageShell
      eyebrow="Akun customer"
      title="Masuk ke akun"
      description="Lanjutkan untuk melihat reservasi atau merencanakan masa inap Anda."
      asideDescription="Kelola reservasi dan lanjutkan rencana menginap Anda."
    >
      <AuthForm endpoint="/api/auth/customer/login" mode="customer-login" />
      <p className="mt-5 text-center text-sm text-taupe">
        Belum punya akun?{" "}
        <Link href={registrationHref} className="font-semibold text-forest underline">
          Daftar
        </Link>
      </p>
      <Link href="/staff/login" className="mt-4 block text-center text-sm text-taupe hover:text-forest">
        Login staf
      </Link>
    </AuthPageShell>
  );
}
