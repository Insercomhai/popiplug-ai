'use client';

import { createContext, useContext } from 'react';

export const GlobalChromeContext = createContext({ suppressLocalHeader: false });

export function useGlobalChrome() {
  return useContext(GlobalChromeContext);
}
