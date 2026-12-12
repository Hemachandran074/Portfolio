import { useCallback, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { blogs, type BlogPost } from '../data/blogs'
import BlogCard from '../components/BlogCard'
import BlogDetail from '../components/BlogDetail'

gsap.registerPlugin(useGSAP, ScrollTrigger)

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Blog Showcase section ("Our Blog" / "Our Insights") placed before "Let's Connect.".
 * Reproduces the uploaded editorial showcase aesthetic:
 * - Soft off-white canvas with subtle architectural vertical grid lines.
 * - Centered rounded pill ("Our Blog"), clean regular display heading, and
 *   two-line subtitle.
 * - Responsive card grid with detached white frames and tag pills.
 */
function Blog() {
  const [active, setActive] = useState<BlogPost | null>(null)
  const sectionRef = useRef<HTMLElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)

  const closeDetail = useCallback(() => setActive(null), [])

  useGSAP(
    () => {
      const root = gridRef.current
      if (!root || prefersReducedMotion()) return

      const cards = root.querySelectorAll('[data-blog-card]')
      if (!cards.length) return

      gsap.fromTo(
        cards,
        { autoAlpha: 0, y: 28 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.7,
          ease: 'power3.out',
          stagger: 0.12,
          scrollTrigger: {
            trigger: root,
            start: 'top 85%',
            once: true,
          },
        },
      )
    },
    { scope: sectionRef },
  )

  return (
    <section
      ref={sectionRef}
      id="blog"
      className="relative overflow-hidden border-y border-black/[0.04] bg-[#f7f7f8] py-24 dark:border-white/[0.05] dark:bg-page-dark sm:py-28 md:py-32"
    >
      {/* Subtle vertical architectural grid lines behind showcase */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 mx-auto grid max-w-[1260px] grid-cols-3 px-4 sm:grid-cols-6"
      >
        <div className="border-x border-black/[0.03] dark:border-white/[0.035]" />
        <div className="border-r border-black/[0.03] dark:border-white/[0.035]" />
        <div className="border-r border-black/[0.03] dark:border-white/[0.035]" />
        <div className="hidden border-r border-black/[0.03] dark:border-white/[0.035] sm:block" />
        <div className="hidden border-r border-black/[0.03] dark:border-white/[0.035] sm:block" />
        <div className="hidden border-r border-black/[0.03] dark:border-white/[0.035] sm:block" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[1160px] px-lg">
        {/* Centered Header Stack */}
        <div className="flex flex-col items-center text-center">
          <h2 className="mt-5 font-sans text-[36px] leading-[1.12] font-medium tracking-[-0.025em] text-[#141416] dark:text-on-dark sm:text-[46px] md:text-[52px]">
            My Blogs
          </h2>

          <p className="mt-3.5 max-w-[490px] font-sans text-[15px] leading-[1.6] font-normal text-[#6e6e73] dark:text-on-dark/60 sm:text-[16px]">
            Thoughts on AI agents, modular design, and building intelligent
            systems with clarity and purpose.
          </p>
        </div>

        {/* Showcase Cards */}
        <div
          ref={gridRef}
          className="mt-12 flex flex-wrap justify-center gap-6 sm:mt-14"
        >
          {blogs.map((post) => (
            <div
              key={post.id}
              data-blog-card
              className="w-full max-w-[380px] will-change-transform sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)]"
            >
              <BlogCard post={post} onOpen={setActive} />
            </div>
          ))}
        </div>
      </div>

      {active && <BlogDetail post={active} onClose={closeDetail} />}
    </section>
  )
}

export default Blog
