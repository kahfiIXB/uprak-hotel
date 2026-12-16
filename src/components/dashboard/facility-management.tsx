"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";

type FacilityRow = {
  id: string;
  name: string;
  icon: string | null;
  _count: { roomTypes: number };
};

type Feedback = { kind: "success" | "error"; message: string };

async function readJson(response: Response): Promise<unknown> {
  return response.json().catch(() => null);
}

function getError(payload: unknown, fallback: string) {
  return typeof payload === "object" && payload !== null && "error" in payload && typeof payload.error === "string"
    ? payload.error
    : fallback;
}

export function FacilityManagement({ initialFacilities }: { initialFacilities: FacilityRow[] }) {
  const [facilities, setFacilities] = useState(initialFacilities);
  const [editing, setEditing] = useState<FacilityRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [working, setWorking] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  async function saveFacility(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (working) return;
    setWorking(true);
    setFeedback(null);
    const formData = new FormData(event.currentTarget);
    const payload = {
      name: String(formData.get("name") ?? ""),
      icon: String(formData.get("icon") ?? ""),
    };
    try {
      const response = await fetch(editing ? `/api/hotel/facilities/${encodeURIComponent(editing.id)}` : "/api/hotel/facilities", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await readJson(response);
      if (!response.ok) throw new Error(getError(result, "Fasilitas gagal disimpan."));
      if (
        typeof result !== "object"
        || result === null
        || !("id" in result)
        || typeof result.id !== "string"
        || !("name" in result)
        || typeof result.name !== "string"
        || !("icon" in result)
        || (typeof result.icon !== "string" && result.icon !== null)
      ) {
        throw new Error("Respons server tidak valid.");
      }
      const saved: FacilityRow = {
        id: result.id,
        name: result.name,
        icon: result.icon,
        _count: editing?._count ?? { roomTypes: 0 },
      };
      setFacilities((current) => editing
        ? current.map((item) => item.id === saved.id ? saved : item)
        : [...current, saved].sort((a, b) => a.name.localeCompare(b.name, "id")));
      setFormOpen(false);
      setEditing(null);
      setFeedback({ kind: "success", message: editing ? "Fasilitas berhasil diperbarui." : "Fasilitas berhasil ditambahkan." });
    } catch (error) {
      setFeedback({ kind: "error", message: error instanceof Error ? error.message : "Fasilitas gagal disimpan." });
    } finally {
      setWorking(false);
    }
  }

  async function deleteFacility(facility: FacilityRow) {
    if (facility._count.roomTypes > 0) {
      setFeedback({ kind: "error", message: "Fasilitas masih digunakan tipe kamar. Lepaskan relasinya terlebih dahulu." });
      return;
    }
    if (!window.confirm(`Hapus fasilitas ${facility.name}?`)) return;
    setWorking(true);
    setFeedback(null);
    try {
      const response = await fetch(`/api/hotel/facilities/${encodeURIComponent(facility.id)}`, { method: "DELETE" });
      const payload = await readJson(response);
      if (!response.ok) throw new Error(getError(payload, "Fasilitas gagal dihapus."));
      setFacilities((current) => current.filter((item) => item.id !== facility.id));
      setFeedback({ kind: "success", message: "Fasilitas berhasil dihapus." });
    } catch (error) {
      setFeedback({ kind: "error", message: error instanceof Error ? error.message : "Fasilitas gagal dihapus." });
    } finally {
      setWorking(false);
    }
  }

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#80603D]">Kelengkapan kamar</p>
          <h1 className="mt-2 text-2xl font-semibold text-espresso sm:text-3xl">Fasilitas</h1>
          <p className="mt-2 text-sm text-taupe">Fasilitas yang dipilih akan tampil pada tipe kamar customer.</p>
        </div>
        <button type="button" onClick={() => { setEditing(null); setFormOpen(true); setFeedback(null); }} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-forest px-4 text-sm font-semibold text-white hover:bg-[#1D3D32]">
          <Plus size={17} aria-hidden="true" /> Tambah fasilitas
        </button>
      </header>

      {feedback && <p role={feedback.kind === "error" ? "alert" : "status"} className={`rounded-lg border p-3 text-sm ${feedback.kind === "error" ? "border-[#E8C9C4] bg-[#F7E5E2] text-[#783B32]" : "border-[#C9D8CF] bg-[#E7F0EB] text-forest"}`}>{feedback.message}</p>}

      {formOpen && (
        <form key={editing?.id ?? "new-facility"} onSubmit={saveFacility} className="rounded-2xl border border-[#D8CEBF] bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div><h2 className="font-semibold text-espresso">{editing ? "Edit fasilitas" : "Fasilitas baru"}</h2><p className="mt-1 text-sm text-taupe">Nama fasilitas wajib diisi; ikon opsional berupa nama atau simbol sederhana.</p></div>
            <button type="button" aria-label="Tutup formulir" onClick={() => setFormOpen(false)} className="grid h-10 w-10 place-items-center rounded-md hover:bg-[#FAF7F0]"><X size={18} /></button>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm font-medium text-espresso">Nama<input name="name" required minLength={2} maxLength={100} defaultValue={editing?.name ?? ""} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" /></label>
            <label className="space-y-1.5 text-sm font-medium text-espresso">Ikon / simbol (opsional)<input name="icon" maxLength={50} defaultValue={editing?.icon ?? ""} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" /></label>
          </div>
          <button type="submit" disabled={working} className="mt-4 min-h-11 rounded-md bg-forest px-5 text-sm font-semibold text-white disabled:opacity-60">{working ? "Menyimpan..." : "Simpan fasilitas"}</button>
        </form>
      )}

      {facilities.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D8CEBF] bg-white p-10 text-center">
          <h2 className="font-semibold text-espresso">Belum ada fasilitas</h2>
          <p className="mt-2 text-sm text-taupe">Tambahkan fasilitas untuk melengkapi informasi tipe kamar.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#E3DACD] bg-white p-4 shadow-sm sm:p-5">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-taupe"><tr className="border-b border-[#EEE8DE]"><th scope="col" className="pb-3 pr-4">Fasilitas</th><th scope="col" className="pb-3 pr-4">Tipe kamar</th><th scope="col" className="pb-3 text-right">Aksi</th></tr></thead>
            <tbody>{facilities.map((facility) => (
              <tr key={facility.id} className="border-b border-[#F1ECE4] last:border-0">
                <td className="py-4 pr-4 font-semibold text-espresso">{facility.icon ? `${facility.icon} ` : ""}{facility.name}</td>
                <td className="py-4 pr-4 text-taupe">{facility._count.roomTypes}</td>
                <td className="py-3 text-right"><div className="inline-flex gap-2">
                  <button type="button" disabled={working} onClick={() => { setEditing(facility); setFormOpen(true); setFeedback(null); }} aria-label={`Edit ${facility.name}`} className="grid h-10 w-10 place-items-center rounded-md border border-[#D8CEBF] text-forest"><Pencil size={16} /></button>
                  <button type="button" disabled={working || facility._count.roomTypes > 0} onClick={() => void deleteFacility(facility)} aria-label={`Hapus ${facility.name}`} title={facility._count.roomTypes > 0 ? "Masih digunakan tipe kamar" : undefined} className="grid h-10 w-10 place-items-center rounded-md border border-[#E8C9C4] text-[#783B32] disabled:opacity-40"><Trash2 size={16} /></button>
                </div></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}
