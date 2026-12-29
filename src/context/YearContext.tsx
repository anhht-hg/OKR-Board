'use client';

import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { apiFetch } from '@/lib/apiFetch';
import { YEAR_COOKIE, YEAR_COOKIE_SECONDS } from '@/lib/year';

interface YearInfo {
  years: number[];
  /** Year shown on this page; null until loaded */
  active: number | null;
  /** Year an admin may open next, if any */
  next: number | null;
}

const EMPTY: YearInfo = { years: [], active: null, next: null };
const Ctx = createContext<YearInfo>(EMPTY);

export function YearProvider({ children }: { children: React.ReactNode }) {
  const [info, setInfo] = useState<YearInfo>(EMPTY);

  const shownYear = useRef<number | null>(null);
  const pathname = usePathname();

  // Checked on every navigation: the year can change under an open tab (cookie expiry,
  // New Year, another tab). Cached data would then mix years, so load the page afresh.
  useEffect(() => {
    let stale = false;
    apiFetch('/api/years')
      .then((r) => (r.ok ? r.json() : null))
      .then((next: YearInfo | null) => {
        if (stale || !next) return;
        if (shownYear.current !== null && shownYear.current !== next.active) {
          window.location.reload();
          return;
        }
        shownYear.current = next.active;
        setInfo(next);
      })
      .catch(() => {}); // network error: keep what is shown
    return () => { stale = true; };
  }, [pathname]);

  return <Ctx.Provider value={info}>{children}</Ctx.Provider>;
}

export function useYear() {
  return useContext(Ctx);
}

/** Every page and cached query depends on the year, so switching does a full page load. */
export function switchYear(year: number) {
  document.cookie = `${YEAR_COOKIE}=${year}; path=/; max-age=${YEAR_COOKIE_SECONDS}; samesite=lax`;
  const { pathname } = window.location;
  // An objective's own page belongs to one year, so go back to the tree instead
  window.location.assign(pathname.startsWith('/objectives/') ? '/objectives' : pathname);
}
