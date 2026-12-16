"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Pencil, Save, X } from "lucide-react";
import { StatusBadge } from "@/src/components/ui/status-badge";

type CustomerRow = {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  identityType: string | null;
  identityNo: string | null;
  address: string | null;
  reservationCount: number;
  accountStatus: string | null;
};
type Feedback = { kind: "success" | "error"; message: string };

async function readJson(response: Response): Promise<unknown> {
  return response.json().catch(() => null);
}
function getError(value: unknown, fallback: string) {
  return typeof value === "object" && value !== null && "error" in value && typeof value.error === "string" ? value.error : fallback;
}

export function CustomerManagement({ initialCustomers }: { initialCustomers: CustomerRow[] }) {
  const [customers, setCustomers] = useState(initialCustomers);
  const [editing, setEditing] = useState<CustomerRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [working, setWorking] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (working) return;
    setWorking(true);
    setFeedback(null);
    const form = event.currentTarget;
    const data = new FormData(form);
    const phone = String(data.get("phone") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const identityType = String(data.get("identityType") ?? "").trim();
    const identityNo = String(data.get("identityNo") ?? "").trim();
    const address = String(data.get("address") ?? "").trim();
    const payload = {
      fullName: String(data.get("fullName") ?? ""),
      phone,
      ...(email ? { email } : {}),
      ...(identityType ? { identityType } : {}),
      ...(identityNo ? { identityNo } : {}),
      ...(address ? { address } : {}),
    };
    try {
      const response = await fetch("/api/hotel/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await readJson(response);
      if (!response.ok) throw new Error(getError(result, "Profil customer gagal dibuat."));
      if (typeof result !== "object" || result === null || !("id" in result) || typeof result.id !== "string" || !("fullName" in result) || typeof result.fullName !== "string" || !("phone" in result) || typeof result.phone !== "string") {
        throw new Error("Respons server tidak valid.");
      }
      const created: CustomerRow = {
        id: result.id,
        fullName: result.fullName,
        phone: result.phone,
        email: email.toLowerCase() || `${phone.replace(/\D/g, "")}@customer.local`,
        identityType: "identityType" in result && typeof result.identityType === "string" ? result.identityType : null,
        identityNo: "identityNo" in result && typeof result.identityNo === "string" ? result.identityNo : null,
        address: "address" in result && typeof result.address === "string" ? result.address : null,
        reservationCount: 0,
        accountStatus: "ACTIVE",
      };
      setCustomers((current) => [created, ...current]);
      setCreating(false);
      setFeedback({ kind: "success", message: "Profil tamu berhasil dibuat untuk pencatatan operasional." });
      form.reset();
    } catch (error) {
      setFeedback({ kind: "error", message: error instanceof Error ? error.message : "Profil customer gagal dibuat." });
    } finally {
      setWorking(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing || working) return;
    setWorking(true);
    setFeedback(null);
    const data = new FormData(event.currentTarget);
    const payload = {
      fullName: String(data.get("fullName") ?? ""),
      phone: String(data.get("phone") ?? ""),
      email: String(data.get("email") ?? ""),
      identityType: String(data.get("identityType") ?? ""),
      identityNo: String(data.get("identityNo") ?? ""),
      address: String(data.get("address") ?? ""),
    };
    try {
      const response = await fetch(`/api/hotel/customers/${encodeURIComponent(editing.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await readJson(response);
      if (!response.ok) throw new Error(getError(result, "Perubahan profil gagal disimpan."));
      if (typeof result !== "object" || result === null || !("id" in result) || typeof result.id !== "string" || !("fullName" in result) || typeof result.fullName !== "string" || !("phone" in result) || typeof result.phone !== "string") {
        throw new Error("Respons server tidak valid.");
      }
      const email = typeof result === "object" && result !== null && "user" in result && typeof result.user === "object" && result.user !== null && "email" in result.user && typeof result.user.email === "string" ? result.user.email : payload.email;
      const updated: CustomerRow = {
        ...editing,
        fullName: result.fullName,
        phone: result.phone,
        email,
        identityType: "identityType" in result && typeof result.identityType === "string" ? result.identityType : null,
        identityNo: "identityNo" in result && typeof result.identityNo === "string" ? result.identityNo : null,
        address: "address" in result && typeof result.address === "string" ? result.address : null,
      };
      setCustomers((current) => current.map((customer) => customer.id === updated.id ? updated : customer));
      setEditing(null);
      setFeedback({ kind: "success", message: "Profil customer berhasil diperbarui." });
    } catch (error) {
      setFeedback({ kind: "error", message: error instanceof Error ? error.message : "Perubahan profil gagal disimpan." });
    } finally {
      setWorking(false);
    }
  }

  async function archive(customer: CustomerRow) {
    if (customer.reservationCount > 0) {
      setFeedback({ kind: "error", message: "Customer memiliki riwayat reservasi dan tidak dapat diarsipkan." });
      return;
    }
    if (!window.confirm(`Arsipkan profil ${customer.fullName}? Akunnya akan dinonaktifkan.`)) return;
    setWorking(true);
    setFeedback(null);
    try {
      const response = await fetch(`/api/hotel/customers/${encodeURIComponent(customer.id)}`, { method: "DELETE" });
      const payload = await readJson(response);
      if (!response.ok) throw new Error(getError(payload, "Profil customer gagal diarsipkan."));
      setCustomers((current) => current.filter((item) => item.id !== customer.id));
      setFeedback({ kind: "success", message: "Profil customer berhasil diarsipkan." });
    } catch (error) {
      setFeedback({ kind: "error", message: error instanceof Error ? error.message : "Profil customer gagal diarsipkan." });
    } finally {
      setWorking(false);
    }
  }

  return (
    <section className="space-y-5">
      {feedback && <p role={feedback.kind === "error" ? "alert" : "status"} className={`rounded-lg border p-3 text-sm ${feedback.kind === "error" ? "border-[#E8C9C4] bg-[#F7E5E2] text-[#783B32]" : "border-[#C9D8CF] bg-[#E7F0EB] text-forest"}`}>{feedback.message}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-taupe">Kelola data customer dan status akun tanpa mengubah kata sandi.</p>
        <button type="button" onClick={() => { setCreating((value) => !value); setFeedback(null); }} className="min-h-11 rounded-md bg-forest px-4 text-sm font-semibold text-white">
          {creating ? "Tutup formulir" : "Tambah profil tamu"}
        </button>
      </div>
      {creating && (
        <form onSubmit={create} className="rounded-2xl border border-[#D8CEBF] bg-white p-5 shadow-sm">
          <div><h2 className="font-semibold text-espresso">Profil tamu baru</h2><p className="mt-1 text-sm leading-6 text-taupe">Untuk pencatatan operasional. Form ini tidak mengatur atau menampilkan kata sandi akun.</p></div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="space-y-1.5 text-sm font-medium">Nama lengkap<input name="fullName" required minLength={2} maxLength={100} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" /></label>
            <label className="space-y-1.5 text-sm font-medium">Nomor telepon<input name="phone" required maxLength={16} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" /></label>
            <label className="space-y-1.5 text-sm font-medium">Email <span className="font-normal text-taupe">(opsional)</span><input name="email" type="email" maxLength={254} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" /></label>
            <label className="space-y-1.5 text-sm font-medium">Jenis identitas<input name="identityType" maxLength={50} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" /></label>
            <label className="space-y-1.5 text-sm font-medium">Nomor identitas<input name="identityNo" maxLength={100} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" /></label>
            <label className="space-y-1.5 text-sm font-medium">Alamat<input name="address" maxLength={1000} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" /></label>
          </div>
          <button type="submit" disabled={working} className="mt-4 min-h-11 rounded-md bg-forest px-5 text-sm font-semibold text-white disabled:opacity-50">{working ? "Menyimpan..." : "Simpan profil tamu"}</button>
        </form>
      )}
      {editing && (
        <form key={editing.id} onSubmit={save} className="rounded-2xl border border-[#D8CEBF] bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3"><div><h2 className="font-semibold text-espresso">Edit profil customer</h2><p className="mt-1 text-sm text-taupe">Pembaruan email dan nomor telepon disimpan pada akun terkait.</p></div><button type="button" aria-label="Tutup formulir" onClick={() => setEditing(null)} className="grid h-10 w-10 place-items-center rounded-md hover:bg-[#FAF7F0]"><X size={18} /></button></div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="space-y-1.5 text-sm font-medium">Nama lengkap<input name="fullName" required minLength={2} maxLength={100} defaultValue={editing.fullName} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" /></label>
            <label className="space-y-1.5 text-sm font-medium">Nomor telepon<input name="phone" required maxLength={16} defaultValue={editing.phone} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" /></label>
            <label className="space-y-1.5 text-sm font-medium">Email<input name="email" type="email" required maxLength={254} defaultValue={editing.email} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" /></label>
            <label className="space-y-1.5 text-sm font-medium">Jenis identitas<input name="identityType" maxLength={50} defaultValue={editing.identityType ?? ""} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" /></label>
            <label className="space-y-1.5 text-sm font-medium">Nomor identitas<input name="identityNo" maxLength={100} defaultValue={editing.identityNo ?? ""} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" /></label>
            <label className="space-y-1.5 text-sm font-medium sm:col-span-2 lg:col-span-1">Alamat<input name="address" maxLength={1000} defaultValue={editing.address ?? ""} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" /></label>
          </div>
          <button type="submit" disabled={working} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-md bg-forest px-5 text-sm font-semibold text-white disabled:opacity-50">{working ? "Menyimpan..." : <><Save size={15} /> Simpan perubahan</>}</button>
        </form>
      )}
      {customers.length === 0 ? (
        <p className="rounded-xl bg-[#FAF7F0] p-6 text-center text-sm text-taupe">Tidak ada customer yang cocok dengan pencarian.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#E3DACD] bg-white p-4 shadow-sm sm:p-5">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-taupe"><tr className="border-b border-[#EEE8DE]"><th scope="col" className="pb-3 pr-4">Nama</th><th scope="col" className="pb-3 pr-4">Email / telepon</th><th scope="col" className="pb-3 pr-4">Reservasi</th><th scope="col" className="pb-3 pr-4">Akun</th><th scope="col" className="pb-3 text-right">Aksi</th></tr></thead>
            <tbody>{customers.map((customer) => (
              <tr key={customer.id} className="border-b border-[#F1ECE4] last:border-0">
                <td className="py-4 pr-4 font-semibold text-espresso">{customer.fullName}</td>
                <td className="py-4 pr-4 text-taupe">{customer.email}<span className="mt-1 block">{customer.phone}</span></td>
                <td className="py-4 pr-4">{customer.reservationCount}</td>
                <td className="py-4 pr-4">
                  <StatusBadge tone={customer.accountStatus === "ACTIVE" ? "green" : customer.accountStatus === null ? "taupe" : "red"}>
                    {customer.accountStatus ?? "Tanpa akun"}
                  </StatusBadge>
                </td>
                <td className="py-3 text-right"><div className="inline-flex gap-2">
                  <button type="button" disabled={working} onClick={() => { setEditing(customer); setFeedback(null); }} aria-label={`Edit profil ${customer.fullName}`} className="grid h-10 w-10 place-items-center rounded-md border border-[#D8CEBF] text-forest"><Pencil size={16} /></button>
                  {customer.accountStatus !== null && (
                    <button type="button" disabled={working || customer.reservationCount > 0} onClick={() => void archive(customer)} className="min-h-10 rounded-md border border-[#E8C9C4] px-3 text-xs font-semibold text-[#783B32] disabled:opacity-40">{working ? "…" : "Arsipkan"}</button>
                  )}
                </div></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}
