export const VEHICLE_ANPR_DEMOS = [
  {
    id: "car",
    title: "Car plate",
    caption:
      "The guard photographs a car plate. Mobile ANPR fills Vehicle Number with TN59DH6898.",
    src: "/campaigns/anpr-mobile-demo/mobile-anpr-car.mp4",
    poster: "/campaigns/anpr-mobile-demo/mobile-anpr-car-poster.jpg",
  },
  {
    id: "two-wheeler",
    title: "Two-wheeler plate",
    caption:
      "The same visitor registration flow reads a two-wheeler plate and fills Vehicle Number with TN59CE8035.",
    src: "/campaigns/anpr-mobile-demo/mobile-anpr-two-wheeler.mp4",
    poster: "/campaigns/anpr-mobile-demo/mobile-anpr-two-wheeler-poster.jpg",
  },
] as const;

/** Blog posts that explain vehicle ANPR / boom-barrier gate management. */
export function isVehicleManagementBlogPost(post: {
  slug: string;
  title: string;
  relatedSlugs?: string[];
  editorial?: { solutionId?: string };
}) {
  if (post.editorial?.solutionId === "vehicle") return true;
  if (post.relatedSlugs?.[0] === "vehicle-management-system") return true;
  const text = `${post.slug} ${post.title}`.toLowerCase();
  return /vehicle[- ]management|vehicle[- ]entry|boom[- ]barrier|anpr[- ]vehicle|(^|-)anpr-|(^|-)vehicle-/.test(
    text,
  );
}
