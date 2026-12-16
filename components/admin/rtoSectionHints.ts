import type { FieldHints } from '@/components/admin/ValueEditor'

/**
 * The admin fields of the sections the rent-to-own, rental and for-sale pages
 * share (the hero and the check-mark strip: same component, same settings; the
 * rental and for-sale pages' top bar). Used by Admin → Rent-To-Own Page,
 * Admin → Rental Page and Admin → For-Sale Page.
 */

/** The yellow announcement bar above the menu (the rental and for-sale pages). */
export const TOP_BAR_HINTS: FieldHints = {
  text: { label: 'Text', help: 'Up to 120 characters, centred (on a phone, left-aligned and allowed to wrap). “My Account” sits at its right.' },
  background: { label: 'Bar colour', kind: 'color' },
  textColor: { label: 'Text colour', kind: 'color', help: 'Also “My Account”. Keep it readable on the bar colour (4.5:1).' },
}

const ALIGN_OPTIONS = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Centre' },
  { value: 'right', label: 'Right' },
]

export const HERO_HINTS: FieldHints = {
  images: {
    label: 'Background photos',
    itemLabel: 'Photo',
    newItem: { src: '', alt: '', width: 1600, height: 1067 },
    help: 'Up to three, side by side (a phone shows the first only). None: the fallback colour. Upload in Admin → Media, then pick.',
  },
  'images.*.alt': { label: 'Description', help: 'Decorative here, so it is not read out; it helps you tell photos apart.' },
  'images.*.width': { kind: 'hidden' },
  'images.*.height': { kind: 'hidden' },
  fallbackColor: { label: 'Fallback colour', kind: 'color', help: 'Shows while the photos load, and alone when there are none.' },
  overlay: { label: 'Dark layer over the photos (0–90 %)', help: 'Keeps white text readable. 0: none.' },
  ribbon: { label: 'Corner ribbon' },
  'ribbon.show': { label: 'Show the ribbon' },
  'ribbon.text': { label: 'Text', help: 'Up to 60 characters.' },
  'ribbon.background': { label: 'Ribbon colour', kind: 'color' },
  'ribbon.color': { label: 'Text colour', kind: 'color' },
  heading: { label: 'Heading (the page’s h1)', help: 'Mark highlighted words with [[ ]] (they take the highlight colour).' },
  subheading: { label: 'Subheading', multiline: true, help: 'Mark highlighted words with [[ ]].' },
  headingColor: { label: 'Heading colour', kind: 'color' },
  textColor: { label: 'Subheading colour', kind: 'color' },
  highlightColor: { label: 'Highlight colour', kind: 'color', help: 'The [[marked]] words in the heading and the subheading.' },
  align: { label: 'Text alignment', kind: 'select', options: ALIGN_OPTIONS },
}

export const CHECKS_HINTS: FieldHints = {
  items: { label: 'Points', itemLabel: 'Point', newItem: '', help: 'One to six short lines (up to 80 characters each), spread across the strip.' },
  background: { label: 'Background', kind: 'color', help: 'The check marks’ tick takes this colour too.' },
  textColor: { label: 'Text colour', kind: 'color' },
  iconColor: { label: 'Check-mark colour', kind: 'color' },
}

export const CONFIGURATOR_HINTS: FieldHints = {
  optionStyle: {
    label: 'Option buttons',
    kind: 'select',
    options: [
      { value: 'figma', label: 'Figma design (square boxes, the chosen one navy)' },
      { value: 'pdp', label: 'Product page (grey keys, the chosen one dark)' },
    ],
    help: 'How the size, condition, grade and term choices look. The options, prices and cart are the site’s own and are not edited here.',
  },
}

export const STEPS_HINTS: FieldHints = {
  eyebrow: { label: 'Small line above the heading', help: 'Shown in capitals. Empty: none.' },
  heading: { label: 'Heading', help: 'Mark accent words with [[ ]] (they take the accent colour).' },
  steps: { label: 'Steps', itemLabel: 'Step', newItem: { title: '', body: '' }, help: 'Two to six, numbered in order.' },
  'steps.*.body': { label: 'Text', multiline: true },
  accentColor: { label: 'Accent colour', kind: 'color', help: 'The small line, the step titles, the line joining the circles, and the first circle when it is highlighted.' },
  circleColor: { label: 'Circle colour', kind: 'color', help: 'The circles (all but the first when it is highlighted).' },
  highlightFirst: { label: 'First circle in the accent colour' },
  headingColor: { label: 'Heading colour', kind: 'color' },
  textColor: { label: 'Step text colour', kind: 'color' },
}
