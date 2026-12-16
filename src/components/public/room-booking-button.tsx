"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { FormEvent } from "react";

type RoomBookingButtonProps = {
  roomId: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  childCount: number;
  baseTotal: number;
  extraServices: Array<{ id: string; name: string; description: string | null; price: number }>;
  isGuest?: boolean;
  signInHref?: string;
};

function isBookingResponse(value: unknown): value is { id: string; code: string } {
  return typeof value === "object"
    && value !== null
    && "id" in value
    && typeof value.id === "string"
    && "code" in value
    && typeof value.code === "string";
}

export function RoomBookingButton({
  roomId,
  checkIn,
  checkOut,
  adults,
  childCount,
  baseTotal,
  extraServices,
  isGuest = false,
  signInHref = "/login",
}: RoomBookingButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [bookingCode, setBookingCode] = useState("");
  const [reservationId, setReservationId] = useState("");
  const [guestFormOpen, setGuestFormOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const requestInFlight = useRef(false);
  const selectedExtraTotal = extraServices
    .filter((service) => selectedServices.includes(service.id))
    .reduce((total, service) => total + service.price, 0);

  async function createBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    setLoading(true);
    setError("");

    try {
      const checkInDate = new Date(`${checkIn}T14:00:00+07:00`);
      const checkOutDate = new Date(`${checkOut}T12:00:00+07:00`);
      const response = await fetch("/api/hotel/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId,
          checkIn: checkInDate.toISOString(),
          checkOut: checkOutDate.toISOString(),
          adults,
          children: childCount,
          extraServices: selectedServices.map((id) => ({ id, quantity: 1 })),
          ...(isGuest ? { fullName, email, phone } : {}),
        }),
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message = typeof result === "object"
          && result !== null
          && "error" in result
          && typeof result.error === "string"
          ? result.error
          : "Booking tidak dapat dibuat. Silakan coba kembali.";
        setError(message);
        return;
      }
      if (!isBookingResponse(result)) {
        setError("Respons server tidak valid. Muat ulang halaman dan coba kembali.");
        return;
      }

      setReservationId(result.id);
      setBookingCode(result.code);
    } catch {
      setError("Tidak dapat menghubungi server. Silakan coba kembali.");
    } finally {
      requestInFlight.current = false;
      setLoading(false);
    }
  }

  if (bookingCode && reservationId) {
    return (
      <div role="status" className="space-y-3 rounded-lg bg-[#E9F1EC] p-3 text-sm text-forest">
        <div>
          <p className="font-semibold">Booking berhasil dibuat</p>
          <p className="mt-1">Kode reservasi: {bookingCode}</p>
          <p className="mt-1 text-xs">Lanjutkan ke detail reservasi untuk pembayaran.</p>
        </div>
        <Link
          href={`/reservations/${encodeURIComponent(reservationId)}`}
          className="inline-flex min-h-10 items-center rounded-md bg-forest px-4 text-xs font-semibold text-white hover:bg-[#1D3D32]"
        >
          Lihat detail &amp; pembayaran
        </Link>
      </div>
    );
  }

  if (isGuest && !guestFormOpen) {
    return (
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => setGuestFormOpen(true)}
          className="min-h-11 w-full rounded-md bg-forest px-4 text-sm font-semibold text-white hover:bg-[#1D3D32]"
        >
          Pesan sebagai tamu
        </button>
        <p className="text-center text-xs text-taupe">
          Sudah punya akun?{" "}
          <Link href={signInHref} className="font-semibold text-forest underline underline-offset-2">
            Masuk
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={createBooking} className="space-y-3">
      {isGuest && (
        <fieldset className="grid gap-3 rounded-lg border border-[#EEE8DE] bg-[#FCFAF6] p-3">
          <legend className="px-1 text-xs font-semibold text-espresso">Data kontak tamu</legend>
          <label htmlFor={`guest-name-${roomId}`} className="grid gap-1 text-xs font-medium text-taupe">
            Nama lengkap
            <input
              id={`guest-name-${roomId}`}
              name="fullName"
              type="text"
              autoComplete="name"
              minLength={2}
              maxLength={100}
              required
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="h-10 rounded-md border border-[#D8CEBF] bg-white px-3 text-sm text-espresso outline-none focus-visible:border-forest focus-visible:ring-2 focus-visible:ring-forest/20"
            />
          </label>
          <label htmlFor={`guest-email-${roomId}`} className="grid gap-1 text-xs font-medium text-taupe">
            Email
            <input
              id={`guest-email-${roomId}`}
              name="email"
              type="email"
              autoComplete="email"
              maxLength={254}
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-10 rounded-md border border-[#D8CEBF] bg-white px-3 text-sm text-espresso outline-none focus-visible:border-forest focus-visible:ring-2 focus-visible:ring-forest/20"
            />
          </label>
          <label htmlFor={`guest-phone-${roomId}`} className="grid gap-1 text-xs font-medium text-taupe">
            Nomor telepon
            <input
              id={`guest-phone-${roomId}`}
              name="phone"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              maxLength={16}
              required
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="h-10 rounded-md border border-[#D8CEBF] bg-white px-3 text-sm text-espresso outline-none focus-visible:border-forest focus-visible:ring-2 focus-visible:ring-forest/20"
            />
          </label>
          <p className="text-xs leading-5 text-taupe">
            Kontak ini digunakan untuk detail reservasi dan pembayaran.
          </p>
        </fieldset>
      )}
      {extraServices.length > 0 && (
        <fieldset className="rounded-lg border border-[#EEE8DE] bg-[#FCFAF6] p-3">
          <legend className="px-1 text-xs font-semibold text-espresso">Layanan tambahan (opsional)</legend>
          <div className="space-y-2">
            {extraServices.map((service) => (
              <label key={service.id} className="flex cursor-pointer items-start gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={selectedServices.includes(service.id)}
                  onChange={(event) => setSelectedServices((current) => event.target.checked
                    ? [...current, service.id]
                    : current.filter((id) => id !== service.id))}
                  className="mt-0.5 accent-[#25483B]"
                />
                <span className="flex-1 text-taupe">{service.name}{service.description ? ` — ${service.description}` : ""}</span>
                <span className="shrink-0 font-semibold text-espresso">Rp{service.price.toLocaleString("id-ID")}</span>
              </label>
            ))}
          </div>
          {selectedExtraTotal > 0 && (
            <p className="mt-3 border-t border-[#EEE8DE] pt-2 text-xs font-semibold text-forest">
              Estimasi total termasuk layanan: Rp{(baseTotal + selectedExtraTotal).toLocaleString("id-ID")}
            </p>
          )}
        </fieldset>
      )}
      {error && <p role="alert" className="text-sm text-[#9A4B40]">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        aria-busy={loading}
        className="min-h-11 w-full rounded-md bg-forest px-4 text-sm font-semibold text-white hover:bg-[#1D3D32] disabled:cursor-wait disabled:opacity-60"
      >
        {loading ? "Memproses booking..." : isGuest ? "Buat reservasi" : "Booking kamar"}
      </button>
      {isGuest && (
        <div className="flex items-center justify-between gap-3 text-xs text-taupe">
          <p>Sudah punya akun? <Link href={signInHref} className="font-semibold text-forest underline underline-offset-2">Masuk</Link></p>
          <button type="button" onClick={() => setGuestFormOpen(false)} className="min-h-10 px-2 font-semibold text-taupe hover:text-espresso">
            Batal
          </button>
        </div>
      )}
    </form>
  );
}
