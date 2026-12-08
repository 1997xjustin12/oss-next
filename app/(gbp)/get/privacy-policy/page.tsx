import { GbpPolicyPage, gbpPolicyMetadata } from '../../_components/GbpPolicyPage'

export function generateMetadata() {
  return gbpPolicyMetadata('privacy')
}

/** /get/privacy-policy/: the storefront's /privacy-policy content in the /get page's header and footer. Static. */
export default function Page() {
  return <GbpPolicyPage policy="privacy" />
}
