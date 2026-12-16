"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type AuthFormProps = {
  endpoint: "/api/auth/login" | "/api/auth/customer/login" | "/api/auth/customer/register";
  mode: "staff-login" | "customer-login" | "customer-register";
};

export function AuthForm({ endpoint, mode }: AuthFormProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [phone, setPhone] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [verifiedPhone, setVerifiedPhone] = useState("");
  const [otpMessage, setOtpMessage] = useState("");
  const [otpLoading, setOtpLoading] = useState(false);

  function normalizedPhone(value: string) {
    const digits = value.replace(/\D/g, "");
    return digits.startsWith("0") ? `62${digits.slice(1)}` : digits.startsWith("8") ? `62${digits}` : digits;
  }

  async function sendOtp() {
    setError("");
    setOtpMessage("");
    setOtpLoading(true);
    try {
      const response = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "OTP gagal dikirim");
        return;
      }
      if (data.developmentCode) setOtpCode(data.developmentCode);
      setOtpMessage(
        data.developmentCode
          ? `Kode uji lokal: ${data.developmentCode}`
          : `Kode dikirim melalui WhatsApp. Berlaku ${Math.ceil(data.expiresIn / 60)} menit.`,
      );
    } catch {
      setError("Tidak dapat menghubungi server OTP");
    } finally {
      setOtpLoading(false);
    }
  }

  async function verifyOtp() {
    setError("");
    setOtpLoading(true);
    try {
      const response = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code: otpCode }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Verifikasi OTP gagal");
        return;
      }
      setVerifiedPhone(data.phone);
      setOtpMessage("Nomor WhatsApp berhasil diverifikasi.");
    } catch {
      setError("Tidak dapat menghubungi server OTP");
    } finally {
      setOtpLoading(false);
    }
  }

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
      router.replace(data.redirectTo);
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
          <span className="mb-2 block text-sm font-semibold">Nomor WhatsApp</span>
          <input
            name="phone"
            required
            placeholder="08xxxxxxxxxx"
            autoComplete="tel"
            value={phone}
            onChange={(event) => {
              const nextPhone = event.target.value;
              if (normalizedPhone(nextPhone) !== normalizedPhone(phone)) {
                setVerifiedPhone("");
                setOtpMessage("");
              }
              setPhone(nextPhone);
            }}
            className="h-11 w-full rounded-md border border-[#D8CEBF] bg-white px-3 outline-none focus:border-gold"
          />
          <div className="mt-2 flex gap-2">
            <input
              aria-label="Kode OTP WhatsApp"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={otpCode}
              onChange={(event) => setOtpCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="6 digit OTP"
              className="h-10 min-w-0 flex-1 rounded-md border border-[#D8CEBF] bg-white px-3 text-sm outline-none focus:border-gold"
            />
            <button type="button" onClick={sendOtp} disabled={otpLoading || phone.length < 8} className="rounded-md border border-[#D8CEBF] px-3 text-xs font-semibold disabled:opacity-50">
              {otpLoading ? "Tunggu..." : "Kirim OTP"}
            </button>
            <button type="button" onClick={verifyOtp} disabled={otpLoading || otpCode.length !== 6} className="rounded-md bg-champagne px-3 text-xs font-semibold disabled:opacity-50">
              Verifikasi
            </button>
          </div>
          {otpMessage && <p role="status" className="mt-2 text-xs font-medium text-forest">{otpMessage}</p>}
          {verifiedPhone === normalizedPhone(phone) && (
            <input type="hidden" name="phoneVerified" value="true" />
          )}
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
        disabled={loading || (mode === "customer-register" && verifiedPhone !== normalizedPhone(phone))}
        className="h-11 w-full rounded-md bg-forest text-sm font-semibold text-white disabled:opacity-50"
      >
        {loading ? "Memproses..." : mode === "customer-register" ? "Daftar" : "Masuk"}
      </button>
    </form>
  );
}
