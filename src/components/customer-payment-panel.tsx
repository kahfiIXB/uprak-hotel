"use client";

import { useRef, useState } from "react";
import { ExternalLink, RefreshCw, ShieldCheck } from "lucide-react";
import { StatusBadge } from "@/src/components/ui/status-badge";
import type {
  CustomerPaymentStatus,
  CustomerPaymentSummary,
} from "@/src/lib/hotel/customer-reservations";

type Props = {
  reservationId: string;
  reservationStatus: string;
  payments: CustomerPaymentSummary[];
  onStatusUpdated: () => void;
};

const paymentStatusInfo: Record<
  CustomerPaymentStatus,
  { label: string; tone: "green" | "gold" | "taupe" | "red" }
> = {
  PENDING: { label: "Menunggu pembayaran", tone: "gold" },
  SETTLEMENT: { label: "Berhasil", tone: "green" },
  CAPTURE: { label: "Berhasil", tone: "green" },
  DENY: { label: "Ditolak", tone: "red" },
  EXPIRE: { label: "Kedaluwarsa", tone: "taupe" },
  CANCEL: { label: "Dibatalkan", tone: "taupe" },
  REFUND: { label: "Dikembalikan", tone: "taupe" },
  FAILED: { label: "Gagal", tone: "red" },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function isSafeSandboxUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:"
      && url.hostname === "app.sandbox.midtrans.com"
      && url.pathname.startsWith("/snap/v2/vtweb/");
  } catch {
    return false;
  }
}

function getErrorMessage(payload: unknown, fallback: string) {
  return isRecord(payload) && typeof payload.error === "string" ? payload.error : fallback;
}

function isStartedPayment(
  value: unknown,
): value is {
  id: string;
  orderId: string;
  status: "PENDING";
  grossAmount: number;
  createdAt: string;
} {
  return isRecord(value)
    && typeof value.id === "string"
    && typeof value.orderId === "string"
    && value.status === "PENDING"
    && typeof value.grossAmount === "number"
    && Number.isFinite(value.grossAmount)
    && typeof value.createdAt === "string";
}

function getPaymentRequestError(payload: unknown, status: number) {
  const message = getErrorMessage(payload, "");
<<<<<<< HEAD
  if (status === 503 && (!message || message === "Pembayaran Sandbox belum siap dikonfigurasi.")) {
=======
  if (
    status === 503
    || message.includes("Sandbox belum siap")
    || message.includes("APP_BASE_URL")
  ) {
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
    return "Pembayaran Sandbox belum siap. Pastikan MIDTRANS_SERVER_KEY berisi Server Key Sandbox, MIDTRANS_IS_PRODUCTION=false, MIDTRANS_MOCK_MODE=false, dan APP_BASE_URL sesuai alamat aplikasi.";
  }
  return message || "Pembayaran belum dapat dimulai. Silakan coba kembali.";
}

export function CustomerPaymentPanel({
  reservationId,
  reservationStatus,
  payments,
  onStatusUpdated,
}: Props) {
  const [working, setWorking] = useState<"start" | "status" | null>(null);
  const [error, setError] = useState("");
  const [checkout, setCheckout] = useState<{
    payment: CustomerPaymentSummary;
    redirectUrl: string;
  } | null>(null);
  const requestInFlight = useRef(false);
<<<<<<< HEAD
  const midtransPayments = payments.filter((payment) => payment.provider === "MIDTRANS");
  const hasOtherPendingPayment = payments.some(
    (payment) => payment.provider !== "MIDTRANS" && payment.status === "PENDING",
  );
  const visiblePayments = checkout
    ? [checkout.payment, ...midtransPayments.filter((payment) => payment.id !== checkout.payment.id)]
    : midtransPayments;
=======
  const visiblePayments = checkout
    ? [checkout.payment, ...payments.filter((payment) => payment.id !== checkout.payment.id)]
    : payments;
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
  const latestPayment = visiblePayments[0];
  const canPay = reservationStatus === "PENDING";

  async function startPayment() {
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    setWorking("start");
    setError("");
    try {
      const response = await fetch("/api/hotel/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reservationId }),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(getPaymentRequestError(payload, response.status));
      }
      if (
        !isRecord(payload)
        || !isStartedPayment(payload.payment)
        || !isSafeSandboxUrl(payload.redirectUrl)
      ) {
        throw new Error("Tautan pembayaran Sandbox tidak valid.");
      }
      setCheckout({
        payment: {
          ...payload.payment,
<<<<<<< HEAD
          provider: "MIDTRANS",
=======
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
          paymentType: null,
          expiresAt: null,
          paidAt: null,
        },
        redirectUrl: payload.redirectUrl,
      });
    } catch (requestError) {
      console.error("Customer failed to start Midtrans payment", requestError);
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Pembayaran belum dapat dimulai. Silakan coba kembali.",
      );
    } finally {
      requestInFlight.current = false;
      setWorking(null);
    }
  }

  async function refreshStatus(orderId: string) {
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    setWorking("status");
    setError("");
    try {
      const response = await fetch(`/api/midtrans/status/${encodeURIComponent(orderId)}`, {
        method: "POST",
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(getErrorMessage(payload, "Status pembayaran belum dapat diperbarui."));
      }
      setCheckout(null);
      onStatusUpdated();
    } catch (requestError) {
      console.error("Customer failed to refresh Midtrans payment status", requestError);
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Status pembayaran belum dapat diperbarui.",
      );
    } finally {
      requestInFlight.current = false;
      setWorking(null);
    }
  }

  return (
    <section aria-labelledby="payment-panel-title" className="rounded-3xl border border-[#D8CEBF] bg-[linear-gradient(145deg,#FBF8F2_0%,#FFFFFF_72%)] p-5 shadow-[0_12px_32px_rgba(51,44,37,0.05)] sm:p-7">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#E7F0EB] text-forest">
          <ShieldCheck size={19} aria-hidden="true" />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#80603D]">Pembayaran</p>
          <h2 id="payment-panel-title" className="mt-1 text-xl font-semibold text-espresso">Status &amp; instruksi</h2>
        </div>
      </div>

      <p className="mt-4 text-sm leading-6 text-[#66594C]">
        Pembayaran dibuka melalui Midtrans Sandbox. Pilih metode pembayaran dan ikuti instruksi yang tampil di halaman Midtrans.
        Setelah selesai, Anda akan kembali ke detail ini; gunakan tombol periksa status jika status belum berubah.
        Status reservasi hanya diperbarui setelah server memverifikasi status transaksi.
      </p>

      {visiblePayments.length > 0 ? (
        <div className="mt-5 space-y-3">
          {visiblePayments.map((payment) => {
            const info = paymentStatusInfo[payment.status];
            return (
              <article key={payment.id} className="rounded-xl border border-[#E3DACD] bg-white p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="break-all font-mono text-xs text-[#66594C]">{payment.orderId}</p>
                    <p className="mt-1 font-semibold text-espresso">{formatMoney(payment.grossAmount)}</p>
                    {payment.paymentType && (
                      <p className="mt-1 text-xs text-taupe">Metode: {payment.paymentType}</p>
                    )}
                  </div>
                  <StatusBadge tone={info.tone}>{info.label}</StatusBadge>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div aria-live="polite" className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#D8CEBF] bg-white/70 p-4">
          <div>
<<<<<<< HEAD
            <p className="text-sm font-semibold text-espresso">Belum ada transaksi Midtrans</p>
            <p className="mt-1 text-sm text-[#66594C]">Belum ada pembayaran yang dimulai melalui Midtrans untuk reservasi ini.</p>
          </div>
          <StatusBadge tone="taupe">Midtrans belum dimulai</StatusBadge>
=======
            <p className="text-sm font-semibold text-espresso">Belum dibayar</p>
            <p className="mt-1 text-sm text-[#66594C]">Belum ada transaksi pembayaran untuk reservasi ini.</p>
          </div>
          <StatusBadge tone="taupe">Belum dibayar</StatusBadge>
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-[#E8C9C4] bg-[#F7E5E2] p-3 text-sm text-[#783B32]">
          {error}
        </p>
      )}

<<<<<<< HEAD
      {canPay && hasOtherPendingPayment && (
        <p className="mt-4 rounded-lg border border-[#E8D9B9] bg-[#FAF4E8] p-3 text-sm text-[#66594C]">
          Selesaikan atau batalkan transaksi pembayaran lain yang masih menunggu sebelum memulai Midtrans.
        </p>
      )}

=======
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        {checkout && latestPayment?.id === checkout.payment.id ? (
          <a
            href={checkout.redirectUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md bg-forest px-5 text-sm font-semibold text-white hover:bg-[#1D3D32] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          >
            Lanjutkan ke halaman pembayaran
            <ExternalLink size={16} aria-hidden="true" />
          </a>
<<<<<<< HEAD
        ) : canPay && !hasOtherPendingPayment && (
=======
        ) : canPay && (
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
          <button
            type="button"
            onClick={startPayment}
            disabled={working !== null}
            aria-busy={working === "start"}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md bg-forest px-5 text-sm font-semibold text-white hover:bg-[#1D3D32] disabled:cursor-wait disabled:opacity-60"
          >
            {working === "start" ? "Menyiapkan pembayaran..." : latestPayment?.status === "PENDING" ? "Siapkan tautan pembayaran" : "Bayar dengan Midtrans Sandbox"}
            {working !== "start" && <ExternalLink size={16} aria-hidden="true" />}
          </button>
        )}
        {latestPayment?.status === "PENDING" && (
          <button
            type="button"
            onClick={() => void refreshStatus(latestPayment.orderId)}
            disabled={working !== null}
            aria-busy={working === "status"}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#D8CEBF] bg-white px-5 text-sm font-semibold text-forest hover:bg-[#FAF7F0] disabled:cursor-wait disabled:opacity-60"
          >
            <RefreshCw size={16} aria-hidden="true" />
            {working === "status" ? "Memeriksa..." : "Periksa status"}
          </button>
        )}
      </div>
    </section>
  );
}
