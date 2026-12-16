import Link from "next/link";
import { AuthForm } from "@/src/components/auth/auth-form";

export default function CustomerRegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <section className="w-full max-w-md rounded-xl border border-[#E3DACD] bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-gold">UPRAK HOTEL</p>
        <h1 className="mt-2 text-3xl font-semibold">Daftar pelanggan</h1>
        <div className="mt-6">
          <AuthForm endpoint="/api/auth/customer/register" mode="customer-register" />
        </div>
        <p className="mt-5 text-center text-sm text-taupe">
          Sudah punya akun?{" "}
          <Link href="/login" className="font-semibold text-forest underline">
            Masuk
          </Link>
        </p>
      </section>
    </main>
  );
}
