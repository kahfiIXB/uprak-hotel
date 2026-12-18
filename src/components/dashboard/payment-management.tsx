"use client";

import { useMemo, useRef, useState } from "react";
import { Printer } from "lucide-react";
import { StatusBadge } from "@/src/components/ui/status-badge";

type PaymentStatus =
  | "PENDING"
  | "SETTLEMENT"
  | "CAPTURE"
  | "DENY"
  | "EXPIRE"
  | "CANCEL"
  | "REFUND"
  | "FAILED";

type ManualProvider = "CASH" | "CARD" | "TRANSFER";

type PaymentRow = {
  id: string;
  orderId: string;
  status: PaymentStatus;
  provider: "MIDTRANS" | ManualProvider;
  grossAmount: number;
  paymentType: string | null;
  createdAt: string;
  paidAt: string | null;
  reservation: {
    code: string;
    totalAmount: number;
    customer: { fullName: string; phone: string } | null;
  };
};

type ReservationOption = {
  id: string;
  code: string;
  status: string;
  totalAmount: number;
  customer: { fullName: string };
};

const toneByStatus: Record<PaymentStatus, "green" | "gold" | "taupe" | "red"> = {
  PENDING: "gold",
  SETTLEMENT: "green",
  CAPTURE: "green",
  DENY: "red",
  EXPIRE: "taupe",
  CANCEL: "taupe",
  REFUND: "taupe",
  FAILED: "red",
};

function formatMoney(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function PaymentManagement({
  initialPayments,
  reservations,
}: {
  initialPayments: PaymentRow[];
  reservations: ReservationOption[];
}) {
  const [payments, setPayments] = useState(initialPayments);
  const [reservationId, setReservationId] = useState("");
  const [provider, setProvider] = useState<ManualProvider>("CASH");
  const [search, setSearch] = useState("");
  const [working, setWorking] = useState("");
  const [feedback, setFeedback] = useState("");
  const [printingPayment, setPrintingPayment] = useState<PaymentRow | null>(null);
  const mutationInFlight = useRef(false);

  const selectedReservation = reservations.find((reservation) => reservation.id === reservationId);
  const visiblePayments = useMemo(() => {
    const query = search.trim().toLowerCase();
    return payments.filter((payment) =>
      !query
      || payment.orderId.toLowerCase().includes(query)
      || payment.reservation.code.toLowerCase().includes(query)
      || (payment.reservation.customer?.fullName ?? "").toLowerCase().includes(query),
    );
  }, [payments, search]);

  async function readJson(response: Response) {
    return response.json().catch(() => null);
  }

  async function createPayment() {
    if (!selectedReservation || mutationInFlight.current) return;
    mutationInFlight.current = true;
    setWorking("create");
    setFeedback("");
    try {
      const response = await fetch("/api/hotel/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reservationId,
          provider,
        }),
      });
      const payload = await readJson(response);
      if (!response.ok) {
        throw new Error(isRecord(payload) && typeof payload.error === "string" ? payload.error : "Pembayaran gagal dicatat.");
      }
      if (!isRecord(payload) || typeof payload.id !== "string") throw new Error("Respons pembayaran tidak valid.");
      const paymentId = payload.id;
      const newPayment: PaymentRow = {
        id: paymentId,
        orderId: String(payload.orderId),
        status: payload.status as PaymentStatus,
        provider,
        grossAmount: typeof payload.grossAmount === "number"
          ? payload.grossAmount
          : Number(payload.grossAmount),
        paymentType: provider === "CASH" ? "Tunai" : provider === "CARD" ? "Kartu" : "Transfer Bank",
        createdAt: typeof payload.createdAt === "string" ? payload.createdAt : new Date().toISOString(),
        paidAt: null,
        reservation: {
          code: selectedReservation.code,
          totalAmount: selectedReservation.totalAmount,
          customer: { fullName: selectedReservation.customer.fullName, phone: "" },
        },
      };
      setPayments((current) => [
        newPayment,
        ...current.filter((payment) => payment.id !== paymentId),
      ]);
      setFeedback(response.status === 200
        ? "Pembayaran tertunda yang sama sudah tercatat."
        : "Pembayaran berhasil dicatat dan menunggu konfirmasi.");
      setReservationId("");
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Pembayaran gagal dicatat.");
    } finally {
      mutationInFlight.current = false;
      setWorking("");
    }
  }

  async function updateStatus(payment: PaymentRow, status: "SETTLEMENT" | "DENY" | "CANCEL" | "REFUND") {
    if (mutationInFlight.current) return;
    const confirmation = status === "REFUND"
      ? `Proses pengembalian dana untuk pembayaran ${payment.orderId}?`
      : status === "CANCEL"
        ? `Batalkan pembayaran ${payment.orderId}?`
        : null;
    if (confirmation && !window.confirm(confirmation)) return;
    mutationInFlight.current = true;
    setWorking(payment.id);
    setFeedback("");
    try {
      const response = await fetch(`/api/hotel/payments/${encodeURIComponent(payment.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const payload = await readJson(response);
      if (!response.ok) {
        throw new Error(isRecord(payload) && typeof payload.error === "string" ? payload.error : "Status pembayaran gagal diperbarui.");
      }
      setPayments((current) => current.map((item) => item.id === payment.id
        ? {
            ...item,
            status,
            paidAt: status === "SETTLEMENT" ? item.paidAt ?? new Date().toISOString() : item.paidAt,
          }
        : item));
      setFeedback(status === "SETTLEMENT"
        ? "Pembayaran dikonfirmasi lunas."
        : status === "REFUND"
          ? "Pengembalian dana dicatat."
          : "Status pembayaran diperbarui.");
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Status pembayaran gagal diperbarui.");
    } finally {
      mutationInFlight.current = false;
      setWorking("");
    }
  }

  function printReceipt(payment: PaymentRow) {
    setPrintingPayment(payment);
    window.setTimeout(() => window.print(), 50);
  }

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-[#E3DACD] bg-white p-4 sm:p-5">
        <h2 className="font-semibold text-espresso">Catat pembayaran manual</h2>
        <p className="mt-1 text-sm text-taupe">Gunakan tunai, kartu, atau transfer bank. Nominal otomatis mengikuti total reservasi.</p>
        <div className="mt-4 grid gap-3 md:grid-cols-[minmax(260px,1fr)_180px_auto] md:items-end">
          <label className="grid gap-2 text-sm font-medium text-espresso">
            Reservasi
            <select
              value={reservationId}
              onChange={(event) => setReservationId(event.target.value)}
              className="h-11 rounded-md border border-[#D8CEBF] bg-white px-3 text-sm outline-none focus:border-forest focus:ring-2 focus:ring-forest/20"
            >
              <option value="">Pilih reservasi</option>
              {reservations.map((reservation) => (
                <option key={reservation.id} value={reservation.id}>
                  {reservation.code} - {reservation.customer.fullName} - {formatMoney(reservation.totalAmount)}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-2 text-sm font-medium text-espresso">
            Metode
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
          <button
            type="button"
            onClick={() => void createPayment()}
            disabled={!selectedReservation || working === "create"}
            className="min-h-11 rounded-md bg-forest px-5 text-sm font-semibold text-white hover:bg-[#1D3D32] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {working === "create" ? "Mencatat..." : "Catat pembayaran"}
          </button>
        </div>
        {feedback && <p className="mt-3 text-sm text-forest" role="status">{feedback}</p>}
      </div>

      <div className="rounded-2xl border border-[#E3DACD] bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-semibold text-espresso">Transaksi terbaru</h2>
            <p className="mt-1 text-sm text-taupe">Maksimal 200 transaksi ditampilkan.</p>
          </div>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari order atau reservasi..."
            className="h-10 w-full rounded-md border border-[#D8CEBF] px-3 text-sm outline-none focus:border-forest focus:ring-2 focus:ring-forest/20 sm:w-72"
          />
        </div>
        {visiblePayments.length === 0 ? (
          <p className="rounded-xl bg-[#FAF7F0] p-6 text-center text-sm text-taupe">Belum ada transaksi pembayaran.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-taupe">
                <tr className="border-b border-[#EEE8DE]">
                  <th scope="col" className="pb-3 pr-4">Order ID</th>
                  <th scope="col" className="pb-3 pr-4">Reservasi</th>
                  <th scope="col" className="pb-3 pr-4">Metode</th>
                  <th scope="col" className="pb-3 pr-4">Nominal</th>
                  <th scope="col" className="pb-3 pr-4">Status</th>
                  <th scope="col" className="pb-3">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {visiblePayments.map((payment) => (
                  <tr key={payment.id} className="border-b border-[#F1ECE4] last:border-0">
                    <td className="break-all py-4 pr-4 font-mono text-xs font-semibold">{payment.orderId}</td>
                    <td className="py-4 pr-4 text-taupe">{payment.reservation.code}</td>
                    <td className="py-4 pr-4">{payment.paymentType ?? payment.provider}</td>
                    <td className="py-4 pr-4">{formatMoney(payment.grossAmount)}</td>
                    <td className="py-4 pr-4"><StatusBadge tone={toneByStatus[payment.status]}>{payment.status}</StatusBadge></td>
                    <td className="py-4">
                      <div className="flex flex-wrap gap-2">
                        {payment.status === "PENDING" && (
                          <>
                            <button type="button" disabled={working === payment.id} onClick={() => void updateStatus(payment, "SETTLEMENT")} className="min-h-9 rounded-md bg-forest px-3 text-xs font-semibold text-white disabled:opacity-60">Konfirmasi lunas</button>
                            <button type="button" disabled={working === payment.id} onClick={() => void updateStatus(payment, "DENY")} className="min-h-9 rounded-md border border-[#D8CEBF] px-3 text-xs font-semibold text-[#783B32] disabled:opacity-60">Tolak</button>
                          </>
                        )}
                        {(payment.status === "SETTLEMENT" || payment.status === "CAPTURE") && (
                          <>
                            <button type="button" onClick={() => printReceipt(payment)} className="inline-flex min-h-9 items-center gap-2 rounded-md border border-[#D8CEBF] px-3 text-xs font-semibold text-forest">
                              <Printer size={14} aria-hidden="true" /> Cetak struk
                            </button>
                            {payment.provider !== "MIDTRANS" && (
                              <button
                                type="button"
                                disabled={working === payment.id}
                                onClick={() => void updateStatus(payment, "REFUND")}
                                className="min-h-9 rounded-md border border-[#D8CEBF] px-3 text-xs font-semibold text-[#783B32] disabled:opacity-60"
                              >
                                Proses refund
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {printingPayment && (
        <div className="receipt-print" aria-hidden="true">
          <div className="receipt-inner">
            <p className="receipt-brand">UPRAK HOTEL</p>
            <p className="receipt-title">STRUK PEMBAYARAN</p>
            <div className="receipt-rule" />
            <dl>
              <div><dt>Reservasi</dt><dd>{printingPayment.reservation.code}</dd></div>
              <div><dt>Pelanggan</dt><dd>{printingPayment.reservation.customer?.fullName ?? "-"}</dd></div>
              <div><dt>Nomor transaksi</dt><dd>{printingPayment.orderId}</dd></div>
              <div><dt>Metode</dt><dd>{printingPayment.paymentType ?? printingPayment.provider}</dd></div>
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
