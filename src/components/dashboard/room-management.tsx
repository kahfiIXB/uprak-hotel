"use client";

import { useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { BedDouble, LoaderCircle, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/src/components/ui/status-badge";

type RoomStatus = "AVAILABLE" | "OCCUPIED" | "CLEANING" | "MAINTENANCE" | "OUT_OF_SERVICE";

type RoomTypeOption = {
  id: string;
  name: string;
};

type RoomRow = {
  id: string;
  roomNumber: string;
  floor: number | null;
  status: RoomStatus;
  roomTypeId: string;
  roomType: RoomTypeOption;
};

type Feedback = { kind: "success" | "error"; message: string };

const roomStatuses: Array<{
  value: RoomStatus;
  label: string;
  tone: "green" | "gold" | "taupe" | "red";
}> = [
  { value: "AVAILABLE", label: "Tersedia", tone: "green" },
  { value: "OCCUPIED", label: "Terisi", tone: "gold" },
  { value: "CLEANING", label: "Cleaning", tone: "taupe" },
  { value: "MAINTENANCE", label: "Maintenance", tone: "red" },
  { value: "OUT_OF_SERVICE", label: "Tidak beroperasi", tone: "red" },
];

function isRoomRow(value: unknown): value is RoomRow {
  if (typeof value !== "object" || value === null) return false;
  const room = value as Record<string, unknown>;
  if (typeof room.roomType !== "object" || room.roomType === null) return false;
  const roomType = room.roomType as Record<string, unknown>;
  return typeof room.id === "string"
    && typeof room.roomNumber === "string"
    && (typeof room.floor === "number" || room.floor === null)
    && roomStatuses.some((status) => status.value === room.status)
    && typeof room.roomTypeId === "string"
    && typeof roomType.id === "string"
    && typeof roomType.name === "string";
}

async function readResponse(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function responseError(payload: unknown, fallback: string) {
  if (
    typeof payload === "object"
    && payload !== null
    && "error" in payload
    && typeof payload.error === "string"
  ) {
    return payload.error;
  }
  return fallback;
}

export function RoomManagement({
  initialRooms,
  roomTypes,
  canManage,
}: {
  initialRooms: RoomRow[];
  roomTypes: RoomTypeOption[];
  canManage: boolean;
}) {
  const [rooms, setRooms] = useState(initialRooms);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<RoomStatus | "ALL">("ALL");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RoomRow | null>(null);
  const [working, setWorking] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const mutationInFlight = useRef(false);

  const visibleRooms = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("id-ID");
    return rooms.filter((room) => {
      const matchesSearch = !query
        || room.roomNumber.toLocaleLowerCase("id-ID").includes(query)
        || room.roomType.name.toLocaleLowerCase("id-ID").includes(query);
      return matchesSearch && (statusFilter === "ALL" || room.status === statusFilter);
    });
  }, [rooms, search, statusFilter]);

  function openCreateForm() {
    setEditing(null);
    setFeedback(null);
    setFormOpen(true);
  }

  function openEditForm(room: RoomRow) {
    setEditing(room);
    setFeedback(null);
    setFormOpen(true);
  }

  async function saveRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mutationInFlight.current) return;
    mutationInFlight.current = true;
    setWorking("save");
    setFeedback(null);

    const formData = new FormData(event.currentTarget);
    const floorValue = String(formData.get("floor") ?? "");
    const payload = {
      roomNumber: String(formData.get("roomNumber") ?? ""),
      floor: floorValue === "" ? null : Number(floorValue),
      roomTypeId: String(formData.get("roomTypeId") ?? ""),
      status: String(formData.get("status") ?? "AVAILABLE"),
    };

    try {
      const response = await fetch(
        editing ? `/api/hotel/rooms/${encodeURIComponent(editing.id)}` : "/api/hotel/rooms",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const result = await readResponse(response);
      if (!response.ok) throw new Error(responseError(result, "Perubahan kamar gagal disimpan."));
      if (!isRoomRow(result)) throw new Error("Respons server tidak valid. Muat ulang halaman untuk memastikan data terbaru.");

      setRooms((current) => editing
        ? current.map((room) => room.id === result.id ? result : room)
        : [...current, result].sort((a, b) => a.roomNumber.localeCompare(b.roomNumber, "id-ID")));
      setFormOpen(false);
      setEditing(null);
      setFeedback({ kind: "success", message: editing ? "Perubahan kamar berhasil disimpan." : "Kamar berhasil ditambahkan." });
    } catch (error) {
      setFeedback({
        kind: "error",
        message: error instanceof Error ? error.message : "Perubahan kamar gagal disimpan.",
      });
    } finally {
      mutationInFlight.current = false;
      setWorking("");
    }
  }

  async function deleteRoom(room: RoomRow) {
    if (!window.confirm(`Hapus kamar ${room.roomNumber}? Kamar yang memiliki riwayat reservasi atau housekeeping tidak dapat dihapus.`)) return;
    if (mutationInFlight.current) return;
    mutationInFlight.current = true;
    setWorking(room.id);
    setFeedback(null);
    try {
      const response = await fetch(`/api/hotel/rooms/${encodeURIComponent(room.id)}`, { method: "DELETE" });
      const result = await readResponse(response);
      if (!response.ok) throw new Error(responseError(result, "Kamar gagal dihapus."));
      setRooms((current) => current.filter((item) => item.id !== room.id));
      setFeedback({ kind: "success", message: `Kamar ${room.roomNumber} berhasil dihapus.` });
    } catch (error) {
      setFeedback({
        kind: "error",
        message: error instanceof Error ? error.message : "Kamar gagal dihapus.",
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
          <h1 className="mt-2 text-2xl font-semibold text-espresso sm:text-3xl">Manajemen kamar</h1>
          <p className="mt-2 text-sm text-taupe">Kelola nomor, tipe, lantai, dan status operasional kamar.</p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-forest px-4 text-sm font-semibold text-white hover:bg-[#1D3D32] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          >
            <Plus size={17} aria-hidden="true" />
            Tambah kamar
          </button>
        )}
      </header>

      {feedback && (
        <p
          role={feedback.kind === "error" ? "alert" : "status"}
          className={`rounded-lg border p-3 text-sm ${feedback.kind === "error" ? "border-[#E8C9C4] bg-[#F7E5E2] text-[#783B32]" : "border-[#C9D8CF] bg-[#E7F0EB] text-forest"}`}
        >
          {feedback.message}
        </p>
      )}

      {formOpen && canManage && (
        <form
          key={editing?.id ?? "new-room"}
          onSubmit={saveRoom}
          aria-busy={working === "save"}
          className="rounded-2xl border border-[#D8CEBF] bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-espresso">{editing ? "Edit kamar" : "Tambah kamar"}</h2>
              <p className="mt-1 text-sm text-taupe">Tentukan identitas kamar dan status awalnya.</p>
            </div>
            <button type="button" onClick={() => setFormOpen(false)} aria-label="Tutup formulir" className="grid h-10 w-10 place-items-center rounded-md text-taupe hover:bg-[#F6F1E8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest">
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1.5 text-sm font-medium text-espresso">
              Nomor kamar
              <input name="roomNumber" required maxLength={20} defaultValue={editing?.roomNumber ?? ""} autoComplete="off" className="h-11 w-full rounded-md border border-[#D8CEBF] px-3 outline-none focus:border-[#B58B58] focus:ring-2 focus:ring-[#B58B58]/20" />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-espresso">
              Tipe kamar
              <select name="roomTypeId" required defaultValue={editing?.roomTypeId ?? ""} className="h-11 w-full rounded-md border border-[#D8CEBF] bg-white px-3 outline-none focus:border-[#B58B58] focus:ring-2 focus:ring-[#B58B58]/20">
                <option value="" disabled>Pilih tipe kamar</option>
                {roomTypes.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
              </select>
              {roomTypes.length === 0 && <span className="block text-xs text-[#783B32]">Tambahkan tipe kamar terlebih dahulu.</span>}
            </label>
            <label className="space-y-1.5 text-sm font-medium text-espresso">
              Lantai <span className="font-normal text-taupe">(opsional)</span>
              <input name="floor" type="number" step="1" defaultValue={editing?.floor ?? ""} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3 outline-none focus:border-[#B58B58] focus:ring-2 focus:ring-[#B58B58]/20" />
            </label>
            <label className="space-y-1.5 text-sm font-medium text-espresso">
              Status
              <select name="status" defaultValue={editing?.status ?? "AVAILABLE"} className="h-11 w-full rounded-md border border-[#D8CEBF] bg-white px-3 outline-none focus:border-[#B58B58] focus:ring-2 focus:ring-[#B58B58]/20">
                {roomStatuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
              </select>
            </label>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="submit" disabled={working !== "" || roomTypes.length === 0} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-forest px-5 text-sm font-semibold text-white hover:bg-[#1D3D32] disabled:cursor-wait disabled:opacity-60">
              {working === "save" && <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />}
              {working === "save" ? "Menyimpan..." : "Simpan kamar"}
            </button>
            <button type="button" onClick={() => setFormOpen(false)} disabled={working === "save"} className="min-h-11 rounded-md border border-[#D8CEBF] px-5 text-sm font-semibold text-espresso hover:bg-[#FAF7F0] disabled:opacity-60">
              Batal
            </button>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-[#E3DACD] bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Cari nomor atau tipe kamar</span>
            <Search size={17} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-taupe" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nomor atau tipe kamar" className="h-11 w-full rounded-md border border-[#D8CEBF] pl-10 pr-3 text-sm outline-none focus:border-[#B58B58] focus:ring-2 focus:ring-[#B58B58]/20 sm:max-w-sm" />
          </label>
          <label>
            <span className="sr-only">Filter status kamar</span>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as RoomStatus | "ALL")} className="h-11 w-full rounded-md border border-[#D8CEBF] bg-white px-3 text-sm outline-none focus:border-[#B58B58] focus:ring-2 focus:ring-[#B58B58]/20 sm:w-56">
              <option value="ALL">Semua status</option>
              {roomStatuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
            </select>
          </label>
        </div>

        {rooms.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D8CEBF] bg-[#FCFAF6] px-5 py-12 text-center">
            <BedDouble className="mx-auto text-forest" size={30} aria-hidden="true" />
            <h2 className="mt-4 font-semibold text-espresso">Belum ada data kamar</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-taupe">Tambahkan kamar setelah tipe kamar tersedia agar kamar bisa dikelola dan ditampilkan untuk pemesanan.</p>
            {canManage && roomTypes.length === 0 && (
              <Link href="/dashboard/room-types" className="mt-4 inline-flex min-h-11 items-center rounded-md border border-[#D8CEBF] px-4 text-sm font-semibold text-forest hover:bg-white">
                Kelola tipe kamar
              </Link>
            )}
          </div>
        ) : visibleRooms.length === 0 ? (
          <p className="rounded-xl bg-[#FCFAF6] p-6 text-center text-sm text-taupe">Tidak ada kamar yang sesuai dengan pencarian.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-taupe">
                <tr className="border-b border-[#EEE8DE]">
                  <th scope="col" className="pb-3 pr-4">Nomor kamar</th>
                  <th scope="col" className="pb-3 pr-4">Tipe</th>
                  <th scope="col" className="pb-3 pr-4">Lantai</th>
                  <th scope="col" className="pb-3 pr-4">Status</th>
                  {canManage && <th scope="col" className="pb-3 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody>
                {visibleRooms.map((room) => {
                  const status = roomStatuses.find((item) => item.value === room.status);
                  return (
                    <tr key={room.id} className="border-b border-[#F1ECE4] last:border-0">
                      <td className="py-4 pr-4 font-semibold text-espresso">{room.roomNumber}</td>
                      <td className="py-4 pr-4">{room.roomType.name}</td>
                      <td className="py-4 pr-4 text-taupe">{room.floor ?? "—"}</td>
                      <td className="py-4 pr-4"><StatusBadge tone={status?.tone ?? "taupe"}>{status?.label ?? room.status}</StatusBadge></td>
                      {canManage && (
                        <td className="py-4 text-right">
                          <div className="inline-flex gap-2">
                            <button type="button" onClick={() => openEditForm(room)} disabled={working !== ""} aria-label={`Edit kamar ${room.roomNumber}`} className="grid h-10 w-10 place-items-center rounded-md border border-[#D8CEBF] text-forest hover:bg-[#FAF7F0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest disabled:opacity-50">
                              <Pencil size={16} aria-hidden="true" />
                            </button>
                            <button type="button" onClick={() => void deleteRoom(room)} disabled={working !== ""} aria-label={`Hapus kamar ${room.roomNumber}`} className="grid h-10 w-10 place-items-center rounded-md border border-[#E8C9C4] text-[#783B32] hover:bg-[#F7E5E2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#783B32] disabled:opacity-50">
                              {working === room.id ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : <Trash2 size={16} aria-hidden="true" />}
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
