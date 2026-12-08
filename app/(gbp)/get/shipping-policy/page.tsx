import { GbpPolicyPage, gbpPolicyMetadata } from '../../_components/GbpPolicyPage'

export function generateMetadata() {
  return gbpPolicyMetadata('shipping')
}

/** /get/shipping-policy/: the storefront's /shipping-policy content in the /get page's header and footer. Static. */
export default function Page() {
  return <GbpPolicyPage policy="shipping" />
}
