import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Currency, ExchangeRates } from '../types';
import { fetchExchangeRates, convertCurrency, formatCurrency } from '../lib/currency';

interface CurrencyContextType {
  displayCurrency: Currency;
  setDisplayCurrency: (currency: Currency) => void;
  rates: ExchangeRates | null;
  loading: boolean;
  convert: (amount: number, fromCurrency: Currency) => number;
  format: (amount: number, currency?: Currency, options?: { compact?: boolean }) => string;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

const CURRENCY_PREF_KEY = 'display_currency';

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [displayCurrency, setDisplayCurrencyState] = useState<Currency>(() => {
    const saved = localStorage.getItem(CURRENCY_PREF_KEY);
    return (saved as Currency) || 'USD';
  });
  const [rates, setRates] = useState<ExchangeRates | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchExchangeRates()
      .then(setRates)
      .finally(() => setLoading(false));
  }, []);

  const setDisplayCurrency = (currency: Currency) => {
    setDisplayCurrencyState(currency);
    localStorage.setItem(CURRENCY_PREF_KEY, currency);
  };

  const convert = (amount: number, fromCurrency: Currency): number => {
    if (!rates) return amount;
    return convertCurrency(amount, fromCurrency, displayCurrency, rates);
  };

  const format = (amount: number, currency?: Currency, options?: { compact?: boolean }): string => {
    const curr = currency || displayCurrency;
    return formatCurrency(amount, curr, options);
  };

  return (
    <CurrencyContext.Provider
      value={{
        displayCurrency,
        setDisplayCurrency,
        rates,
        loading,
        convert,
        format,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (context === undefined) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
}
