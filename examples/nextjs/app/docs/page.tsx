'use client';

import { useState } from 'react';
import Link from 'next/link';

const SECTIONS = {
  'get-started': {
    label: 'Get started',
    items: [
      {
        id: 'quickstart',
        title: '5-Minute Quickstart',
        desc: 'Install ethio-pay and @ethio-pay/client and initialize your first multi-rail checkout.',
        code: `npm install ethio-pay @ethio-pay/client

import { EthiopianPayments, ChapaAdapter, TelebirrAdapter } from 'ethio-pay';

export const payments = new EthiopianPayments({
  providers: [
    new ChapaAdapter({ secretKey: process.env.CHAPA_SECRET_KEY!, secretHash: process.env.CHAPA_SECRET_HASH! }),
    new TelebirrAdapter({
      appId: process.env.TELEBIRR_APP_ID!,
      appKey: process.env.TELEBIRR_APP_KEY!,
      shortCode: process.env.TELEBIRR_SHORT_CODE!,
      publicKey: process.env.TELEBIRR_PUBLIC_KEY!,
      privateKey: process.env.TELEBIRR_PRIVATE_KEY!,
    }),
  ],
  defaultFallbackProviders: ['telebirr'],
});`,
      },
      {
        id: 'architecture',
        title: 'Server vs Browser Boundary',
        desc: 'Keep provider secret keys strictly on your Node.js/Next.js backend and use @ethio-pay/client in the browser.',
        code: `// Frontend (React / Next.js 'use client')
import { EthioPayClient, renderPaymentWidget } from '@ethio-pay/client';

const client = new EthioPayClient({ baseUrl: '/api' });
renderPaymentWidget('#checkout', { client, amount: 350, currency: 'ETB', mode: 'modal' });`,
      },
    ],
  },
  payments: {
    label: 'Payments & Failover',
    items: [
      {
        id: 'failover',
        title: 'Zero-Downtime Multi-Gateway Failover',
        desc: 'Validation errors fail fast; 5xx outages and timeouts automatically cascade to backup rails.',
        code: `const session = await payments.initialize({
  provider: 'chapa',
  fallbackProviders: ['telebirr', 'arifpay', 'cbebirr'],
  amount: 500,
  currency: 'ETB',
  reference: \`ORD-\${Date.now()}\`,
});`,
      },
      {
        id: 'refunds',
        title: 'Refunds API',
        desc: 'Issue full or partial refunds via ChapaAdapter.refund() and EthiopianPayments.refund().',
        code: `await payments.refund({
  provider: 'chapa',
  reference: 'ORD-1001',
  amount: 250,
  reason: 'Customer requested cancellation',
});`,
      },
    ],
  },
  'sms-security': {
    label: 'SMS, OTP & Webhooks',
    items: [
      {
        id: 'sms',
        title: 'Cascading SMS & Constant-Time OTPs',
        desc: 'Unifies AfroMessage, GeeZ SMS, and Ethio Telecom with crypto.timingSafeEqual single-use OTPs.',
        code: `import { EthiopianSms, AfroMessageAdapter, GeezSmsAdapter } from 'ethio-pay';

const sms = new EthiopianSms({
  providers: [
    new AfroMessageAdapter({ token: process.env.AFROMESSAGE_TOKEN!, senderId: 'EthioPay' }),
    new GeezSmsAdapter({ token: process.env.GEEZSMS_TOKEN! }),
  ],
});

await sms.sendOtp('0911234567', { length: 6, ttlSeconds: 300 });`,
      },
      {
        id: 'webhooks',
        title: 'Webhooks & Redis Idempotency',
        desc: 'Verify raw request signatures and prevent duplicate fulfillment across scaled servers.',
        code: `import Redis from 'ioredis';
import { RedisIdempotencyStore, handleWebWebhook } from 'ethio-pay';

const store = new RedisIdempotencyStore(new Redis(process.env.REDIS_URL!));`,
      },
    ],
  },
  versioning: {
    label: 'Versioning & Revenue',
    items: [
      {
        id: 'semver',
        title: 'SemVer v1.0.0 & Fee Savings',
        desc: 'All 11 workspace packages are aligned at 1.0.0. Switch from 2%–3.5% aggregators to direct CBE Birr / Telebirr rails with zero code rewrites.',
        code: `ethio-pay@1.0.0          # All-in-one server SDK
@ethio-pay/client@1.0.0  # Browser Checkout Modal & Widget
@ethio-pay/core@1.0.0    # Failover engine & Redis idempotency
@ethio-pay/sms@1.0.0     # AfroMessage, GeeZ SMS, Ethio Telecom
@ethio-pay/sandbox@1.0.0 # Offline simulator & Attack Lab`,
      },
    ],
  },
} as const;

type TabKey = keyof typeof SECTIONS;

export default function DocsPage() {
  const [tab, setTab] = useState<TabKey>('get-started');
  const [query, setQuery] = useState('');

  const current = SECTIONS[tab];

  return (
    <div className="w-full bg-white">
      {/* Stripe-style Category Sub-header */}
      <div className="border-b border-slate-200 bg-slate-50/70">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-4 px-6 py-3 lg:px-12">
          <div className="flex flex-wrap items-center gap-2">
            {(Object.keys(SECTIONS) as TabKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
                  tab === key
                    ? 'bg-indigo-50 font-semibold text-indigo-600'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {SECTIONS[key].label}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter guides..."
            className="w-64 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-10 px-6 py-12 lg:grid-cols-[240px_1fr] lg:px-12">
        <aside className="space-y-1.5 border-r border-slate-100 pr-4">
          <div className="px-3 pb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            {current.label}
          </div>
          {current.items.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-indigo-600"
            >
              {item.title}
            </a>
          ))}
          <div className="pt-6 text-xs text-slate-400">
            <Link href="/storefront" className="text-emerald-600 hover:underline">
              ▶ Open Live Client SDK Demo
            </Link>
          </div>
        </aside>

        <div className="space-y-10">
          {current.items
            .filter(
              (item) =>
                !query.trim() ||
                `${item.title} ${item.desc} ${item.code}`
                  .toLowerCase()
                  .includes(query.trim().toLowerCase())
            )
            .map((item) => (
              <section key={item.id} id={item.id} className="scroll-mt-24 border-b border-slate-200 pb-8">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">{item.title}</h2>
                <p className="mt-2 max-w-3xl text-base leading-relaxed text-slate-600">
                  {item.desc}
                </p>
                <pre className="mt-4 overflow-x-auto rounded-xl bg-slate-900 p-5 font-mono text-xs leading-relaxed text-slate-100">
                  <code>{item.code}</code>
                </pre>
              </section>
            ))}
        </div>
      </div>
    </div>
  );
}

