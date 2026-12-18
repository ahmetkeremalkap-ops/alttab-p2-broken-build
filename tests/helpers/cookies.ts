// next/headers cookies() için test içi sahte çerez kutusu.
// Kullanım: vi.mock('next/headers', () => import('./helpers/cookies'))
const jar = new Map<string, string>()

export const cookieJar = jar

export async function cookies() {
  return {
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) as string } : undefined),
    set: (name: string, value: string) => {
      jar.set(name, value)
    },
    delete: (name: string) => {
      jar.delete(name)
    },
  }
}

export async function headers() {
  return new Headers()
}
