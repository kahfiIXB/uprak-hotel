"use client";

import { useRef, useState } from "react";
import { Printer, ShieldCheck } from "lucide-react";
import { StatusBadge } from "@/src/components/ui/status-badge";
import type {
  CustomerPaymentStatus,
  CustomerPaymentSummary,
} from "@/src/lib/hotel/customer-reservations";
import type { BankTransferDetails } from "@/src/lib/payments/bank-transfer";

type Props = {
  reservationId: string;
  reservationCode: string;
  reservationStatus: string;
  totalAmount: number;
  roomLabel: string;
  payments: CustomerPaymentSummary[];
  bankTransferDetails: BankTransferDetails | null;
  onStatusUpdated: () => void;
};

type ManualProvider = "CASH" | "CARD" | "TRANSFER";

const paymentStatusInfo: Record<
  CustomerPaymentStatus,
  { label: string; tone: "green" | "gold" | "taupe" | "red" }
> = {
  PENDING: { label: "Menunggu konfirmasi staf", tone: "gold" },
  SETTLEMENT: { label: "Lunas", tone: "green" },
  CAPTURE: { label: "Lunas", tone: "green" },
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

<<<<<<< HEAD
function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
=======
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
>>>>>>> origin/main
}

export function CustomerPaymentPanel({
  reservationId,
  reservationCode,
  reservationStatus,
  totalAmount,
  roomLabel,
  payments,
  bankTransferDetails,
  onStatusUpdated,
}: Props) {
  const [provider, setProvider] = useState<ManualProvider>("CASH");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [printingPayment, setPrintingPayment] = useState<CustomerPaymentSummary | null>(null);
  const requestInFlight = useRef(false);
<<<<<<< HEAD
  const latestPayment = payments[0];
=======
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
>>>>>>> origin/main
  const canPay = reservationStatus === "PENDING";
  const pendingTransferPayment = latestPayment?.provider === "TRANSFER" && latestPayment.status === "PENDING";
  const showTransferDetails = canPay && (
    pendingTransferPayment
    || (latestPayment?.status !== "PENDING" && provider === "TRANSFER")
  );
  const transferAmount = pendingTransferPayment ? latestPayment.grossAmount : totalAmount;

  async function startPayment() {
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    setWorking(true);
    setError("");
    try {
      const response = await fetch("/api/hotel/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reservationId,
          provider,
        }),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          isRecord(payload) && typeof payload.error === "string"
            ? payload.error
            : "Pembayaran belum dapat dicatat.",
        );
      }
<<<<<<< HEAD
      onStatusUpdated();
=======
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
>>>>>>> origin/main
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Pembayaran belum dapat dicatat.");
    } finally {
      requestInFlight.current = false;
      setWorking(false);
    }
  }

  function printReceipt(payment: CustomerPaymentSummary) {
    setPrintingPayment(payment);
    window.setTimeout(() => window.print(), 50);
  }

  return (
    <section aria-labelledby="payment-panel-title" className="rounded-3xl border border-[#D8CEBF] bg-[linear-gradient(145deg,#FBF8F2_0%,#FFFFFF_72%)] p-5 shadow-[0_12px_32px_rgba(51,44,37,0.05)] sm:p-7">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#E7F0EB] text-forest">
          <ShieldCheck size={19} aria-hidden="true" />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#80603D]">Pembayaran</p>
          <h2 id="payment-panel-title" className="mt-1 text-xl font-semibold text-espresso">Metode pembayaran</h2>
        </div>
      </div>

      <p className="mt-4 text-sm leading-6 text-[#66594C]">
        Pilih metode pembayaran. Pembayaran akan berstatus menunggu konfirmasi staf sebelum reservasi dinyatakan dikonfirmasi.
      </p>

      {payments.length > 0 ? (
        <div className="mt-5 space-y-3">
          {payments.map((payment) => {
            const info = paymentStatusInfo[payment.status];
            const printable = payment.status === "SETTLEMENT" || payment.status === "CAPTURE";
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
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone={info.tone}>{info.label}</StatusBadge>
                    {printable && (
                      <button
                        type="button"
                        onClick={() => printReceipt(payment)}
                        className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#D8CEBF] px-3 text-xs font-semibold text-forest hover:bg-[#FAF7F0]"
                      >
                        <Printer size={15} aria-hidden="true" />
                        Cetak struk
                      </button>
                    )}
                  </div>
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
      {canPay && latestPayment?.status !== "PENDING" && (
        <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <label className="grid gap-2 text-sm font-medium text-espresso">
            Metode pembayaran
            <select
              value={provider}
              onChange={(event) => setProvider(event.target.value as ManualProvider)}
              className="h-11 rounded-md border border-[#D8CEBF] bg-white px-3 text-sm outline-none focus:border-forest focus:ring-2 focus:ring-forest/20"
            >
              <option value="CASH">Tunai</option>
              <option value="CARD">Kartu</option>
              <option value="TRANSFER">Transfer Bank</option>
            </select>
          </label>
=======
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
>>>>>>> origin/main
          <button
            type="button"
            onClick={() => void startPayment()}
            disabled={working || (provider === "TRANSFER" && !bankTransferDetails)}
            className="min-h-11 rounded-md bg-forest px-5 text-sm font-semibold text-white hover:bg-[#1D3D32] disabled:cursor-wait disabled:opacity-60"
          >
            {working ? "Mencatat..." : provider === "TRANSFER" ? "Lanjutkan transfer" : "Catat pembayaran"}
          </button>
        </div>
      )}

      {showTransferDetails && (
        <aside aria-label="Instruksi transfer bank" className="mt-5 rounded-2xl border border-[#D8CEBF] bg-[#FAF7F0] p-4 sm:p-5">
          <p className="text-sm font-semibold text-espresso">Transfer Bank {bankTransferDetails?.bankName ?? ""}</p>
          {bankTransferDetails ? (
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-taupe">Nama pemilik rekening</dt>
                <dd className="mt-1 font-semibold text-espresso">{bankTransferDetails.accountName}</dd>
              </div>
              <div>
                <dt className="text-taupe">Nomor rekening</dt>
                <dd className="mt-1 select-all font-mono text-lg font-semibold tracking-wide text-espresso">
                  {bankTransferDetails.accountNumber}
                </dd>
              </div>
              <div>
                <dt className="text-taupe">Jumlah transfer</dt>
                <dd className="mt-1 font-semibold text-espresso">{formatMoney(transferAmount)}</dd>
              </div>
            </dl>
          ) : (
            <p role="alert" className="mt-2 text-sm text-[#783B32]">
              Informasi rekening transfer belum tersedia. Silakan hubungi hotel.
            </p>
          )}
          <p className="mt-3 text-xs leading-5 text-taupe">
            Pastikan jumlah transfer sesuai total reservasi. Status pembayaran tetap menunggu verifikasi dana; reservasi dikonfirmasi setelah pembayaran diverifikasi.
          </p>
        </aside>
      )}

      {printingPayment && (
        <div className="receipt-print" aria-hidden="true">
          <div className="receipt-inner">
            <p className="receipt-brand">UPRAK HOTEL</p>
            <p className="receipt-title">STRUK PEMBAYARAN</p>
            <div className="receipt-rule" />
            <dl>
              <div><dt>Reservasi</dt><dd>{reservationCode}</dd></div>
              <div><dt>Kamar</dt><dd>{roomLabel}</dd></div>
              <div><dt>Nomor transaksi</dt><dd>{printingPayment.orderId}</dd></div>
              <div><dt>Metode</dt><dd>{printingPayment.paymentType ?? "-"}</dd></div>
              <div><dt>Tanggal</dt><dd>{formatDate(printingPayment.paidAt ?? printingPayment.createdAt)}</dd></div>
              <div><dt>Total</dt><dd>{formatMoney(printingPayment.grossAmount)}</dd></div>
            </dl>
            <div className="receipt-rule" />
            <p className="receipt-footer">Terima kasih atas pembayaran Anda.</p>
          </div>
        </div>
      )}
    </section>
  );
}
