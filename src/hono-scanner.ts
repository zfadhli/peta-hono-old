import { getRouteMeta } from './route.ts'
import type { RouteEntry, RouteScanner } from './types.ts'

export const honoScanner: RouteScanner = {
  scan(app: unknown): RouteEntry[] {
    const entries: RouteEntry[] = []

    const raw = (app as Record<string, unknown>)?.routes
    if (!Array.isArray(raw)) {
      console.warn(
        `[peta-hono] honoScanner: expected app.routes to be an array, got ${typeof raw}. ` +
        `Is this a Hono app? Provide a custom RouteScanner for other frameworks.`,
      )
      return entries
    }

    for (const r of raw) {
      const handler = (r as Record<string, unknown>).handler
      const meta = typeof handler === 'function' ? getRouteMeta(handler) : undefined
      if (meta) {
        const path = typeof (r as Record<string, unknown>).path === 'string' ? (r as Record<string, unknown>).path as string : ''
        const method = typeof (r as Record<string, unknown>).method === 'string' ? (r as Record<string, unknown>).method as string : ''
        entries.push({ path, method, config: meta })
      }
    }

    return entries
  },
}
