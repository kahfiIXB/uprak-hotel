import Link from "next/link";
import { AuthForm } from "@/src/components/auth/auth-form";

export default function CustomerLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <section className="w-full max-w-md rounded-xl border border-[#E3DACD] bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-gold">Pelanggan</p>
        <h1 className="mt-2 text-3xl font-semibold">Masuk ke akun</h1>
        <div className="mt-6">
          <AuthForm endpoint="/api/auth/customer/login" mode="customer-login" />
        </div>
        <p className="mt-5 text-center text-sm text-taupe">
          Belum punya akun?{" "}
          <Link href="/register" className="font-semibold text-forest underline">
            Daftar
          </Link>
        </p>
        <Link href="/staff/login" className="mt-4 block text-center text-sm text-taupe hover:text-forest">
          Login staf
        </Link>
      </section>
    </main>
  );
}
