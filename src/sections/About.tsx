import { useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import ArrowLink from '../components/ArrowLink'
import MaskReveal from '../components/MaskReveal'
import TechIcon from '../components/TechIcon'
import aiMeadowImg from '../assets/backgrounds/Artificial Intelligence Butterfly Meadow.png'
import apolloImg from '../assets/backgrounds/Apollo - Gustavo Henrique.jpg'
import {
  education,
  organization,
  techStack,
  type AboutEntry,
  type EntryLine,
} from '../data/about'

gsap.registerPlugin(useGSAP, ScrollTrigger)

const LINE_TONE: Record<NonNullable<EntryLine['tone']>, string> = {
  strong: 'font-semibold text-ink dark:text-on-dark',
  default: 'text-ink dark:text-on-dark',
  muted: 'text-muted dark:text-on-dark/60',
}

/**
 * Education / Organization block: a title, then entries laid out as a fixed
 * left meta column and a stack of detail lines. Stacks vertically below 700px.
 */
function EntryGroup({
  title,
  entries,
}: {
  title: string
  entries: AboutEntry[]
}) {
  return (
    <section className="mt-6xl">
      <h3 className="text-title font-medium text-ink dark:text-on-dark">
        {title}
      </h3>

      <div className="mt-xl flex flex-col gap-xl">
        {entries.map((entry) => (
          <div
            key={entry.meta}
            className="flex flex-col gap-md min-[700px]:flex-row min-[700px]:gap-0"
          >
            <div className="w-about-meta shrink-0">
              {entry.href ? (
                <ArrowLink
                  href={entry.href}
                  className="text-entry font-semibold text-ink dark:text-on-dark"
                >
                  {entry.meta}
                </ArrowLink>
              ) : (
                <p className="text-entry font-semibold text-ink dark:text-on-dark">
                  {entry.meta}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-entry-line">
              {entry.lines.map((line) => (
                <p
                  key={line.text}
                  className={`text-entry ${LINE_TONE[line.tone ?? 'default']}`}
                >
                  {line.text}
                </p>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

function InteractiveIntro() {
  const introRef = useRef<HTMLParagraphElement>(null)

  useGSAP(
    () => {
      const root = introRef.current
      if (!root || prefersReducedMotion()) return

      const badges = root.querySelectorAll<HTMLElement>('[data-about-badge]')
      const images = root.querySelectorAll<HTMLImageElement>('[data-about-badge] img')
      if (badges.length === 0) return

      gsap.fromTo(
        badges,
        { clipPath: 'inset(0% 0% 100% 0%)' },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 0.85,
          stagger: 0.14,
          ease: 'power3.out',
          clearProps: 'clipPath',
          scrollTrigger: {
            trigger: root,
            start: 'top 82%',
            once: true,
          },
        },
      )

      if (images.length > 0) {
        gsap.fromTo(
          images,
          { yPercent: -18 },
          {
            yPercent: 0,
            duration: 0.85,
            stagger: 0.14,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: root,
              start: 'top 82%',
              once: true,
            },
          },
        )
      }
    },
    { scope: introRef },
  )

  return (
    <p
      ref={introRef}
      className="mt-5xl max-w-[830px] text-large leading-[1.38] text-ink dark:text-on-dark"
    >
      <span className="whitespace-nowrap">
        I&apos;m{' '}
        <span
          data-about-badge
          className="mx-[0.22em] inline-block h-[2.25em] w-[2.25em] overflow-hidden rounded-[0.45em] border-2 border-[#E3DACC] bg-[#E3DACC]/40 align-middle shadow-xs transition-transform duration-300 ease-out hover:scale-105 dark:border-[#3A342B] dark:bg-[#3A342B]/40"
        >
          <img
            src="/mine.png"
            alt="Portrait of Hemachandran"
            className="h-full w-full object-cover object-top"
          />
        </span>
      </span>{' '}
      an AI &amp; ML engineering student focused on turning complex technology
      into useful products. My work spans machine learning, Generative AI, RAG,
      AI agents{' '}
      <span
        data-about-badge
        className="mx-[0.18em] inline-block h-[1.42em] w-[4.45em] overflow-hidden rounded-full border border-black/10 align-middle shadow-xs transition-transform duration-300 ease-out hover:scale-105 dark:border-white/15"
      >
        <img
          src={aiMeadowImg}
          alt="Artificial Intelligence meadow illustration"
          className="h-full w-full object-cover object-[50%_50%]"
        />
      </span>{' '}
      and full-stack applications. I&apos;m exploring how AI can move beyond
      models and become part of real-world products. With a strong interest in
      product and web design{' '}
      <span
        data-about-badge
        className="ml-[0.18em] mr-[0.06em] inline-block h-[1.42em] w-[3.75em] overflow-hidden rounded-full border border-black/10 align-middle shadow-xs transition-transform duration-300 ease-out hover:scale-105 dark:border-white/15"
      >
        <img
          src={apolloImg}
          alt="Playful retro robot monitor illustration"
          className="h-full w-full object-cover object-[50%_44%]"
        />
      </span>
      , I care about how technology looks, feels and works. I build, experiment
      and learn at the intersection of AI, software and design.
    </p>
  )
}

/**
 * About Me page (1440x2308 reference).
 * White background, centered Display/Section heading, then a left-aligned
 * content column: intro copy, Education, Organization, and the tech stack grid.
 */
function About() {
  return (
    <section
      id="about"
      className="bg-page pt-about-top pb-about-cta dark:bg-page-dark"
    >
      {/* 906 - 2x20 padding leaves an 866px content box: the reference column
          width, and exactly wide enough for 11 icon boxes per row. */}
      <div className="mx-auto flex w-full max-w-[906px] flex-col px-lg">
        <MaskReveal
          as="h2"
          lines={['About', 'Me.']}
          className="text-center font-display text-section uppercase text-ink dark:text-on-dark"
        />

        <InteractiveIntro />

        <EntryGroup title="Education" entries={education} />
        <EntryGroup title="Organization" entries={organization} />

        <section className="mt-6xl">
          <h3 className="text-title font-medium text-ink dark:text-on-dark">
            Tech Stack
          </h3>

          {/* 866px of column fits exactly 11 of these boxes per row, which is
              how the reference breaks. */}
          <ul className="mt-5xl flex list-none flex-wrap gap-x-icon-x gap-y-icon-y p-0">
            {techStack.map((item) => (
              <TechIcon key={item.label} item={item} />
            ))}
          </ul>
        </section>
      </div>
    </section>
  )
}

export default About
