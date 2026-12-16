"use client";

import { useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Eye, LoaderCircle, Plus, Search, X } from "lucide-react";
import { StatusBadge } from "@/src/components/ui/status-badge";

type ReservationStatus =
  | "PENDING"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "CHECKED_OUT"
  | "CANCELLED"
  | "NO_SHOW";

type ReservationRow = {
  id: string;
  code: string;
  status: ReservationStatus;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  totalAmount: number;
  specialRequest: string | null;
  customer: { id: string; fullName: string; phone: string };
  room: { roomNumber: string; roomType: { name: string } } | null;
};

type CustomerOption = { id: string; fullName: string; phone: string };
type RoomTypeOption = { id: string; name: string; capacity: number };
type AvailableRoom = { id: string; roomNumber: string; floor: number | null };
type Feedback = { kind: "success" | "error"; message: string };

const statusInfo: Record<ReservationStatus, { label: string; tone: "green" | "gold" | "taupe" | "red" }> = {
  PENDING: { label: "Menunggu", tone: "gold" },
  CONFIRMED: { label: "Dikonfirmasi", tone: "green" },
  CHECKED_IN: { label: "Check-in", tone: "green" },
  CHECKED_OUT: { label: "Check-out", tone: "taupe" },
  CANCELLED: { label: "Dibatalkan", tone: "red" },
  NO_SHOW: { label: "Tidak hadir", tone: "taupe" },
};

const nextStatuses: Partial<Record<ReservationStatus, ReservationStatus[]>> = {
  PENDING: ["CONFIRMED", "CANCELLED", "NO_SHOW"],
  CONFIRMED: ["CHECKED_IN", "CANCELLED", "NO_SHOW"],
  CHECKED_IN: ["CHECKED_OUT"],
};

function isAvailableRoomList(value: unknown): value is AvailableRoom[] {
  return Array.isArray(value) && value.every((room) =>
    typeof room === "object"
    && room !== null
    && "id" in room
    && typeof room.id === "string"
    && "roomNumber" in room
    && typeof room.roomNumber === "string"
    && "floor" in room
    && (typeof room.floor === "number" || room.floor === null),
  );
}

async function readJson(response: Response): Promise<unknown> {
  return response.json().catch(() => null);
}

function errorMessage(value: unknown, fallback: string) {
  return typeof value === "object"
    && value !== null
    && "error" in value
    && typeof value.error === "string"
    ? value.error
    : fallback;
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function hotelDateTime(date: string, time: string) {
  return new Date(`${date}T${time}:00+07:00`).toISOString();
}

export function ReservationManagement({
  initialReservations,
  customers,
  roomTypes,
}: {
  initialReservations: ReservationRow[];
  customers: CustomerOption[];
  roomTypes: RoomTypeOption[];
}) {
  const router = useRouter();
  const [reservations, setReservations] = useState(initialReservations);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | ReservationStatus>("ALL");
  const [dateFilter, setDateFilter] = useState("");
  const [selected, setSelected] = useState<ReservationRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [working, setWorking] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [formError, setFormError] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [roomTypeId, setRoomTypeId] = useState("");
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [availableRooms, setAvailableRooms] = useState<AvailableRoom[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState("");
  const [searchingRooms, setSearchingRooms] = useState(false);
  const mutationInFlight = useRef(false);

  const visibleReservations = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("id-ID");
    return reservations.filter((reservation) => {
      const matchesSearch = !query
        || reservation.code.toLocaleLowerCase("id-ID").includes(query)
        || reservation.customer.fullName.toLocaleLowerCase("id-ID").includes(query)
        || reservation.room?.roomNumber.toLocaleLowerCase("id-ID").includes(query);
      const matchesDate = !dateFilter || reservation.checkIn.slice(0, 10) === dateFilter;
      return matchesSearch
        && matchesDate
        && (statusFilter === "ALL" || reservation.status === statusFilter);
    });
  }, [reservations, search, dateFilter, statusFilter]);

  async function updateStatus(reservation: ReservationRow, status: ReservationStatus) {
    if (mutationInFlight.current) return;
    if (status === "CANCELLED" && !window.confirm(`Batalkan reservasi ${reservation.code}?`)) return;
    mutationInFlight.current = true;
    setWorking(reservation.id);
    setFeedback(null);
    try {
      const response = await fetch(`/api/hotel/reservations/${encodeURIComponent(reservation.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const payload = await readJson(response);
      if (!response.ok) throw new Error(errorMessage(payload, "Status reservasi gagal diperbarui."));
      setReservations((current) => current.map((item) =>
        item.id === reservation.id ? { ...item, status } : item,
      ));
      setSelected((current) => current?.id === reservation.id ? { ...current, status } : current);
      setFeedback({ kind: "success", message: `Status reservasi ${reservation.code} diperbarui.` });
    } catch (error) {
      setFeedback({
        kind: "error",
        message: error instanceof Error ? error.message : "Status reservasi gagal diperbarui.",
      });
    } finally {
      mutationInFlight.current = false;
      setWorking("");
    }
  }

  async function findAvailableRooms() {
    setFormError("");
    setAvailableRooms([]);
    setSelectedRoomId("");
    const type = roomTypes.find((item) => item.id === roomTypeId);
    if (!checkIn || !checkOut || !type) {
      setFormError("Pilih tipe kamar dan tanggal menginap terlebih dahulu.");
      return;
    }
    if (adults + children > type.capacity) {
      setFormError(`Kapasitas tipe kamar ini maksimal ${type.capacity} tamu.`);
      return;
    }
    if (new Date(checkOut) <= new Date(checkIn)) {
      setFormError("Check-out harus setelah check-in.");
      return;
    }
    setSearchingRooms(true);
    try {
      const query = new URLSearchParams({
        roomTypeId,
        checkIn: hotelDateTime(checkIn, "14:00"),
        checkOut: hotelDateTime(checkOut, "12:00"),
      });
      const response = await fetch(`/api/hotel/availability?${query.toString()}`);
      const payload = await readJson(response);
      if (!response.ok) throw new Error(errorMessage(payload, "Ketersediaan kamar gagal diperiksa."));
      if (!isAvailableRoomList(payload)) throw new Error("Respons ketersediaan kamar tidak valid.");
      setAvailableRooms(payload);
      if (payload.length === 0) setFormError("Tidak ada kamar dengan tipe tersebut yang tersedia pada tanggal pilihan.");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Ketersediaan kamar gagal diperiksa.");
    } finally {
      setSearchingRooms(false);
    }
  }

  async function createReservation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mutationInFlight.current) return;
    setFormError("");
    const formData = new FormData(event.currentTarget);
    const customerId = String(formData.get("customerId") ?? "");
    if (!customerId || !selectedRoomId || !checkIn || !checkOut) {
      setFormError("Pilih customer, kamar tersedia, dan tanggal menginap.");
      return;
    }
    const type = roomTypes.find((item) => item.id === roomTypeId);
    if (!Number.isInteger(adults) || adults < 1 || !Number.isInteger(children) || children < 0 || adults + children > 20) {
      setFormError("Jumlah tamu harus antara 1 dan 20 orang.");
      return;
    }
    if (!type || adults + children > type.capacity) {
      setFormError("Kapasitas tipe kamar tidak mencukupi jumlah tamu.");
      return;
    }
    mutationInFlight.current = true;
    setWorking("create");
    try {
      const response = await fetch("/api/hotel/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId,
          roomId: selectedRoomId,
          checkIn: hotelDateTime(checkIn, "14:00"),
          checkOut: hotelDateTime(checkOut, "12:00"),
          adults,
          children,
          specialRequest: String(formData.get("specialRequest") ?? ""),
        }),
      });
      const payload = await readJson(response);
      if (!response.ok) throw new Error(errorMessage(payload, "Reservasi gagal dibuat."));
      if (
        typeof payload !== "object"
        || payload === null
        || !("id" in payload)
        || typeof payload.id !== "string"
        || !("code" in payload)
        || typeof payload.code !== "string"
      ) {
        throw new Error("Respons pembuatan reservasi tidak valid.");
      }
      const customer = customers.find((item) => item.id === customerId);
      const selectedRoom = availableRooms.find((item) => item.id === selectedRoomId);
      const selectedType = roomTypes.find((item) => item.id === roomTypeId);
      if (!customer || !selectedRoom || !selectedType) throw new Error("Data reservasi tidak dapat ditampilkan. Muat ulang halaman.");
      const createdReservation: ReservationRow = {
        id: payload.id,
        code: payload.code,
        status: "PENDING",
        checkIn: hotelDateTime(checkIn, "14:00"),
        checkOut: hotelDateTime(checkOut, "12:00"),
        adults,
        children,
        totalAmount: "totalAmount" in payload ? Number(payload.totalAmount) : 0,
        specialRequest: String(formData.get("specialRequest") ?? "") || null,
        customer,
        room: { roomNumber: selectedRoom.roomNumber, roomType: { name: selectedType.name } },
      };
      setReservations((current) => [createdReservation, ...current]);
      setCreating(false);
      setFeedback({ kind: "success", message: "Reservasi berhasil dibuat." });
      router.refresh();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Reservasi gagal dibuat.");
    } finally {
      mutationInFlight.current = false;
      setWorking("");
    }
  }

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#80603D]">Operasional</p>
          <h1 className="mt-2 text-2xl font-semibold text-espresso sm:text-3xl">Reservasi</h1>
          <p className="mt-2 text-sm text-taupe">Kelola pemesanan, kedatangan, dan check-out tamu.</p>
        </div>
        <button type="button" onClick={() => { setCreating((value) => !value); setFormError(""); }} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-forest px-4 text-sm font-semibold text-white hover:bg-[#1D3D32] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
          {creating ? <X size={17} aria-hidden="true" /> : <Plus size={17} aria-hidden="true" />}
          {creating ? "Tutup formulir" : "Reservasi baru"}
        </button>
      </header>

      {feedback && (
        <p role={feedback.kind === "error" ? "alert" : "status"} className={`rounded-lg border p-3 text-sm ${feedback.kind === "error" ? "border-[#E8C9C4] bg-[#F7E5E2] text-[#783B32]" : "border-[#C9D8CF] bg-[#E7F0EB] text-forest"}`}>
          {feedback.message}
        </p>
      )}

      {creating && (
        <form onSubmit={createReservation} className="space-y-5 rounded-2xl border border-[#D8CEBF] bg-white p-5 shadow-sm sm:p-6">
          <div>
            <h2 className="text-lg font-semibold text-espresso">Buat reservasi</h2>
            <p className="mt-1 text-sm text-taupe">Harga dan kamar final divalidasi kembali oleh server.</p>
          </div>
          {formError && <p role="alert" className="rounded-lg border border-[#E8C9C4] bg-[#F7E5E2] p-3 text-sm text-[#783B32]">{formError}</p>}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="space-y-1.5 text-sm font-medium text-espresso">
              Customer
              <select name="customerId" required className="h-11 w-full rounded-md border border-[#D8CEBF] bg-white px-3">
                <option value="">Pilih customer</option>
                {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.fullName} · {customer.phone}</option>)}
              </select>
            </label>
            <label className="space-y-1.5 text-sm font-medium text-espresso">
              Tipe kamar
              <select value={roomTypeId} onChange={(event) => { setRoomTypeId(event.target.value); setAvailableRooms([]); setSelectedRoomId(""); }} required className="h-11 w-full rounded-md border border-[#D8CEBF] bg-white px-3">
                <option value="">Pilih tipe kamar</option>
                {roomTypes.map((type) => <option key={type.id} value={type.id}>{type.name} · maks. {type.capacity} tamu</option>)}
              </select>
            </label>
            <label className="space-y-1.5 text-sm font-medium text-espresso">
              Check-in
              <input type="date" value={checkIn} onChange={(event) => { setCheckIn(event.target.value); setAvailableRooms([]); setSelectedRoomId(""); }} required className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-espresso">
              Check-out
              <input type="date" value={checkOut} onChange={(event) => { setCheckOut(event.target.value); setAvailableRooms([]); setSelectedRoomId(""); }} required className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-espresso">
              Dewasa
              <input name="adults" type="number" min={1} max={20} value={adults} onChange={(event) => { setAdults(Number(event.target.value)); setAvailableRooms([]); setSelectedRoomId(""); }} required className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-espresso">
              Anak-anak
              <input name="children" type="number" min={0} max={20} value={children} onChange={(event) => { setChildren(Number(event.target.value)); setAvailableRooms([]); setSelectedRoomId(""); }} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-espresso sm:col-span-2 lg:col-span-3">
              Permintaan khusus <span className="font-normal text-taupe">(opsional)</span>
              <textarea name="specialRequest" maxLength={1000} rows={2} className="w-full rounded-md border border-[#D8CEBF] px-3 py-2" />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => void findAvailableRooms()} disabled={searchingRooms || !roomTypeId || !checkIn || !checkOut} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-[#D8CEBF] px-4 text-sm font-semibold text-forest disabled:opacity-50">
              {searchingRooms && <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />}
              {searchingRooms ? "Memeriksa..." : "Cek ketersediaan"}
            </button>
            {availableRooms.length > 0 && (
              <label className="min-w-60 flex-1 space-y-1 text-sm font-medium text-espresso">
                Pilih kamar tersedia
                <select value={selectedRoomId} onChange={(event) => setSelectedRoomId(event.target.value)} className="h-11 w-full rounded-md border border-[#D8CEBF] bg-white px-3">
                  <option value="">Pilih nomor kamar</option>
                  {availableRooms.map((room) => <option key={room.id} value={room.id}>Kamar {room.roomNumber}{room.floor ? ` · Lantai ${room.floor}` : ""}</option>)}
                </select>
              </label>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={working === "create" || !selectedRoomId} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-forest px-5 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-60">
              {working === "create" && <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />}
              {working === "create" ? "Membuat reservasi..." : "Simpan reservasi"}
            </button>
            <button type="button" onClick={() => setCreating(false)} disabled={working === "create"} className="min-h-11 rounded-md border border-[#D8CEBF] px-5 text-sm font-semibold text-espresso">Batal</button>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-[#E3DACD] bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <label className="relative">
            <span className="sr-only">Cari kode, customer, atau kamar</span>
            <Search size={16} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-taupe" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari kode, customer, kamar" className="h-11 w-full rounded-md border border-[#D8CEBF] pl-9 pr-3 text-sm" />
          </label>
          <label>
            <span className="sr-only">Filter tanggal check-in</span>
            <input type="date" value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3 text-sm" />
          </label>
          <label>
            <span className="sr-only">Filter status reservasi</span>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "ALL" | ReservationStatus)} className="h-11 w-full rounded-md border border-[#D8CEBF] bg-white px-3 text-sm">
              <option value="ALL">Semua status</option>
              {Object.entries(statusInfo).map(([value, info]) => <option key={value} value={value}>{info.label}</option>)}
            </select>
          </label>
        </div>

        {reservations.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D8CEBF] bg-[#FCFAF6] px-5 py-12 text-center">
            <CalendarDays className="mx-auto text-forest" size={30} aria-hidden="true" />
            <h2 className="mt-4 font-semibold text-espresso">Belum ada reservasi</h2>
            <p className="mt-2 text-sm text-taupe">Reservasi baru akan tampil di sini setelah tersimpan.</p>
          </div>
        ) : visibleReservations.length === 0 ? (
          <p className="rounded-xl bg-[#FCFAF6] p-6 text-center text-sm text-taupe">Tidak ada reservasi yang sesuai dengan filter.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-taupe">
                <tr className="border-b border-[#EEE8DE]">
                  <th scope="col" className="pb-3 pr-4">Kode</th>
                  <th scope="col" className="pb-3 pr-4">Customer</th>
                  <th scope="col" className="pb-3 pr-4">Kamar</th>
                  <th scope="col" className="pb-3 pr-4">Menginap</th>
                  <th scope="col" className="pb-3 pr-4">Status</th>
                  <th scope="col" className="pb-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {visibleReservations.map((reservation) => (
                  <tr key={reservation.id} className="border-b border-[#F1ECE4] last:border-0">
                    <td className="py-4 pr-4 font-semibold text-espresso">{reservation.code}</td>
                    <td className="py-4 pr-4">{reservation.customer.fullName}</td>
                    <td className="py-4 pr-4 text-taupe">{reservation.room ? `${reservation.room.roomNumber} · ${reservation.room.roomType.name}` : "—"}</td>
                    <td className="py-4 pr-4 text-taupe">{formatDate(reservation.checkIn)}–{formatDate(reservation.checkOut)}</td>
                    <td className="py-4 pr-4"><StatusBadge tone={statusInfo[reservation.status].tone}>{statusInfo[reservation.status].label}</StatusBadge></td>
                    <td className="py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-2">
                        <button type="button" onClick={() => setSelected(reservation)} aria-label={`Detail reservasi ${reservation.code}`} className="inline-flex min-h-10 items-center gap-1 rounded-md border border-[#D8CEBF] px-3 text-xs font-semibold text-forest hover:bg-[#FAF7F0]">
                          <Eye size={14} aria-hidden="true" /> Detail
                        </button>
                        {(nextStatuses[reservation.status] ?? []).map((status) => (
                          <button key={status} type="button" onClick={() => void updateStatus(reservation, status)} disabled={working !== ""} className={`min-h-10 rounded-md px-3 text-xs font-semibold disabled:opacity-50 ${status === "CANCELLED" ? "border border-[#E8C9C4] text-[#783B32]" : "bg-forest text-white"}`}>
                            {working === reservation.id ? "Menyimpan..." : statusInfo[status].label}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <div role="presentation" className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="reservation-detail-title" className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#80603D]">Detail reservasi</p>
                <h2 id="reservation-detail-title" className="mt-1 text-xl font-semibold text-espresso">{selected.code}</h2>
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label="Tutup detail" className="grid h-10 w-10 place-items-center rounded-md hover:bg-[#FAF7F0]"><X size={18} /></button>
            </div>
            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <div><dt className="text-xs text-taupe">Customer</dt><dd className="mt-1 font-medium">{selected.customer.fullName}</dd></div>
              <div><dt className="text-xs text-taupe">Telepon</dt><dd className="mt-1 font-medium">{selected.customer.phone}</dd></div>
              <div><dt className="text-xs text-taupe">Kamar</dt><dd className="mt-1 font-medium">{selected.room ? `${selected.room.roomNumber} · ${selected.room.roomType.name}` : "Belum ditentukan"}</dd></div>
              <div><dt className="text-xs text-taupe">Status</dt><dd className="mt-1"><StatusBadge tone={statusInfo[selected.status].tone}>{statusInfo[selected.status].label}</StatusBadge></dd></div>
              <div><dt className="text-xs text-taupe">Check-in</dt><dd className="mt-1 font-medium">{formatDate(selected.checkIn)}</dd></div>
              <div><dt className="text-xs text-taupe">Check-out</dt><dd className="mt-1 font-medium">{formatDate(selected.checkOut)}</dd></div>
              <div><dt className="text-xs text-taupe">Tamu</dt><dd className="mt-1 font-medium">{selected.adults} dewasa, {selected.children} anak</dd></div>
              <div><dt className="text-xs text-taupe">Total</dt><dd className="mt-1 font-medium">{formatMoney(selected.totalAmount)}</dd></div>
              <div className="sm:col-span-2"><dt className="text-xs text-taupe">Permintaan khusus</dt><dd className="mt-1 whitespace-pre-wrap font-medium">{selected.specialRequest || "Tidak ada"}</dd></div>
            </dl>
          </section>
        </div>
      )}
    </section>
  );
}
