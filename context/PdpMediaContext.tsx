'use client';

import { createContext, useContext } from 'react';
import type { PdpMediaOverrides } from '@/types/pdpMedia';

/**
 * Admin → Container Media's overrides (URLs per spec stem) for the Client
 * Components that render container media: the product gallery and resources
 * row, the listing tiles, the homepage banner.
 *
 * Filled once in the (market) layout from a cached server read
 * (services/pdpMedia.service.ts). Outside a provider it is empty, which is
 * the same as no overrides: every stem shows its site files.
 */
export const PdpMediaContext = createContext<PdpMediaOverrides>({});

export function PdpMediaProvider({ value, children }: { value: PdpMediaOverrides; children: React.ReactNode }) {
  return <PdpMediaContext.Provider value={value}>{children}</PdpMediaContext.Provider>;
}

export function usePdpMedia(): PdpMediaOverrides {
  return useContext(PdpMediaContext);
}
