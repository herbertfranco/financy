import type { Currency, ExchangeRates } from '../types';

const EXCHANGE_RATE_API = 'https://api.exchangerate-api.com/v4/latest/USD';
const CACHE_KEY = 'exchange_rates';
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

interface CachedRates {
  rates: ExchangeRates;
  timestamp: number;
}

export async function fetchExchangeRates(): Promise<ExchangeRates> {
  // Check cache first
  const cached = localStorage.getItem(CACHE_KEY);
  if (cached) {
    const { rates, timestamp }: CachedRates = JSON.parse(cached);
    if (Date.now() - timestamp < CACHE_DURATION) {
      return rates;
    }
  }

  // Fetch fresh rates
  try {
    const response = await fetch(EXCHANGE_RATE_API);
    const data = await response.json();

    const rates: ExchangeRates = {
      base: 'USD',
      rates: {
        USD: 1,
        AED: data.rates.AED,
        BRL: data.rates.BRL,
        THB: data.rates.THB,
      },
      last_updated: new Date().toISOString(),
    };

    // Cache the rates
    localStorage.setItem(CACHE_KEY, JSON.stringify({
      rates,
      timestamp: Date.now(),
    }));

    return rates;
  } catch (error) {
    console.error('Failed to fetch exchange rates:', error);
    // Return fallback rates if fetch fails
    return {
      base: 'USD',
      rates: { USD: 1, AED: 3.67, BRL: 5.0, THB: 35.0 },
      last_updated: new Date().toISOString(),
    };
  }
}

export function convertCurrency(
  amount: number,
  fromCurrency: Currency,
  toCurrency: Currency,
  rates: ExchangeRates
): number {
  if (fromCurrency === toCurrency) return amount;

  // Convert to USD first, then to target currency
  const amountInUSD = amount / rates.rates[fromCurrency];
  return amountInUSD * rates.rates[toCurrency];
}

export function formatCurrency(
  amount: number,
  currency: Currency,
  options?: { compact?: boolean }
): string {
  const formatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
    notation: options?.compact ? 'compact' : 'standard',
    maximumFractionDigits: options?.compact ? 1 : 2,
  });

  return formatter.format(amount);
}

export function getCurrencySymbol(currency: Currency): string {
  const symbols: Record<Currency, string> = {
    USD: '$',
    AED: 'د.إ',
    BRL: 'R$',
    THB: '฿',
  };
  return symbols[currency];
}
