"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ShieldAlert } from "lucide-react";
import { StatusBadge } from "@/src/components/ui/status-badge";
import type { CustomerPaymentSummary } from "@/src/lib/hotel/customer-reservations";

type Props = {
  reservationId: string;
  reservationStatus: string;
  payments: CustomerPaymentSummary[];
};

const paymentMethods = [
  { value: "VIRTUAL_ACCOUNT_BCA", label: "Virtual Account demo · BCA" },
  { value: "VIRTUAL_ACCOUNT_BNI", label: "Virtual Account demo · BNI" },
  { value: "VIRTUAL_ACCOUNT_BRI", label: "Virtual Account demo · BRI" },
  { value: "QRIS_DEMO", label: "QRIS demo · placeholder non-scan" },
  { value: "EWALLET_DEMO", label: "E-wallet demo" },
  { value: "BANK_TRANSFER_DEMO", label: "Transfer bank demo" },
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getErrorMessage(payload: unknown) {
  return isRecord(payload) && typeof payload.error === "string"
    ? payload.error
    : "Pembayaran demo belum dapat disiapkan.";
}

function isSafeDemoCheckoutUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value, window.location.origin);
    return url.origin === window.location.origin
      && url.pathname.startsWith("/demo-pay/VELORA-DEMO-")
      && !url.search
      && !url.hash;
  } catch {
    return false;
  }
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatStatus(status: string) {
  if (status === "SETTLEMENT") return { label: "Simulasi berhasil", tone: "green" as const };
  if (status === "DENY") return { label: "Simulasi ditolak", tone: "red" as const };
  if (status === "EXPIRE") return { label: "Simulasi kedaluwarsa", tone: "taupe" as const };
  return { label: "Menunggu simulasi", tone: "gold" as const };
}

export function DemoPaymentPanel({
  reservationId,
  reservationStatus,
  payments,
}: Props) {
  const [paymentType, setPaymentType] = useState<(typeof paymentMethods)[number]["value"]>(
    paymentMethods[0].value,
  );
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const requestInFlight = useRef(false);
  const demoPayments = payments.filter((payment) => payment.provider === "DEMO");
  const latestPayment = demoPayments[0];
  const pendingDemo = demoPayments.find((payment) => payment.status === "PENDING");
  const pendingOther = payments.some(
    (payment) => payment.provider !== "DEMO" && payment.status === "PENDING",
  );

  async function startDemoPayment() {
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    setWorking(true);
    setError("");
    try {
      const response = await fetch("/api/hotel/payments/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reservationId, paymentType }),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(getErrorMessage(payload));
      if (!isRecord(payload) || !isSafeDemoCheckoutUrl(payload.checkoutUrl)) {
        throw new Error("Tautan checkout simulasi tidak valid.");
      }
      window.location.assign(payload.checkoutUrl);
    } catch (requestError) {
      console.error("Customer failed to start demo payment", requestError);
      setError(requestError instanceof Error ? requestError.message : "Pembayaran demo belum dapat disiapkan.");
    } finally {
      requestInFlight.current = false;
      setWorking(false);
    }
  }

  return (
    <section aria-labelledby="demo-payment-title" className="rounded-3xl border border-[#D8CEBF] bg-[linear-gradient(145deg,#FBF8F2_0%,#FFFFFF_72%)] p-5 shadow-[0_12px_32px_rgba(51,44,37,0.05)] sm:p-7">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#FAF0D8] text-[#80603D]">
          <ShieldAlert size={19} aria-hidden="true" />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#80603D]">Velora Demo Pay</p>
          <h2 id="demo-payment-title" className="mt-1 text-xl font-semibold text-espresso">Pembayaran simulasi</h2>
        </div>
      </div>

      <p role="note" className="mt-4 rounded-xl border border-[#E7D8C3] bg-[#FAF4E8] p-4 text-sm font-semibold leading-6 text-[#66594C]">
        SIMULASI / DEMO — TIDAK ADA TRANSAKSI UANG NYATA. Tidak terhubung ke bank atau gateway.
        Jangan masukkan nomor kartu, PIN, password, OTP, atau data rahasia lainnya.
      </p>

      {demoPayments.length > 0 && (
        <div className="mt-5 space-y-3">
          {demoPayments.map((payment) => {
            const status = formatStatus(payment.status);
            return (
              <article key={payment.id} className="rounded-xl border border-[#E3DACD] bg-white p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="break-all font-mono text-xs text-[#66594C]">{payment.orderId}</p>
                    <p className="mt-1 font-semibold text-espresso">{formatMoney(payment.grossAmount)} · Nilai simulasi</p>
                    {payment.paymentType && (
                      <p className="mt-1 text-xs text-taupe">
                        {paymentMethods.find((method) => method.value === payment.paymentType)?.label ?? payment.paymentType}
                      </p>
                    )}
                  </div>
                  <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-[#E8C9C4] bg-[#F7E5E2] p-3 text-sm text-[#783B32]">
          {error}
        </p>
      )}

      {pendingDemo ? (
        <Link
          href={`/demo-pay/${encodeURIComponent(pendingDemo.orderId)}`}
          className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-forest px-5 text-sm font-semibold text-white hover:bg-[#1D3D32]"
        >
          Lanjutkan checkout simulasi
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      ) : reservationStatus === "PENDING" && pendingOther ? (
        <p className="mt-5 rounded-lg border border-[#E8D9B9] bg-[#FAF4E8] p-3 text-sm text-[#66594C]">
          Selesaikan atau tunggu transaksi pembayaran lain sebelum membuat simulasi baru.
        </p>
      ) : reservationStatus === "PENDING" ? (
        <div className="mt-5 space-y-3">
          <label htmlFor="demo-payment-method" className="block text-sm font-semibold text-espresso">
            Metode simulasi
          </label>
          <select
            id="demo-payment-method"
            value={paymentType}
            onChange={(event) => {
              const selected = paymentMethods.find((method) => method.value === event.target.value);
              if (selected) setPaymentType(selected.value);
            }}
            className="min-h-11 w-full rounded-md border border-[#D8CEBF] bg-white px-3 text-sm text-espresso"
          >
            {paymentMethods.map((method) => (
              <option key={method.value} value={method.value}>{method.label}</option>
            ))}
          </select>
          <p className="text-xs leading-5 text-taupe">
            Metode hanya untuk tampilan demonstrasi. Tidak ada nomor rekening, kode QR valid, atau data pembayaran yang diproses.
          </p>
          <button
            type="button"
            onClick={() => void startDemoPayment()}
            disabled={working}
            aria-busy={working}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-forest px-5 text-sm font-semibold text-white hover:bg-[#1D3D32] disabled:cursor-wait disabled:opacity-60"
          >
            {working ? "Menyiapkan simulasi..." : "Buat checkout simulasi"}
            {!working && <ArrowRight size={16} aria-hidden="true" />}
          </button>
        </div>
      ) : (
        <p className="mt-5 text-sm text-taupe">Pembayaran simulasi hanya tersedia untuk reservasi yang masih menunggu konfirmasi.</p>
      )}

      {latestPayment && (
        <p className="mt-4 text-xs leading-5 text-taupe">
          Nilai di atas hanya untuk demonstrasi dan tidak termasuk pendapatan hotel.
        </p>
      )}
    </section>
  );
}
