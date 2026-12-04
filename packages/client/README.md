# @ethio-pay/client

Zero-dependency browser and frontend Client SDK for [Ethio-Pay](https://github.com/Masud-Wubetu/Ethio-Pay). Safe for React, Next.js (`'use client'`), Vue, Svelte, and plain HTML/JS—never pulls in Node.js-only modules like `node:crypto`.

## Installation

```bash
npm install @ethio-pay/client
```

## Quickstart

### 1. Programmatic Checkout (React / Next.js / Vue)

```ts
import { EthioPayClient } from '@ethio-pay/client';

const ethioPay = new EthioPayClient({
  baseUrl: '/api', // points to your backend endpoints
});

const session = await ethioPay.checkout({
  provider: 'telebirr',
  amount: 350,
  customer: {
    name: 'Abebe Bikila',
    phoneNumber: '0911234567',
    email: 'abebe@example.com',
  },
  redirect: true, // automatically redirects browser to session.checkoutUrl
});
```

### 2. Poll Payment Status After Return

```ts
const result = await ethioPay.pollStatus('telebirr', session.reference, {
  intervalMs: 2000,
  timeoutMs: 60000,
});

if (result.status === 'SUCCEEDED') {
  console.log('Order paid!', result);
}
```

### 3. OTP Verification

```ts
await ethioPay.sendOtp('0911234567');
const verified = await ethioPay.verifyOtp('0911234567', '123456');
```

### 4. Drop-in Payment Selector Widget (Vanilla JS / Any Framework)

```ts
import { EthioPayClient, renderPaymentWidget } from '@ethio-pay/client';

const client = new EthioPayClient({ baseUrl: '/api' });

renderPaymentWidget('#payment-container', {
  client,
  amount: 350,
  currency: 'ETB',
  customer: {
    name: 'Abebe Bikila',
    phoneNumber: '0911234567',
  },
});
```

