import { GbpPolicyPage, gbpPolicyMetadata } from '../../_components/GbpPolicyPage'

export function generateMetadata() {
  return gbpPolicyMetadata('terms')
}

/** /get/terms-and-conditions/: the storefront's /terms-and-conditions content in the /get page's header and footer. Static. */
export default function Page() {
  return <GbpPolicyPage policy="terms" />
}
