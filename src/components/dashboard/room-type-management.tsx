"use client";

import { useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { BedDouble, LoaderCircle, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { StatusBadge } from "@/src/components/ui/status-badge";

type FacilityOption = {
  id: string;
  name: string;
};

type RoomTypeRow = {
  id: string;
  name: string;
  description: string | null;
  basePrice: number;
  capacity: number;
  sizeSqm: number | null;
  facilities: FacilityOption[];
  _count: { rooms: number };
};

type Feedback = { kind: "success" | "error"; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseRoomType(value: unknown): RoomTypeRow | null {
  if (!isRecord(value) || !isRecord(value._count) || !Array.isArray(value.facilities)) return null;
  if (!(typeof value.basePrice === "number" || typeof value.basePrice === "string")) return null;
  const basePrice = Number(value.basePrice);
  if (
    typeof value.id !== "string"
    || typeof value.name !== "string"
    || !(typeof value.description === "string" || value.description === null)
    || !Number.isFinite(basePrice)
    || typeof value.capacity !== "number"
    || !(typeof value.sizeSqm === "number" || value.sizeSqm === null)
    || typeof value._count.rooms !== "number"
  ) {
    return null;
  }
  const facilities: FacilityOption[] = [];
  for (const item of value.facilities) {
    if (!isRecord(item) || !isRecord(item.facility)) return null;
    if (typeof item.facility.id !== "string" || typeof item.facility.name !== "string") return null;
    facilities.push({ id: item.facility.id, name: item.facility.name });
  }
  return {
    id: value.id,
    name: value.name,
    description: value.description,
    basePrice,
    capacity: value.capacity,
    sizeSqm: value.sizeSqm,
    facilities,
    _count: { rooms: value._count.rooms },
  };
}

async function readResponse(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function responseError(payload: unknown, fallback: string) {
  return isRecord(payload) && typeof payload.error === "string" ? payload.error : fallback;
}

function formatPrice(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function RoomTypeManagement({
  initialRoomTypes,
  facilities,
}: {
  initialRoomTypes: RoomTypeRow[];
  facilities: FacilityOption[];
}) {
  const [roomTypes, setRoomTypes] = useState(initialRoomTypes);
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RoomTypeRow | null>(null);
  const [working, setWorking] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const mutationInFlight = useRef(false);

  const visibleRoomTypes = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("id-ID");
    return roomTypes.filter((type) =>
      type.name.toLocaleLowerCase("id-ID").includes(query)
      || (type.description ?? "").toLocaleLowerCase("id-ID").includes(query),
    );
  }, [roomTypes, search]);

  function openCreateForm() {
    setEditing(null);
    setFeedback(null);
    setFormOpen(true);
  }

  function openEditForm(roomType: RoomTypeRow) {
    setEditing(roomType);
    setFeedback(null);
    setFormOpen(true);
  }

  async function saveRoomType(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mutationInFlight.current) return;
    mutationInFlight.current = true;
    setWorking("save");
    setFeedback(null);
    const formData = new FormData(event.currentTarget);
    const sizeValue = String(formData.get("sizeSqm") ?? "");
    const payload = {
      name: String(formData.get("name") ?? ""),
      description: String(formData.get("description") ?? "").trim() || null,
      basePrice: Number(formData.get("basePrice")),
      capacity: Number(formData.get("capacity")),
      sizeSqm: sizeValue === "" ? null : Number(sizeValue),
      facilityIds: formData.getAll("facilityIds").map(String),
    };

    try {
      const response = await fetch(
        editing ? `/api/hotel/room-types/${encodeURIComponent(editing.id)}` : "/api/hotel/room-types",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const result = await readResponse(response);
      if (!response.ok) throw new Error(responseError(result, "Perubahan tipe kamar gagal disimpan."));
      const roomType = parseRoomType(result);
      if (!roomType) throw new Error("Respons server tidak valid. Muat ulang halaman untuk memastikan data terbaru.");

      setRoomTypes((current) => editing
        ? current.map((item) => item.id === roomType.id ? roomType : item)
        : [...current, roomType].sort((a, b) => a.name.localeCompare(b.name, "id-ID")));
      setFormOpen(false);
      setEditing(null);
      setFeedback({ kind: "success", message: editing ? "Perubahan tipe kamar berhasil disimpan." : "Tipe kamar berhasil ditambahkan." });
    } catch (error) {
      setFeedback({
        kind: "error",
        message: error instanceof Error ? error.message : "Perubahan tipe kamar gagal disimpan.",
      });
    } finally {
      mutationInFlight.current = false;
      setWorking("");
    }
  }

  async function deleteRoomType(roomType: RoomTypeRow) {
    if (roomType._count.rooms > 0) return;
    if (!window.confirm(`Hapus tipe kamar "${roomType.name}"?`)) return;
    if (mutationInFlight.current) return;
    mutationInFlight.current = true;
    setWorking(roomType.id);
    setFeedback(null);
    try {
      const response = await fetch(`/api/hotel/room-types/${encodeURIComponent(roomType.id)}`, { method: "DELETE" });
      const result = await readResponse(response);
      if (!response.ok) throw new Error(responseError(result, "Tipe kamar gagal dihapus."));
      setRoomTypes((current) => current.filter((item) => item.id !== roomType.id));
      setFeedback({ kind: "success", message: `Tipe kamar "${roomType.name}" berhasil dihapus.` });
    } catch (error) {
      setFeedback({
        kind: "error",
        message: error instanceof Error ? error.message : "Tipe kamar gagal dihapus.",
      });
    } finally {
      mutationInFlight.current = false;
      setWorking("");
    }
  }

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#80603D]">Inventori</p>
          <h1 className="mt-2 text-2xl font-semibold text-espresso sm:text-3xl">Tipe kamar</h1>
          <p className="mt-2 text-sm text-taupe">Kelola deskripsi, kapasitas, harga, luas, dan fasilitas tiap tipe.</p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-forest px-4 text-sm font-semibold text-white hover:bg-[#1D3D32] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
        >
          <Plus size={17} aria-hidden="true" />
          Tambah tipe kamar
        </button>
      </header>

      {feedback && (
        <p
          role={feedback.kind === "error" ? "alert" : "status"}
          className={`rounded-lg border p-3 text-sm ${feedback.kind === "error" ? "border-[#E8C9C4] bg-[#F7E5E2] text-[#783B32]" : "border-[#C9D8CF] bg-[#E7F0EB] text-forest"}`}
        >
          {feedback.message}
        </p>
      )}

      {formOpen && (
        <form
          key={editing?.id ?? "new-room-type"}
          onSubmit={saveRoomType}
          aria-busy={working === "save"}
          className="rounded-2xl border border-[#D8CEBF] bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-espresso">{editing ? "Edit tipe kamar" : "Tambah tipe kamar"}</h2>
              <p className="mt-1 text-sm text-taupe">Informasi ini digunakan customer saat membandingkan pilihan menginap.</p>
            </div>
            <button type="button" onClick={() => setFormOpen(false)} aria-label="Tutup formulir" className="grid h-10 w-10 place-items-center rounded-md text-taupe hover:bg-[#F6F1E8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest">
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="space-y-1.5 text-sm font-medium text-espresso">
              Nama tipe kamar
              <input name="name" required minLength={2} maxLength={100} defaultValue={editing?.name ?? ""} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3 outline-none focus:border-[#B58B58] focus:ring-2 focus:ring-[#B58B58]/20" />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-espresso">
              Harga per malam (IDR)
              <input name="basePrice" type="number" required min="0.01" max="9999999999.99" step="0.01" defaultValue={editing?.basePrice ?? ""} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3 outline-none focus:border-[#B58B58] focus:ring-2 focus:ring-[#B58B58]/20" />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-espresso">
              Kapasitas tamu
              <input name="capacity" type="number" required min="1" max="20" step="1" defaultValue={editing?.capacity ?? 2} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3 outline-none focus:border-[#B58B58] focus:ring-2 focus:ring-[#B58B58]/20" />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-espresso">
              Luas kamar (m²) <span className="font-normal text-taupe">(opsional)</span>
              <input name="sizeSqm" type="number" min="1" step="1" defaultValue={editing?.sizeSqm ?? ""} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3 outline-none focus:border-[#B58B58] focus:ring-2 focus:ring-[#B58B58]/20" />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-espresso sm:col-span-2 lg:col-span-3">
              Deskripsi
              <textarea name="description" rows={3} maxLength={1000} defaultValue={editing?.description ?? ""} className="w-full rounded-md border border-[#D8CEBF] px-3 py-2 outline-none focus:border-[#B58B58] focus:ring-2 focus:ring-[#B58B58]/20" />
            </label>
            <fieldset className="sm:col-span-2 lg:col-span-3">
              <legend className="text-sm font-medium text-espresso">Fasilitas kamar</legend>
              {facilities.length > 0 ? (
                <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {facilities.map((facility) => (
                    <label key={facility.id} className="flex min-h-11 items-center gap-3 rounded-lg border border-[#E3DACD] px-3 text-sm text-espresso hover:bg-[#FCFAF6]">
                      <input
                        type="checkbox"
                        name="facilityIds"
                        value={facility.id}
                        defaultChecked={editing?.facilities.some((item) => item.id === facility.id) ?? false}
                        className="h-4 w-4 accent-[#25483B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                      />
                      {facility.name}
                    </label>
                  ))}
                </div>
              ) : (
                <p className="mt-2 rounded-lg bg-[#FCFAF6] p-3 text-sm text-taupe">Belum ada data fasilitas yang dapat dipilih.</p>
              )}
            </fieldset>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="submit" disabled={working !== ""} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-forest px-5 text-sm font-semibold text-white hover:bg-[#1D3D32] disabled:cursor-wait disabled:opacity-60">
              {working === "save" && <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />}
              {working === "save" ? "Menyimpan..." : "Simpan tipe kamar"}
            </button>
            <button type="button" onClick={() => setFormOpen(false)} disabled={working === "save"} className="min-h-11 rounded-md border border-[#D8CEBF] px-5 text-sm font-semibold text-espresso hover:bg-[#FAF7F0] disabled:opacity-60">
              Batal
            </button>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-[#E3DACD] bg-white p-4 shadow-sm sm:p-5">
        <label className="relative mb-5 block">
          <span className="sr-only">Cari nama atau deskripsi tipe kamar</span>
          <Search size={17} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-taupe" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari tipe kamar" className="h-11 w-full rounded-md border border-[#D8CEBF] pl-10 pr-3 text-sm outline-none focus:border-[#B58B58] focus:ring-2 focus:ring-[#B58B58]/20 sm:max-w-sm" />
        </label>

        {roomTypes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D8CEBF] bg-[#FCFAF6] px-5 py-12 text-center">
            <BedDouble className="mx-auto text-forest" size={30} aria-hidden="true" />
            <h2 className="mt-4 font-semibold text-espresso">Belum ada tipe kamar</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-taupe">Tambahkan tipe kamar beserta harga dan kapasitasnya sebelum mendaftarkan kamar fisik.</p>
            <button type="button" onClick={openCreateForm} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-md bg-forest px-4 text-sm font-semibold text-white hover:bg-[#1D3D32]">
              <Plus size={16} aria-hidden="true" /> Tambah tipe kamar
            </button>
          </div>
        ) : visibleRoomTypes.length === 0 ? (
          <p className="rounded-xl bg-[#FCFAF6] p-6 text-center text-sm text-taupe">Tidak ada tipe kamar yang sesuai dengan pencarian.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibleRoomTypes.map((roomType) => (
              <article key={roomType.id} className="flex h-full flex-col rounded-xl border border-[#E3DACD] bg-[#FCFAF6] p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="break-words text-lg font-semibold text-espresso">{roomType.name}</h2>
                    <p className="mt-1 text-sm font-semibold text-forest">{formatPrice(roomType.basePrice)} <span className="font-normal text-taupe">/ malam</span></p>
                  </div>
                  <StatusBadge tone="taupe">{roomType._count.rooms} kamar</StatusBadge>
                </div>
                <p className="mt-3 text-sm text-taupe">{roomType.capacity} tamu{roomType.sizeSqm ? ` · ${roomType.sizeSqm} m²` : ""}</p>
                <p className="mt-3 line-clamp-3 min-h-[3.75rem] text-sm leading-5 text-[#66594C]">{roomType.description || "Belum ada deskripsi."}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {roomType.facilities.length > 0
                    ? roomType.facilities.map((facility) => (
                        <span key={facility.id} className="rounded-full bg-[#E7F0EB] px-2.5 py-1 text-xs font-medium text-forest">{facility.name}</span>
                      ))
                    : <span className="text-xs text-taupe">Belum ada fasilitas dipilih.</span>}
                </div>
                <div className="mt-auto flex flex-wrap gap-2 border-t border-[#E3DACD] pt-4">
                  <button type="button" onClick={() => openEditForm(roomType)} disabled={working !== ""} className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-md border border-[#D8CEBF] bg-white px-3 text-sm font-semibold text-forest hover:bg-[#FAF7F0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest disabled:opacity-50">
                    <Pencil size={15} aria-hidden="true" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteRoomType(roomType)}
                    disabled={working !== "" || roomType._count.rooms > 0}
                    title={roomType._count.rooms > 0 ? "Tipe kamar masih digunakan oleh kamar" : undefined}
                    className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-md border border-[#E8C9C4] bg-white px-3 text-sm font-semibold text-[#783B32] hover:bg-[#F7E5E2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#783B32] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {working === roomType.id ? <LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> : <Trash2 size={15} aria-hidden="true" />}
                    {roomType._count.rooms > 0 ? "Masih digunakan" : "Hapus"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
