import type { EthiopianProviderId, ProviderMetadata } from './types.js';

/**
 * Display metadata for supported Ethiopian payment rails.
 */
export const ETHIO_PAY_PROVIDERS: readonly ProviderMetadata[] = [
  {
    id: 'chapa',
    name: 'Chapa',
    subtitle: 'Cards & Mobile Wallets',
    accentColor: '#10b981',
  },
  {
    id: 'telebirr',
    name: 'Telebirr',
    subtitle: 'Ethio Telecom H5 / USSD',
    accentColor: '#0072ce',
  },
  {
    id: 'cbebirr',
    name: 'CBE Birr',
    subtitle: 'Commercial Bank Direct',
    accentColor: '#9333ea',
  },
  {
    id: 'arifpay',
    name: 'ArifPay',
    subtitle: 'Multi-Rail Gateway',
    accentColor: '#6366f1',
  },
  {
    id: 'santimpay',
    name: 'SantimPay',
    subtitle: 'Instant QR & Bank',
    accentColor: '#0d9488',
  },
  {
    id: 'awashbirr',
    name: 'Awash Birr',
    subtitle: 'Awash Mobile Wallet',
    accentColor: '#f43f5e',
  },
] as const;

export function getProviderMetadata(id: EthiopianProviderId | string): ProviderMetadata | undefined {
  const normalized = id.toLowerCase();
  return ETHIO_PAY_PROVIDERS.find((provider) => provider.id === normalized);
}

