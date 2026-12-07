import express, { type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EthiopianPayments, createIdempotencyMiddleware } from '@ethio-pay/core';
import { ChapaAdapter } from '@ethio-pay/chapa';
import { TelebirrAdapter } from '@ethio-pay/telebirr';
import { CbeBirrAdapter } from '@ethio-pay/cbebirr';
import { ArifPayAdapter } from '@ethio-pay/arifpay';
import { SantimPayAdapter } from '@ethio-pay/santimpay';
import { AwashBirrAdapter } from '@ethio-pay/awashbirr';

export const app = express();
const PORT = process.env.PORT || 3000;
const SANDBOX_URL = process.env.SANDBOX_URL || 'http://localhost:4040';

// 1. Configure Chapa adapter pointing to local sandbox or live gateway
export const chapaAdapter = new ChapaAdapter({
  secretKey: process.env.CHAPA_SECRET_KEY || 'CHASECK_TEST-12345',
  secretHash: process.env.CHAPA_SECRET_HASH || 'sandbox_secret_hash_123',
  baseUrl: SANDBOX_URL,
});

// 2. Generate or load merchant RSA keypair for Telebirr
const merchantKeys = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

// Ephemeral fallback gateway key if running without live sandbox
const fallbackGatewayKeys = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

// Configure Telebirr adapter pointing to local sandbox
export let telebirrAdapter = new TelebirrAdapter({
  appId: process.env.TELEBIRR_APP_ID || 'TEST_APP_ID',
  appKey: process.env.TELEBIRR_APP_KEY || 'TEST_APP_KEY',
  shortCode: process.env.TELEBIRR_SHORT_CODE || '10001',
  publicKey: process.env.TELEBIRR_PUBLIC_KEY || fallbackGatewayKeys.publicKey,
  privateKey: process.env.TELEBIRR_PRIVATE_KEY || merchantKeys.privateKey,
  baseUrl: SANDBOX_URL,
});

// 3. Configure CBE Birr, ArifPay, SantimPay, and Awash Birr adapters
export const cbeBirrAdapter = new CbeBirrAdapter({
  tillCode: process.env.CBEBIRR_TILL_CODE || '001',
  apiKey: process.env.CBEBIRR_API_KEY || 'test_cbe_key_123',
  secretHash: process.env.CBEBIRR_SECRET_HASH || 'sandbox_secret_hash_123',
  baseUrl: SANDBOX_URL,
});

export const arifPayAdapter = new ArifPayAdapter({
  apiKey: process.env.ARIFPAY_API_KEY || 'test_arifpay_key_123',
  secretKey: process.env.ARIFPAY_SECRET_KEY || 'sandbox_secret_hash_123',
  baseUrl: SANDBOX_URL,
});

export const santimPayAdapter = new SantimPayAdapter({
  merchantId: process.env.SANTIMPAY_MERCHANT_ID || 'test_merchant_id',
  authToken: process.env.SANTIMPAY_AUTH_TOKEN || 'test_token_123',
  clientSecret: process.env.SANTIMPAY_CLIENT_SECRET || 'sandbox_secret_hash_123',
  baseUrl: SANDBOX_URL,
});

export const awashBirrAdapter = new AwashBirrAdapter({
  merchantId: process.env.AWASHBIRR_MERCHANT_ID || 'test_awash_merchant',
  passKey: process.env.AWASHBIRR_PASS_KEY || 'test_passkey_123',
  secretHash: process.env.AWASHBIRR_SECRET_HASH || 'sandbox_secret_hash_123',
  baseUrl: SANDBOX_URL,
});

// 4. Configure Unified Ethio-Pay SDK with all 6 providers + smart failover
export const sdk = new EthiopianPayments({
  environment: 'sandbox',
  providers: [
    chapaAdapter,
    telebirrAdapter,
    cbeBirrAdapter,
    arifPayAdapter,
    santimPayAdapter,
    awashBirrAdapter,
  ],
  defaultFallbackProviders: ['telebirr', 'arifpay'],
});

// Sync ephemeral RSA public key from the running sandbox server
export async function syncSandboxTelebirrPublicKey(sandboxUrl = SANDBOX_URL): Promise<boolean> {
  if (process.env.TELEBIRR_PUBLIC_KEY) return true;
  try {
    const res = await fetch(`${sandboxUrl}/api/telebirr/public-key`);
    if (res.ok) {
      const data = (await res.json()) as any;
      if (data?.publicKey) {
        telebirrAdapter = new TelebirrAdapter({
          appId: process.env.TELEBIRR_APP_ID || 'TEST_APP_ID',
          appKey: process.env.TELEBIRR_APP_KEY || 'TEST_APP_KEY',
          shortCode: process.env.TELEBIRR_SHORT_CODE || '10001',
          publicKey: data.publicKey,
          privateKey: process.env.TELEBIRR_PRIVATE_KEY || merchantKeys.privateKey,
          baseUrl: sandboxUrl,
        });
        sdk.registerProvider(telebirrAdapter);
        return true;
      }
    }
  } catch {
    // Sandbox not started yet or not reachable
  }
  return false;
}

// -------------------------------------------------------------
// Webhook Receivers with Raw Body Parsing & Idempotency
// -------------------------------------------------------------

// Chapa Webhook Endpoint
app.post(
  '/api/webhooks/chapa',
  express.text({ type: '*/*' }),
  createIdempotencyMiddleware(),
  (req: Request, res: Response) => {
    try {
      const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
      const headers = req.headers as Record<string, string | string[] | undefined>;

      // HMAC signature verification
      sdk.webhooks.verify('chapa', rawBody, headers);

      // Parse normalized PaymentEvent
      const event = sdk.webhooks.parse('chapa', rawBody, headers);

      console.log(
        `[Merchant App] Verified Chapa webhook: ${event.type} for reference ${event.reference}`
      );

      if (event.type === 'payment.succeeded') {
        console.log(
          `[Merchant App] 🎉 Chapa payment ${event.reference} of ${event.amount} ${event.currency} succeeded! Fulfilling order...`
        );
      } else if (event.type === 'payment.failed') {
        console.log(`[Merchant App] ❌ Chapa payment ${event.reference} failed.`);
      }

      return res.status(200).json({
        status: 'success',
        message: 'Chapa webhook processed successfully',
        reference: event.reference,
      });
    } catch (err: any) {
      console.error(`[Merchant App] Chapa webhook error: ${err.message}`);
      return res.status(err.httpStatus || 400).json({
        status: 'failed',
        message: err.message,
      });
    }
  }
);

// Telebirr Webhook Endpoint
app.post(
  '/api/webhooks/telebirr',
  express.text({ type: '*/*' }),
  createIdempotencyMiddleware(),
  (req: Request, res: Response) => {
    try {
      const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
      const headers = req.headers as Record<string, string | string[] | undefined>;

      // RSA signature verification
      sdk.webhooks.verify('telebirr', rawBody, headers);

      // Parse normalized PaymentEvent
      const event = sdk.webhooks.parse('telebirr', rawBody, headers);

      console.log(
        `[Merchant App] Verified Telebirr webhook: ${event.type} for reference ${event.reference}`
      );

      if (event.type === 'payment.succeeded') {
        console.log(
          `[Merchant App] 🎉 Telebirr payment ${event.reference} of ${event.amount} ${event.currency} succeeded! Fulfilling order...`
        );
      } else if (event.type === 'payment.failed') {
        console.log(`[Merchant App] ❌ Telebirr payment ${event.reference} failed.`);
      }

      return res.status(200).json({
        code: 0,
        msg: 'success',
        status: 'success',
        message: 'Telebirr webhook processed successfully',
        reference: event.reference,
      });
    } catch (err: any) {
      console.error(`[Merchant App] Telebirr webhook error: ${err.message}`);
      return res.status(err.httpStatus || 400).json({
        code: 400,
        msg: err.message,
        status: 'failed',
        message: err.message,
      });
    }
  }
);

// Generic Multi-Provider Webhook Endpoint
app.post(
  '/api/webhooks/:provider',
  express.text({ type: '*/*' }),
  createIdempotencyMiddleware(),
  (req: Request, res: Response) => {
    const provider = req.params.provider.toLowerCase();
    try {
      const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
      const headers = req.headers as Record<string, string | string[] | undefined>;

      // Signature verification
      sdk.webhooks.verify(provider, rawBody, headers);

      // Parse normalized PaymentEvent
      const event = sdk.webhooks.parse(provider, rawBody, headers);

      console.log(
        `[Merchant App] Verified ${provider} webhook: ${event.type} for reference ${event.reference}`
      );

      if (event.type === 'payment.succeeded') {
        console.log(
          `[Merchant App] 🎉 ${provider} payment ${event.reference} of ${event.amount} ${event.currency} succeeded! Fulfilling order...`
        );
      } else if (event.type === 'payment.failed') {
        console.log(`[Merchant App] ❌ ${provider} payment ${event.reference} failed.`);
      }

      return res.status(200).json({
        code: 0,
        status: 'success',
        message: `${provider} webhook processed successfully`,
        reference: event.reference,
      });
    } catch (err: any) {
      console.error(`[Merchant App] ${provider} webhook error: ${err.message}`);
      return res.status(err.httpStatus || 400).json({
        code: 400,
        status: 'failed',
        message: err.message,
      });
    }
  }
);

// -------------------------------------------------------------
// Application JSON API Endpoints
// -------------------------------------------------------------
app.use(express.json());

// Multi-provider checkout initialization
app.post('/api/checkout', async (req: Request, res: Response) => {
  try {
    const { provider = 'chapa', amount, currency, reference, customer } = req.body;
    const selectedProvider = String(provider).toLowerCase();
    const callbackUrl = `http://localhost:${PORT}/api/webhooks/${selectedProvider}`;

    const session = await sdk.initialize({
      provider: selectedProvider,
      amount: Number(amount) || 100,
      currency: currency || 'ETB',
      reference: reference || `ORD-${selectedProvider.toUpperCase()}-${Date.now()}`,
      customer: customer || {
        name: 'Abebe Bikila',
        email: 'abebe@example.com',
        phoneNumber: '0911234567',
      },
      returnUrl: `http://localhost:${PORT}/success`,
      callbackUrl,
    });

    return res.json({
      status: 'success',
      provider: session.provider,
      checkoutUrl: session.checkoutUrl,
      reference: session.reference,
    });
  } catch (err: any) {
    return res.status(400).json({
      status: 'failed',
      message: err.message,
    });
  }
});

// Backend verification endpoint used by @ethio-pay/client verify() and pollStatus()
app.get('/api/verify', async (req: Request, res: Response) => {
  try {
    const provider = String(req.query.provider || 'chapa').toLowerCase();
    const reference = String(req.query.reference || '');
    const status = await sdk.verify(provider, reference);
    return res.json(status);
  } catch (err: any) {
    return res.status(400).json({
      status: 'failed',
      message: err.message,
    });
  }
});

// Serve Developer Documentation Portal (docs/index.html)
app.get('/docs', (_req: Request, res: Response) => {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(process.cwd(), 'docs/index.html'),
    path.resolve(currentDir, '../../../docs/index.html'),
    path.resolve(currentDir, '../../docs/index.html'),
  ];
  const docsPath = candidates.find((p) => fs.existsSync(p));
  if (!docsPath) {
    return res.status(404).type('text/plain').send('docs/index.html not found');
  }
  return res.sendFile(docsPath);
});

// Serve compiled browser bundle of @ethio-pay/client
app.get('/client-sdk.js', (_req: Request, res: Response) => {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(process.cwd(), 'packages/client/dist/index.js'),
    path.resolve(currentDir, '../../../packages/client/dist/index.js'),
    path.resolve(currentDir, '../../packages/client/dist/index.js'),
  ];
  const bundlePath = candidates.find((p) => fs.existsSync(p));
  if (!bundlePath) {
    return res.status(404).type('text/plain').send('@ethio-pay/client bundle not found. Run pnpm build.');
  }
  res.type('application/javascript');
  return res.sendFile(bundlePath);
});

// Live Browser Demo powered directly by @ethio-pay/client
app.get('/client-demo', (_req: Request, res: Response) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>@ethio-pay/client — Live Browser SDK Demo</title>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: 'Inter', system-ui, -apple-system, sans-serif; background: #f8fafc; color: #0f172a; min-height: 100vh; }
          .topbar { background: #ffffff; border-bottom: 1px solid #e2e8f0; height: 64px; padding: 0 48px; display: flex; align-items: center; justify-content: space-between; }
          .brand { font-size: 18px; font-weight: 800; color: #00b84c; text-decoration: none; }
          .nav { display: flex; gap: 16px; align-items: center; }
          .nav a { font-size: 13.5px; font-weight: 500; color: #475569; text-decoration: none; padding: 6px 10px; border-radius: 6px; }
          .nav a:hover { background: #f1f5f9; color: #0f172a; }
          .main { width: 100%; max-width: 1320px; margin: 48px auto; padding: 0 48px; display: grid; grid-template-columns: 1fr 1fr; gap: 40px; align-items: start; }
          .badge { display: inline-block; background: #ecfdf5; color: #009e40; border: 1px solid #a7f3d0; padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; margin-bottom: 12px; }
          h1 { margin: 0 0 8px 0; font-size: 28px; font-weight: 800; letter-spacing: -0.02em; }
          p { margin: 0 0 22px 0; color: #475569; font-size: 14.5px; line-height: 1.55; }
          .sdk-log { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px; }
          .sdk-log h3 { font-size: 15px; font-weight: 700; margin-bottom: 10px; }
          .sdk-log pre { background: #0f172a; color: #e2e8f0; padding: 14px; border-radius: 10px; font-size: 12px; overflow-x: auto; }
          @media (max-width: 900px) { .main { grid-template-columns: 1fr; padding: 0 20px; } }
        </style>
      </head>
      <body>
        <header class="topbar">
          <a class="brand" href="/">ethio-pay</a>
          <nav class="nav">
            <a href="/">Storefront</a>
            <a href="/client-demo" style="color:#009e40;font-weight:700;">Client SDK</a>
            <a href="${SANDBOX_URL}">Sandbox</a>
            <a href="/docs">Docs</a>
          </nav>
        </header>
        <div class="main">
          <div>
            <div class="badge">@ethio-pay/client v1.0.0</div>
            <h1>Live Client SDK Widget</h1>
            <p>Mounted directly in the browser using <code>EthioPayClient</code> and <code>renderPaymentWidget()</code> with embedded Checkout Modal.</p>
            <div id="ethio-pay-widget"></div>
          </div>
          <div class="sdk-log">
            <h3>Integration Snippet &amp; Live Events</h3>
            <pre>import { EthioPayClient, renderPaymentWidget } from '@ethio-pay/client';

const client = new EthioPayClient({ baseUrl: '/api' });
renderPaymentWidget('#ethio-pay-widget', {
  client,
  amount: 350,
  currency: 'ETB',
  theme: 'light',
  mode: 'modal',
  collectPhone: true,
});</pre>
            <div id="sdk-events" style="margin-top:14px;font-family:monospace;font-size:12px;color:#475569;">Waiting for checkout interaction...</div>
          </div>
        </div>
        <script type="module">
          import { EthioPayClient, renderPaymentWidget } from '/client-sdk.js';

          const client = new EthioPayClient({ baseUrl: '/api' });
          const eventsEl = document.getElementById('sdk-events');
          const logEvt = (label, data) => {
            if (!eventsEl) return;
            eventsEl.innerHTML = '<div>[' + new Date().toLocaleTimeString() + '] <strong>' + label + '</strong> ' + JSON.stringify(data) + '</div>' + eventsEl.innerHTML;
          };
          client.on('checkout:start', (d) => logEvt('checkout:start', d));
          client.on('checkout:ready', (d) => logEvt('checkout:ready', d));
          client.on('checkout:success', (d) => logEvt('checkout:success', d));
          client.on('checkout:error', (d) => logEvt('checkout:error', d));

          renderPaymentWidget('#ethio-pay-widget', {
            client,
            amount: 350,
            currency: 'ETB',
            theme: 'light',
            mode: 'modal',
            collectPhone: true,
            customer: {
              name: 'Abebe Bikila',
              phoneNumber: '0911234567',
              email: 'abebe@example.com'
            },
            onSuccess: (result) => {
              console.log('Ethio-Pay Client SDK Payment Confirmed:', result);
            },
            onError: (err) => {
              console.error('Ethio-Pay Client SDK Error:', err);
            }
          });
        </script>
      </body>
    </html>
  `);
});

app.get('/success', (_req: Request, res: Response) => {
  res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Payment Successful - Ethio-Pay</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <style>
          body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f8fafc; color: #0f172a; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
          .card { background: #ffffff; padding: 2.5rem; border-radius: 1rem; border: 1px solid #e2e8f0; text-align: center; max-width: 420px; box-shadow: 0 20px 35px -15px rgba(15, 23, 42, 0.12); }
          .icon { width: 56px; height: 56px; border-radius: 999px; background: #ecfdf5; color: #00b84c; display: inline-flex; align-items: center; justify-content: center; font-size: 28px; margin-bottom: 1rem; }
          h1 { margin: 0 0 0.5rem 0; font-size: 1.5rem; color: #0f172a; }
          p { color: #475569; font-size: 0.95rem; line-height: 1.5; }
          a { display: inline-block; margin-top: 1.5rem; padding: 0.75rem 1.5rem; background: #00b84c; color: #fff; text-decoration: none; border-radius: 0.5rem; font-weight: 600; }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="icon">✓</div>
          <h1>Payment Successful!</h1>
          <p>Your order has been verified and fulfilled. Thank you for using Ethio-Pay!</p>
          <a href="/">← Return to Store Demo</a>
        </div>
      </body>
    </html>
  `);
});

// Interactive Multi-Provider Demo Storefront
app.get('/', (_req: Request, res: Response) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Habesha Coffee Roasters — Ethio-Pay Multi-Rail Checkout</title>
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet">
        <style>
          :root {
            --primary: #00b84c;
            --primary-dark: #009e40;
            --bg: #f8fafc;
            --card-bg: #ffffff;
            --border: #e2e8f0;
            --text: #0f172a;
            --muted: #64748b;
          }
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            font-family: 'Inter', system-ui, -apple-system, sans-serif;
            background: var(--bg);
            color: var(--text);
            min-height: 100vh;
          }
          .topbar {
            background: #ffffff;
            border-bottom: 1px solid var(--border);
            height: 64px;
            padding: 0 48px;
            display: flex;
            align-items: center;
            justify-content: space-between;
          }
          .topbar-brand { font-size: 18px; font-weight: 800; color: var(--primary); text-decoration: none; }
          .topbar-nav { display: flex; gap: 16px; align-items: center; }
          .topbar-nav a { font-size: 13.5px; font-weight: 500; color: #475569; text-decoration: none; padding: 6px 10px; border-radius: 6px; }
          .topbar-nav a:hover { background: #f1f5f9; color: var(--text); }
          .store-wrapper {
            width: 100%;
            max-width: 1320px;
            margin: 36px auto;
            padding: 0 48px;
          }
          .store-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 28px;
            padding-bottom: 18px;
            border-bottom: 1px solid var(--border);
          }
          .brand-box {
            display: flex;
            align-items: center;
            gap: 12px;
          }
          .brand-logo {
            width: 44px;
            height: 44px;
            border-radius: 12px;
            background: #fef3c7;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 22px;
          }
          .brand-name {
            font-size: 20px;
            font-weight: 800;
            color: var(--text);
            letter-spacing: -0.02em;
          }
          .brand-sub {
            font-size: 12.5px;
            color: var(--muted);
          }
          .sandbox-pill {
            background: #ecfdf5;
            border: 1px solid #a7f3d0;
            color: var(--primary-dark);
            font-size: 12px;
            font-weight: 700;
            padding: 6px 14px;
            border-radius: 999px;
            display: flex;
            align-items: center;
            gap: 6px;
          }
          .store-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 28px;
          }
          .card {
            background: var(--card-bg);
            border: 1px solid var(--border);
            border-radius: 16px;
            padding: 28px;
            box-shadow: 0 12px 30px -15px rgba(15, 23, 42, 0.08);
          }
          .section-title {
            font-size: 16px;
            font-weight: 800;
            color: var(--text);
            margin-bottom: 18px;
            display: flex;
            align-items: center;
            gap: 8px;
          }
          .product-card {
            background: var(--bg);
            border: 1px solid var(--border);
            border-radius: 14px;
            padding: 18px;
            display: flex;
            gap: 16px;
            align-items: center;
            margin-bottom: 18px;
          }
          .product-img {
            width: 64px;
            height: 64px;
            border-radius: 12px;
            background: #fef3c7;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 28px;
          }
          .product-title { font-size: 15px; font-weight: 700; color: var(--text); }
          .product-desc { font-size: 12.5px; color: var(--muted); margin-top: 2px; }
          .product-price { font-size: 17px; font-weight: 800; color: var(--primary-dark); margin-top: 6px; }

          .provider-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 10px;
            margin-bottom: 20px;
          }
          .provider-card {
            background: #ffffff;
            border: 2px solid var(--border);
            border-radius: 12px;
            padding: 12px 10px;
            text-align: center;
            cursor: pointer;
            transition: all 0.15s;
          }
          .provider-card:hover { border-color: #cbd5e1; }
          .provider-card.selected {
            border-color: var(--primary);
            background: #ecfdf5;
          }
          .provider-name { font-size: 13.5px; font-weight: 700; color: var(--text); margin-bottom: 2px; }
          .provider-tag { font-size: 10.5px; color: var(--muted); }

          .field-group { margin-bottom: 14px; }
          .field-label {
            display: block;
            font-size: 12px;
            font-weight: 600;
            color: #334155;
            margin-bottom: 6px;
          }
          .field-input {
            width: 100%;
            background: #ffffff;
            border: 1px solid #cbd5e1;
            border-radius: 10px;
            padding: 11px 13px;
            color: var(--text);
            font-size: 14px;
            font-family: inherit;
          }
          .field-input:focus { outline: none; border-color: var(--primary); }

          .order-summary {
            background: var(--bg);
            border: 1px solid var(--border);
            border-radius: 14px;
            padding: 16px;
            margin-bottom: 18px;
          }
          .summary-row {
            display: flex;
            justify-content: space-between;
            font-size: 13px;
            color: var(--muted);
            margin-bottom: 8px;
          }
          .summary-total {
            display: flex;
            justify-content: space-between;
            font-size: 17px;
            font-weight: 800;
            color: var(--text);
            padding-top: 10px;
            border-top: 1px dashed var(--border);
          }

          .btn-checkout {
            width: 100%;
            background: var(--primary);
            border: none;
            border-radius: 10px;
            padding: 15px;
            font-size: 15px;
            font-weight: 700;
            color: #ffffff;
            cursor: pointer;
            transition: background 0.15s;
          }
          .btn-checkout:hover { background: var(--primary-dark); }
        </style>
      </head>
      <body>
        <header class="topbar">
          <a class="topbar-brand" href="/">ethio-pay</a>
          <nav class="topbar-nav">
            <a href="/" style="color:#009e40;font-weight:700;">Storefront</a>
            <a href="/client-demo">Client SDK</a>
            <a href="${SANDBOX_URL}">Sandbox</a>
            <a href="/docs">Docs</a>
          </nav>
        </header>
        <div class="store-wrapper">
          <div class="store-header">
            <div class="brand-box">
              <div class="brand-logo">☕</div>
              <div>
                <div class="brand-name">Habesha Specialty Roasters</div>
                <div class="brand-sub">Addis Ababa, Ethiopia — Direct Trade Coffee</div>
              </div>
            </div>
            <div class="sandbox-pill">
              <span>●</span>
              <span>Ethio-Pay Multi-Rail Gateway Connected</span>
            </div>
          </div>

          <div class="store-grid">
            <div class="card">
              <div class="section-title">🛒 Order Items</div>
              <div class="product-card">
                <div class="product-img">☕</div>
                <div>
                  <div class="product-title">Yirgacheffe Kochere Grade 1</div>
                  <div class="product-desc">Whole Bean Roast, 500g bag</div>
                  <div class="product-price">350.00 ETB</div>
                </div>
              </div>

              <div class="order-summary">
                <div class="summary-row">
                  <span>Subtotal</span>
                  <span>350.00 ETB</span>
                </div>
                <div class="summary-row">
                  <span>Shipping (Addis Ababa)</span>
                  <span style="color:#009e40;font-weight:600;">Free</span>
                </div>
                <div class="summary-total">
                  <span>Total Amount</span>
                  <span style="color:#009e40;">350.00 ETB</span>
                </div>
              </div>

              <div style="font-size: 12.5px; color: var(--muted); line-height: 1.55; background: #f8fafc; padding: 14px; border-radius: 12px; border: 1px solid var(--border);">
                🔒 <strong>Zero-Downtime Guarantee:</strong> Powered by Ethio-Pay automated gateway failover. If a bank rail is experiencing network downtime, your checkout seamlessly cascades to backup rails.
              </div>
            </div>

            <div class="card">
              <div class="section-title">💳 Select Payment Rail</div>
              <div class="provider-grid">
                <div id="card-chapa" class="provider-card selected" onclick="selectProvider('chapa')">
                  <div class="provider-name" style="color:#34d399;">Chapa</div>
                  <div class="provider-tag">Cards/Wallets</div>
                </div>
                <div id="card-telebirr" class="provider-card" onclick="selectProvider('telebirr')">
                  <div class="provider-name" style="color:#38bdf8;">Telebirr</div>
                  <div class="provider-tag">Fabric H5</div>
                </div>
                <div id="card-cbebirr" class="provider-card" onclick="selectProvider('cbebirr')">
                  <div class="provider-name" style="color:#c084fc;">CBE Birr</div>
                  <div class="provider-tag">Direct Bank</div>
                </div>
                <div id="card-arifpay" class="provider-card" onclick="selectProvider('arifpay')">
                  <div class="provider-name" style="color:#818cf8;">ArifPay</div>
                  <div class="provider-tag">Gateway Rail</div>
                </div>
                <div id="card-santimpay" class="provider-card" onclick="selectProvider('santimpay')">
                  <div class="provider-name" style="color:#2dd4bf;">SantimPay</div>
                  <div class="provider-tag">Direct QR</div>
                </div>
                <div id="card-awashbirr" class="provider-card" onclick="selectProvider('awashbirr')">
                  <div class="provider-name" style="color:#fb7185;">Awash Birr</div>
                  <div class="provider-tag">Awash Wallet</div>
                </div>
              </div>

              <div class="field-group">
                <label class="field-label">Customer Name</label>
                <input type="text" id="custName" class="field-input" value="Abebe Bikila" />
              </div>

              <div class="field-group">
                <label class="field-label">Mobile Phone Number</label>
                <input type="text" id="custPhone" class="field-input" value="0911234567" />
              </div>

              <button class="btn-checkout" id="payBtn" onclick="checkout()">Pay 350.00 ETB with Chapa →</button>
            </div>
          </div>
        </div>

        <script>
          let currentProvider = 'chapa';
          const providers = ['chapa', 'telebirr', 'cbebirr', 'arifpay', 'santimpay', 'awashbirr'];
          const names = {
            chapa: 'Chapa',
            telebirr: 'Telebirr',
            cbebirr: 'CBE Birr',
            arifpay: 'ArifPay',
            santimpay: 'SantimPay',
            awashbirr: 'Awash Birr'
          };

          function selectProvider(p) {
            currentProvider = p;
            providers.forEach(k => {
              const el = document.getElementById('card-' + k);
              if (el) el.classList.toggle('selected', k === p);
            });
            document.getElementById('payBtn').innerText = 'Pay 350.00 ETB with ' + (names[p] || p) + ' →';
          }

          async function checkout() {
            const btn = document.getElementById('payBtn');
            btn.disabled = true;
            btn.innerText = 'Initializing Checkout Session...';

            try {
              const res = await fetch('/api/checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  provider: currentProvider,
                  amount: 350,
                  customer: {
                    name: document.getElementById('custName').value,
                    phoneNumber: document.getElementById('custPhone').value,
                    email: 'customer@example.com'
                  }
                })
              });
              const data = await res.json();
              if (data.checkoutUrl) {
                window.location.href = data.checkoutUrl;
              } else {
                alert('Checkout Error: ' + (data.message || 'Unknown error'));
                btn.disabled = false;
                selectProvider(currentProvider);
              }
            } catch (err) {
              alert('Network error: ' + err.message);
              btn.disabled = false;
              selectProvider(currentProvider);
            }
          }
        </script>
      </body>
    </html>
  `);
});

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, async () => {
    await syncSandboxTelebirrPublicKey();
    console.log(`
┌───────────────────────────────────────────────────────────┐
│                                                           │
│   🛒  Express Multi-Provider Merchant App Running         │
│                                                           │
│   • Demo Storefront:  http://localhost:${PORT}             │
│   • Checkout Route:   POST http://localhost:${PORT}/api/checkout
│   • Chapa Webhook:    POST http://localhost:${PORT}/api/webhooks/chapa
│   • Telebirr Webhook: POST http://localhost:${PORT}/api/webhooks/telebirr
│   • Sandbox Gateway:  ${SANDBOX_URL.padEnd(36)}│
│                                                           │
└───────────────────────────────────────────────────────────┘
`);
  });
}
