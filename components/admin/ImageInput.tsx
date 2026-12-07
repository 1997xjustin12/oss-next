'use client'

import { useState } from 'react'
import { ImageField } from './ImageField'

type Props = {
  /** The form field the link is sent as. */
  name: string
  label: string
  help?: string
  /** The saved link. Empty: the page uses `fallback`. */
  defaultValue?: string
  /** What the page shows while this is empty. */
  fallback?: string
}

/**
 * ImageField for a plain Server Action form: the picked link goes out as a
 * hidden input named `name`. Empty means "use the default", so the button that
 * empties it says so.
 */
export function ImageInput({ name, label, help, defaultValue = '', fallback }: Props) {
  const [value, setValue] = useState(defaultValue)
  return (
    <>
      <input type="hidden" name={name} value={value} />
      <ImageField
        value={value}
        onChange={(next) => setValue(typeof next === 'string' ? next : '')}
        label={label}
        help={help}
        fallback={fallback}
        onRemove={() => setValue('')}
        removeLabel="Use the default"
      />
    </>
  )
}
