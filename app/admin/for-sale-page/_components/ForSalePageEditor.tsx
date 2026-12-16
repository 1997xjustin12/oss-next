'use client'

import { useMemo } from 'react'
import { discardForSalePageAction, publishForSalePageAction, saveForSalePageDraftAction } from '@/actions/forSalePage'
import { CHECKS_HINTS, CONFIGURATOR_HINTS, HERO_HINTS, STEPS_HINTS, TOP_BAR_HINTS } from '@/components/admin/rtoSectionHints'
import { SectionPageEditor, type EditableSection, type SectionPageConfig } from '@/components/admin/SectionPageEditor'
import { FOR_SALE_SECTION_DEFAULTS, FOR_SALE_SECTION_LABELS, FOR_SALE_TOP_BAR_DEFAULT } from '@/lib/data/forSalePageTemplate'
import type { FieldHints } from '@/components/admin/ValueEditor'
import type { ForSalePageTemplate, ForSaleSectionType } from '@/types/forSalePage'

/** §4.5 The "Onsite Specials" banner and the band under it. */
const SPECIALS_HINTS: FieldHints = {
  image: {
    label: 'Background photo',
    nullable: true,
    newItem: { src: '', alt: '', width: 1600, height: 800 },
    help: 'Fills the banner behind the words (cropped to fit). Put the containers on the side away from the words. On a phone it shows above them. Upload in Admin → Media, then pick. None: the fallback colour.',
  },
  'image.alt': { label: 'Description', help: 'Empty if the photo is only decoration (it is skipped by screen readers).' },
  'image.width': { kind: 'hidden' },
  'image.height': { kind: 'hidden' },
  fallbackColor: { label: 'Fallback colour', kind: 'color', help: 'Shows while the photo loads, and alone when there is none.' },
  textSide: { label: 'Words on the', kind: 'select', options: [{ value: 'right', label: 'Right (as in the design)' }, { value: 'left', label: 'Left' }] },
  glowColor: { label: 'Glow colour', kind: 'color', help: 'The soft round light behind the words, so they read over the photo.' },
  glowStrength: { label: 'Glow strength (0–100 %)', help: '0: no glow. 90: as in the design.' },
  badge: { label: 'Label box' },
  'badge.show': { label: 'Show the label box' },
  'badge.text': { label: 'Text', help: 'Up to 40 characters, shown in capitals.' },
  'badge.background': { label: 'Box colour', kind: 'color' },
  'badge.color': { label: 'Text colour', kind: 'color' },
  'badge.starColor': { label: 'Star colour', kind: 'color' },
  heading: { label: 'Heading', help: 'Shown in capitals. Mark accent words with [[ ]] (italic, in the accent colour).' },
  headingColor: { label: 'Heading colour', kind: 'color' },
  accentColor: { label: 'Accent colour', kind: 'color' },
  text: { label: 'Text under the heading', help: 'Empty: none.' },
  textColor: { label: 'Text colour', kind: 'color' },
  cta: { label: 'Button' },
  'cta.label': { label: 'Button text', help: 'Empty: no button.' },
  'cta.href': { label: 'Button link', help: 'tel:+18889779085 (calls), #for-sale-configurator (the configurator), or a page on this site (/…).' },
  buttonColor: { label: 'Button colour', kind: 'color' },
  buttonTextColor: { label: 'Button text colour', kind: 'color' },
  band: { label: 'Band under the photo' },
  'band.show': { label: 'Show the band' },
  'band.heading': { label: 'Bold line' },
  'band.note': { label: 'Small print', help: 'Empty: none.' },
  'band.background': { label: 'Band colour', kind: 'color' },
  'band.textColor': { label: 'Text colour', kind: 'color' },
}

/** §4.6 The rental page's steps, and the button under them. */
const HOW_TO_BUY_HINTS: FieldHints = {
  ...STEPS_HINTS,
  cta: { label: 'Button under the steps' },
  'cta.label': { label: 'Button text', help: 'Up to 80 characters; an arrow follows it. Empty: no button.' },
  'cta.href': { label: 'Button link', help: 'A page on this site (/…), #for-sale-configurator (the configurator), or tel:+18889779085.' },
  buttonColor: { label: 'Button colour', kind: 'color' },
  buttonTextColor: { label: 'Button text colour', kind: 'color' },
}

/** §4.7 The heading above the form panel, and the words beside the form. */
const QUOTE_HINTS: FieldHints = {
  title: { label: 'Heading above the panel', help: 'Mark accent words with [[ ]].' },
  titleColor: { label: 'Heading colour', kind: 'color' },
  accentColor: { label: 'Accent colour', kind: 'color' },
  heading: { label: 'Heading beside the form', help: 'The form itself is a placeholder until its Zoho form is set: its fields are not edited here.' },
  body: { label: 'Text', multiline: true },
  points: { label: 'Points', itemLabel: 'Point', newItem: '', help: 'Up to six bullet points.' },
  background: { label: 'Panel colour', kind: 'color' },
  textColor: { label: 'Panel text colour', kind: 'color' },
}

const SIZE_COLUMN_HINTS = (key: string, name: string): FieldHints => ({
  [key]: { label: `${name} column` },
  [`${key}.label`]: { label: 'Column heading' },
  [`${key}.exterior`]: { label: 'Exterior size' },
  [`${key}.interior`]: { label: 'Interior space' },
  [`${key}.uses`]: { label: 'Best used for', itemLabel: 'Line', newItem: '', help: 'Up to eight. Mark the bold start of a line with [[ ]].' },
})

const LABEL_HINTS = (key: string, name: string, note = 'Small line under it. Empty: none.'): FieldHints => ({
  [`labels.${key}`]: { label: name },
  [`labels.${key}.label`]: { label: 'Heading' },
  [`labels.${key}.note`]: { label: 'Note', help: note },
})

/** §4.8 The size table. The prices are live and not edited here. */
const SIZES_HINTS: FieldHints = {
  heading: { label: 'Heading', help: 'Mark the accent words with [[ ]].' },
  headingColor: { label: 'Heading colour', kind: 'color' },
  accentColor: { label: 'Accent colour', kind: 'color', help: 'The heading’s marked words and the link under the table.' },
  labels: { label: 'Row headings' },
  'labels.feature': { label: 'Top-left cell' },
  ...LABEL_HINTS(
    'price',
    'Prices row',
    '{location} becomes the depot the prices are from. The prices are live: each size’s lowest purchase price at the visitor’s depot (from their ZIP), else the default depot. Not edited here.',
  ),
  ...LABEL_HINTS('exterior', 'Exterior size row'),
  ...LABEL_HINTS('interior', 'Interior space row'),
  ...LABEL_HINTS('uses', 'Best-used-for row'),
  ...SIZE_COLUMN_HINTS('standard20', '20 ft Standard'),
  ...SIZE_COLUMN_HINTS('standard40', '40 ft Standard'),
  ...SIZE_COLUMN_HINTS('highCube40', '40 ft High Cube'),
  footnote: { label: 'Small print', help: '{location} becomes the depot the prices are from. Empty: none.' },
  readMore: { label: 'Link under the table' },
  'readMore.label': { label: 'Text', help: 'An arrow follows it. Empty: no link.' },
  'readMore.href': { label: 'Link', help: 'A page on this site (/…).' },
  shadeColor: { label: 'Shading', kind: 'color', help: 'The header row and the row headings’ background.' },
}

/** §4.9, §4.10 The card sections (conditions, types). */
const CARDS_HINTS: FieldHints = {
  heading: { label: 'Heading', help: 'Mark the accent words with [[ ]].' },
  headingColor: { label: 'Heading colour', kind: 'color' },
  accentColor: { label: 'Accent colour', kind: 'color', help: 'The heading’s marked words and the link under the cards.' },
  background: { label: 'Band colour', kind: 'color', help: 'Behind the cards.' },
  cardColor: { label: 'Card colour', kind: 'color' },
  cards: {
    label: 'Cards',
    itemLabel: 'Card',
    newItem: { image: null, title: '', body: '', href: '' },
    help: 'One to four, side by side (stacked on a phone). A card without a title is dropped.',
  },
  'cards.*.image': {
    label: 'Photo',
    nullable: true,
    newItem: { src: '', alt: '', width: 1200, height: 800 },
    help: 'Cropped to 3:2 at the top of the card. Upload in Admin → Media, then pick. None: a grey box.',
  },
  'cards.*.image.alt': { label: 'Description', help: 'What the photo shows (read out by screen readers).' },
  'cards.*.image.width': { kind: 'hidden' },
  'cards.*.image.height': { kind: 'hidden' },
  'cards.*.title': { label: 'Title' },
  'cards.*.body': { label: 'Text', multiline: true },
  'cards.*.href': { label: 'Link', help: 'Where the card goes when clicked: a page on this site (/…). Empty: the card is not a link.' },
  readMore: { label: 'Link under the cards' },
  'readMore.label': { label: 'Text', help: 'An arrow follows it. Empty: no link.' },
  'readMore.href': { label: 'Link', help: 'A page on this site (/…).' },
}

/** §4.11 The accessory row; the product list's options are every accessory, from the server. */
const accessoriesHints = (options: readonly { value: string; label: string }[]): FieldHints => ({
  heading: { label: 'Heading', help: 'Mark the accent words with [[ ]].' },
  headingColor: { label: 'Heading colour', kind: 'color' },
  accentColor: { label: 'Accent colour', kind: 'color' },
  background: { label: 'Background', kind: 'color' },
  products: {
    label: 'Products',
    itemLabel: 'Product',
    newItem: '',
    help: 'Up to four, in order, from the catalogue’s accessories. Their photos, titles and prices are the catalogue’s (a price change shows without publishing). None picked: the first four the Added to Cart dialog offers.',
  },
  'products.*': { label: 'Accessory', kind: 'select', options: [{ value: '', label: '— Pick an accessory —' }, ...options] },
  productButtonLabel: { label: 'Card button text', help: 'Each card links to its product page. Empty: no button drawn.' },
  cta: { label: 'Button under the cards' },
  'cta.label': { label: 'Text', help: 'An arrow follows it. Empty: no button.' },
  'cta.href': { label: 'Link', help: 'A page on this site (/…).' },
  buttonColor: { label: 'Button colour', kind: 'color', help: 'The buttons, and a card’s border when pointed at.' },
  buttonTextColor: { label: 'Button text colour', kind: 'color' },
})

const REVIEWS_HINTS: FieldHints = {
  heading: { label: 'Heading', help: 'Red words: mark them with [[ ]]. The reviews, the rating line and the Google badge are the site’s own (the rental page’s carousel) and are not edited here.' },
}

const STATES_HINTS: FieldHints = {
  eyebrow: { label: 'Small red word above the heading', help: 'Empty: none.' },
  heading: { label: 'Heading' },
  text: { label: 'Text under the heading', multiline: true, help: '{depots} shows the depot count (today 50+), kept up to date from the location list. Empty: none. The state buttons and where they lead are the site’s own (the homepage’s) and are not edited here.' },
}

const TRUSTED_BY_HINTS: FieldHints = {
  heading: { label: 'Heading', help: 'Red words: mark them with [[ ]]. The logos are the site’s own (the homepage’s) and are not edited here.' },
  intro: { label: 'Line under the heading', multiline: true, help: 'Empty: no line.' },
}

const VIDEO_HINTS: FieldHints = {
  heading: { label: 'Heading', help: 'Red words: mark them with [[ ]].' },
  youtubeId: { label: 'Video', help: 'The YouTube id, or paste the YouTube link. The buying FAQ video is _eezA15UXHM. To show no video, hide the section.' },
  title: { label: 'Video title', help: 'Read out by screen readers and shown on the player.' },
}

const FAQ_HINTS: FieldHints = {
  items: { label: 'Questions', itemLabel: 'Question', newItem: { question: '', answer: '' }, help: 'In order. A question without an answer is not shown. Google reads these too (the page’s FAQ data follows this list).' },
  'items.*.question': { label: 'Question' },
  'items.*.answer': { label: 'Answer', multiline: true, help: 'A blank line starts a new paragraph.' },
}

/** Every section's settings. */
const EDITABLE: Partial<Record<ForSaleSectionType, EditableSection>> = {
  hero: { hints: HERO_HINTS, seed: FOR_SALE_SECTION_DEFAULTS.hero },
  checks: { hints: CHECKS_HINTS, seed: FOR_SALE_SECTION_DEFAULTS.checks },
  configurator: {
    // No term here: a purchase is one price per container.
    hints: { optionStyle: { ...CONFIGURATOR_HINTS.optionStyle, help: 'How the size, condition and grade choices look. The options, prices and cart are the site’s own and are not edited here.' } },
    seed: FOR_SALE_SECTION_DEFAULTS.configurator,
  },
  specials: { hints: SPECIALS_HINTS, seed: FOR_SALE_SECTION_DEFAULTS.specials },
  howToBuy: { hints: HOW_TO_BUY_HINTS, seed: FOR_SALE_SECTION_DEFAULTS.howToBuy },
  quote: { hints: QUOTE_HINTS, seed: FOR_SALE_SECTION_DEFAULTS.quote },
  sizes: { hints: SIZES_HINTS, seed: FOR_SALE_SECTION_DEFAULTS.sizes },
  conditions: { hints: CARDS_HINTS, seed: FOR_SALE_SECTION_DEFAULTS.conditions },
  types: { hints: CARDS_HINTS, seed: FOR_SALE_SECTION_DEFAULTS.types },
  reviews: { hints: REVIEWS_HINTS, seed: FOR_SALE_SECTION_DEFAULTS.reviews },
  states: { hints: STATES_HINTS, seed: FOR_SALE_SECTION_DEFAULTS.states },
  trustedBy: { hints: TRUSTED_BY_HINTS, seed: FOR_SALE_SECTION_DEFAULTS.trustedBy },
  video: { hints: VIDEO_HINTS, seed: FOR_SALE_SECTION_DEFAULTS.video },
  faq: { hints: FAQ_HINTS, seed: FOR_SALE_SECTION_DEFAULTS.faq },
}

const CONFIG: SectionPageConfig = {
  labels: FOR_SALE_SECTION_LABELS,
  editable: EDITABLE,
  topBar: {
    default: FOR_SALE_TOP_BAR_DEFAULT,
    hints: TOP_BAR_HINTS,
    help: 'The yellow bar above the menu, on this page only. After publishing, other pages pick up a changed bar in the background, so the live page may need a second reload.',
  },
}

type Props = {
  initialValue: ForSalePageTemplate
  /** What visitors see now: the list marks what the draft changes. */
  published: ForSalePageTemplate
  hasDraft: boolean
  status: { draft?: string; published?: string }
  previewHref: string
  /** Every accessory, for the accessory row's product picker. */
  accessoryOptions: { value: string; label: string }[]
}

/** Admin → For-Sale Page: the top bar, section order and visibility, and the redesigned sections' content and colours (SectionPageEditor, shared with Admin → Rental Page). */
export function ForSalePageEditor({ initialValue, published, accessoryOptions, ...props }: Props) {
  const config = useMemo<SectionPageConfig>(
    () => ({
      ...CONFIG,
      editable: { ...EDITABLE, accessories: { hints: accessoriesHints(accessoryOptions), seed: FOR_SALE_SECTION_DEFAULTS.accessories } },
    }),
    [accessoryOptions],
  )
  return (
    <SectionPageEditor
      {...props}
      config={config}
      initialValue={initialValue}
      published={published}
      scope="the for-sale page"
      save={(value) => saveForSalePageDraftAction(value as unknown as Record<string, unknown>)}
      publish={publishForSalePageAction}
      discard={discardForSalePageAction}
    />
  )
}
