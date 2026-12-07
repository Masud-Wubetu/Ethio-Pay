import crypto from 'node:crypto';
import {
  EthiopianPayments,
  ChapaAdapter,
  TelebirrAdapter,
  CbeBirrAdapter,
  ArifPayAdapter,
  SantimPayAdapter,
  AwashBirrAdapter,
} from 'ethio-pay';

export const USE_LIVE_PROVIDERS = process.env.USE_LIVE_PROVIDERS === 'true';
export const SANDBOX_URL = USE_LIVE_PROVIDERS
  ? undefined
  : process.env.SANDBOX_URL || 'http://localhost:4040';

const merchantKeys = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

const fallbackGatewayKeys = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

let cachedTelebirrPublicKey: string | null = null;

export async function getPaymentsSdk(): Promise<EthiopianPayments> {
  if (SANDBOX_URL && !cachedTelebirrPublicKey && !process.env.TELEBIRR_PUBLIC_KEY) {
    try {
      const res = await fetch(`${SANDBOX_URL}/api/telebirr/public-key`);
      if (res.ok) {
        const data = (await res.json()) as { publicKey?: string };
        if (data?.publicKey) cachedTelebirrPublicKey = data.publicKey;
      }
    } catch {
      // Sandbox may not be running during static build
    }
  }

  return new EthiopianPayments({
    environment: USE_LIVE_PROVIDERS ? 'production' : 'sandbox',
    providers: [
      new ChapaAdapter({
        secretKey: process.env.CHAPA_SECRET_KEY || 'CHASECK_TEST-12345',
        secretHash: process.env.CHAPA_SECRET_HASH || 'sandbox_secret_hash_123',
        baseUrl: SANDBOX_URL,
      }),
      new TelebirrAdapter({
        appId: process.env.TELEBIRR_APP_ID || 'TEST_APP_ID',
        appKey: process.env.TELEBIRR_APP_KEY || 'TEST_APP_KEY',
        shortCode: process.env.TELEBIRR_SHORT_CODE || '10001',
        publicKey:
          process.env.TELEBIRR_PUBLIC_KEY || cachedTelebirrPublicKey || fallbackGatewayKeys.publicKey,
        privateKey: process.env.TELEBIRR_PRIVATE_KEY || merchantKeys.privateKey,
        baseUrl: SANDBOX_URL,
      }),
      new CbeBirrAdapter({
        tillCode: process.env.CBEBIRR_TILL_CODE || '001',
        apiKey: process.env.CBEBIRR_API_KEY || 'test_cbe_key_123',
        secretHash: process.env.CBEBIRR_SECRET_HASH || 'sandbox_secret_hash_123',
        baseUrl: SANDBOX_URL,
      }),
      new ArifPayAdapter({
        apiKey: process.env.ARIFPAY_API_KEY || 'test_arifpay_key_123',
        secretKey: process.env.ARIFPAY_SECRET_KEY || 'sandbox_secret_hash_123',
        baseUrl: SANDBOX_URL,
      }),
      new SantimPayAdapter({
        merchantId: process.env.SANTIMPAY_MERCHANT_ID || 'test_merchant_id',
        authToken: process.env.SANTIMPAY_AUTH_TOKEN || 'test_token_123',
        clientSecret: process.env.SANTIMPAY_CLIENT_SECRET || 'sandbox_secret_hash_123',
        baseUrl: SANDBOX_URL,
      }),
      new AwashBirrAdapter({
        merchantId: process.env.AWASHBIRR_MERCHANT_ID || 'test_awash_merchant',
        passKey: process.env.AWASHBIRR_PASS_KEY || 'test_passkey_123',
        secretHash: process.env.AWASHBIRR_SECRET_HASH || 'sandbox_secret_hash_123',
        baseUrl: SANDBOX_URL,
      }),
    ],
    defaultFallbackProviders: ['telebirr', 'arifpay'],
  });
}

