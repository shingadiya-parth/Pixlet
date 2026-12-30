import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

interface SearchContextValue {
  globalQuery: string;
  setGlobalQuery: (q: string) => void;
  clearGlobalQuery: () => void;
}

const SearchContext = createContext<SearchContextValue | null>(null);

export function SearchProvider({ children }: { children: React.ReactNode }) {
  const [globalQuery, setGlobalQuery] = useState('');
  const clearGlobalQuery = useCallback(() => setGlobalQuery(''), []);

  const value = useMemo(
    () => ({ globalQuery, setGlobalQuery, clearGlobalQuery }),
    [globalQuery, clearGlobalQuery]
  );

  return <SearchContext.Provider value={value}>{children}</SearchContext.Provider>;
}

export function useGlobalSearch(): SearchContextValue {
  const ctx = useContext(SearchContext);
  if (!ctx) {
    return {
      globalQuery: '',
      setGlobalQuery: () => {},
      clearGlobalQuery: () => {},
    };
  }
  return ctx;
}
