"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, RefreshCw } from "lucide-react";
import { StatusBadge } from "@/src/components/ui/status-badge";
import { CustomerPaymentPanel } from "@/src/components/customer-payment-panel";
<<<<<<< HEAD
import { DemoPaymentPanel } from "@/src/components/demo-payment-panel";
=======
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
import {
  customerReservationStatuses,
  type CustomerReservationDetail,
  type CustomerPaymentProvider,
  type CustomerPaymentStatus,
  type CustomerPaymentSummary,
  type CustomerReservationRoom,
  type CustomerReservationStatus,
  type CustomerReservationSummary,
} from "@/src/lib/hotel/customer-reservations";
import type { BankTransferDetails } from "@/src/lib/payments/bank-transfer";

type RequestState<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "loaded"; data: T };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isReservationRoom(value: unknown): value is CustomerReservationRoom {
  return isRecord(value)
    && typeof value.roomNumber === "string"
    && isRecord(value.roomType)
    && typeof value.roomType.name === "string";
}

function isReservationStatus(value: unknown): value is CustomerReservationStatus {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(customerReservationStatuses, value);
}

function isCustomerPaymentStatus(value: unknown): value is CustomerPaymentStatus {
  return typeof value === "string" && [
    "PENDING",
    "SETTLEMENT",
    "CAPTURE",
    "DENY",
    "EXPIRE",
    "CANCEL",
    "REFUND",
    "FAILED",
  ].includes(value);
}

function isCustomerPaymentProvider(value: unknown): value is CustomerPaymentProvider {
  return value === "MIDTRANS" || value === "CASH" || value === "CARD" || value === "TRANSFER";
}

function isCustomerPaymentSummary(value: unknown): value is CustomerPaymentSummary {
  return isRecord(value)
    && typeof value.id === "string"
    && typeof value.orderId === "string"
<<<<<<< HEAD
    && isCustomerPaymentProvider(value.provider)
=======
<<<<<<< HEAD
    && ["MIDTRANS", "DEMO", "CASH", "CARD", "TRANSFER"].includes(String(value.provider))
=======
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
>>>>>>> origin/main
    && isCustomerPaymentStatus(value.status)
    && typeof value.grossAmount === "number"
    && (value.paymentType === null || typeof value.paymentType === "string")
    && typeof value.createdAt === "string"
    && (value.expiresAt === null || typeof value.expiresAt === "string")
    && (value.paidAt === null || typeof value.paidAt === "string");
}

function hasReservationSummaryFields(value: Record<string, unknown>) {
  return typeof value.id === "string"
    && typeof value.code === "string"
    && isReservationStatus(value.status)
    && typeof value.checkIn === "string"
    && typeof value.checkOut === "string"
    && typeof value.adults === "number"
    && typeof value.children === "number"
    && typeof value.totalAmount === "number"
    && typeof value.createdAt === "string"
    && (value.room === null || isReservationRoom(value.room));
}

function isReservationSummary(value: unknown): value is CustomerReservationSummary {
  return isRecord(value) && hasReservationSummaryFields(value);
}

function isReservationDetail(value: unknown): value is CustomerReservationDetail {
  return isRecord(value)
    && hasReservationSummaryFields(value)
    && (value.specialRequest === null || typeof value.specialRequest === "string")
    && (value.cancelledAt === null || typeof value.cancelledAt === "string")
    && Array.isArray(value.payments)
    && value.payments.every(isCustomerPaymentSummary);
}

function getApiError(payload: unknown, status: number) {
  if (status === 401) return "Sesi Anda berakhir. Silakan masuk kembali.";
  if (status === 403) return "Anda tidak memiliki akses ke informasi ini.";
  if (status === 404) return "Reservasi tidak ditemukan atau tidak dapat diakses.";
  if (isRecord(payload) && typeof payload.error === "string") return payload.error;
  return "Reservasi gagal dimuat. Silakan coba kembali.";
}

async function requestJson(url: string): Promise<unknown> {
  const response = await fetch(url, { cache: "no-store" });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error(getApiError(payload, response.status));
  return payload;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function ReservationLoading() {
  return (
    <div role="status" aria-live="polite" className="rounded-2xl border border-[#E3DACD] bg-white p-5 shadow-[0_12px_32px_rgba(51,44,37,0.05)] sm:p-6">
      <span className="text-sm font-medium text-taupe">Memuat informasi reservasi...</span>
      <div aria-hidden="true" className="mt-5 grid gap-3 sm:grid-cols-3">
        <span className="h-3 animate-pulse rounded bg-[#EEE8DE] motion-reduce:animate-none" />
        <span className="h-3 animate-pulse rounded bg-[#EEE8DE] motion-reduce:animate-none" />
        <span className="h-3 animate-pulse rounded bg-[#EEE8DE] motion-reduce:animate-none" />
      </div>
    </div>
  );
}

function ReservationError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-[#E8C9C4] bg-white p-6 shadow-[0_12px_32px_rgba(51,44,37,0.05)]">
      <h2 className="text-lg font-semibold text-espresso">Informasi belum dapat dimuat</h2>
      <p className="mt-2 text-sm leading-6 text-[#66594C]">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-md bg-forest px-4 text-sm font-semibold text-white hover:bg-[#1D3D32]"
      >
        <RefreshCw size={16} aria-hidden="true" />
        Coba lagi
      </button>
    </div>
  );
}

function ReservationStatus({ status }: { status: CustomerReservationStatus }) {
  const info = customerReservationStatuses[status];
  return <StatusBadge tone={info.tone}>{info.label}</StatusBadge>;
}

function ReservationCancelButton({
  reservationId,
  reservationCode,
  onCancelled,
}: {
  reservationId: string;
  reservationCode: string;
  onCancelled: () => void;
}) {
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");

  async function cancelReservation() {
    if (!window.confirm(`Batalkan reservasi ${reservationCode}? Pembayaran yang belum lunas juga akan dibatalkan.`)) return;
    setWorking(true);
    setError("");
    try {
      const response = await fetch(
        `/api/hotel/reservations/${encodeURIComponent(reservationId)}/cancel`,
        { method: "POST" },
      );
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(getApiError(payload, response.status));
      onCancelled();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Reservasi belum dapat dibatalkan.");
    } finally {
      setWorking(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={() => void cancelReservation()}
        disabled={working}
        className="inline-flex min-h-11 items-center rounded-md border border-[#E8C9C4] px-4 text-sm font-semibold text-[#783B32] hover:bg-[#FDF3F1] disabled:cursor-wait disabled:opacity-60"
      >
        {working ? "Membatalkan..." : "Batalkan booking"}
      </button>
      {error && <p role="alert" className="max-w-xs text-xs leading-5 text-[#783B32]">{error}</p>}
    </div>
  );
}

export function CustomerReservationList() {
  const [state, setState] = useState<RequestState<CustomerReservationSummary[]>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void requestJson("/api/hotel/reservations")
      .then((payload) => {
        if (!Array.isArray(payload) || !payload.every(isReservationSummary)) {
          throw new Error("Data reservasi yang diterima tidak valid.");
        }
        if (active) setState({ status: "loaded", data: payload });
      })
      .catch((error: unknown) => {
        console.error("Failed to load customer reservations", error);
        if (active) {
          setState({
            status: "error",
            message: error instanceof Error ? error.message : "Reservasi gagal dimuat. Silakan coba kembali.",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  function retry() {
    setState({ status: "loading" });
    setAttempt((value) => value + 1);
  }

  if (state.status === "loading") return <ReservationLoading />;
  if (state.status === "error") {
    return <ReservationError message={state.message} onRetry={retry} />;
  }
  if (state.data.length === 0) {
    return (
      <div className="rounded-3xl border border-[#E3DACD] bg-[radial-gradient(ellipse_at_50%_0%,rgba(231,216,195,0.45),transparent_52%),white] p-8 text-center shadow-[0_12px_32px_rgba(51,44,37,0.05)] sm:p-12">
        <CalendarDays className="mx-auto text-gold" size={32} aria-hidden="true" />
        <h2 className="mt-4 text-xl font-semibold text-espresso">Belum ada reservasi</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-taupe">
          Reservasi yang Anda buat akan muncul di halaman ini.
        </p>
        <Link
          href="/rooms#room-search"
          className="mt-5 inline-flex min-h-11 items-center rounded-md bg-forest px-5 text-sm font-semibold text-white hover:bg-[#1D3D32]"
        >
          Cari kamar
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {state.data.map((reservation) => (
        <article key={reservation.id} className="rounded-2xl border border-[#E3DACD] bg-white p-5 shadow-[0_12px_32px_rgba(51,44,37,0.05)] sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#66594C]">Kode reservasi</p>
              <h2 className="mt-1 text-lg font-semibold text-espresso">{reservation.code}</h2>
              <p className="mt-2 text-sm text-taupe">
                {reservation.room
                  ? `${reservation.room.roomType.name} · Kamar ${reservation.room.roomNumber}`
                  : "Informasi kamar belum tersedia"}
              </p>
            </div>
            <ReservationStatus status={reservation.status} />
          </div>
          <div className="mt-5 grid gap-4 border-t border-[#EEE8DE] pt-4 text-sm sm:grid-cols-3">
            <div>
              <p className="text-taupe">Check-in</p>
              <p className="mt-1 font-medium text-espresso">{formatDate(reservation.checkIn)}</p>
            </div>
            <div>
              <p className="text-taupe">Check-out</p>
              <p className="mt-1 font-medium text-espresso">{formatDate(reservation.checkOut)}</p>
            </div>
            <div>
              <p className="text-taupe">Total reservasi</p>
              <p className="mt-1 font-medium text-espresso">{formatMoney(reservation.totalAmount)}</p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-taupe">
              {reservation.adults} dewasa{reservation.children > 0 ? `, ${reservation.children} anak` : ""}
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/reservations/${encodeURIComponent(reservation.id)}`}
                aria-label={`Lihat detail reservasi ${reservation.code}`}
                className="inline-flex min-h-11 items-center rounded-md border border-[#D8CEBF] px-4 text-sm font-semibold text-forest hover:bg-[#FAF7F0]"
              >
                Lihat detail
              </Link>
              {(reservation.status === "PENDING" || reservation.status === "CONFIRMED") && (
                <ReservationCancelButton
                  reservationId={reservation.id}
                  reservationCode={reservation.code}
                  onCancelled={() => setAttempt((value) => value + 1)}
                />
              )}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export function CustomerReservationDetail({
  reservationId,
  isGuest = false,
<<<<<<< HEAD
  bankTransferDetails,
}: {
  reservationId: string;
  isGuest?: boolean;
  bankTransferDetails: BankTransferDetails | null;
=======
<<<<<<< HEAD
  demoPaymentEnabled = false,
}: {
  reservationId: string;
  isGuest?: boolean;
  demoPaymentEnabled?: boolean;
=======
}: {
  reservationId: string;
  isGuest?: boolean;
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
>>>>>>> origin/main
}) {
  const [state, setState] = useState<RequestState<CustomerReservationDetail>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const backHref = isGuest ? "/rooms#room-search" : "/reservations";
  const backLabel = isGuest ? "Kembali ke pilihan kamar" : "Kembali ke riwayat";

  useEffect(() => {
    let active = true;
    void requestJson(`/api/hotel/reservations/${encodeURIComponent(reservationId)}`)
      .then((payload) => {
        if (!isReservationDetail(payload)) throw new Error("Data reservasi yang diterima tidak valid.");
        if (active) setState({ status: "loaded", data: payload });
      })
      .catch((error: unknown) => {
        console.error("Failed to load customer reservation detail", error);
        if (active) {
          setState({
            status: "error",
            message: error instanceof Error ? error.message : "Reservasi gagal dimuat. Silakan coba kembali.",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [attempt, reservationId]);

  function retry() {
    setState({ status: "loading" });
    setAttempt((value) => value + 1);
  }

  if (state.status === "loading") return <ReservationLoading />;
  if (state.status === "error") {
    return (
      <div className="space-y-4">
        <Link href={backHref} className="inline-flex items-center gap-2 text-sm font-semibold text-forest hover:underline">
          <ArrowLeft size={16} aria-hidden="true" />
          {backLabel}
        </Link>
        <ReservationError message={state.message} onRetry={retry} />
      </div>
    );
  }

  const reservation = state.data;
  return (
    <div className="space-y-5">
      <Link href={backHref} className="inline-flex items-center gap-2 text-sm font-semibold text-forest hover:underline">
        <ArrowLeft size={16} aria-hidden="true" />
        {backLabel}
      </Link>
      {(reservation.status === "PENDING" || reservation.status === "CONFIRMED") && (
        <ReservationCancelButton
          reservationId={reservation.id}
          reservationCode={reservation.code}
          onCancelled={() => setAttempt((value) => value + 1)}
        />
      )}
      <section className="rounded-3xl border border-[#E3DACD] bg-white p-5 shadow-[0_12px_32px_rgba(51,44,37,0.05)] sm:p-8">
        <div className="flex flex-col gap-4 border-b border-[#EEE8DE] pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#80603D] sm:text-sm">Kode reservasi</p>
            <h2 className="mt-2 break-all text-2xl font-semibold tracking-tight text-espresso">{reservation.code}</h2>
          </div>
          <ReservationStatus status={reservation.status} />
        </div>
        <dl className="grid gap-x-8 gap-y-5 pt-5 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-taupe">Tipe kamar</dt>
            <dd className="mt-1 font-medium text-espresso">
              {reservation.room
                ? `${reservation.room.roomType.name} · Kamar ${reservation.room.roomNumber}`
                : "Informasi kamar belum tersedia"}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-taupe">Tanggal menginap</dt>
            <dd className="mt-1 font-medium text-espresso">
              {formatDate(reservation.checkIn)} – {formatDate(reservation.checkOut)}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-taupe">Jumlah tamu</dt>
            <dd className="mt-1 font-medium text-espresso">
              {reservation.adults} dewasa{reservation.children > 0 ? `, ${reservation.children} anak` : ""}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-taupe">Total reservasi</dt>
            <dd className="mt-1 font-medium text-espresso">{formatMoney(reservation.totalAmount)}</dd>
          </div>
          <div>
            <dt className="text-sm text-taupe">Dibuat pada</dt>
            <dd className="mt-1 font-medium text-espresso">{formatDate(reservation.createdAt)}</dd>
          </div>
          {reservation.cancelledAt && (
            <div>
              <dt className="text-sm text-taupe">Dibatalkan pada</dt>
              <dd className="mt-1 font-medium text-espresso">{formatDate(reservation.cancelledAt)}</dd>
            </div>
          )}
          <div className="sm:col-span-2">
            <dt className="text-sm text-taupe">Permintaan khusus</dt>
            <dd className="mt-1 whitespace-pre-wrap font-medium text-espresso">
              {reservation.specialRequest?.trim() || "Tidak ada permintaan khusus."}
            </dd>
          </div>
        </dl>
      </section>
      <CustomerPaymentPanel
        reservationId={reservation.id}
        reservationCode={reservation.code}
        reservationStatus={reservation.status}
        totalAmount={reservation.totalAmount}
        roomLabel={reservation.room
          ? `${reservation.room.roomType.name} - Kamar ${reservation.room.roomNumber}`
          : "Informasi kamar belum tersedia"}
        payments={reservation.payments}
        bankTransferDetails={bankTransferDetails}
        onStatusUpdated={() => setAttempt((value) => value + 1)}
      />
<<<<<<< HEAD
      {demoPaymentEnabled && (
        <DemoPaymentPanel
          reservationId={reservation.id}
          reservationStatus={reservation.status}
          payments={reservation.payments}
        />
      )}
=======
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
    </div>
  );
}
