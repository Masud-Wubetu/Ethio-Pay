import Link from 'next/link';

export function Footer() {
  return (
    <footer className="bg-[#0a192f] text-slate-300">
      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-2 gap-10 px-6 py-16 lg:grid-cols-[1.5fr_repeat(4,1fr)] lg:px-12">
        <div>
          <div className="text-xl font-black tracking-tight text-emerald-500">ethio-pay</div>
          <p className="mt-3 text-base font-bold leading-snug text-white">
            Developer reliability infrastructure for Ethiopian commerce.
          </p>
          <p className="mt-2 text-xs text-slate-400">MIT Open Source • v1.0.0</p>
        </div>

        <div className="space-y-2.5 text-sm">
          <h5 className="font-bold text-white">Products</h5>
          <Link href="/#rails" className="block text-slate-400 hover:text-white">
            Unified Checkout
          </Link>
          <Link href="/workbench" className="block text-slate-400 hover:text-white">
            SMS &amp; OTP Engine
          </Link>
          <Link href="/#reliability" className="block text-slate-400 hover:text-white">
            Multi-Rail Failover
          </Link>
          <Link href="/storefront" className="block text-slate-400 hover:text-white">
            Client SDK Modal
          </Link>
        </div>

        <div className="space-y-2.5 text-sm">
          <h5 className="font-bold text-white">Developers</h5>
          <Link href="/docs" className="block text-slate-400 hover:text-white">
            Documentation
          </Link>
          <Link href="/workbench" className="block text-slate-400 hover:text-white">
            Webhook Workbench
          </Link>
          <Link href="/workbench#security" className="block text-slate-400 hover:text-white">
            Security Attack Lab
          </Link>
          <a
            href="https://github.com/Masud-Wubetu/Ethio-Pay"
            target="_blank"
            rel="noopener noreferrer"
            className="block text-slate-400 hover:text-white"
          >
            GitHub
          </a>
        </div>

        <div className="space-y-2.5 text-sm">
          <h5 className="font-bold text-white">Payment Rails</h5>
          <Link href="/#rails" className="block text-slate-400 hover:text-white">
            Chapa &amp; Telebirr
          </Link>
          <Link href="/#rails" className="block text-slate-400 hover:text-white">
            CBE Birr Direct
          </Link>
          <Link href="/#rails" className="block text-slate-400 hover:text-white">
            ArifPay &amp; SantimPay
          </Link>
          <Link href="/#rails" className="block text-slate-400 hover:text-white">
            Awash Birr
          </Link>
        </div>

        <div className="space-y-2.5 text-sm">
          <h5 className="font-bold text-white">Resources</h5>
          <a
            href="https://www.npmjs.com/package/ethio-pay"
            target="_blank"
            rel="noopener noreferrer"
            className="block text-slate-400 hover:text-white"
          >
            NPM Registry
          </a>
          <Link href="/storefront" className="block text-slate-400 hover:text-white">
            Storefront Demo
          </Link>
        </div>
      </div>
    </footer>
  );
}

