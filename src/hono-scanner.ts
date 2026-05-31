import { getRouteMeta } from './route.ts'
import type { RouteEntry, RouteScanner } from './types.ts'

export const honoScanner: RouteScanner = {
  scan(app: unknown): RouteEntry[] {
    const entries: RouteEntry[] = []
    const routes = (app as Record<string, unknown>)?.routes
    if (!Array.isArray(routes)) return entries
    for (const r of routes) {
      const route = r as { path: string; method: string; handler: unknown }
      const meta = getRouteMeta(route.handler)
      if (meta) entries.push({ path: route.path, method: route.method, config: meta })
    }
    return entries
  },
}
