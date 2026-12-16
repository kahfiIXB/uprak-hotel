import { requireRole } from "@/src/lib/auth/authorization";
import { prisma } from "@/src/lib/prisma";
import { SiteHeader } from "@/src/components/public/site-header";
import { SiteFooter } from "@/src/components/public/site-footer";
import { CustomerFeedback } from "@/src/components/customer-feedback";

export const instant = false;

export default async function CustomerFeedbackPage() {
  const session = await requireRole(["CUSTOMER"]);
  const customer = await prisma.customer.findUnique({ where: { userId: session.sub }, select: { id: true } });
  if (!customer) {
    return <div className="flex min-h-screen flex-col bg-ivory"><SiteHeader /><main className="mx-auto w-full max-w-3xl flex-1 px-5 py-12"><p role="alert" className="rounded-xl border border-[#E8C9C4] bg-[#F7E5E2] p-5 text-sm text-[#783B32]">Profil customer tidak ditemukan. Silakan hubungi staf hotel.</p></main><SiteFooter /></div>;
  }
  const [complaints, reviews, eligibleReservations] = await Promise.all([
    prisma.complaint.findMany({
      where: { customerId: customer.id },
      include: { reservation: { select: { code: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.review.findMany({ where: { customerId: customer.id }, select: { reservationId: true } }),
    prisma.reservation.findMany({
      where: { customerId: customer.id, status: "CHECKED_OUT", reviews: { none: {} } },
      select: { id: true, code: true, checkOut: true },
      orderBy: { checkOut: "desc" },
    }),
  ]);
  const existingReviewReservationIds = new Set(reviews.map((review) => review.reservationId));
  const reviewableReservations = eligibleReservations.filter((reservation) => !existingReviewReservationIds.has(reservation.id));

  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-8 sm:px-8 sm:py-12">
        <header className="mb-7">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#80603D]">Layanan customer</p>
          <h1 className="mt-2 text-3xl font-semibold text-espresso">Komplain dan ulasan</h1>
          <p className="mt-2 text-sm leading-6 text-taupe">Sampaikan kendala atau bagikan pengalaman setelah reservasi selesai.</p>
        </header>
        <CustomerFeedback
          initialComplaints={complaints.map((complaint) => ({
            id: complaint.id,
            subject: complaint.subject,
            message: complaint.message,
            status: complaint.status,
            resolution: complaint.resolution,
            createdAt: complaint.createdAt.toISOString(),
            reservationCode: complaint.reservation?.code ?? null,
          }))}
          reviewableReservations={reviewableReservations.map((reservation) => ({
            id: reservation.id,
            code: reservation.code,
            checkOut: reservation.checkOut.toISOString(),
          }))}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
