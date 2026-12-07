'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  CreditCard,
  Layers,
  MessageSquare,
  Rocket,
  ShieldAlert,
  Terminal,
  Zap,
} from 'lucide-react';

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-[72px] w-full max-w-[1440px] items-center justify-between px-6 lg:px-12">
        <div className="flex items-center gap-1">
          {/* Products Mega-Menu */}
          <div className="group relative">
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium text-slate-800 transition hover:bg-slate-100 hover:text-emerald-700"
            >
              <span>Products</span>
              <ChevronDown className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-180" />
            </button>
            <div className="pointer-events-none invisible absolute left-0 top-[calc(100%+8px)] grid w-[680px] origin-top-left -translate-y-2 scale-[0.98] grid-cols-[1.45fr_1fr] overflow-hidden rounded-2xl border border-slate-200 bg-white opacity-0 shadow-2xl transition-all duration-200 group-hover:pointer-events-auto group-hover:visible group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100">
              <div className="p-5">
                <div className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Payment &amp; Messaging
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/#rails"
                    className="flex items-start gap-3 rounded-xl p-2.5 transition hover:bg-slate-50"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                      <CreditCard className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="flex items-center gap-1 text-sm font-semibold text-slate-900">
                        Unified Checkout <ArrowUpRight className="h-3 w-3 text-emerald-600" />
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        6 Ethiopian bank &amp; wallet rails via one SDK.
                      </p>
                    </div>
                  </Link>
                  <Link
                    href="/workbench"
                    className="flex items-start gap-3 rounded-xl p-2.5 transition hover:bg-slate-50"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                      <MessageSquare className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="flex items-center gap-1 text-sm font-semibold text-slate-900">
                        SMS &amp; OTP Engine <ArrowUpRight className="h-3 w-3 text-emerald-600" />
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        AfroMessage, GeeZ SMS &amp; Ethio Telecom failover.
                      </p>
                    </div>
                  </Link>
                  <Link
                    href="/#reliability"
                    className="flex items-start gap-3 rounded-xl p-2.5 transition hover:bg-slate-50"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                      <Zap className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="flex items-center gap-1 text-sm font-semibold text-slate-900">
                        Smart Failover <ArrowUpRight className="h-3 w-3 text-emerald-600" />
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Zero-downtime cascading on gateway 5xx/timeouts.
                      </p>
                    </div>
                  </Link>
                  <Link
                    href="/storefront"
                    className="flex items-start gap-3 rounded-xl p-2.5 transition hover:bg-slate-50"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                      <Layers className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="flex items-center gap-1 text-sm font-semibold text-slate-900">
                        Client SDK Modal <ArrowUpRight className="h-3 w-3 text-emerald-600" />
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Embedded browser checkout widget &amp; polling.
                      </p>
                    </div>
                  </Link>
                </div>
              </div>
              <div className="flex flex-col justify-between bg-gradient-to-br from-slate-900 to-emerald-950 p-6 text-white">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                    Ethio-Pay v1.0.0
                  </span>
                  <h4 className="mt-2 text-xl font-extrabold leading-tight">
                    Multi-Rail Infrastructure
                  </h4>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    Accept payments across 6 Ethiopian providers without vendor lock-in.
                  </p>
                </div>
                <Link
                  href="/storefront"
                  className="mt-4 inline-block rounded-lg bg-emerald-600 px-3.5 py-2 text-center text-xs font-semibold text-white transition hover:bg-emerald-500"
                >
                  Open Storefront Demo →
                </Link>
              </div>
            </div>
          </div>

          {/* Developers Mega-Menu */}
          <div className="group relative">
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium text-slate-800 transition hover:bg-slate-100 hover:text-emerald-700"
            >
              <span>Developers</span>
              <ChevronDown className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-180" />
            </button>
            <div className="pointer-events-none invisible absolute left-0 top-[calc(100%+8px)] grid w-[680px] origin-top-left -translate-y-2 scale-[0.98] grid-cols-[1.45fr_1fr] overflow-hidden rounded-2xl border border-slate-200 bg-white opacity-0 shadow-2xl transition-all duration-200 group-hover:pointer-events-auto group-hover:visible group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100">
              <div className="p-5">
                <div className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Documentation &amp; Tools
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/docs"
                    className="flex items-start gap-3 rounded-xl p-2.5 transition hover:bg-slate-50"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                      <BookOpen className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="flex items-center gap-1 text-sm font-semibold text-slate-900">
                        API &amp; SDK Docs <ArrowUpRight className="h-3 w-3 text-emerald-600" />
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Guides for payments, failover, and webhooks.
                      </p>
                    </div>
                  </Link>
                  <Link
                    href="/docs#quickstart"
                    className="flex items-start gap-3 rounded-xl p-2.5 transition hover:bg-slate-50"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                      <Rocket className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="flex items-center gap-1 text-sm font-semibold text-slate-900">
                        Quickstart <ArrowUpRight className="h-3 w-3 text-emerald-600" />
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Go from zero to live checkout in 5 minutes.
                      </p>
                    </div>
                  </Link>
                  <Link
                    href="/workbench"
                    className="flex items-start gap-3 rounded-xl p-2.5 transition hover:bg-slate-50"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                      <Terminal className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="flex items-center gap-1 text-sm font-semibold text-slate-900">
                        Webhook Workbench <ArrowUpRight className="h-3 w-3 text-emerald-600" />
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Inspect deliveries &amp; replay webhooks.
                      </p>
                    </div>
                  </Link>
                  <Link
                    href="/workbench#security"
                    className="flex items-start gap-3 rounded-xl p-2.5 transition hover:bg-slate-50"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                      <ShieldAlert className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="flex items-center gap-1 text-sm font-semibold text-slate-900">
                        Security Attack Lab <ArrowUpRight className="h-3 w-3 text-emerald-600" />
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Test forged signatures &amp; latency injection.
                      </p>
                    </div>
                  </Link>
                </div>
              </div>
              <div className="flex flex-col justify-between bg-gradient-to-br from-slate-900 to-emerald-950 p-6 text-white">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                    Developers
                  </span>
                  <h4 className="mt-2 text-xl font-extrabold leading-tight">100% Offline Sandbox</h4>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    Test every gateway, RSA signing, and replay locally without waiting for credentials.
                  </p>
                </div>
                <Link
                  href="/docs"
                  className="mt-4 inline-block rounded-lg bg-emerald-600 px-3.5 py-2 text-center text-xs font-semibold text-white transition hover:bg-emerald-500"
                >
                  Explore Docs →
                </Link>
              </div>
            </div>
          </div>

          <Link
            href="/workbench"
            className={`rounded-lg px-3.5 py-2 text-sm font-medium transition hover:bg-slate-100 ${
              pathname === '/workbench' ? 'text-emerald-600 font-semibold' : 'text-slate-700'
            }`}
          >
            Workbench
          </Link>
          <Link
            href="/docs"
            className={`rounded-lg px-3.5 py-2 text-sm font-medium transition hover:bg-slate-100 ${
              pathname === '/docs' ? 'text-emerald-600 font-semibold' : 'text-slate-700'
            }`}
          >
            Docs
          </Link>
        </div>

        <Link
          href="/"
          className="text-xl font-black tracking-tight text-emerald-600"
        >
          ethio-pay
        </Link>

        <div className="flex items-center gap-3">
          <a
            href="https://github.com/Masud-Wubetu/Ethio-Pay"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 sm:inline-block"
          >
            GitHub
          </a>
          <Link
            href="/storefront"
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            Live Storefront
          </Link>
        </div>
      </div>
    </header>
  );
}

