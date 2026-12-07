#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { SandboxServer } from '../packages/sandbox/dist/index.js';

const GREEN = '\x1b[32m';
const CYAN = '\x1b[36m';
const BOLD = '\x1b[1m';
const RESET = '\x1b[0m';

console.log(`\n${CYAN}Starting Ethio-Pay Multi-Rail Sandbox (port 4040) + Next.js Portal (port 3000)...${RESET}`);

const sandbox = new SandboxServer({
  port: 4040,
  provider: 'chapa',
  targetUrl: 'http://localhost:3000/api/webhooks/chapa',
});

const sandboxHttpServer = sandbox.app.listen(4040, () => {
  console.log(`${GREEN}✔${RESET} Sandbox Gateway listening at http://localhost:4040`);

  const nextProc = spawn('pnpm', ['--filter', '@ethio-pay/example-nextjs', 'dev'], {
    stdio: 'inherit',
    env: {
      ...process.env,
      SANDBOX_URL: 'http://localhost:4040',
      NEXT_PUBLIC_SANDBOX_URL: 'http://localhost:4040',
    },
  });

  console.log(`
${CYAN}┌───────────────────────────────────────────────────────────┐${RESET}
${CYAN}│                                                           │${RESET}
${CYAN}│   🚀  ${BOLD}Ethio-Pay Next.js + Tailwind Portal Active!${RESET}${CYAN}         │${RESET}
${CYAN}│                                                           │${RESET}
${CYAN}│   • Portal Home:       ${BOLD}${GREEN}http://localhost:3000${RESET}${CYAN}              │${RESET}
${CYAN}│   • Storefront & SDK:  ${BOLD}${GREEN}http://localhost:3000/storefront${RESET}${CYAN}   │${RESET}
${CYAN}│   • Webhook Workbench: ${BOLD}${GREEN}http://localhost:3000/workbench${RESET}${CYAN}    │${RESET}
${CYAN}│   • Developer Docs:    ${BOLD}${GREEN}http://localhost:3000/docs${RESET}${CYAN}         │${RESET}
${CYAN}│   • Sandbox API:       http://localhost:4040              │${RESET}
${CYAN}│                                                           │${RESET}
└───────────────────────────────────────────────────────────┘
`);

  const shutdown = () => {
    nextProc.kill('SIGINT');
    sandboxHttpServer.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
});
