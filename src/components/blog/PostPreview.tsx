import clsx from "clsx";
import Link from "next/link";

import { formatDate, type BlogPost } from "@/content/blog";
import { readArticle } from "@/lib/article";

import PostCover from "./PostCover";

/** A post in a list. The whole block opens it. */
export default function PostPreview({
  post,
  featured,
  as: Heading = "h2",
}: {
  post: BlogPost;
  /** Large, for the newest post. */
  featured?: boolean;
  as?: "h2" | "h3";
}) {
  return (
    <article
      className={clsx(
        "group relative grid items-center gap-6 rounded-3xl ring-yellow-300 has-[a:focus-visible]:ring-2",
        featured
          ? "md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] md:gap-10"
          : "sm:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] sm:gap-8",
      )}
    >
      <PostCover
        cover={post.cover}
        className={clsx(
          "rounded-3xl border border-slate-100/15 transition-[border-color,box-shadow] duration-300 group-hover:border-yellow-200/60 group-hover:shadow-[0_24px_70px_-24px_rgba(255,208,87,0.5)]",
          featured ? "aspect-[4/3]" : "aspect-[16/9] sm:aspect-[3/2]",
        )}
      />
      <div>
        <PostMeta post={post} />
        <Heading
          className={clsx(
            "mt-3 text-balance font-medium",
            featured ? "text-3xl md:text-5xl" : "text-2xl md:text-3xl",
          )}
        >
          <Link
            href={`/blog/${post.slug}`}
            className="outline-none transition-colors after:absolute after:inset-0 group-hover:text-yellow-200"
          >
            {post.title}
          </Link>
        </Heading>
        <p
          className={clsx(
            "mt-4 text-pretty text-slate-300",
            featured && "text-lg",
          )}
        >
          {post.description}
        </p>
      </div>
    </article>
  );
}

/** Date and reading time. */
export function PostMeta({ post }: { post: BlogPost }) {
  return (
    <p className="flex flex-wrap gap-x-5 text-sm text-slate-400">
      <time dateTime={post.date}>{formatDate(post.date)}</time>
      <span>{readArticle("blog", post.slug).minutes} min read</span>
    </p>
  );
}
