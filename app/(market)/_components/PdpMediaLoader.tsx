import { PdpMediaProvider } from '@/context/PdpMediaContext';
import { getPdpMediaOverrides } from '@/services/pdpMedia.service';

/**
 * Hands Admin → Container Media's overrides to the storefront's Client
 * Components (context/PdpMediaContext.tsx).
 *
 * A cached read ('use cache: remote', busted on save), so it stays part of
 * each page's static shell rather than making every page dynamic. It holds
 * URLs only, a few KB at most.
 */
export async function PdpMediaLoader({ children }: { children: React.ReactNode }) {
  const overrides = await getPdpMediaOverrides();
  return <PdpMediaProvider value={overrides}>{children}</PdpMediaProvider>;
}
