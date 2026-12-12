import type { BlogPost } from '../data/blogs'

type BlogCardProps = {
  post: BlogPost
  onOpen: (post: BlogPost) => void
}

/**
 * Editorial blog showcase card matching the uploaded reference:
 * - Upper rounded white frame housing the rounded cover artwork.
 * - Detached rounded white footer bar underneath displaying the post title
 *   on the left and a subtle category pill on the right.
 */
function BlogCard({ post, onOpen }: BlogCardProps) {
  return (
    <button
      type="button"
      onClick={() => onOpen(post)}
      aria-label={`Read article: ${post.title}`}
      className="group flex w-full cursor-pointer flex-col gap-2.5 text-left transition-transform duration-300 ease-out hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink dark:focus-visible:outline-on-dark"
    >
      {/* Top white image frame */}
      <div className="w-full rounded-[22px] border border-black/[0.04] bg-white p-2.5 shadow-[0_2px_16px_rgba(0,0,0,0.03)] transition-shadow duration-300 group-hover:shadow-[0_12px_32px_rgba(0,0,0,0.07)] dark:border-white/[0.08] dark:bg-[#15151c] dark:shadow-none dark:group-hover:border-white/[0.14]">
        <div className="relative aspect-[4/3.15] w-full overflow-hidden rounded-[16px] bg-[#111827]">
          <img
            src={post.coverImage}
            alt={post.coverAlt}
            loading="lazy"
            className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none"
          />
        </div>
      </div>

      {/* Bottom detached white bar with title and tag pill */}
      <div className="flex w-full items-center justify-between gap-3 rounded-[16px] border border-black/[0.04] bg-white px-5 py-4 shadow-[0_2px_16px_rgba(0,0,0,0.03)] transition-shadow duration-300 group-hover:shadow-[0_10px_28px_rgba(0,0,0,0.06)] dark:border-white/[0.08] dark:bg-[#15151c] dark:shadow-none dark:group-hover:border-white/[0.14]">
        <span className="line-clamp-1 font-sans text-[15px] font-normal tracking-[-0.01em] text-[#1a1a1a] dark:text-on-dark sm:text-[15.5px]">
          {post.cardTitle ?? post.title}
        </span>

        <span className="shrink-0 rounded-full border border-black/[0.04] bg-[#f4f4f5] px-3 py-1 font-sans text-[12px] font-normal text-[#666666] dark:border-white/[0.08] dark:bg-white/[0.07] dark:text-on-dark/70">
          {post.tag}
        </span>
      </div>
    </button>
  )
}

export default BlogCard
