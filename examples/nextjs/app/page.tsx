'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, CheckCircle2, ShieldCheck, Zap } from 'lucide-react';

const RAILS = [
  {
    id: 'chapa',
    name: 'Chapa',
    badge: 'HMAC-SHA256',
    desc: 'Cards, mobile wallets, and refunds via Chapa hosted checkout and verified webhooks.',
  },
  {
    id: 'telebirr',
    name: 'Telebirr',
    badge: 'RSA-2048 OAEP',
    desc: 'Fabric H5 checkout and QueryOrder with automatic RSA-2048 encryption & canonical signing.',
  },
  {
    id: 'cbebirr',
    name: 'CBE Birr',
    badge: 'Bank Direct',
    desc: 'Direct Commercial Bank of Ethiopia integration to eliminate 2%–3.5% aggregator fees.',
  },
  {
    id: 'arifpay',
    name: 'ArifPay',
    badge: 'PSO Rail',
    desc: 'Licensed Payment System Operator checkout sessions and instant status verification.',
  },
  {
    id: 'santimpay',
    name: 'SantimPay',
    badge: 'Instant QR',
    desc: 'Fast QR and direct bank checkout with normalized webhook event parsing.',
  },
  {
    id: 'awashbirr',
    name: 'Awash Birr',
    badge: 'Mobile Wallet',
    desc: 'Awash International Bank digital wallet checkout and transaction verification.',
  },
];

export default function HomePage() {
  const [provider, setProvider] = useState('chapa');
  const [loading, setLoading] = useState(false);

  async function launchTestCheckout(selected = provider) {
    setLoading(true);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: selected, amount: 350 }),
      });
      const data = (await res.json()) as { checkoutUrl?: string; message?: string };
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        alert(data.message || 'Make sure Sandbox is running on port 4040');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full">
      {/* Hero Section (Chapa-style) */}
      <section className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-12 px-6 py-16 lg:grid-cols-[1fr_1.25fr] lg:px-12 lg:py-24">
        <div>
          <h1 className="text-4xl font-black uppercase leading-[1.03] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
            Test Your
            <br />
            Customer
            <br />
            Flow.
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-slate-600">
            Open a real Ethio-Pay multi-rail checkout in sandbox mode across Chapa, Telebirr, CBE
            Birr, ArifPay, SantimPay, or Awash Birr. No account or money required.
          </p>
          <Link
            href="/docs"
            className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:text-emerald-700"
          >
            Read the integration docs <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Split Green Launcher Card */}
        <div className="grid overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:grid-cols-[210px_1fr]">
          <div className="flex flex-col justify-between bg-[#00b84c] p-7 text-white">
            <div className="text-2xl font-black uppercase leading-tight">
              Test
              <br />
              Checkout.
            </div>
            <div className="mt-8 text-lg font-bold opacity-95">ethio-pay</div>
          </div>
          <div className="flex flex-col justify-between p-7">
            <div>
              <div className="border-b border-slate-200 pb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Ethio-Pay Multi-Rail Checkout
              </div>
              <h2 className="mt-4 text-xl font-bold leading-snug text-slate-900">
                See the payment flow from your customer&apos;s side.
              </h2>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                className="mt-4 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-emerald-600"
              >
                {RAILS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.badge})
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={() => launchTestCheckout()}
              className="mt-5 flex w-full items-center justify-between rounded-lg bg-[#00b84c] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#009e40] disabled:opacity-60"
            >
              <span>{loading ? 'Initializing...' : 'Open test checkout'}</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Supported Rails Grid */}
      <section id="rails" className="border-t border-slate-200 bg-slate-50/70 py-20">
        <div className="mx-auto w-full max-w-[1440px] px-6 lg:px-12">
          <div className="text-xs font-bold uppercase tracking-widest text-emerald-700">
            Unified Payment Network
          </div>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
            One SDK. Every Ethiopian Rail.
          </h2>
          <p className="mt-3 max-w-2xl text-base text-slate-600">
            Stop writing separate integrations for every bank and wallet. Ethio-Pay unifies 6 major
            Ethiopian payment providers behind one consistent TypeScript API.
          </p>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {RAILS.map((rail) => (
              <div
                key={rail.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-0.5 hover:border-emerald-500 hover:shadow-lg"
              >
                <div>
                  <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                    {rail.badge}
                  </span>
                  <h3 className="mt-3 text-lg font-bold text-slate-900">{rail.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{rail.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => launchTestCheckout(rail.id)}
                  className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline"
                >
                  Test {rail.name} checkout <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Failover & OTP Architecture */}
      <section id="reliability" className="border-t border-slate-200 bg-white py-20">
        <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-12 px-6 lg:grid-cols-2 lg:px-12">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-emerald-700">
              Zero-Downtime Reliability
            </div>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
              Automatic Multi-Gateway Failover &amp; OTP Cascading
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              If Chapa or Telebirr returns a 5xx outage or times out during peak hours, Ethio-Pay
              automatically cascades the checkout to backup rails—and delivers OTPs across
              AfroMessage, GeeZ SMS, and Ethio Telecom.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-slate-700">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Constant-time HMAC-SHA256 &amp; RSA-2048 signature verification
              </li>
              <li className="flex items-center gap-2.5">
                <Zap className="h-4 w-4 text-emerald-600" />
                Sub-second failover across configured backup rails
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Redis-backed idempotency preventing duplicate charges
              </li>
            </ul>
          </div>

          <pre className="overflow-x-auto rounded-2xl bg-slate-900 p-6 font-mono text-xs leading-relaxed text-slate-100 shadow-xl">
{`const session = await payments.initialize({
  provider: 'chapa',
  fallbackProviders: ['telebirr', 'arifpay'],
  amount: 350,
  currency: 'ETB',
  reference: \`ORD-\${Date.now()}\`,
});

// Single-use constant-time OTP with SMS failover
await sms.sendOtp('0911234567', { length: 6 });`}
          </pre>
        </div>
      </section>
    </div>
  );
}

