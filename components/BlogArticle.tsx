import Image from "next/image";
import Link from "next/link";
import { blogImageFor, blogLabels, formatBlogDate, sectionId } from "@/lib/blogPipeline/presentation";
import type { BlogPost, SeoSection } from "@/lib/seo";
import { site } from "@/lib/site";

export function BlogArticleHeader({ post }: { post: BlogPost }) {
  const image = blogImageFor(post);
  const { solution, market, format } = blogLabels(post);
  return (
    <header className="border-b border-[var(--line)] bg-white">
      <div className="shell max-w-4xl py-8">
        <nav aria-label="Breadcrumb" className="text-xs font-semibold text-[var(--steel)]">
          <Link href="/blog" className="hover:text-[var(--teal-deep)]">
            Blog
          </Link>
          {solution ? <span> / {solution.label}</span> : null}
        </nav>
        <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
          {format ? (
            <span className="rounded-full bg-[var(--teal-deep)] px-3 py-1 text-white">{format}</span>
          ) : null}
          {market ? (
            <Link
              href={`/regions/${market.slug}`}
              className="rounded-full border border-[var(--line)] px-3 py-1 text-[var(--ink)] hover:border-[var(--teal)]"
            >
              {market.name} · {market.region}
            </Link>
          ) : null}
        </div>
        <h1 className="display mt-4 text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">{post.title}</h1>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-[var(--steel)]">{post.description}</p>
        <p className="mt-4 text-sm text-[var(--steel)]">
          By <span className="font-semibold text-[var(--ink)]">{site.company}</span> ·{" "}
          <time dateTime={post.date}>{formatBlogDate(post.date)}</time> · {post.readingMinutes} min read
        </p>
        <figure className="mt-6">
          <div className="relative aspect-video overflow-hidden rounded-2xl bg-[var(--navy)] shadow-[0_18px_40px_rgba(26,31,44,0.12)]">
            <Image
              src={image.src}
              alt={image.alt}
              fill
              loading="eager"
              fetchPriority="high"
              sizes="(min-width: 896px) 896px, 100vw"
              className="object-cover"
            />
          </div>
          <figcaption className="mt-2 text-xs text-[var(--steel)]">{image.alt}</figcaption>
        </figure>
      </div>
    </header>
  );
}

function SectionBody({ body }: { body: string[] }) {
  const blocks: Array<{ list: boolean; items: string[] }> = [];
  for (const line of body) {
    const isItem = line.startsWith("• ");
    const text = isItem ? line.slice(2) : line;
    const last = blocks[blocks.length - 1];
    if (last && last.list === isItem) last.items.push(text);
    else blocks.push({ list: isItem, items: [text] });
  }
  return (
    <div className="mt-4 space-y-4 text-[1.0625rem] leading-8 text-[#3b4756]">
      {blocks.map((block, i) =>
        block.list ? (
          <ul key={i} className="list-disc space-y-2 pl-6 marker:text-[var(--teal)]">
            {block.items.map((item, j) => (
              <li key={j}>{item}</li>
            ))}
          </ul>
        ) : (
          block.items.map((item, j) => {
            const lead = /^([^:.]{3,48}):\s(.+)$/.exec(item);
            return (
              <p key={`${i}-${j}`}>
                {lead ? (
                  <>
                    <strong className="font-semibold text-[var(--ink)]">{lead[1]}:</strong> {lead[2]}
                  </>
                ) : (
                  item
                )}
              </p>
            );
          })
        ),
      )}
    </div>
  );
}

export function BlogArticleBody({ post }: { post: BlogPost }) {
  const takeaways = post.editorial?.takeaways ?? [];
  const sections: SeoSection[] = post.sections;
  return (
    <div>
      {takeaways.length ? (
        <aside className="mb-8 rounded-xl border-l-4 border-[var(--teal)] bg-[#f2f8f9] p-5">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--teal-deep)]">Key takeaways</p>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-[var(--ink)]">
            {takeaways.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </aside>
      ) : null}

      {sections.length > 2 ? (
        <nav aria-label="In this article" className="mb-8 rounded-xl border border-[var(--line)] bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--steel)]">In this article</p>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm">
            {sections.map((s, i) => (
              <li key={i}>
                <a href={`#${sectionId(s.heading)}`} className="text-[var(--teal-deep)] hover:underline">
                  {s.heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      ) : null}

      <div className="space-y-10">
        {sections.map((s, i) => (
          <section key={i} id={sectionId(s.heading)} className="scroll-mt-24">
            <h2 className="display text-2xl font-extrabold text-[var(--ink)]">{s.heading}</h2>
            <SectionBody body={s.body} />
          </section>
        ))}
      </div>
    </div>
  );
}

export function BlogSolutionCallout({ post }: { post: BlogPost }) {
  const { solution, market } = blogLabels(post);
  if (!solution || !market) return null;
  return (
    <aside className="mt-10 rounded-2xl bg-[var(--navy)] p-6 text-white sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#9be7ee]">{solution.product}</p>
      <p className="display mt-2 text-2xl font-extrabold">
        Explore {solution.phrase} in {market.place}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-white/80">{solution.summary}</p>
      <div className="mt-5 flex flex-wrap gap-3 text-sm font-semibold">
        <Link href={solution.path(market.slug)} className="rounded-lg bg-white px-4 py-2.5 text-[var(--ink)]">
          View solution
        </Link>
        <Link href="/demo" className="rounded-lg border border-white/40 px-4 py-2.5 text-white hover:bg-white/10">
          {solution.quoteOnly ? "Request a quote" : "Book a demo"}
        </Link>
      </div>
    </aside>
  );
}
