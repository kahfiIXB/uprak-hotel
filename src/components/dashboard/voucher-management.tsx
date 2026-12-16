"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Pencil, Plus, Ticket, Trash2, X } from "lucide-react";
import { StatusBadge } from "@/src/components/ui/status-badge";

type VoucherRow = {
  id: string;
  code: string;
  description: string | null;
  discountType: string;
  discountValue: number;
  maxDiscount: number | null;
  minSpend: number;
  usageLimit: number | null;
  usedCount: number;
  startsAt: string;
  expiresAt: string;
  active: boolean;
};
type Feedback = { kind: "success" | "error"; message: string };

async function readJson(response: Response): Promise<unknown> {
  return response.json().catch(() => null);
}
function getError(value: unknown, fallback: string) {
  return typeof value === "object" && value !== null && "error" in value && typeof value.error === "string" ? value.error : fallback;
}
function formatDate(value: string) {
  return new Date(value).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
}
function toLocalDateTime(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
  return parts.replace(" ", "T");
}
function localDateTimeToIso(value: string) {
  return new Date(`${value}:00+07:00`).toISOString();
}

export function VoucherManagement({ initialVouchers }: { initialVouchers: VoucherRow[] }) {
  const [vouchers, setVouchers] = useState(initialVouchers);
  const [editing, setEditing] = useState<VoucherRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [working, setWorking] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (working) return;
    setWorking(true);
    setFeedback(null);
    const formData = new FormData(event.currentTarget);
    const usage = String(formData.get("usageLimit") ?? "");
    const maxDiscount = String(formData.get("maxDiscount") ?? "");
    const payload = {
      code: String(formData.get("code") ?? "").trim().toUpperCase(),
      description: String(formData.get("description") ?? ""),
      discountType: String(formData.get("discountType") ?? "PERCENTAGE"),
      discountValue: Number(formData.get("discountValue")),
      maxDiscount: maxDiscount ? Number(maxDiscount) : null,
      minSpend: Number(formData.get("minSpend") || 0),
      usageLimit: usage ? Number(usage) : null,
      startsAt: localDateTimeToIso(String(formData.get("startsAt") ?? "")),
      expiresAt: localDateTimeToIso(String(formData.get("expiresAt") ?? "")),
      active: formData.get("active") === "on",
    };
    try {
      const response = await fetch(editing ? `/api/hotel/vouchers/${encodeURIComponent(editing.id)}` : "/api/hotel/vouchers", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await readJson(response);
      if (!response.ok) throw new Error(getError(result, "Voucher gagal disimpan."));
      if (typeof result !== "object" || result === null || !("id" in result) || typeof result.id !== "string") throw new Error("Respons server tidak valid.");
      const saved: VoucherRow = {
        id: result.id,
        code: "code" in result && typeof result.code === "string" ? result.code : payload.code,
        description: "description" in result && typeof result.description === "string" ? result.description : null,
        discountType: "discountType" in result && typeof result.discountType === "string" ? result.discountType : payload.discountType,
        discountValue: "discountValue" in result ? Number(result.discountValue) : payload.discountValue,
        maxDiscount: "maxDiscount" in result && result.maxDiscount !== null ? Number(result.maxDiscount) : payload.maxDiscount,
        minSpend: "minSpend" in result ? Number(result.minSpend) : payload.minSpend,
        usageLimit: "usageLimit" in result && typeof result.usageLimit === "number" ? result.usageLimit : payload.usageLimit,
        usedCount: "usedCount" in result && typeof result.usedCount === "number" ? result.usedCount : editing?.usedCount ?? 0,
        startsAt: "startsAt" in result && typeof result.startsAt === "string" ? result.startsAt : payload.startsAt,
        expiresAt: "expiresAt" in result && typeof result.expiresAt === "string" ? result.expiresAt : payload.expiresAt,
        active: "active" in result ? result.active === true : payload.active,
      };
      setVouchers((current) => editing ? current.map((item) => item.id === saved.id ? saved : item) : [saved, ...current]);
      setFormOpen(false);
      setEditing(null);
      setFeedback({ kind: "success", message: editing ? "Voucher diperbarui." : "Voucher berhasil dibuat." });
    } catch (error) {
      setFeedback({ kind: "error", message: error instanceof Error ? error.message : "Voucher gagal disimpan." });
    } finally {
      setWorking(false);
    }
  }

  async function remove(voucher: VoucherRow) {
    if (voucher.usedCount > 0) {
      setFeedback({ kind: "error", message: "Voucher sudah digunakan; nonaktifkan agar tidak bisa dipakai lagi." });
      return;
    }
    if (!window.confirm(`Hapus voucher ${voucher.code}?`)) return;
    setWorking(true);
    setFeedback(null);
    try {
      const response = await fetch(`/api/hotel/vouchers/${encodeURIComponent(voucher.id)}`, { method: "DELETE" });
      const payload = await readJson(response);
      if (!response.ok) throw new Error(getError(payload, "Voucher gagal dihapus."));
      setVouchers((current) => current.filter((item) => item.id !== voucher.id));
      setFeedback({ kind: "success", message: "Voucher berhasil dihapus." });
    } catch (error) {
      setFeedback({ kind: "error", message: error instanceof Error ? error.message : "Voucher gagal dihapus." });
    } finally {
      setWorking(false);
    }
  }

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#80603D]">Promosi</p><h1 className="mt-2 text-2xl font-semibold text-espresso sm:text-3xl">Voucher</h1><p className="mt-2 text-sm text-taupe">Kelola kode dan periode promosi. Penukaran pada booking belum diaktifkan.</p></div>
        <button type="button" onClick={() => { setEditing(null); setFormOpen(true); setFeedback(null); }} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-forest px-4 text-sm font-semibold text-white"><Plus size={17} /> Buat voucher</button>
      </header>
      {feedback && <p role={feedback.kind === "error" ? "alert" : "status"} className={`rounded-lg border p-3 text-sm ${feedback.kind === "error" ? "border-[#E8C9C4] bg-[#F7E5E2] text-[#783B32]" : "border-[#C9D8CF] bg-[#E7F0EB] text-forest"}`}>{feedback.message}</p>}
      {formOpen && (
        <form key={editing?.id ?? "new-voucher"} onSubmit={save} className="rounded-2xl border border-[#D8CEBF] bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between"><div><h2 className="font-semibold text-espresso">{editing ? "Edit voucher" : "Voucher baru"}</h2><p className="mt-1 text-sm text-taupe">Kode dinormalisasi menjadi huruf besar. Waktu mengikuti zona hotel WIB.</p></div><button type="button" aria-label="Tutup formulir" onClick={() => setFormOpen(false)} className="grid h-10 w-10 place-items-center rounded-md hover:bg-[#FAF7F0]"><X size={18} /></button></div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="space-y-1.5 text-sm font-medium">Kode<input name="code" required minLength={3} maxLength={30} pattern="[A-Za-z0-9_-]+" defaultValue={editing?.code ?? ""} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3 uppercase" /></label>
            <label className="space-y-1.5 text-sm font-medium">Jenis diskon<select name="discountType" defaultValue={editing?.discountType ?? "PERCENTAGE"} className="h-11 w-full rounded-md border border-[#D8CEBF] bg-white px-3"><option value="PERCENTAGE">Persentase</option><option value="FIXED">Potongan nominal</option></select></label>
            <label className="space-y-1.5 text-sm font-medium">Nilai diskon<input name="discountValue" type="number" min="0.01" step="0.01" required defaultValue={editing?.discountValue ?? ""} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" /></label>
            <label className="space-y-1.5 text-sm font-medium">Maksimal potongan (opsional)<input name="maxDiscount" type="number" min="0.01" step="0.01" defaultValue={editing?.maxDiscount ?? ""} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" /></label>
            <label className="space-y-1.5 text-sm font-medium">Minimum belanja<input name="minSpend" type="number" min="0" step="1" defaultValue={editing?.minSpend ?? 0} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" /></label>
            <label className="space-y-1.5 text-sm font-medium">Batas penggunaan (opsional)<input name="usageLimit" type="number" min="1" step="1" defaultValue={editing?.usageLimit ?? ""} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" /></label>
            <label className="space-y-1.5 text-sm font-medium">Mulai berlaku<input name="startsAt" type="datetime-local" required defaultValue={toLocalDateTime(editing?.startsAt)} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" /></label>
            <label className="space-y-1.5 text-sm font-medium">Berakhir<input name="expiresAt" type="datetime-local" required defaultValue={toLocalDateTime(editing?.expiresAt)} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" /></label>
            <label className="space-y-1.5 text-sm font-medium sm:col-span-2 lg:col-span-1">Deskripsi<textarea name="description" rows={2} maxLength={500} defaultValue={editing?.description ?? ""} className="w-full rounded-md border border-[#D8CEBF] px-3 py-2" /></label>
            <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" name="active" defaultChecked={editing?.active ?? true} /> Aktif</label>
          </div>
          <button type="submit" disabled={working} className="mt-4 min-h-11 rounded-md bg-forest px-5 text-sm font-semibold text-white disabled:opacity-50">{working ? "Menyimpan..." : "Simpan voucher"}</button>
        </form>
      )}
      {vouchers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D8CEBF] bg-white p-10 text-center"><Ticket className="mx-auto text-forest" size={30} /><h2 className="mt-4 font-semibold text-espresso">Belum ada voucher</h2><p className="mt-2 text-sm text-taupe">Voucher promosi akan muncul di sini setelah dibuat.</p></div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {vouchers.map((voucher) => (
            <article key={voucher.id} className="rounded-2xl border border-[#E3DACD] bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3"><div><p className="font-mono text-lg font-bold tracking-wider text-forest">{voucher.code}</p><p className="mt-1 text-sm text-taupe">{voucher.description || "Promosi hotel"}</p></div><StatusBadge tone={voucher.active ? "green" : "taupe"}>{voucher.active ? "Aktif" : "Nonaktif"}</StatusBadge></div>
              <p className="mt-4 text-2xl font-semibold text-espresso">{voucher.discountType === "PERCENTAGE" ? `${voucher.discountValue}%` : new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(voucher.discountValue)}</p>
              {voucher.maxDiscount !== null && <p className="mt-1 text-xs text-taupe">Maks. potongan {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(voucher.maxDiscount)}</p>}
              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-[#F1ECE4] pt-4 text-xs"><div><dt className="text-taupe">Periode</dt><dd className="mt-1 font-medium">{formatDate(voucher.startsAt)} – {formatDate(voucher.expiresAt)}</dd></div><div><dt className="text-taupe">Penggunaan</dt><dd className="mt-1 font-medium">{voucher.usedCount}{voucher.usageLimit === null ? " / ∞" : ` / ${voucher.usageLimit}`}</dd></div></dl>
              <div className="mt-4 flex gap-2"><button type="button" disabled={working} onClick={() => { setEditing(voucher); setFormOpen(true); setFeedback(null); }} className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#D8CEBF] px-3 text-sm font-semibold text-forest"><Pencil size={15} /> Edit</button><button type="button" disabled={working || voucher.usedCount > 0} onClick={() => void remove(voucher)} className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#E8C9C4] px-3 text-sm font-semibold text-[#783B32] disabled:opacity-40"><Trash2 size={15} /> Hapus</button></div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
