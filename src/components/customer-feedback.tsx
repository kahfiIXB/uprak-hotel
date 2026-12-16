"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { MessageSquareText, Star } from "lucide-react";

type ComplaintItem = {
  id: string;
  subject: string;
  message: string;
  status: string;
  resolution: string | null;
  createdAt: string;
  reservationCode: string | null;
};
type ReviewableReservation = { id: string; code: string; checkOut: string };
type Feedback = { kind: "success" | "error"; message: string };

async function readJson(response: Response): Promise<unknown> {
  return response.json().catch(() => null);
}
function getError(value: unknown, fallback: string) {
  return typeof value === "object" && value !== null && "error" in value && typeof value.error === "string" ? value.error : fallback;
}

export function CustomerFeedback({
  initialComplaints,
  reviewableReservations,
}: {
  initialComplaints: ComplaintItem[];
  reviewableReservations: ReviewableReservation[];
}) {
  const [complaints, setComplaints] = useState(initialComplaints);
  const [reservations, setReservations] = useState(reviewableReservations);
  const [complaintFeedback, setComplaintFeedback] = useState<Feedback | null>(null);
  const [reviewFeedback, setReviewFeedback] = useState<Feedback | null>(null);
  const [working, setWorking] = useState("");

  async function submitComplaint(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (working) return;
    setWorking("complaint");
    setComplaintFeedback(null);
    const data = new FormData(event.currentTarget);
    const form = event.currentTarget;
    const reservationId = String(data.get("reservationId") ?? "");
    try {
      const response = await fetch("/api/hotel/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: String(data.get("subject") ?? ""),
          message: String(data.get("message") ?? ""),
          reservationId: reservationId || null,
        }),
      });
      const payload = await readJson(response);
      if (!response.ok) throw new Error(getError(payload, "Komplain gagal dikirim."));
      if (typeof payload !== "object" || payload === null || !("id" in payload) || typeof payload.id !== "string") throw new Error("Respons server tidak valid.");
      const complaint: ComplaintItem = {
        id: payload.id,
        subject: "subject" in payload && typeof payload.subject === "string" ? payload.subject : String(data.get("subject")),
        message: "message" in payload && typeof payload.message === "string" ? payload.message : String(data.get("message")),
        status: "status" in payload && typeof payload.status === "string" ? payload.status : "OPEN",
        resolution: null,
        createdAt: "createdAt" in payload && typeof payload.createdAt === "string" ? payload.createdAt : new Date().toISOString(),
        reservationCode: reservations.find((item) => item.id === reservationId)?.code ?? null,
      };
      setComplaints((current) => [complaint, ...current]);
      form.reset();
      setComplaintFeedback({ kind: "success", message: "Komplain terkirim. Staf akan menindaklanjutinya." });
    } catch (error) {
      setComplaintFeedback({ kind: "error", message: error instanceof Error ? error.message : "Komplain gagal dikirim." });
    } finally {
      setWorking("");
    }
  }

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (working) return;
    setWorking("review");
    setReviewFeedback(null);
    const data = new FormData(event.currentTarget);
    const form = event.currentTarget;
    const reservationId = String(data.get("reservationId") ?? "");
    try {
      const response = await fetch("/api/hotel/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reservationId,
          rating: Number(data.get("rating")),
          comment: String(data.get("comment") ?? ""),
        }),
      });
      const payload = await readJson(response);
      if (!response.ok) throw new Error(getError(payload, "Ulasan gagal dikirim."));
      setReservations((current) => current.filter((reservation) => reservation.id !== reservationId));
      form.reset();
      setReviewFeedback({ kind: "success", message: "Ulasan terkirim dan menunggu moderasi sebelum ditampilkan." });
    } catch (error) {
      setReviewFeedback({ kind: "error", message: error instanceof Error ? error.message : "Ulasan gagal dikirim." });
    } finally {
      setWorking("");
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <div className="space-y-6">
        <form onSubmit={submitComplaint} className="space-y-4 rounded-2xl border border-[#E3DACD] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-3"><MessageSquareText className="text-forest" size={20} /><h2 className="text-lg font-semibold text-espresso">Kirim komplain</h2></div>
          {complaintFeedback && <p role={complaintFeedback.kind === "error" ? "alert" : "status"} className={`rounded-lg p-3 text-sm ${complaintFeedback.kind === "error" ? "bg-[#F7E5E2] text-[#783B32]" : "bg-[#E7F0EB] text-forest"}`}>{complaintFeedback.message}</p>}
          <label className="block space-y-1.5 text-sm font-medium">Subjek<input name="subject" required minLength={4} maxLength={120} className="h-11 w-full rounded-md border border-[#D8CEBF] px-3" /></label>
          <label className="block space-y-1.5 text-sm font-medium">Reservasi terkait <span className="font-normal text-taupe">(opsional)</span>
            <select name="reservationId" defaultValue="" className="h-11 w-full rounded-md border border-[#D8CEBF] bg-white px-3"><option value="">Tidak terkait reservasi tertentu</option>{reservations.map((item) => <option key={item.id} value={item.id}>{item.code}</option>)}</select>
          </label>
          <label className="block space-y-1.5 text-sm font-medium">Ceritakan kendalanya<textarea name="message" required minLength={10} maxLength={5000} rows={5} className="w-full rounded-md border border-[#D8CEBF] px-3 py-2" /></label>
          <button type="submit" disabled={working !== ""} className="min-h-11 w-full rounded-md bg-forest px-4 text-sm font-semibold text-white disabled:opacity-50">{working === "complaint" ? "Mengirim..." : "Kirim komplain"}</button>
        </form>

        <form onSubmit={submitReview} className="space-y-4 rounded-2xl border border-[#E3DACD] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-3"><Star className="text-[#B58B58]" size={20} /><h2 className="text-lg font-semibold text-espresso">Tulis ulasan</h2></div>
          {reviewFeedback && <p role={reviewFeedback.kind === "error" ? "alert" : "status"} className={`rounded-lg p-3 text-sm ${reviewFeedback.kind === "error" ? "bg-[#F7E5E2] text-[#783B32]" : "bg-[#E7F0EB] text-forest"}`}>{reviewFeedback.message}</p>}
          {reservations.length > 0 ? (
            <>
              <label className="block space-y-1.5 text-sm font-medium">Reservasi selesai<select name="reservationId" required className="h-11 w-full rounded-md border border-[#D8CEBF] bg-white px-3">{reservations.map((item) => <option key={item.id} value={item.id}>{item.code} · {new Date(item.checkOut).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" })}</option>)}</select></label>
              <label className="block space-y-1.5 text-sm font-medium">Rating<select name="rating" required defaultValue="5" className="h-11 w-full rounded-md border border-[#D8CEBF] bg-white px-3"><option value="5">5 — Sangat baik</option><option value="4">4 — Baik</option><option value="3">3 — Cukup</option><option value="2">2 — Kurang</option><option value="1">1 — Sangat kurang</option></select></label>
              <label className="block space-y-1.5 text-sm font-medium">Komentar <span className="font-normal text-taupe">(opsional)</span><textarea name="comment" maxLength={2000} rows={3} className="w-full rounded-md border border-[#D8CEBF] px-3 py-2" /></label>
              <button type="submit" disabled={working !== ""} className="min-h-11 w-full rounded-md border border-[#D8CEBF] px-4 text-sm font-semibold text-forest disabled:opacity-50">{working === "review" ? "Mengirim..." : "Kirim ulasan"}</button>
            </>
          ) : (
            <p className="rounded-lg bg-[#FAF7F0] p-4 text-sm leading-6 text-taupe">Belum ada reservasi selesai yang dapat diulas. Ulasan tersedia setelah staf menyelesaikan check-out.</p>
          )}
        </form>
      </div>

      <section className="space-y-4">
        <div><h2 className="text-lg font-semibold text-espresso">Riwayat komplain</h2><p className="mt-1 text-sm text-taupe">Status diperbarui oleh staf hotel.</p></div>
        {complaints.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D8CEBF] bg-white p-8 text-center"><p className="text-sm text-taupe">Belum ada komplain yang dikirim.</p></div>
        ) : complaints.map((complaint) => (
          <article key={complaint.id} className="rounded-2xl border border-[#E3DACD] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold text-espresso">{complaint.subject}</h3><p className="mt-1 text-xs text-taupe">{new Date(complaint.createdAt).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" })}{complaint.reservationCode ? ` · Reservasi ${complaint.reservationCode}` : ""}</p></div><span className="rounded-full bg-[#FAF7F0] px-3 py-1 text-xs font-semibold text-forest">{complaint.status}</span></div>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#66594C]">{complaint.message}</p>
            {complaint.resolution && <p className="mt-3 rounded-lg bg-[#E7F0EB] p-3 text-sm text-forest"><span className="font-semibold">Tindak lanjut:</span> {complaint.resolution}</p>}
          </article>
        ))}
        <Link href="/reservations" className="inline-flex min-h-11 items-center text-sm font-semibold text-forest underline underline-offset-2">Kembali ke reservasi</Link>
      </section>
    </div>
  );
}
