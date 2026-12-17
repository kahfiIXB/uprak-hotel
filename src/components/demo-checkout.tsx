"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Clock3, ShieldAlert } from "lucide-react";
import { StatusBadge } from "@/src/components/ui/status-badge";

type Props = {
  payment: {
    orderId: string;
    status: string;
    grossAmount: number;
    paymentType: string | null;
    expiresAt: string | null;
  };
  reservation: {
    id: string;
    code: string;
    status: string;
    checkIn: string;
    checkOut: string;
    room: string;
  };
};

const outcomes = [
  { value: "SETTLEMENT", label: "Simulasikan berhasil", description: "Menandai pembayaran demo berhasil.", tone: "green" },
  { value: "DENY", label: "Simulasikan ditolak", description: "Menandai pembayaran demo ditolak.", tone: "red" },
  { value: "EXPIRE", label: "Simulasikan kedaluwarsa", description: "Menandai pembayaran demo kedaluwarsa.", tone: "taupe" },
] as const;

const methodLabels: Record<string, string> = {
  VIRTUAL_ACCOUNT_BCA: "Virtual Account demo · BCA",
  VIRTUAL_ACCOUNT_BNI: "Virtual Account demo · BNI",
  VIRTUAL_ACCOUNT_BRI: "Virtual Account demo · BRI",
  QRIS_DEMO: "QRIS demo · placeholder non-scan",
  EWALLET_DEMO: "E-wallet demo",
  BANK_TRANSFER_DEMO: "Transfer bank demo",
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

function statusInfo(status: string) {
  if (status === "SETTLEMENT") return { label: "Simulasi berhasil", tone: "green" as const };
  if (status === "DENY") return { label: "Simulasi ditolak", tone: "red" as const };
  if (status === "EXPIRE") return { label: "Simulasi kedaluwarsa", tone: "taupe" as const };
  return { label: "Menunggu simulasi", tone: "gold" as const };
}

function getErrorMessage(payload: unknown) {
  return isRecord(payload) && typeof payload.error === "string"
    ? payload.error
    : "Hasil simulasi belum dapat diproses.";
}

export function DemoCheckout({ payment, reservation }: Props) {
  const [status, setStatus] = useState(payment.status);
  const [reservationStatus, setReservationStatus] = useState(reservation.status);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState<number | null>(null);
  const currentStatus = statusInfo(status);
  const remainingMs = payment.expiresAt && now !== null
    ? Math.max(0, new Date(payment.expiresAt).getTime() - now)
    : null;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  async function simulate(outcome: (typeof outcomes)[number]["value"]) {
    const selected = outcomes.find((item) => item.value === outcome);
    if (!selected || working) return;
    const confirmed = window.confirm(
      `SIMULASI / DEMO — TIDAK ADA TRANSAKSI UANG NYATA.\n\n${selected.description}\n\nLanjutkan simulasi?`,
    );
    if (!confirmed) return;

    setWorking(true);
    setError("");
    try {
      const response = await fetch(`/api/hotel/payments/demo/${encodeURIComponent(payment.orderId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outcome }),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(getErrorMessage(payload));
      if (
        !isRecord(payload)
        || typeof payload.status !== "string"
        || typeof payload.reservationStatus !== "string"
      ) {
        throw new Error("Respons status simulasi tidak valid.");
      }
      setStatus(payload.status);
      setReservationStatus(payload.reservationStatus);
    } catch (requestError) {
      console.error("Demo payment outcome simulation failed", requestError);
      setError(requestError instanceof Error ? requestError.message : "Hasil simulasi belum dapat diproses.");
    } finally {
      setWorking(false);
    }
  }

  return (
    <section className="mt-7 rounded-3xl border border-[#D8CEBF] bg-white p-5 shadow-[0_12px_32px_rgba(51,44,37,0.06)] sm:p-8">
      <p role="note" className="rounded-xl border-2 border-[#B58B58] bg-[#FAF4E8] p-4 text-sm font-bold leading-6 text-[#66594C]">
        SIMULASI / DEMO — TIDAK ADA TRANSAKSI UANG NYATA
        <span className="mt-1 block font-medium">
          Checkout ini tidak terhubung ke bank atau payment gateway. Jangan masukkan nomor kartu, PIN, password, OTP, atau data rahasia.
        </span>
      </p>

      <div className="mt-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#80603D]">Status simulasi</p>
          <h2 className="mt-1 text-xl font-semibold text-espresso">Pembayaran demo</h2>
        </div>
        <StatusBadge tone={currentStatus.tone}>{currentStatus.label}</StatusBadge>
      </div>

      <dl className="mt-5 grid gap-4 rounded-xl bg-[#FAF7F0] p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-taupe">Order ID demo</dt>
          <dd className="mt-1 break-all font-mono text-xs font-semibold text-espresso">{payment.orderId}</dd>
        </div>
        <div>
          <dt className="text-taupe">Nilai simulasi</dt>
          <dd className="mt-1 font-semibold text-espresso">{formatMoney(payment.grossAmount)}</dd>
        </div>
        <div>
          <dt className="text-taupe">Metode tampilan</dt>
          <dd className="mt-1 font-medium text-espresso">
            {payment.paymentType ? methodLabels[payment.paymentType] ?? payment.paymentType : "Demo"}
          </dd>
        </div>
        <div>
          <dt className="text-taupe">Batas waktu</dt>
          <dd className="mt-1 inline-flex items-center gap-1.5 font-medium text-espresso">
            <Clock3 size={15} aria-hidden="true" />
            {payment.expiresAt
              ? new Intl.DateTimeFormat("id-ID", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "Asia/Jakarta",
              }).format(new Date(payment.expiresAt))
              : "Tidak tersedia"}
          </dd>
          {status === "PENDING" && payment.expiresAt && (
            <p className="mt-1 text-xs text-taupe">
              {remainingMs === null
                ? "Menghitung sisa waktu..."
                : remainingMs > 0
                ? `Sisa waktu demo: ${String(Math.floor(remainingMs / 60000)).padStart(2, "0")}:${String(Math.floor((remainingMs % 60000) / 1000)).padStart(2, "0")}`
                : "Waktu simulasi habis"}
            </p>
          )}
        </div>
        <div>
          <dt className="text-taupe">Kode reservasi</dt>
          <dd className="mt-1 font-medium text-espresso">{reservation.code}</dd>
        </div>
        <div>
          <dt className="text-taupe">Kamar</dt>
          <dd className="mt-1 font-medium text-espresso">{reservation.room}</dd>
        </div>
        <div>
          <dt className="text-taupe">Tanggal menginap</dt>
          <dd className="mt-1 font-medium text-espresso">{reservation.checkIn} – {reservation.checkOut}</dd>
        </div>
      </dl>

      {payment.paymentType === "QRIS_DEMO" && (
        <div className="mt-5 grid min-h-36 place-items-center rounded-xl border border-dashed border-[#D8CEBF] bg-[#FAF7F0] p-5 text-center">
          <div>
            <p className="text-2xl font-bold tracking-[0.25em] text-[#B58B58]">DEMO</p>
            <p className="mt-1 text-xs font-semibold text-taupe">Placeholder QRIS · bukan kode QR · tidak dapat dipindai</p>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-5 rounded-lg border border-[#E8C9C4] bg-[#F7E5E2] p-3 text-sm text-[#783B32]">
          {error}
        </p>
      )}

      {status === "PENDING" ? (
        <div className="mt-6 space-y-3">
          <p className="text-sm font-semibold text-espresso">Pilih hasil untuk demonstrasi</p>
          {outcomes.map((outcome) => (
            <button
              key={outcome.value}
              type="button"
              onClick={() => void simulate(outcome.value)}
              disabled={working}
              className="flex min-h-12 w-full items-center justify-between gap-4 rounded-xl border border-[#D8CEBF] bg-white px-4 py-3 text-left hover:bg-[#FAF7F0] disabled:cursor-wait disabled:opacity-60"
            >
              <span>
                <span className="block text-sm font-semibold text-espresso">
                  {working ? "Memproses simulasi..." : outcome.label}
                </span>
                <span className="mt-1 block text-xs text-taupe">{outcome.description}</span>
              </span>
              <span aria-hidden="true" className="text-[#80603D]">→</span>
            </button>
          ))}
        </div>
      ) : (
        <div role="status" className="mt-6 rounded-xl border border-[#E7D8C3] bg-[#FAF4E8] p-4">
          <p className="flex items-center gap-2 font-semibold text-espresso">
            {status === "SETTLEMENT"
              ? <CheckCircle2 size={18} aria-hidden="true" />
              : <ShieldAlert size={18} aria-hidden="true" />}
            Hasil simulasi tersimpan
          </p>
          <p className="mt-1 text-sm text-taupe">
            Status reservasi: {reservationStatus}. Hasil ini hanya untuk demo, bukan bukti transaksi atau pendapatan.
          </p>
        </div>
      )}

      <Link
        href={`/reservations/${encodeURIComponent(reservation.id)}`}
        className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-forest hover:underline"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Kembali ke detail reservasi
      </Link>
      <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-taupe">
        <ShieldAlert className="mt-0.5 shrink-0" size={14} aria-hidden="true" />
        Sistem hanya mencatat hasil demonstrasi. Tidak ada pembayaran yang dikirim ke pihak luar.
      </p>
    </section>
  );
}
