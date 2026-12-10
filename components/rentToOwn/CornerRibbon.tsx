type Props = {
  text: string
  /** Hex colours (the hero's are set in Admin → Rent-To-Own Page). Default: the WordPress yellow band, dark text. */
  background?: string
  color?: string
}

/**
 * The yellow diagonal band across a section's top-left corner ("For as low as
 * $49.95/mo", "limited time offer").
 *
 * Real text, not an image, so a screen reader reads it where it sits. The
 * section around it must be `relative overflow-hidden`, which clips the band's
 * ends to the corner.
 */
export function CornerRibbon({ text, background, color }: Props) {
  return (
    <p
      style={{ backgroundColor: background, color }}
      className={`pointer-events-none absolute -left-20 top-8 z-10 w-72 rotate-[-25deg] py-1.5 pl-6 text-center
                 text-sm font-extrabold shadow-md sm:-left-19 sm:top-9 sm:w-80 sm:text-base ${background ? '' : 'bg-[#FBEE45]'} ${color ? '' : 'text-theme-dark'}`}
    >
      {text}
    </p>
  )
}
