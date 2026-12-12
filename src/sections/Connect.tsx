import { useCallback, useState } from 'react'
import ArrowLink from '../components/ArrowLink'
import ConnectCTA from '../components/ConnectCTA'
import MaskReveal from '../components/MaskReveal'
import ResumeCard from '../components/ResumeCard'
import { RESUME, socialLinks } from '../data/about'

/**
 * Closing "Let's Connect." section, positioned after Blog & About.
 */
function Connect() {
  const [resumeOpen, setResumeOpen] = useState(false)
  const closeResume = useCallback(() => setResumeOpen(false), [])

  return (
    <section
      id="connect"
      className="bg-page pt-about-cta pb-section dark:bg-page-dark"
    >
      <div className="mx-auto flex w-full max-w-[906px] flex-col px-lg text-center">
        <MaskReveal
          as="p"
          lines={['Want to reach out me or', 'just want to say friendly hello?']}
          stagger={{ amount: 0.4 }}
          className="text-callout font-medium text-ink dark:text-on-dark"
        />

        <ConnectCTA className="mt-8xl" />

        <nav
          aria-label="Elsewhere"
          className="mt-6xl flex flex-wrap items-center justify-center gap-x-links gap-y-lg"
        >
          {socialLinks.map((link) => (
            <ArrowLink
              key={link.label}
              href={link.href}
              arrowClassName="size-[13px]"
              className="text-name text-ink dark:text-on-dark underline"
            >
              {link.label}
            </ArrowLink>
          ))}

          <ArrowLink
            onClick={() => setResumeOpen(true)}
            arrowClassName="size-[13px]"
            className="text-name text-ink dark:text-on-dark underline"
          >
            {RESUME.label}
          </ArrowLink>
        </nav>
      </div>

      {resumeOpen && <ResumeCard onClose={closeResume} />}
    </section>
  )
}

export default Connect
