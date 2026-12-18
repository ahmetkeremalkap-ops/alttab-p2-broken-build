import { execSync } from 'child_process'
import fs from 'fs'
import path from 'path'

// Her test koşusunda temiz bir test veritabanı (prisma/test.db) oluşturur.
export default function setup() {
  const dbFile = path.resolve(__dirname, '../prisma/test.db')
  fs.rmSync(dbFile, { force: true })
  fs.rmSync(dbFile + '-journal', { force: true })
  execSync('npx prisma db push --skip-generate', {
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
    stdio: 'ignore',
  })
}
