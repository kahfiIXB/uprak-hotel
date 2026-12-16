"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { getSafeCustomerReturnTo } from "@/src/lib/auth/return-to";

type AuthFormProps = {
  endpoint: "/api/auth/login" | "/api/auth/customer/login" | "/api/auth/customer/register";
  mode: "staff-login" | "customer-login" | "customer-register";
};

function getPostAuthDestination(defaultDestination: string, mode: AuthFormProps["mode"]) {
  if (mode === "staff-login") return defaultDestination;

  const requestedDestination = new URLSearchParams(window.location.search).get("returnTo");
  return getSafeCustomerReturnTo(requestedDestination) ?? defaultDestination;
}

export function AuthForm({ endpoint, mode }: AuthFormProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Autentikasi gagal");
        return;
      }
      router.replace(getPostAuthDestination(data.redirectTo, mode));
      router.refresh();
    } catch {
      setError("Tidak dapat menghubungi server");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {mode === "customer-register" && (
        <label className="block">
          <span className="mb-2 block text-sm font-semibold">Nama lengkap</span>
          <input name="name" required minLength={2} maxLength={100} className="h-11 w-full rounded-md border border-[#D8CEBF] bg-white px-3 outline-none focus:border-gold" />
        </label>
      )}
      <label className="block">
        <span className="mb-2 block text-sm font-semibold">Email</span>
        <input name="email" type="email" required maxLength={254} autoComplete="email" className="h-11 w-full rounded-md border border-[#D8CEBF] bg-white px-3 outline-none focus:border-gold" />
      </label>
      {mode === "customer-register" && (
        <label className="block">
          <span className="mb-2 block text-sm font-semibold">Nomor telepon</span>
          <input
            name="phone"
            type="tel"
            required
            placeholder="08xxxxxxxxxx"
            autoComplete="tel"
            className="h-11 w-full rounded-md border border-[#D8CEBF] bg-white px-3 outline-none focus:border-gold"
          />
        </label>
      )}
      <label className="block">
        <span className="mb-2 block text-sm font-semibold">Password</span>
        <input name="password" type="password" required minLength={mode === "customer-register" ? 8 : 1} maxLength={72} autoComplete={mode === "customer-register" ? "new-password" : "current-password"} className="h-11 w-full rounded-md border border-[#D8CEBF] bg-white px-3 outline-none focus:border-gold" />
      </label>
      {error && (
        <p role="alert" className="rounded-md bg-[#F7E5E2] px-3 py-2 text-sm text-[#9A4B40]">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={loading}
        className="h-11 w-full rounded-md bg-forest text-sm font-semibold text-white disabled:opacity-50"
      >
        {loading ? "Memproses..." : mode === "customer-register" ? "Daftar" : "Masuk"}
      </button>
    </form>
  );
}
