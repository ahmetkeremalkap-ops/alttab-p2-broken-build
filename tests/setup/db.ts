import { execSync } from 'node:child_process'

// Testler gerçek veritabanına değil, prisma/test.db'ye yazar (vitest.config.ts -> test.env)
export default function setup() {
  execSync('npx prisma db push --force-reset --skip-generate', {
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
    stdio: 'ignore',
  })
}
