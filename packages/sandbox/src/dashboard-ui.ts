import type { TransactionRecord, WebhookLogRecord } from './server.js';

export interface DashboardRenderContext {
  port: number;
  provider: string;
  targetUrl: string;
  transactions: TransactionRecord[];
  webhookLogs: WebhookLogRecord[];
}

/**
 * Renders the Chapa-inspired light-mode Sandbox Portal with animated hover mega-menus,
 * a "Test Your Customer Flow" hero launcher, and interactive Webhook / Security / SMS tools.
 */
export function renderSandboxDashboardHtml(ctx: DashboardRenderContext): string {
  const successRate =
    ctx.webhookLogs.length > 0
      ? Math.round(
          (ctx.webhookLogs.filter((l) => l.responseStatus === 200).length /
            ctx.webhookLogs.length) *
            100
        )
      : 100;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Ethio-Pay Sandbox — Test Your Customer Flow</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #ffffff;
      --bg-soft: #f8fafc;
      --border: #e2e8f0;
      --text: #0f172a;
      --muted: #475569;
      --subtle: #64748b;
      --green: #00b84c;
      --green-dark: #009e40;
      --green-soft: #ecfdf5;
      --navy: #0a192f;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; }
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
    }

    /* Top Navbar with Animated Hover Mega-Menus */
    .navbar {
      position: sticky;
      top: 0;
      z-index: 100;
      background: rgba(255, 255, 255, 0.96);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--border);
    }
    .nav-inner {
      width: 100%;
      max-width: 1480px;
      margin: 0 auto;
      height: 72px;
      padding: 0 48px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      position: relative;
    }
    .nav-left {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .nav-item {
      position: relative;
    }
    .nav-trigger {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 10px 14px;
      border: none;
      background: transparent;
      border-radius: 8px;
      font-family: inherit;
      font-size: 14px;
      font-weight: 500;
      color: var(--text);
      cursor: pointer;
      transition: background 0.15s, color 0.15s;
      text-decoration: none;
    }
    .nav-item:hover > .nav-trigger {
      background: #f1f5f9;
      color: var(--green-dark);
    }
    .chevron {
      font-size: 10px;
      transition: transform 0.2s ease;
    }
    .nav-item:hover .chevron {
      transform: rotate(180deg);
    }

    /* Smooth Expanding Mega-Menu Card */
    .mega-menu {
      position: absolute;
      top: calc(100% + 8px);
      left: 0;
      width: 680px;
      background: #ffffff;
      border: 1px solid var(--border);
      border-radius: 16px;
      box-shadow: 0 24px 48px -12px rgba(15, 23, 42, 0.16);
      display: grid;
      grid-template-columns: 1.45fr 1fr;
      overflow: hidden;
      opacity: 0;
      visibility: hidden;
      transform: translateY(-10px) scale(0.98);
      transform-origin: top left;
      transition: opacity 0.22s ease, transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.22s;
      pointer-events: none;
    }
    .nav-item:hover .mega-menu,
    .nav-item:focus-within .mega-menu {
      opacity: 1;
      visibility: visible;
      transform: translateY(0) scale(1);
      pointer-events: auto;
    }
    .mega-links {
      padding: 22px;
      display: grid;
      gap: 16px;
    }
    .mega-group-label {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--subtle);
      margin-bottom: 8px;
    }
    .mega-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    .mega-card {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 10px;
      border-radius: 10px;
      text-decoration: none;
      color: inherit;
      transition: background 0.15s;
    }
    .mega-card:hover {
      background: var(--bg-soft);
    }
    .mega-icon {
      width: 34px;
      height: 34px;
      flex-shrink: 0;
      border-radius: 8px;
      background: var(--green-soft);
      color: var(--green-dark);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 16px;
    }
    .mega-title {
      font-size: 13.5px;
      font-weight: 600;
      color: var(--text);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .mega-arrow { color: var(--green); font-size: 12px; }
    .mega-desc {
      font-size: 12px;
      color: var(--subtle);
      margin-top: 2px;
      line-height: 1.4;
    }
    .mega-feature {
      background: linear-gradient(160deg, #0f172a 0%, #052e16 100%);
      color: #ffffff;
      padding: 24px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .mega-feature-eyebrow {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #4ade80;
    }
    .mega-feature h4 {
      font-size: 20px;
      font-weight: 800;
      margin: 8px 0;
      line-height: 1.25;
    }
    .mega-feature p {
      font-size: 12.5px;
      color: #cbd5e1;
      line-height: 1.5;
    }
    .mega-feature-btn {
      display: inline-block;
      margin-top: 16px;
      padding: 9px 14px;
      background: var(--green);
      color: #ffffff;
      border-radius: 8px;
      font-size: 12.5px;
      font-weight: 600;
      text-decoration: none;
      text-align: center;
    }

    .brand-center {
      font-size: 20px;
      font-weight: 800;
      color: var(--green);
      letter-spacing: -0.03em;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .nav-right {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .btn-ghost {
      padding: 9px 14px;
      font-size: 14px;
      font-weight: 500;
      color: var(--text);
      text-decoration: none;
      border-radius: 8px;
    }
    .btn-ghost:hover { background: #f1f5f9; }
    .btn-cta {
      padding: 10px 18px;
      background: var(--green);
      color: #ffffff;
      font-size: 14px;
      font-weight: 600;
      border-radius: 8px;
      text-decoration: none;
      border: none;
      cursor: pointer;
      transition: background 0.15s;
    }
    .btn-cta:hover { background: var(--green-dark); }

    /* Hero Section ("TEST YOUR CUSTOMER FLOW.") */
    .hero {
      width: 100%;
      max-width: 1480px;
      margin: 0 auto;
      padding: 72px 48px 64px;
      display: grid;
      grid-template-columns: 1fr 1.25fr;
      gap: 64px;
      align-items: center;
    }
    .hero-title {
      font-size: 46px;
      font-weight: 900;
      line-height: 1.05;
      letter-spacing: -0.03em;
      color: var(--text);
      text-transform: uppercase;
      margin-bottom: 18px;
    }
    .hero-sub {
      font-size: 16px;
      color: var(--muted);
      max-width: 400px;
      margin-bottom: 20px;
    }
    .hero-link {
      font-size: 14px;
      font-weight: 600;
      color: var(--text);
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .hero-link:hover { color: var(--green-dark); }

    /* Chapa-style Split Checkout Launcher Card */
    .launcher {
      display: grid;
      grid-template-columns: 200px 1fr;
      border-radius: 14px;
      overflow: hidden;
      border: 1px solid var(--border);
      box-shadow: 0 20px 40px -15px rgba(15, 23, 42, 0.1);
      background: #ffffff;
    }
    .launcher-green {
      background: var(--green);
      color: #ffffff;
      padding: 26px 22px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .launcher-green-title {
      font-size: 20px;
      font-weight: 900;
      line-height: 1.15;
      text-transform: uppercase;
    }
    .launcher-green-brand {
      font-size: 16px;
      font-weight: 700;
      opacity: 0.95;
    }
    .launcher-body {
      padding: 26px 28px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .launcher-label {
      font-size: 13px;
      font-weight: 600;
      color: var(--subtle);
      padding-bottom: 10px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 14px;
    }
    .launcher-heading {
      font-size: 20px;
      font-weight: 700;
      line-height: 1.3;
      color: var(--text);
      margin-bottom: 14px;
    }
    .launcher-controls {
      display: flex;
      gap: 10px;
      margin-bottom: 14px;
    }
    .select-rail {
      flex: 1;
      padding: 10px 12px;
      border: 1px solid var(--border);
      border-radius: 8px;
      font-family: inherit;
      font-size: 13.5px;
      font-weight: 500;
      background: var(--bg-soft);
      color: var(--text);
    }
    .btn-launch {
      width: 100%;
      padding: 13px 18px;
      background: var(--green);
      color: #ffffff;
      border: none;
      border-radius: 8px;
      font-family: inherit;
      font-size: 14px;
      font-weight: 600;
      display: flex;
      align-items: center;
      justify-content: space-between;
      cursor: pointer;
      transition: background 0.15s;
    }
    .btn-launch:hover { background: var(--green-dark); }

    /* Workbench Section */
    .workbench {
      background: var(--bg-soft);
      border-top: 1px solid var(--border);
      padding: 48px 48px 80px;
    }
    .workbench-inner {
      width: 100%;
      max-width: 1480px;
      margin: 0 auto;
    }
    .metrics-row {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
      margin-bottom: 28px;
    }
    .metric-card {
      background: #ffffff;
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 20px;
    }
    .metric-label {
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--subtle);
    }
    .metric-val {
      font-size: 28px;
      font-weight: 800;
      color: var(--text);
      margin-top: 6px;
    }
    .panels-grid {
      display: grid;
      grid-template-columns: 1.6fr 1fr;
      gap: 24px;
    }
    .panel {
      background: #ffffff;
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 24px;
      margin-bottom: 24px;
    }
    .panel-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-bottom: 14px;
      margin-bottom: 16px;
      border-bottom: 1px solid var(--border);
    }
    .panel-title { font-size: 16px; font-weight: 700; }
    .panel-sub { font-size: 12.5px; color: var(--subtle); }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th {
      text-align: left;
      padding: 10px 8px;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--subtle);
      border-bottom: 1px solid var(--border);
    }
    td {
      padding: 12px 8px;
      border-bottom: 1px solid #f1f5f9;
      font-family: 'JetBrains Mono', monospace;
      font-size: 12.5px;
    }
    .pill {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 700;
      background: #f1f5f9;
      color: var(--text);
    }
    .pill-ok { background: var(--green-soft); color: var(--green-dark); }
    .pill-err { background: #fef2f2; color: #dc2626; }
    .btn-sm {
      padding: 6px 11px;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: #ffffff;
      color: var(--text);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn-sm:hover { border-color: var(--green); color: var(--green-dark); }
    .btn-sm-green {
      background: var(--green);
      border-color: var(--green);
      color: #ffffff;
    }
    .btn-sm-green:hover { background: var(--green-dark); color: #ffffff; }
    .lab-box {
      background: var(--bg-soft);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 14px;
      margin-bottom: 12px;
    }
    .lab-box h4 { font-size: 13.5px; font-weight: 700; margin-bottom: 4px; }
    .lab-box p { font-size: 12.5px; color: var(--muted); margin-bottom: 10px; }
    .input-clean {
      width: 100%;
      padding: 10px 12px;
      border: 1px solid var(--border);
      border-radius: 8px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 13px;
      margin-bottom: 10px;
    }

    /* Multi-Section Landing Content (Chapa-style scroll depth) */
    .section-band {
      width: 100%;
      max-width: 1480px;
      margin: 0 auto;
      padding: 72px 48px;
      border-top: 1px solid var(--border);
    }
    .section-eyebrow {
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--green-dark);
      margin-bottom: 10px;
    }
    .section-h2 {
      font-size: 32px;
      font-weight: 800;
      letter-spacing: -0.025em;
      color: var(--text);
      margin-bottom: 12px;
    }
    .section-lead {
      font-size: 16px;
      color: var(--muted);
      max-width: 660px;
      margin-bottom: 36px;
    }
    .rails-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 20px;
    }
    .rail-card {
      background: #ffffff;
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 24px;
      transition: border-color 0.15s, box-shadow 0.15s, transform 0.15s;
    }
    .rail-card:hover {
      border-color: var(--green);
      box-shadow: 0 12px 28px -10px rgba(15, 23, 42, 0.08);
      transform: translateY(-2px);
    }
    .rail-badge {
      display: inline-block;
      font-size: 11px;
      font-weight: 700;
      padding: 3px 9px;
      border-radius: 999px;
      background: var(--green-soft);
      color: var(--green-dark);
      margin-bottom: 12px;
    }
    .rail-card h3 { font-size: 17px; font-weight: 700; margin-bottom: 6px; }
    .rail-card p { font-size: 13.5px; color: var(--muted); margin-bottom: 16px; }
    .rail-test-btn {
      background: none;
      border: none;
      font-family: inherit;
      font-size: 13px;
      font-weight: 600;
      color: var(--green-dark);
      cursor: pointer;
      padding: 0;
    }
    .rail-test-btn:hover { text-decoration: underline; }

    .split-feature {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 48px;
      align-items: center;
    }
    .code-panel {
      background: #0f172a;
      color: #e2e8f0;
      border-radius: 14px;
      padding: 22px 24px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 12.5px;
      line-height: 1.65;
      overflow-x: auto;
      box-shadow: 0 20px 40px -15px rgba(15, 23, 42, 0.2);
    }
    .cta-banner {
      width: 100%;
      max-width: 1480px;
      margin: 0 auto 72px;
      padding: 48px 48px;
      background: linear-gradient(135deg, #052e16 0%, #0f172a 100%);
      border-radius: 20px;
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 24px;
      flex-wrap: wrap;
    }
    .cta-banner h2 { font-size: 28px; font-weight: 800; margin-bottom: 8px; }
    .cta-banner p { color: #cbd5e1; font-size: 15px; max-width: 560px; }

    /* Chapa-style Dark Navy Footer */
    .footer {
      background: var(--navy);
      color: #cbd5e1;
      padding: 64px 48px 48px;
    }
    .footer-inner {
      width: 100%;
      max-width: 1480px;
      margin: 0 auto;
      display: grid;
      grid-template-columns: 1.5fr repeat(4, 1fr);
      gap: 32px;
    }
    .view-panel { display: none; }
    .view-panel.active { display: block; }
    .footer-brand {
      font-size: 20px;
      font-weight: 800;
      color: var(--green);
      margin-bottom: 12px;
    }
    .footer-lead {
      font-size: 16px;
      font-weight: 700;
      color: #ffffff;
      margin-bottom: 10px;
      line-height: 1.35;
    }
    .footer-col h5 {
      font-size: 13px;
      font-weight: 700;
      color: #ffffff;
      margin-bottom: 14px;
    }
    .footer-col a {
      display: block;
      color: #94a3b8;
      text-decoration: none;
      font-size: 13px;
      margin-bottom: 8px;
    }
    .footer-col a:hover { color: #ffffff; }

    @media (max-width: 960px) {
      .hero { grid-template-columns: 1fr; }
      .launcher { grid-template-columns: 1fr; }
      .rails-grid { grid-template-columns: 1fr; }
      .split-feature { grid-template-columns: 1fr; }
      .metrics-row { grid-template-columns: repeat(2, 1fr); }
      .panels-grid { grid-template-columns: 1fr; }
      .footer-inner { grid-template-columns: 1fr 1fr; }
      .mega-menu { width: 92vw; grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <header class="navbar">
    <div class="nav-inner">
      <div class="nav-left">
        <div class="nav-item">
          <button class="nav-trigger" type="button">Products <span class="chevron">▾</span></button>
          <div class="mega-menu">
            <div class="mega-links">
              <div>
                <div class="mega-group-label">Payment &amp; Messaging</div>
                <div class="mega-grid">
                  <a class="mega-card" href="#workbench">
                    <div class="mega-icon">💳</div>
                    <div>
                      <div class="mega-title">Unified Checkout <span class="mega-arrow">↗</span></div>
                      <div class="mega-desc">One SDK across Chapa, Telebirr, CBE Birr, ArifPay, SantimPay &amp; Awash.</div>
                    </div>
                  </a>
                  <a class="mega-card" href="#sms-lab">
                    <div class="mega-icon">📱</div>
                    <div>
                      <div class="mega-title">SMS &amp; OTP Engine <span class="mega-arrow">↗</span></div>
                      <div class="mega-desc">Cascading OTPs via AfroMessage, GeeZ SMS &amp; Ethio Telecom.</div>
                    </div>
                  </a>
                  <a class="mega-card" href="#workbench">
                    <div class="mega-icon">⚡</div>
                    <div>
                      <div class="mega-title">Smart Failover <span class="mega-arrow">↗</span></div>
                      <div class="mega-desc">Zero-downtime routing when a bank rail times out.</div>
                    </div>
                  </a>
                  <a class="mega-card" href="http://localhost:3000/client-demo">
                    <div class="mega-icon">🧩</div>
                    <div>
                      <div class="mega-title">Browser Client SDK <span class="mega-arrow">↗</span></div>
                      <div class="mega-desc">Embedded Stripe-style Checkout Modal for React &amp; Next.js.</div>
                    </div>
                  </a>
                </div>
              </div>
            </div>
            <div class="mega-feature">
              <div>
                <div class="mega-feature-eyebrow">Ethio-Pay v1.0.0</div>
                <h4>Multi-Rail Infrastructure</h4>
                <p>Accept payments across 6 Ethiopian providers without vendor lock-in.</p>
              </div>
              <a class="mega-feature-btn" href="#hero-launcher">Try Live Sandbox →</a>
            </div>
          </div>
        </div>

        <div class="nav-item">
          <button class="nav-trigger" type="button">Developers <span class="chevron">▾</span></button>
          <div class="mega-menu">
            <div class="mega-links">
              <div>
                <div class="mega-group-label">Documentation &amp; Guides</div>
                <div class="mega-grid">
                  <a class="mega-card" href="http://localhost:3000/docs">
                    <div class="mega-icon">📘</div>
                    <div>
                      <div class="mega-title">API &amp; SDK Docs <span class="mega-arrow">↗</span></div>
                      <div class="mega-desc">Complete reference for payments, failover, webhooks, and OTPs.</div>
                    </div>
                  </a>
                  <a class="mega-card" href="http://localhost:3000/docs">
                    <div class="mega-icon">🚀</div>
                    <div>
                      <div class="mega-title">Quickstart Guide <span class="mega-arrow">↗</span></div>
                      <div class="mega-desc">Step-by-step setup to go live in minutes.</div>
                    </div>
                  </a>
                </div>
              </div>
              <div>
                <div class="mega-group-label">Developer Tools</div>
                <div class="mega-grid">
                  <a class="mega-card" href="#security-lab">
                    <div class="mega-icon">🛡️</div>
                    <div>
                      <div class="mega-title">Security Attack Lab <span class="mega-arrow">↗</span></div>
                      <div class="mega-desc">Test tampered HMAC/RSA signatures and latency injection.</div>
                    </div>
                  </a>
                  <a class="mega-card" href="/api/telebirr/public-key" target="_blank">
                    <div class="mega-icon">🔑</div>
                    <div>
                      <div class="mega-title">Telebirr RSA Key <span class="mega-arrow">↗</span></div>
                      <div class="mega-desc">Inspect active ephemeral RSA-2048 public key.</div>
                    </div>
                  </a>
                </div>
              </div>
            </div>
            <div class="mega-feature">
              <div>
                <div class="mega-feature-eyebrow">Developers</div>
                <h4>100% Offline Sandbox</h4>
                <p>Test every gateway, webhook signature, and replay locally—no credentials needed.</p>
              </div>
              <a class="mega-feature-btn" href="http://localhost:3000/docs">Read Docs →</a>
            </div>
          </div>
        </div>

        <div class="nav-item">
          <a class="nav-trigger" href="#workbench" onclick="showView('workbench');return false;">Orders &amp; Logs</a>
        </div>
        <div class="nav-item">
          <a class="nav-trigger" href="#security-lab" onclick="showView('workbench','security-lab');return false;">Security Lab</a>
        </div>
        <div class="nav-item">
          <a class="nav-trigger" href="http://localhost:3000/docs">Docs</a>
        </div>
      </div>

      <a class="brand-center" href="/" onclick="showView('home');return false;">ethio-pay</a>

      <div class="nav-right">
        <a class="btn-ghost" href="http://localhost:3000">Storefront</a>
        <a class="btn-cta" href="http://localhost:3000/client-demo">Client SDK Demo</a>
      </div>
    </div>
  </header>

  <div id="view-home" class="view-panel active">
  <section class="hero" id="hero-launcher">
    <div>
      <h1 class="hero-title">Test Your<br />Customer<br />Flow.</h1>
      <p class="hero-sub">
        Open a real Ethio-Pay multi-rail checkout in sandbox mode across Chapa, Telebirr, CBE Birr, ArifPay, SantimPay, or Awash Birr. No account or money required.
      </p>
      <a class="hero-link" href="http://localhost:3000/docs">Read the integration docs ↗</a>
    </div>

    <div class="launcher">
      <div class="launcher-green">
        <div class="launcher-green-title">Test<br />Checkout.</div>
        <div class="launcher-green-brand">ethio-pay</div>
      </div>
      <div class="launcher-body">
        <div>
          <div class="launcher-label">Ethio-Pay Multi-Rail Checkout</div>
          <div class="launcher-heading">See the payment flow from your customer's side.</div>
          <div class="launcher-controls">
            <select id="hero-provider" class="select-rail">
              <option value="chapa">Chapa (Cards &amp; Wallets)</option>
              <option value="telebirr">Telebirr (Fabric H5 / RSA)</option>
              <option value="cbebirr">CBE Birr (Direct Bank)</option>
              <option value="arifpay">ArifPay (Gateway PSO)</option>
              <option value="santimpay">SantimPay (Instant QR)</option>
              <option value="awashbirr">Awash Birr (Wallet)</option>
            </select>
          </div>
        </div>
        <button class="btn-launch" type="button" onclick="launchQuickCheckout()">
          <span>Open test checkout</span>
          <span>↗</span>
        </button>
      </div>
    </div>
  </section>

  <section class="section-band" id="rails">
    <div class="section-eyebrow">Unified Payment Network</div>
    <h2 class="section-h2">One SDK. Every Ethiopian Rail.</h2>
    <p class="section-lead">
      Stop writing separate integrations for every bank and wallet. Ethio-Pay unifies 6 major Ethiopian payment providers behind one consistent API—so you can switch or combine rails with zero code rewrites.
    </p>
    <div class="rails-grid">
      <div class="rail-card">
        <span class="rail-badge">HMAC-SHA256</span>
        <h3>Chapa</h3>
        <p>Cards, mobile wallets, and refunds via Chapa's hosted checkout and verified webhooks.</p>
        <button class="rail-test-btn" type="button" onclick="launchProvider('chapa')">Test Chapa checkout ↗</button>
      </div>
      <div class="rail-card">
        <span class="rail-badge">RSA-2048 OAEP</span>
        <h3>Telebirr</h3>
        <p>Fabric H5 checkout and QueryOrder with automatic RSA-2048 encryption &amp; canonical signing.</p>
        <button class="rail-test-btn" type="button" onclick="launchProvider('telebirr')">Test Telebirr checkout ↗</button>
      </div>
      <div class="rail-card">
        <span class="rail-badge">Bank Direct</span>
        <h3>CBE Birr</h3>
        <p>Direct Commercial Bank of Ethiopia integration to eliminate 2%–3.5% aggregator fees.</p>
        <button class="rail-test-btn" type="button" onclick="launchProvider('cbebirr')">Test CBE Birr checkout ↗</button>
      </div>
      <div class="rail-card">
        <span class="rail-badge">PSO Rail</span>
        <h3>ArifPay</h3>
        <p>Licensed Payment System Operator checkout sessions and instant status verification.</p>
        <button class="rail-test-btn" type="button" onclick="launchProvider('arifpay')">Test ArifPay checkout ↗</button>
      </div>
      <div class="rail-card">
        <span class="rail-badge">Instant QR</span>
        <h3>SantimPay</h3>
        <p>Fast QR and direct bank checkout with normalized webhook event parsing.</p>
        <button class="rail-test-btn" type="button" onclick="launchProvider('santimpay')">Test SantimPay checkout ↗</button>
      </div>
      <div class="rail-card">
        <span class="rail-badge">Mobile Wallet</span>
        <h3>Awash Birr</h3>
        <p>Awash International Bank digital wallet checkout and transaction verification.</p>
        <button class="rail-test-btn" type="button" onclick="launchProvider('awashbirr')">Test Awash Birr checkout ↗</button>
      </div>
    </div>
  </section>

  <section class="section-band" id="reliability">
    <div class="split-feature">
      <div>
        <div class="section-eyebrow">Zero-Downtime Architecture</div>
        <h2 class="section-h2">Automatic Multi-Gateway Failover &amp; OTP Cascading</h2>
        <p class="section-lead" style="margin-bottom:20px;">
          If Chapa or Telebirr experiences a 500 outage or timeout during peak hours, Ethio-Pay automatically routes the checkout to your backup rail—and cascades OTP SMS across AfroMessage, GeeZ SMS, and Ethio Telecom.
        </p>
        <a class="hero-link" href="http://localhost:3000/docs">Explore failover &amp; SMS docs ↗</a>
      </div>
      <pre class="code-panel">const session = await payments.initialize({
  provider: 'chapa',
  fallbackProviders: ['telebirr', 'arifpay'],
  amount: 350,
  currency: 'ETB',
  reference: \`ORD-\${Date.now()}\`,
});

// Constant-time OTP with automatic SMS failover
await sms.sendOtp('0911234567', { length: 6 });</pre>
    </div>
  </section>

  <div style="padding: 56px 48px 0;">
    <div class="cta-banner">
      <div>
        <h2>Ready to build with Ethio-Pay?</h2>
        <p>Install <code>ethio-pay</code> on your backend and <code>@ethio-pay/client</code> in your browser app, or open the Workbench to inspect webhooks &amp; test attacks.</p>
      </div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;">
        <button class="btn-cta" type="button" onclick="showView('workbench')">Open Webhook Workbench</button>
        <a class="btn-ghost" style="background:rgba(255,255,255,0.1);color:#fff;" href="http://localhost:3000/docs">Read Docs ↗</a>
      </div>
    </div>
  </div>
  </div>

  <div id="view-workbench" class="view-panel">
  <section class="workbench" id="workbench">
    <div class="workbench-inner">
      <div class="metrics-row">
        <div class="metric-card">
          <div class="metric-label">Active Orders</div>
          <div class="metric-val">${ctx.transactions.length}</div>
        </div>
        <div class="metric-card">
          <div class="metric-label">Webhooks Dispatched</div>
          <div class="metric-val">${ctx.webhookLogs.length}</div>
        </div>
        <div class="metric-card">
          <div class="metric-label">Delivery Success</div>
          <div class="metric-val" style="color: var(--green-dark);">${successRate}%</div>
        </div>
        <div class="metric-card">
          <div class="metric-label">Simulated Rails</div>
          <div class="metric-val">6 + 3 SMS</div>
        </div>
      </div>

      <div class="panels-grid">
        <div>
          <div class="panel">
            <div class="panel-head">
              <div class="panel-title">Active Orders</div>
              <div class="panel-sub">Target: <code>${ctx.targetUrl}</code></div>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Provider</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Simulate</th>
                </tr>
              </thead>
              <tbody>
                ${
                  ctx.transactions.length > 0
                    ? ctx.transactions
                        .map(
                          (tx) => `
                  <tr>
                    <td><strong>${tx.reference}</strong></td>
                    <td><span class="pill">${(tx.provider || 'chapa').toUpperCase()}</span></td>
                    <td>${tx.amount} ${tx.currency}</td>
                    <td><span class="pill ${tx.status === 'SUCCEEDED' ? 'pill-ok' : tx.status === 'FAILED' ? 'pill-err' : ''}">${tx.status}</span></td>
                    <td>
                      <button class="btn-sm btn-sm-green" onclick="triggerManual('${tx.reference}', 'SUCCEEDED')">Send Success</button>
                    </td>
                  </tr>`
                        )
                        .join('')
                    : `<tr><td colspan="5" style="text-align:center;color:var(--subtle);padding:24px;">No orders yet. Click "Open test checkout" above to create one.</td></tr>`
                }
              </tbody>
            </table>
          </div>

          <div class="panel">
            <div class="panel-head">
              <div class="panel-title">Webhook Delivery Log</div>
              <div class="panel-sub">One-click replay &amp; latency trace</div>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Reference</th>
                  <th>Response</th>
                  <th>Replay</th>
                </tr>
              </thead>
              <tbody>
                ${
                  ctx.webhookLogs.length > 0
                    ? ctx.webhookLogs
                        .slice(0, 8)
                        .map(
                          (log) => `
                  <tr>
                    <td>${new Date(log.timestamp).toLocaleTimeString()}</td>
                    <td>${log.reference}</td>
                    <td><span class="pill ${log.responseStatus === 200 ? 'pill-ok' : 'pill-err'}">HTTP ${log.responseStatus} (${log.executionTimeMs || 10}ms)</span></td>
                    <td><button class="btn-sm" onclick="replayLog('${log.id}')">Replay</button></td>
                  </tr>`
                        )
                        .join('')
                    : `<tr><td colspan="4" style="text-align:center;color:var(--subtle);padding:24px;">No webhooks dispatched yet.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <div class="panel" id="security-lab">
            <div class="panel-head">
              <div class="panel-title">Security Attack Lab</div>
              <div class="panel-sub">Verify backend defenses</div>
            </div>
            <div class="lab-box">
              <h4>1. Forged Signature Attack</h4>
              <p>Dispatches a payload with a tampered HMAC/RSA signature. Your server should return HTTP 400.</p>
              <button class="btn-sm" style="width:100%;" onclick="triggerAttack(true)">Test Tampered Signature</button>
            </div>
            <div class="lab-box">
              <h4>2. Timeout Injection (3,000ms)</h4>
              <p>Simulates slow bank network lag to verify your webhook timeout handling.</p>
              <button class="btn-sm" style="width:100%;" onclick="triggerAttack(false, 3000)">Inject 3,000ms Latency</button>
            </div>
          </div>

          <div class="panel" id="sms-lab">
            <div class="panel-head">
              <div class="panel-title">SMS &amp; OTP Simulator</div>
              <div class="panel-sub">AfroMessage • GeeZ • Ethio Telecom</div>
            </div>
            <input type="text" id="sms-phone" class="input-clean" value="0911234567" />
            <button class="btn-sm btn-sm-green" style="width:100%;padding:10px;" onclick="testSms()">Dispatch Test SMS OTP</button>
          </div>
        </div>
      </div>
    </div>
  </section>
  </div>

  <footer class="footer">
    <div class="footer-inner">
      <div>
        <div class="footer-brand">ethio-pay</div>
        <div class="footer-lead">Developer reliability infrastructure for Ethiopian commerce.</div>
        <div style="font-size:12.5px;color:#94a3b8;">Port ${ctx.port} • Sandbox v1.0.0</div>
      </div>
      <div class="footer-col">
        <h5>Products</h5>
        <a href="#hero-launcher">Unified Checkout</a>
        <a href="#sms-lab">SMS &amp; OTP Engine</a>
        <a href="#workbench">Multi-Rail Failover</a>
        <a href="http://localhost:3000/client-demo">Client SDK</a>
      </div>
      <div class="footer-col">
        <h5>Developers</h5>
        <a href="http://localhost:3000/docs">Documentation</a>
        <a href="#security-lab">Security Lab</a>
        <a href="/api/telebirr/public-key" target="_blank">Telebirr Public Key</a>
        <a href="https://github.com/Masud-Wubetu/Ethio-Pay" target="_blank">GitHub</a>
      </div>
      <div class="footer-col">
        <h5>Providers</h5>
        <a href="#hero-launcher">Chapa &amp; Telebirr</a>
        <a href="#hero-launcher">CBE Birr</a>
        <a href="#hero-launcher">ArifPay &amp; SantimPay</a>
        <a href="#hero-launcher">Awash Birr</a>
      </div>
      <div class="footer-col">
        <h5>Resources</h5>
        <a href="https://www.npmjs.com/package/ethio-pay" target="_blank">NPM Package</a>
        <a href="http://localhost:3000">Storefront Demo</a>
      </div>
    </div>
  </footer>

  <script>
    function showView(viewId, scrollTargetId) {
      document.querySelectorAll('.view-panel').forEach((el) => el.classList.remove('active'));
      const target = document.getElementById('view-' + viewId);
      if (target) target.classList.add('active');
      if (scrollTargetId) {
        setTimeout(() => {
          document.getElementById(scrollTargetId)?.scrollIntoView({ behavior: 'smooth' });
        }, 50);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }

    async function launchProvider(provider) {
      document.getElementById('hero-provider').value = provider;
      await launchQuickCheckout();
    }

    async function launchQuickCheckout() {
      const provider = document.getElementById('hero-provider').value;
      const res = await fetch('/api/sandbox/quick-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, amount: 350 })
      });
      const json = await res.json();
      if (json.checkoutUrl) {
        window.location.href = json.checkoutUrl;
      }
    }

    async function triggerManual(ref, status) {
      await fetch('/api/trigger-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference: ref, status: status })
      });
      window.location.reload();
    }

    async function replayLog(id) {
      const res = await fetch('/api/logs/' + id + '/replay', { method: 'POST' });
      const data = await res.json();
      alert('Webhook replayed! HTTP Response: ' + data.log.responseStatus);
      window.location.reload();
    }

    async function triggerAttack(tamper, delayMs = 0) {
      const res = await fetch('/api/trigger-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reference: 'ATTACK-' + Date.now(),
          status: 'SUCCEEDED',
          tamperSignature: tamper,
          delayMs: delayMs
        })
      });
      const data = await res.json();
      alert('Attack webhook dispatched! Target responded: HTTP ' + data.responseStatus);
      window.location.reload();
    }

    async function testSms() {
      const phone = document.getElementById('sms-phone').value;
      const res = await fetch('/api/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: phone, message: 'Your Ethio-Pay test OTP is 123456' })
      });
      if (res.ok) {
        alert('Simulated SMS OTP dispatched to ' + phone + '!');
      }
    }
  </script>
</body>
</html>`;
}
