import type { CSSProperties } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { CircleCheck, CircleDollarSign, Clock, KeyRound, Lock, MapPin, ShieldCheck, Truck, type LucideIcon } from 'lucide-react'
import { AccentText } from '@/components/shared/AccentText'
import type { RentalPointIcon, RentalSelfStorageProps } from '@/types/rentalPage'

type Props = { section: RentalSelfStorageProps }

const ICONS: Record<RentalPointIcon, LucideIcon> = {
  pin: MapPin,
  shield: ShieldCheck,
  dollar: CircleDollarSign,
  key: KeyRound,
  truck: Truck,
  clock: Clock,
  lock: Lock,
  check: CircleCheck,
}

/**
 * "Why Choose Storage Container Rental Over Traditional Self-Storage?" (2026
 * redesign, docs/reference/shipping-container-rental-page.md §4.9): a photo
 * beside the heading and the points, each with an icon in a tinted square,
 * split by thin lines, and a "Read more" link under them. Everything from
 * Admin → Rental Page.
 */
export function RentalSelfStorage({ section }: Props) {
  const { image } = section
  const vars = {
    '--ss-accent': section.accentColor,
    '--ss-icon-bg': section.iconBackground,
    '--ss-heading': section.headingColor,
    '--ss-text': section.textColor,
  } as CSSProperties

  return (
    <section aria-labelledby="rental-self-storage" style={vars} className="bg-white px-[5%] py-12 sm:py-16 dark:bg-neutral-950">
      <div className={image ? 'grid items-start gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)] lg:gap-12' : 'mx-auto max-w-4xl'}>
        {image && (
          <div className="relative aspect-square w-full overflow-hidden bg-neutral-100 shadow-[0_2px_10px_rgba(0,0,0,0.12)] lg:aspect-auto lg:h-full lg:min-h-[420px] dark:bg-neutral-900">
            <Image src={image.src} alt={image.alt} fill sizes="(max-width: 1024px) 90vw, 45vw" className="object-cover" />
          </div>
        )}

        <div>
          <h2 id="rental-self-storage" className="text-2xl font-bold leading-tight text-(--ss-heading) sm:text-[28px] dark:text-white">
            <AccentText text={section.heading} accentClassName="text-(--ss-accent) dark:text-red-400" />
          </h2>

          <ul className="mt-6 divide-y divide-neutral-200 dark:divide-neutral-800">
            {section.points.map((point, i) => {
              const Icon = ICONS[point.icon]
              return (
                <li key={i} className="flex gap-4 py-4 first:pt-0">
                  <span
                    aria-hidden
                    className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-sm bg-(--ss-icon-bg) text-(--ss-accent) dark:bg-white/10 dark:text-red-400"
                  >
                    <Icon className="size-4" strokeWidth={2} />
                  </span>
                  <p className="text-[15px] leading-relaxed text-(--ss-text) dark:text-neutral-300">
                    {point.title && (
                      <strong className="font-semibold text-(--ss-heading) dark:text-white">
                        {point.title}
                        {point.body && ' — '}
                      </strong>
                    )}
                    {point.body}
                  </p>
                </li>
              )
            })}
          </ul>

          {section.readMore.label && (
            <p className="mt-4 text-right">
              <Link
                href={section.readMore.href}
                className="text-base font-bold text-(--ss-accent) underline underline-offset-2 hover:opacity-80 sm:text-lg dark:text-red-400"
              >
                {section.readMore.label} <span aria-hidden>→</span>
              </Link>
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
