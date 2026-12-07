'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { AccentText } from '@/components/shared/AccentText';
import { HOME_HEADING_DEFAULTS } from '@/config/homeContent';
import { REVIEWS, type Review } from '@/config/reviews';
import { reviewerInitials } from '@/lib/storeReviews';

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"
            fill={i <= rating ? "#FBBC04" : "#D1D5DB"}
          />
        </svg>
      ))}
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-label="Posted on Google">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

/**
 * Where a review was posted. REVIEWS.io's mark links to the store's page there,
 * as the WordPress slider's cards do; Google's stays a plain icon, because the
 * Google Business Profile URL is not recorded anywhere (see config/reviews.ts).
 * A review left on this site is from a customer with an order, so it says so.
 */
export function SourceMark({ review, linked = true }: { review: Review; /** Off: REVIEWS.io as plain text (a paid landing page). */ linked?: boolean }) {
  if (review.source === 'onsite') {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-green-700 dark:text-green-400">
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3">
          <path d="M5 12l5 5L20 7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Verified buyer
      </span>
    );
  }
  if (review.source !== 'reviews.io') return <GoogleIcon />;
  if (!linked) {
    return (
      <span className="inline-flex min-h-6 items-center text-[11px] font-extrabold tracking-tight text-gray-600 dark:text-gray-300">
        REVIEWS<span className="text-[#C60C29] dark:text-red-400">.io</span>
      </span>
    );
  }
  return (
    <a
      href={review.url}
      target="_blank"
      rel="nofollow noopener noreferrer"
      aria-label="Read our reviews on REVIEWS.io (opens in a new tab)"
      className="inline-flex min-h-6 items-center rounded-sm text-[11px] font-extrabold tracking-tight text-gray-600 hover:text-[#C60C29] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C60C29] dark:text-gray-300 dark:hover:text-red-400"
    >
      REVIEWS<span className="text-[#C60C29] dark:text-red-400">.io</span>
    </a>
  );
}

function ReviewCard({ review }: { review: Review }) {
  const [expanded, setExpanded] = useState(false);
  return (
    // pr-4 sm:pr-6 acts as the gap between cards while keeping widths exact percentages
    <article className="snap-start shrink-0 w-full sm:w-1/2 lg:w-1/3 pr-4 sm:pr-6">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-5 sm:p-6 shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col gap-3 h-full">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {review.avatar ? (
              <Image
                src={review.avatar}
                alt={`${review.name} profile picture`}
                width={40}
                height={40}
                // Google already serves these at 40px (about 1.4 KB); sending them
                // through the optimizer only added transformations and cache writes.
                unoptimized
                // Google refuses these (429) to a request that names another site as
                // its referrer: hotlink protection. Without one it serves them.
                referrerPolicy="no-referrer"
                className="rounded-full"
              />
            ) : (
              // REVIEWS.io gives no photo, so initials, as the WordPress slider does.
              <span
                aria-hidden
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C60C29] text-sm font-bold text-white"
              >
                {reviewerInitials(review.name)}
              </span>
            )}
            <div>
              <div className="font-semibold text-sm dark:text-white">{review.name}</div>
              <div className="text-xs text-gray-500 dark:text-gray-400">{review.date}</div>
            </div>
          </div>
          <SourceMark review={review} />
        </div>
        <Stars rating={review.rating} />
        <p className={`text-sm text-gray-700 dark:text-gray-300 leading-relaxed ${expanded ? '' : 'line-clamp-5'}`}>
          {review.text}
        </p>
        <button
          onClick={() => setExpanded((e) => !e)}
          className="self-start text-xs font-semibold text-[#C60C29] hover:underline dark:text-red-400"
        >
          {expanded ? 'Hide' : 'Read More'}
        </button>
      </div>
    </article>
  );
}

/** Past this many positions the dots become a "3 / 21" counter. */
const MAX_DOTS = 10;

// Client Component — HomePage resolves the heading and the reviews (live
// REVIEWS.io mixed with the Google list) and passes them in. Without them it
// shows the Google list alone.
export function ReviewsSection({
  heading = HOME_HEADING_DEFAULTS['reviews.h2'],
  reviews = REVIEWS,
  className = 'bg-[#F7F7F7] dark:bg-gray-900',
  headingClassName = 'text-[28px] sm:text-[36px]',
  accentClassName = 'text-[#C60C29] dark:text-red-400',
  headingHidden = false,
}: {
  heading?: string;
  /** Keep the heading for screen readers only, where the page shows none (the for-sale and rental pages' slider). */
  headingHidden?: boolean;
  reviews?: Review[];
  /** The section's background. The GBP pages, for one, sit on white. */
  className?: string;
  /** The heading's size; it is always bold and centred. */
  headingClassName?: string;
  /** The `[[…]]` run's colour. */
  accentClassName?: string;
}) {
  const [requested, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visibleCount, setVisibleCount] = useState(3);
  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const maxIndex = Math.max(0, reviews.length - visibleCount);
  // Clamped while rendering, so a wider viewport (fewer positions) never leaves
  // the carousel past its last one — without a second render to correct it.
  const current = Math.min(requested, maxIndex);

  // Update visibleCount on breakpoint change
  useEffect(() => {
    const update = () => {
      const w = window.innerWidth;
      setVisibleCount(w < 640 ? 1 : w < 1024 ? 2 : 3);
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  // Sync scroll position whenever current changes
  useEffect(() => {
    const container = containerRef.current;
    const track = trackRef.current;
    if (!container || !track) return;
    const card = track.children[current] as HTMLElement | undefined;
    if (card) container.scrollTo({ left: card.offsetLeft, behavior: 'smooth' });
  }, [current]);

  // Auto-advance
  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setCurrent((c) => (c >= maxIndex ? 0 : c + 1));
    }, 6000);
    return () => clearInterval(timer);
  }, [paused, maxIndex]);

  const goTo = (index: number) => setCurrent(Math.max(0, Math.min(index, maxIndex)));

  return (
    <section className={`py-10 sm:py-16 ${className}`}>
      <div className="max-w-7xl mx-auto px-5 sm:px-10">
        <h2 className={headingHidden ? 'sr-only' : `${headingClassName} font-bold text-center mb-8 sm:mb-10 dark:text-white`}>
          <AccentText text={heading} accentClassName={accentClassName} />
        </h2>

        <div className="relative">
          <button
            onClick={() => goTo(current - 1)}
            disabled={current === 0}
            aria-label="Previous reviews"
            className="absolute -left-4 sm:-left-6 top-1/2 -translate-y-1/2 z-10 w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center bg-white dark:bg-gray-700 rounded-full shadow-md border border-gray-200 dark:border-gray-600 text-xl text-theme-dark dark:text-white disabled:opacity-30 transition-opacity"
          >
            ‹
          </button>

          {/* overflow-hidden + programmatic scrollTo hides the other cards */}
          <div
            ref={containerRef}
            className="overflow-hidden"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            <div ref={trackRef} className="flex snap-x snap-mandatory">
              {reviews.map((review, i) => (
                <ReviewCard key={review.id ?? `google-${i}`} review={review} />
              ))}
            </div>
          </div>

          <button
            onClick={() => goTo(current + 1)}
            disabled={current >= maxIndex}
            aria-label="Next reviews"
            className="absolute -right-4 sm:-right-6 top-1/2 -translate-y-1/2 z-10 w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center bg-white dark:bg-gray-700 rounded-full shadow-md border border-gray-200 dark:border-gray-600 text-xl text-theme-dark dark:text-white disabled:opacity-30 transition-opacity"
          >
            ›
          </button>
        </div>

        {/* Each dot sits in a 24px button: the touch-target minimum (WCAG
            2.5.8). The visible dot keeps its size. */}
        {maxIndex + 1 > MAX_DOTS ? (
          // Twenty-odd dots read as noise and crowd a phone screen; a counter
          // says the same. The arrows above do the moving. Not a live region:
          // the carousel advances itself every few seconds, and announcing each
          // step would talk over whatever a screen reader user is reading.
          <p className="mt-6 text-center text-sm font-semibold text-gray-600 sm:mt-8 dark:text-gray-300">
            {current + 1} / {maxIndex + 1}
          </p>
        ) : (
          <div className="flex justify-center mt-6 sm:mt-8">
            {Array.from({ length: maxIndex + 1 }, (_, i) => (
              <button
                key={i}
                onClick={() => goTo(i)}
                aria-label={`Go to review set ${i + 1}`}
                className="flex h-6 w-6 items-center justify-center"
              >
                <span
                  aria-hidden
                  className={`h-2 w-2 rounded-full transition-colors ${
                    i === current ? 'bg-[#C60C29]' : 'bg-gray-300 dark:bg-gray-600'
                  }`}
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
