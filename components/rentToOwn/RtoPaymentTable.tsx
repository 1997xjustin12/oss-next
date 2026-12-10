import { RTO_PAYMENT_TABLE, RTO_PAYMENT_ZIP_CTA } from '@/lib/data/rentToOwnContent'
import { RtoPaymentZipBox } from './RtoPaymentZipBox'

/**
 * The payment table and the "Get Instantly Approved" ZIP box, as they were
 * under the old "How It Works" (which the 2026 steps replace, without them).
 * Kept as their own section until the redesign says where they go; Admin →
 * Rent-To-Own Page can hide it.
 */
export function RtoPaymentTable() {
  const { caption, terms, rows } = RTO_PAYMENT_TABLE

  return (
    <section aria-label="Monthly payments by container price" className="bg-white px-[5%] pb-12 sm:pb-16 dark:bg-neutral-950">
      {/* Monthly payment by container amount and term. Scrolls inside itself on a phone. */}
      <div className="mx-auto max-w-4xl overflow-x-auto rounded-sm border border-neutral-300 dark:border-neutral-700">
        <table className="w-full min-w-[34rem] border-collapse text-right text-sm">
          <caption className="bg-black py-2.5 text-center text-sm font-bold text-white">{caption}</caption>
          <thead>
            <tr className="bg-black text-white">
              <th scope="col" className="px-3 pb-2.5 text-center font-semibold">Amount</th>
              {terms.map((term) => (
                <th key={term} scope="col" className="px-3 pb-2.5 text-center font-semibold">{term}</th>
              ))}
            </tr>
          </thead>
          <tbody className="text-theme-dark dark:text-neutral-200">
            {rows.map((row) => (
              <tr key={row.amount} className="odd:bg-white even:bg-theme-subtle dark:odd:bg-neutral-900 dark:even:bg-neutral-800">
                <th scope="row" className="border border-neutral-300 px-3 py-1.5 font-semibold dark:border-neutral-700">{row.amount}</th>
                {row.monthly.map((value, i) => (
                  <td key={terms[i]} className="border border-neutral-300 px-3 py-1.5 dark:border-neutral-700">{value}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mx-auto mt-10 max-w-2xl">
        <RtoPaymentZipBox label={RTO_PAYMENT_ZIP_CTA} />
      </div>
    </section>
  )
}
