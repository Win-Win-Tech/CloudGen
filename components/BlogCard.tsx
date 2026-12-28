import Image from "next/image";
import Link from "next/link";
import { blogImageFor, blogLabels, formatBlogDate } from "@/lib/blogPipeline/presentation";
import type { BlogPost } from "@/lib/seo";

export function BlogCard({ post, featured = false }: { post: BlogPost; featured?: boolean }) {
  const image = blogImageFor(post);
  const { solution, market, format } = blogLabels(post);
  const href = `/blog/${post.slug}`;

  return (
    <article
      className={`group flex overflow-hidden rounded-xl border border-[var(--line)] bg-white shadow-[0_10px_30px_rgba(26,31,44,0.04)] transition hover:border-[var(--teal)] ${
        featured ? "flex-col lg:col-span-3 lg:flex-row" : "flex-col"
      }`}
    >
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden="true"
        className={`relative block aspect-video overflow-hidden bg-[var(--navy)] ${featured ? "lg:w-3/5" : ""}`}
      >
        <Image
          src={image.src}
          alt=""
          fill
          sizes={featured ? "(min-width: 1024px) 60vw, 100vw" : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"}
          loading={featured ? "eager" : "lazy"}
          className="object-cover transition duration-500 group-hover:scale-[1.02]"
        />
      </Link>
      <div className={`flex flex-1 flex-col p-5 ${featured ? "lg:justify-center lg:p-8" : ""}`}>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--teal-deep)]">
          <span>{solution?.label ?? "SmartPatrol"}</span>
          {market ? <span className="text-[var(--steel)]">· {market.name}</span> : null}
        </p>
        <h2 className={`display mt-2 font-extrabold leading-snug ${featured ? "text-2xl lg:text-3xl" : "text-lg"}`}>
          <Link href={href} className="hover:text-[var(--teal-deep)]">
            {post.title}
          </Link>
        </h2>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[var(--steel)]">{post.description}</p>
        <div
          className={`flex flex-wrap items-center justify-between gap-2 pt-4 text-xs text-[var(--steel)] ${
            featured ? "lg:pt-6" : "mt-auto"
          }`}
        >
          <span>
            <time dateTime={post.date}>{formatBlogDate(post.date)}</time> · {post.readingMinutes} min read
            {format ? ` · ${format}` : ""}
          </span>
          <Link href={href} className="text-sm font-bold text-[var(--teal-deep)]">
            Read article →
          </Link>
        </div>
      </div>
    </article>
  );
}
