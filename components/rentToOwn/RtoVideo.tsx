import { YouTubeEmbed } from '@/components/product/YouTubeEmbed'
import { AccentText } from '@/components/shared/AccentText'
import type { RtoVideoProps } from '@/types/rtoPage'

type Props = {
  video: RtoVideoProps
  /** The heading's id (the section is named by it). Another page passes its own. */
  headingId?: string
}

/**
 * A heading and one YouTube video (2026 redesign,
 * docs/reference/rent-to-own-financing-page.md §4.13), by default "5 FAQs
 * Rent-To-Own". The player loads only when played (YouTubeEmbed). Heading,
 * video and its title from Admin → Rent-To-Own Page.
 */
export function RtoVideo({ video, headingId = 'rto-video' }: Props) {
  return (
    <section aria-labelledby={headingId} className="bg-white px-[5%] pb-4 pt-12 sm:pb-6 sm:pt-16 dark:bg-neutral-950">
      <h2 id={headingId} className="text-center text-2xl font-bold leading-tight text-theme-dark sm:text-[28px] dark:text-white">
        <AccentText text={video.heading} accentClassName="text-theme-primary dark:text-red-400" />
      </h2>
      {/* flex: no inline gap under the poster button. */}
      <div className="mx-auto mt-8 flex max-w-200 rounded-[10px] shadow-[0_4px_20px_rgba(0,0,0,0.12)]">
        <YouTubeEmbed video={{ id: video.youtubeId, title: video.title }} sizes="(max-width: 880px) 90vw, 800px" />
      </div>
    </section>
  )
}
