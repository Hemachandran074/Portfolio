import { Fragment, useCallback, useRef } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import type { BlogBlock, BlogPost } from '../data/blogs'
import { useDismissable } from '../hooks/useDismissable'
import { ArrowUpRightIcon, CloseIcon } from './icons'

gsap.registerPlugin(useGSAP)

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

type BlogDetailProps = {
  post: BlogPost
  onClose: () => void
}

/**
 * Renders inline backticked code spans (e.g. `SKILL.md`) cleanly inside prose.
 */
function RichText({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g)
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
          return (
            <code
              key={i}
              className="rounded-[5px] border border-black/[0.06] bg-black/[0.04] px-1.5 py-0.5 font-mono text-[0.87em] text-[#1d1d1f] dark:border-white/[0.08] dark:bg-white/[0.08] dark:text-on-dark"
            >
              {part.slice(1, -1)}
            </code>
          )
        }
        return <Fragment key={i}>{part}</Fragment>
      })}
    </>
  )
}

function renderBlock(block: BlogBlock, index: number) {
  switch (block.type) {
    case 'heading':
      return (
        <h2
          key={index}
          className="mt-10 font-sans text-[26px] leading-[1.2] font-normal tracking-[-0.02em] text-[#161618] dark:text-on-dark sm:mt-12 sm:text-[32px] md:text-[36px]"
        >
          {block.text}
        </h2>
      )

    case 'paragraph':
      return (
        <p
          key={index}
          className="mt-3.5 font-sans text-[15.5px] leading-[1.72] font-normal text-[#55555a] dark:text-on-dark/75 sm:text-[16.5px]"
        >
          <RichText text={block.text} />
        </p>
      )

    case 'ordered-list':
      return (
        <ol key={index} className="mt-5 flex list-none flex-col gap-3.5 pl-0">
          {block.items.map((item, i) => (
            <li
              key={item.lead}
              className="flex items-start gap-3.5 font-sans text-[15.5px] leading-[1.68] text-[#55555a] dark:text-on-dark/75 sm:text-[16.5px]"
            >
              <span className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-full border border-black/[0.08] bg-white font-sans text-[12px] font-medium text-[#1a1a1a] shadow-2xs dark:border-white/[0.12] dark:bg-white/[0.08] dark:text-on-dark">
                {i + 1}
              </span>
              <span>
                <strong className="font-medium text-[#1a1a1a] dark:text-on-dark">
                  {item.lead}
                </strong>{' '}
                <RichText text={item.text} />
              </span>
            </li>
          ))}
        </ol>
      )

    case 'image':
      if (block.variant === 'diagram') {
        return (
          <figure
            key={index}
            className="my-8 overflow-hidden rounded-[20px] border border-black/[0.06] bg-white p-2.5 shadow-[0_6px_28px_rgba(0,0,0,0.04)] dark:border-white/[0.08] dark:bg-[#15151d] sm:my-10 sm:rounded-[24px] sm:p-4"
          >
            <img
              src={block.src}
              alt={block.alt}
              loading="lazy"
              className="h-auto w-full rounded-[14px] object-contain sm:rounded-[16px]"
            />
          </figure>
        )
      }

      return (
        <figure
          key={index}
          className="my-8 overflow-hidden rounded-[20px] border border-black/[0.06] bg-black shadow-[0_8px_30px_rgba(0,0,0,0.07)] dark:border-white/[0.08] sm:my-10 sm:rounded-[24px]"
        >
          <img
            src={block.src}
            alt={block.alt}
            loading="lazy"
            className="h-auto w-full object-cover"
          />
        </figure>
      )

    case 'links':
      return (
        <div key={index} className="mt-5 flex flex-wrap gap-3">
          {block.items.map((item) => (
            <a
              key={item.href}
              href={item.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white px-4 py-2 font-sans text-[14px] font-medium text-[#1a1a1a] shadow-2xs transition-colors duration-200 hover:bg-[#f0f0f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink dark:border-white/[0.12] dark:bg-[#16161e] dark:text-on-dark dark:hover:bg-[#22222d] dark:focus-visible:outline-on-dark"
            >
              {item.label}
              <ArrowUpRightIcon className="size-3.5" />
            </a>
          ))}
        </div>
      )

    case 'callout':
      return (
        <blockquote
          key={index}
          className="my-8 rounded-[18px] border border-black/[0.06] bg-white px-6 py-5 font-sans text-[16px] leading-[1.6] font-medium text-[#161618] shadow-[0_2px_16px_rgba(0,0,0,0.03)] dark:border-white/[0.08] dark:bg-[#15151d] dark:text-on-dark sm:my-10 sm:px-8 sm:py-6 sm:text-[18px]"
        >
          {block.text}
        </blockquote>
      )

    case 'references':
      return (
        <p
          key={index}
          className="mt-10 border-t border-black/[0.08] pt-6 font-sans text-[13px] leading-[1.6] text-[#707075] dark:border-white/[0.08] dark:text-on-dark/55 sm:text-[13.5px]"
        >
          {block.text}
        </p>
      )
  }
}

/**
 * Editorial blog reader view matching the uploaded content-page reference:
 * Clean off-white surface, crisp regular sans headings, aligned single-column
 * layout with header title, byline, wide rounded cover image, and readable prose.
 */
function BlogDetail({ post, onClose }: BlogDetailProps) {
  const backdropRef = useRef<HTMLDivElement>(null)
  const pageRef = useRef<HTMLDivElement>(null)
  const closing = useRef(false)

  const requestClose = useCallback(() => {
    if (closing.current) return
    closing.current = true

    if (prefersReducedMotion()) {
      onClose()
      return
    }

    gsap
      .timeline({ onComplete: onClose })
      .to(
        pageRef.current,
        {
          autoAlpha: 0,
          y: 20,
          duration: 0.24,
          ease: 'power2.in',
        },
        0,
      )
      .to(
        backdropRef.current,
        { autoAlpha: 0, duration: 0.24, ease: 'power1.in' },
        0.04,
      )
  }, [onClose])

  useDismissable(true, requestClose)

  useGSAP(() => {
    if (prefersReducedMotion()) return
    gsap.fromTo(
      backdropRef.current,
      { autoAlpha: 0 },
      { autoAlpha: 1, duration: 0.22, ease: 'power1.out' },
    )
    gsap.fromTo(
      pageRef.current,
      { autoAlpha: 0, y: 24 },
      { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' },
    )
  }, [])

  return (
    <div
      data-lenis-prevent
      className="no-scrollbar fixed inset-0 z-60 overflow-y-auto"
    >
      <div
        ref={backdropRef}
        className="fixed inset-0 bg-[#f6f6f7] dark:bg-[#0b0b10]"
      />

      <article
        ref={pageRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${post.id}-heading`}
        className="relative mx-auto min-h-full w-full max-w-[920px] px-5 pt-8 pb-24 sm:px-8 sm:pt-12 sm:pb-32"
      >
        {/* Top bar: subtle back navigation and close button */}
        <div className="mb-8 flex items-center justify-between sm:mb-12">
          <button
            type="button"
            onClick={requestClose}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-black/[0.08] bg-white px-4 py-2 font-sans text-[13px] font-medium text-[#222224] shadow-2xs transition-colors duration-200 hover:bg-[#ededef] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink dark:border-white/[0.1] dark:bg-[#16161e] dark:text-on-dark dark:hover:bg-[#22222c] dark:focus-visible:outline-on-dark"
          >
            <span aria-hidden="true">&larr;</span>
            Back to Insights
          </button>

          <button
            type="button"
            onClick={requestClose}
            aria-label="Close article"
            className="flex size-10 cursor-pointer items-center justify-center rounded-full border border-black/[0.08] bg-white text-[#1a1a1a] shadow-2xs transition-colors duration-200 hover:bg-[#ededef] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink dark:border-white/[0.1] dark:bg-[#16161e] dark:text-on-dark dark:hover:bg-[#22222c] dark:focus-visible:outline-on-dark"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Article Header */}
        <header>
          <h1
            id={`${post.id}-heading`}
            className="font-sans text-[32px] leading-[1.14] font-normal tracking-[-0.025em] text-[#141416] dark:text-on-dark sm:text-[42px] md:text-[48px]"
          >
            {post.title}
          </h1>

          <p className="mt-3 font-sans text-[13.5px] font-normal text-[#6f6f76] dark:text-on-dark/55 sm:text-[14.5px]">
            By {post.author}, {post.authorRole} &middot; {post.readTime}
          </p>
        </header>

        {/* Wide Header Image */}
        <div className="mt-8 w-full overflow-hidden rounded-[22px] bg-[#111827] shadow-[0_8px_32px_rgba(0,0,0,0.06)] sm:mt-10 sm:rounded-[28px]">
          <img
            src={post.coverImage}
            alt={post.coverAlt}
            className="aspect-[1242/505] w-full object-cover"
          />
        </div>

        {/* Article Content Body */}
        <div className="mt-8 sm:mt-10">
          {post.blocks.map((block, i) => renderBlock(block, i))}
        </div>
      </article>
    </div>
  )
}

export default BlogDetail
