import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: [
    'ethio-pay',
    '@ethio-pay/core',
    '@ethio-pay/chapa',
    '@ethio-pay/telebirr',
    '@ethio-pay/cbebirr',
    '@ethio-pay/arifpay',
    '@ethio-pay/santimpay',
    '@ethio-pay/awashbirr',
    '@ethio-pay/sms',
    '@ethio-pay/client',
  ],
};

export default nextConfig;

