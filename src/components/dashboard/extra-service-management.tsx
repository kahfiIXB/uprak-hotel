"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { StatusBadge } from "@/src/components/ui/status-badge";

type ServiceRow = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  active: boolean;
  reservationCount: number;
};
type Feedback = { kind: "success" | "error"; message: string };

async function readJson(response: Response): Promise<unknown> {
  return response.json().catch(() => null);
}
function getError(value: unknown, fallback: string) {
  return typeof value === "object" && value !== null && "error" in value && typeof value.error === "string" ? value.error : fallback;
}
function formatMoney(value: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
}

export function ExtraServiceManagement({ initialServices }: { initialServices: ServiceRow[] }) {
  const [services, setServices] = useState(initialServices);
  const [editing, setEditing] = useState<ServiceRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [working, setWorking] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (working) return;
    setWorking(true);
    setFeedback(null);
    const data = new FormData(event.currentTarget);
    const payload = {
      name: String(data.get("name") ?? ""),
      description: String(data.get("description") ?? ""),
      price: Number(data.get("price")),
      active: data.get("active") === "on",
    };
    try {
      const response = await fetch(editing ? `/api/hotel/extra-services/${encodeURIComponent(editing.id)}` : "/api/hotel/extra-services", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await readJson(response);
      if (!response.ok) throw new Error(getError(result, "Layanan gagal disimpan."));
      if (typeof result !== "object" || result === null || !("id" in result) || typeof result.id !== "string" || !("name" in result) || typeof result.name !== "string" || !("price" in result)) throw new Error("Respons server tidak valid.");
      const saved: ServiceRow = {
        id: result.id,
        name: result.name,
        description: "description" in result && typeof result.description === "string" ? result.description : null,
        price: typeof result.price === "number" ? result.price : Number(result.price),
        active: "active" in result && result.active === true,
        reservationCount: editing?.reservationCount ?? 0,
      };
      setServices((current) => editing ? current.map((item) => item.id === saved.id ? saved : item) : [...current, saved].sort((a, b) => a.name.localeCompare(b.name, "id")));
      setFormOpen(false);
      setEditing(null);
      setFeedback({ kind: "success", message: editing ? "Layanan diperbarui." : "Layanan ditambahkan." });
    } catch (error) {
      setFeedback({ kind: "error", message: error instanceof Error ? error.message : "Layanan gagal disimpan." });
    } finally {
      setWorking(false);
    }
  }

  async function remove(service: ServiceRow) {
    if (service.reservationCount > 0) {
      setFeedback({ kind: "error", message: "Layanan memiliki riwayat reservasi; nonaktifkan, jangan hapus." });
      return;
    }
    if (!window.confirm(`Hapus layanan ${service.name}?`)) return;
    setWorking(true);
    setFeedback(null);
    try {
      const response = await fetch(`/api/hotel/extra-services/${encodeURIComponent(service.id)}`, { method: "DELETE" });
      const payload = await readJson(response);
      if (!response.ok) throw new Error(getError(payload, "Layanan gagal dihapus."));
      setServices((current) => current.filter((item) => item.id !== service.id));
      setFeedback({ kind: "success", message: "Layanan berhasil dihapus." });
    } catch (error) {
      setFeedback({ kind: "error", message: error instanceof Error ? error.message : "Layanan gagal dihapus." });
    } finally {
      setWorking(false);
    }
  }

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#80603D]">Layanan tamu</p><h1 className="mt-2 text-2xl font-semibold text-espresso sm:text-3xl">Layanan tambahan</h1><p className="mt-2 text-sm text-taupe">Kelola layanan yang dapat ditawarkan kepada tamu.</p></div>
        <button type="button" onClick={() => { setEditing(null); setFormOpen(true); setFeedback(null); }} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-forest px-4 text-sm font-semibold text-white"><Plus size={17} /> Tambah layanan</button>
      </header>
      {feedback && <p role={feedback.kind === "error" ? "alert" : "status"} className={`rounded-lg border p-3 text-sm ${feedback.kind === "error" ? "border-[#E8C9C4] bg-[#F7E5E2] text-[#783B32]" : "border-[#C9D8CF] bg-[#E7F0EB] text-forest"}`}>{feedback.message}</p>}
      {formOpen && (
        <form key={editing?.id ?? "new-service"} onSubmit={save} className="rounded-2xl border border-[#D8CEBF] bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between"><div><h2 className="font-semibold text-espresso">{editing ? "Edit layanan" : "Layanan baru"}</h2><p className="mt-1 text-sm text-taupe">Harga wajib diisi dalam rupiah.</p></div><button type="button" aria-label="Tutup formulir" onClick={() => setFormOpen(false)} className="grid h-10 w-10 place-items-center rounded-md hover:bg-[#FAF7F0]"><X size={18} /></button></div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm font-medium">Nama<input name="name" required minLength={2} maxLength={100} defaultValue={editing?.name ?? ""} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" /></label>
            <label className="space-y-1.5 text-sm font-medium">Harga (IDR)<input name="price" type="number" min="1" step="1" required defaultValue={editing?.price ?? ""} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" /></label>
            <label className="space-y-1.5 text-sm font-medium sm:col-span-2">Deskripsi<textarea name="description" maxLength={1000} rows={2} defaultValue={editing?.description ?? ""} className="w-full rounded-md border border-[#D8CEBF] px-3 py-2" /></label>
            <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" name="active" defaultChecked={editing?.active ?? true} /> Aktif ditawarkan</label>
          </div>
          <button type="submit" disabled={working} className="mt-4 min-h-11 rounded-md bg-forest px-5 text-sm font-semibold text-white disabled:opacity-50">{working ? "Menyimpan..." : "Simpan layanan"}</button>
        </form>
      )}
      {services.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D8CEBF] bg-white p-10 text-center"><h2 className="font-semibold text-espresso">Belum ada layanan tambahan</h2><p className="mt-2 text-sm text-taupe">Tambahkan layanan untuk mulai mengelola penawaran tamu.</p></div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {services.map((service) => (
            <article key={service.id} className="rounded-2xl border border-[#E3DACD] bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3"><h2 className="font-semibold text-espresso">{service.name}</h2><StatusBadge tone={service.active ? "green" : "taupe"}>{service.active ? "Aktif" : "Nonaktif"}</StatusBadge></div>
              <p className="mt-2 min-h-10 text-sm text-taupe">{service.description || "Belum ada deskripsi."}</p>
              <p className="mt-4 text-xl font-semibold text-forest">{formatMoney(service.price)}</p>
              <p className="mt-1 text-xs text-taupe">Digunakan pada {service.reservationCount} reservasi</p>
              <div className="mt-4 flex gap-2 border-t border-[#F1ECE4] pt-4">
                <button type="button" disabled={working} onClick={() => { setEditing(service); setFormOpen(true); setFeedback(null); }} className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#D8CEBF] px-3 text-sm font-semibold text-forest"><Pencil size={15} /> Edit</button>
                <button type="button" disabled={working || service.reservationCount > 0} onClick={() => void remove(service)} className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#E8C9C4] px-3 text-sm font-semibold text-[#783B32] disabled:opacity-40"><Trash2 size={15} /> Hapus</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
