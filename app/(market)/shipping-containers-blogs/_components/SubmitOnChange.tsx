'use client'

import { useEffect, useRef } from 'react'

/** A field at its default adds nothing to the URL: `?topic=renting`, not `?q=&topic=renting&city=&year=&sort=newest`. */
const isDefault = (field: HTMLInputElement | HTMLSelectElement) => field.value === '' || (field.name === 'sort' && field.value === 'newest')

/**
 * Two small conveniences for the surrounding GET form, which works without
 * them: a dropdown change submits it (no need to press Search), and fields left
 * at their default are not sent, so the URL names only what was chosen.
 */
export function SubmitOnChange() {
  const marker = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const form = marker.current?.closest('form')
    if (!form) return
    const fields = () => [...form.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input[name], select[name]')]

    const onChange = (event: Event) => {
      if (event.target instanceof HTMLSelectElement) form.requestSubmit()
    }
    // A disabled field is not submitted.
    const onSubmit = () => fields().forEach((field) => (field.disabled = isDefault(field)))
    // Back to this page from the browser's cache: the fields must work again.
    const onPageShow = () => fields().forEach((field) => (field.disabled = false))

    form.addEventListener('change', onChange)
    form.addEventListener('submit', onSubmit)
    window.addEventListener('pageshow', onPageShow)
    return () => {
      form.removeEventListener('change', onChange)
      form.removeEventListener('submit', onSubmit)
      window.removeEventListener('pageshow', onPageShow)
    }
  }, [])

  return <span ref={marker} hidden />
}
