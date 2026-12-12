import { spawnSync } from 'node:child_process';

// Preview deployments never need or receive the production database credentials.
const commands = process.env.VERCEL_ENV === 'production'
    ? [['db:migrate'], ['build']]
    : [['build']];

for (const args of commands) {
    const result = spawnSync('pnpm', args, { stdio: 'inherit', env: process.env });
    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(result.status ?? 1);
}
