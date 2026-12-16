"use client";

import { useState } from "react";
import { LoaderCircle, MessageSquareText, Save } from "lucide-react";
import { StatusBadge } from "@/src/components/ui/status-badge";

type ComplaintStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
type ComplaintRow = {
  id: string;
  subject: string;
  message: string;
  status: string;
  resolution: string | null;
  createdAt: string;
  customer: { fullName: string; phone: string };
  reservation: { code: string } | null;
};
type Feedback = { kind: "success" | "error"; message: string };

const complaintStatuses: Record<ComplaintStatus, { label: string; tone: "gold" | "green" | "taupe" }> = {
  OPEN: { label: "Baru", tone: "gold" },
  IN_PROGRESS: { label: "Ditangani", tone: "gold" },
  RESOLVED: { label: "Selesai", tone: "green" },
  CLOSED: { label: "Ditutup", tone: "taupe" },
};

async function readJson(response: Response): Promise<unknown> {
  return response.json().catch(() => null);
}
function getError(value: unknown, fallback: string) {
  return typeof value === "object" && value !== null && "error" in value && typeof value.error === "string" ? value.error : fallback;
}

export function ComplaintManagement({ initialComplaints }: { initialComplaints: ComplaintRow[] }) {
  const [complaints, setComplaints] = useState(initialComplaints);
  const [editingId, setEditingId] = useState("");
  const [draftStatus, setDraftStatus] = useState<ComplaintStatus>("OPEN");
  const [resolution, setResolution] = useState("");
  const [working, setWorking] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  async function save(complaint: ComplaintRow) {
    if (working) return;
    setWorking(complaint.id);
    setFeedback(null);
    try {
      const response = await fetch(`/api/hotel/complaints/${encodeURIComponent(complaint.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: draftStatus, resolution }),
      });
      const payload = await readJson(response);
      if (!response.ok) throw new Error(getError(payload, "Komplain gagal diperbarui."));
      setComplaints((current) => current.map((item) => item.id === complaint.id
        ? { ...item, status: draftStatus, resolution: resolution || null }
        : item,
      ));
      setEditingId("");
      setFeedback({ kind: "success", message: "Tindak lanjut komplain berhasil disimpan." });
    } catch (error) {
      setFeedback({ kind: "error", message: error instanceof Error ? error.message : "Komplain gagal diperbarui." });
    } finally {
      setWorking("");
    }
  }

  return (
    <section className="space-y-5">
      <header><p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#80603D]">Layanan tamu</p><h1 className="mt-2 text-2xl font-semibold text-espresso sm:text-3xl">Komplain customer</h1><p className="mt-2 text-sm text-taupe">Catat tindak lanjut dan resolusi secara transparan.</p></header>
      {feedback && <p role={feedback.kind === "error" ? "alert" : "status"} className={`rounded-lg border p-3 text-sm ${feedback.kind === "error" ? "border-[#E8C9C4] bg-[#F7E5E2] text-[#783B32]" : "border-[#C9D8CF] bg-[#E7F0EB] text-forest"}`}>{feedback.message}</p>}
      {complaints.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D8CEBF] bg-white p-10 text-center"><MessageSquareText className="mx-auto text-forest" size={30} /><h2 className="mt-4 font-semibold text-espresso">Belum ada komplain</h2><p className="mt-2 text-sm text-taupe">Komplain customer akan muncul di halaman ini.</p></div>
      ) : (
        <div className="space-y-4">
          {complaints.map((complaint) => {
            const currentStatus = complaintStatuses[complaint.status as ComplaintStatus] ?? complaintStatuses.OPEN;
            return (
              <article key={complaint.id} className="rounded-2xl border border-[#E3DACD] bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div><p className="text-xs text-taupe">{complaint.customer.fullName} · {complaint.customer.phone}</p><h2 className="mt-1 text-lg font-semibold text-espresso">{complaint.subject}</h2><p className="mt-1 text-xs text-taupe">{new Date(complaint.createdAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}{complaint.reservation ? ` · Reservasi ${complaint.reservation.code}` : ""}</p></div>
                  <StatusBadge tone={currentStatus.tone}>{currentStatus.label}</StatusBadge>
                </div>
                <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-[#66594C]">{complaint.message}</p>
                {complaint.resolution && <p className="mt-3 rounded-lg bg-[#FAF7F0] p-3 text-sm text-taupe"><span className="font-semibold text-espresso">Resolusi:</span> {complaint.resolution}</p>}
                {editingId === complaint.id ? (
                  <div className="mt-4 grid gap-3 border-t border-[#F1ECE4] pt-4 sm:grid-cols-[220px_1fr_auto]">
                    <label className="space-y-1 text-xs font-semibold text-taupe">Status
                      <select value={draftStatus} onChange={(event) => setDraftStatus(event.target.value as ComplaintStatus)} className="h-10 w-full rounded-md border border-[#D8CEBF] bg-white px-3 text-sm text-espresso">
                        {Object.entries(complaintStatuses).map(([status, info]) => <option key={status} value={status}>{info.label}</option>)}
                      </select>
                    </label>
                    <label className="space-y-1 text-xs font-semibold text-taupe">Catatan penyelesaian
                      <input value={resolution} onChange={(event) => setResolution(event.target.value)} maxLength={5000} className="h-10 w-full rounded-md border border-[#D8CEBF] px-3 text-sm text-espresso" placeholder="Jelaskan tindak lanjut atau resolusi" />
                    </label>
                    <button type="button" disabled={working !== ""} onClick={() => void save(complaint)} className="mt-auto inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-forest px-4 text-sm font-semibold text-white disabled:opacity-50">
                      {working === complaint.id ? <LoaderCircle size={15} className="animate-spin" /> : <Save size={15} />}
                      {working === complaint.id ? "Menyimpan..." : "Simpan"}
                    </button>
                  </div>
                ) : (
                  <button type="button" onClick={() => { setEditingId(complaint.id); setDraftStatus((complaint.status in complaintStatuses ? complaint.status : "OPEN") as ComplaintStatus); setResolution(complaint.resolution ?? ""); }} className="mt-4 min-h-10 rounded-md border border-[#D8CEBF] px-4 text-sm font-semibold text-forest hover:bg-[#FAF7F0]">Tindak lanjuti</button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
