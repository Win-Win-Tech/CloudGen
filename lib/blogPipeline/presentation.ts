import { getBlogMarket } from "@/lib/blogPipeline/markets";
import { BLOG_SOLUTIONS, getBlogSolution, type BlogImage } from "@/lib/blogPipeline/solutions";
import { FORMAT_LABEL, type BlogFormat } from "@/lib/blogPipeline/writer";
import type { BlogPost } from "@/lib/seo";

const LEGACY: Array<[RegExp, string]> = [
  [/face|attendance/, "face-attendance"],
  [/visitor/, "visitor"],
  [/anpr|vehicle/, "vehicle"],
  [/cctv|vision/, "vision-ai-cctv"],
  [/patrol|guard|checkpoint|tour/, "qr-patrol"],
];

export function blogSolutionFor(post: BlogPost) {
  if (post.editorial) return getBlogSolution(post.editorial.solutionId);
  const text = `${post.slug} ${post.title}`.toLowerCase();
  if (/cctv/.test(text)) return getBlogSolution("vision-ai-cctv");
  const hit = LEGACY.find(([re]) => re.test(text));
  if (hit) return getBlogSolution(hit[1]);
  const related = post.relatedSlugs[0];
  return BLOG_SOLUTIONS.find((s) => s.relatedSlugs[0] === related) ?? getBlogSolution("qr-patrol");
}

export function blogImageFor(post: BlogPost): BlogImage {
  if (post.image) return post.image;
  return blogSolutionFor(post)!.images[0]!;
}

export function blogLabels(post: BlogPost) {
  const solution = blogSolutionFor(post);
  const market = post.editorial ? getBlogMarket(post.editorial.countrySlug) : undefined;
  const format = post.editorial ? FORMAT_LABEL[post.editorial.format as BlogFormat] : undefined;
  return { solution, market, format };
}

export function formatBlogDate(date: string) {
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function sectionId(heading: string) {
  return heading
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
