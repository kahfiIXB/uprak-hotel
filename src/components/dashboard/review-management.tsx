"use client";

import { useState } from "react";
import { LoaderCircle, Star } from "lucide-react";
import { StatusBadge } from "@/src/components/ui/status-badge";

type ReviewRow = {
  id: string;
  rating: number;
  comment: string | null;
  published: boolean;
  createdAt: string;
  customer: { fullName: string };
  reservation: { code: string; checkOut: string };
};
type Feedback = { kind: "success" | "error"; message: string };

async function readJson(response: Response): Promise<unknown> {
  return response.json().catch(() => null);
}
function getError(value: unknown, fallback: string) {
  return typeof value === "object" && value !== null && "error" in value && typeof value.error === "string" ? value.error : fallback;
}

export function ReviewManagement({ initialReviews }: { initialReviews: ReviewRow[] }) {
  const [reviews, setReviews] = useState(initialReviews);
  const [working, setWorking] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  async function setPublished(review: ReviewRow, published: boolean) {
    if (working) return;
    setWorking(review.id);
    setFeedback(null);
    try {
      const response = await fetch(`/api/hotel/reviews/${encodeURIComponent(review.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published }),
      });
      const payload = await readJson(response);
      if (!response.ok) throw new Error(getError(payload, "Publikasi ulasan gagal diperbarui."));
      setReviews((current) => current.map((item) => item.id === review.id ? { ...item, published } : item));
      setFeedback({ kind: "success", message: published ? "Ulasan diterbitkan." : "Ulasan disembunyikan." });
    } catch (error) {
      setFeedback({ kind: "error", message: error instanceof Error ? error.message : "Publikasi ulasan gagal diperbarui." });
    } finally {
      setWorking("");
    }
  }

  return (
    <section className="space-y-5">
      <header><p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#80603D]">Suara tamu</p><h1 className="mt-2 text-2xl font-semibold text-espresso sm:text-3xl">Moderasi ulasan</h1><p className="mt-2 text-sm text-taupe">Ulasan hanya tampil ke publik setelah disetujui staf berwenang.</p></header>
      {feedback && <p role={feedback.kind === "error" ? "alert" : "status"} className={`rounded-lg border p-3 text-sm ${feedback.kind === "error" ? "border-[#E8C9C4] bg-[#F7E5E2] text-[#783B32]" : "border-[#C9D8CF] bg-[#E7F0EB] text-forest"}`}>{feedback.message}</p>}
      {reviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D8CEBF] bg-white p-10 text-center"><Star className="mx-auto text-[#B58B58]" size={30} /><h2 className="mt-4 font-semibold text-espresso">Belum ada ulasan</h2><p className="mt-2 text-sm text-taupe">Ulasan customer yang menunggu moderasi akan muncul di sini.</p></div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {reviews.map((review) => (
            <article key={review.id} className="rounded-2xl border border-[#E3DACD] bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3"><div><p className="font-semibold text-espresso">{review.customer.fullName}</p><p className="mt-1 text-xs text-taupe">Reservasi {review.reservation.code} · check-out {new Date(review.reservation.checkOut).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" })}</p></div><StatusBadge tone={review.published ? "green" : "gold"}>{review.published ? "Terbit" : "Menunggu"}</StatusBadge></div>
              <p className="mt-4 flex items-center gap-1 text-[#8A643A]" aria-label={`Rating ${review.rating} dari 5`}>
                {Array.from({ length: 5 }, (_, index) => <Star key={index} size={16} fill={index < review.rating ? "currentColor" : "none"} aria-hidden="true" />)}
                <span className="ml-1 text-sm font-semibold">{review.rating}/5</span>
              </p>
              <p className="mt-3 min-h-12 whitespace-pre-wrap text-sm leading-6 text-[#66594C]">{review.comment || "Customer tidak menambahkan komentar."}</p>
              <p className="mt-3 text-xs text-taupe">{new Date(review.createdAt).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" })}</p>
              <button type="button" disabled={working !== ""} onClick={() => void setPublished(review, !review.published)} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-md border border-[#D8CEBF] px-4 text-sm font-semibold text-forest disabled:opacity-50">
                {working === review.id && <LoaderCircle size={15} className="animate-spin" />}
                {working === review.id ? "Menyimpan..." : review.published ? "Sembunyikan ulasan" : "Terbitkan ulasan"}
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
