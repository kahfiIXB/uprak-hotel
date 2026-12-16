import { requireRole } from "@/src/lib/auth/authorization";
import { prisma } from "@/src/lib/prisma";
import { ReviewManagement } from "@/src/components/dashboard/review-management";

export const instant = false;

export default async function ReviewsPage() {
  await requireRole(["ADMIN", "MANAGER"]);
  const reviews = await prisma.review.findMany({
    include: {
      customer: { select: { fullName: true } },
      reservation: { select: { code: true, checkOut: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  return <ReviewManagement initialReviews={reviews.map((review) => ({
    id: review.id,
    rating: review.rating,
    comment: review.comment,
    published: review.published,
    createdAt: review.createdAt.toISOString(),
    customer: review.customer,
    reservation: { code: review.reservation.code, checkOut: review.reservation.checkOut.toISOString() },
  }))} />;
}
