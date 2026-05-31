# peta-hono

OpenAPI + [Scalar](https://scalar.com) docs for [Hono](https://hono.dev), powered by [Standard Schema](https://standardschema.dev).

Define routes once with Standard Schema types (ArkType, Zod, Valibot) — get an OpenAPI 3.1 spec, auto-generated request validation, and an interactive API reference UI.

## Features

- **Standard Schema first** — works with any Standard Schema library (ArkType built-in)
- **Auto-validation** — schemas from `defineRoute()` generate runtime validators. Invalid requests return `{ error: 'Validation failed', issues }` with status 400 before the handler runs.
- **Auto-load routes** — `loadRoutes()` discovers and mounts route modules from the filesystem
- **Shorthand responses** — `200: Pet` instead of `200: { description, content: { 'application/json': { schema: Pet } } }`
- **Status code autocomplete** — `StatusCode` type provides autocomplete for `200`, `201`, `400`, `404`, `500`, etc.
- **OpenAPI 3.1** — full JSON Schema 2020-12 compatibility
- **Scalar UI** — one-liner to serve the Scalar API reference
- **Extensible** — `registerAdapter()` for custom schema vendors
- **Diagnostics** — `SpecContext.warnings` surfaces conversion errors silently swallowed by other tools

## Install

```bash
bun add peta-hono hono arktype
```

`arktype` is optional — omit it if you only use Zod or Valibot.

## Usage

```ts
import { Hono } from 'hono'
import { type } from 'arktype'
import { defineRoute, getOpenAPISpec, serveScalarUI } from 'peta-hono'

const app = new Hono()

const Pet = type({ id: 'number', name: 'string>0', species: "'cat'|'dog'" })

// defineRoute generates docs + runtime validation from the same schema
app.get('/pets/:id', defineRoute({
  summary: 'Get a pet by ID',
  params: type({ id: 'string' }),
  responses: { 200: Pet, 404: 'Not found' },
  handler: (c) => c.json({ id: 1, name: 'Fido', species: 'dog' }),
}))

app.get('/pets', defineRoute({
  summary: 'List all pets',
  query: type({ limit: 'string', offset: 'string' }),
  responses: { 200: type({ items: type({ id: 'number', name: 'string', species: 'string' }) }) },
  handler: (c) => c.json([{ id: 1, name: 'Fido', species: 'dog' }]),
}))

app.post('/pets', defineRoute({
  summary: 'Create a pet',
  requestBody: type({ name: 'string>0', species: "'cat'|'dog'" }),
  responses: { 201: Pet, 400: 'Invalid input' },
  handler: async (c) => {
    const body = await c.req.json() as typeof Pet.infer  // typed body
    return c.json(body, 201)
  },
}))

const info = { title: 'Pet Store API', version: '1.0.0' }
app.get('/openapi.json', (c) => c.json(getOpenAPISpec(app, info)))
app.get('/docs', serveScalarUI({ specUrl: '/openapi.json', title: 'Pet Store API Reference' }))

export default app
```

## API

### `defineRoute(config)`

Returns a Hono handler with OpenAPI metadata attached and runtime validation composed in. Pass directly to `app.get()` / `app.post()`.

```ts
defineRoute({
  summary?: string
  description?: string
  operationId?: string
  tags?: string[]
  query?: StandardSchema           // validates + documents query params
  params?: StandardSchema          // validates + documents path params
  headers?: StandardSchema         // validates + documents headers
  requestBody?: StandardSchema     // validates + documents request body
  responses: Record<StatusCode,
    | StandardSchema               // 200: Pet → auto "OK" + application/json
    | string                       // 404: 'Not found' → description only
    | { description?: string       // full config (backward compat)
        content?: Record<string, { schema: StandardSchema }>
      }>
  handler: (c: Context) => Response
})
```

Standard Schema values in `requestBody`, `query`, `params`, `headers` generate Hono validator middleware that runs before the handler. On validation failure, the route returns `{ error: 'Validation failed', issues: [...] }` with status 400.

The handler's `c` parameter is inferred as Hono's `Context` — no `any` needed. Read validated data via `await c.req.json()` (body), `c.req.query()` (query), `c.req.param()` (params).

For typed access, use the schema's built-in type extractor:

```ts
import { type } from 'arktype'

const Pet = type({ name: 'string>0', species: "'cat'|'dog'" })

handler: async (c) => {
  const body = await c.req.json() as typeof Pet.infer
  // body.name: string, body.species: 'cat' | 'dog'
}
```

ArkType provides `typeof schema.infer` natively. For other vendors (Zod, Valibot), use peta-hono's `Infer<T>` type helper.

### `getOpenAPISpec(app, info, scanner?, context?)`

Scans `app.routes` for handlers with OpenAPI metadata and builds the OpenAPI 3.1 document.

```ts
getOpenAPISpec(app: Hono, info: InfoObject, scanner?: RouteScanner, context?: SpecContext): OpenAPIObject
```

Optional `scanner` and `context` for testing or custom route discovery.

### `serveScalarUI(options)`

Returns a handler that serves the Scalar API reference page.

```ts
serveScalarUI({
  specUrl: string
  title?: string          // default: 'API Reference'
  theme?: string          // default: 'purple'
  showSidebar?: boolean   // default: true
  cdnUrl?: string         // default: 'https://cdn.jsdelivr.net/npm/@scalar/api-reference'
})
```

Uses the `<scalar-api-reference>` web component. The CDN URL is configurable for pinning versions or self-hosting.

### `loadRoutes(app, dir)`

Discovers and mounts route modules from a directory. Each subdirectory with an `index.ts` exporting a Hono instance (default export) is mounted at `/${name}`.

```ts
import { loadRoutes } from 'peta-hono'

await loadRoutes(app, './routes')
```

Convention:

```
routes/
  pets/
    index.ts    → export default new Hono()   → mounted at /pets
  species/
    index.ts    → export default new Hono()   → mounted at /species
```

Also accepts factory functions (`export function routes()`: Hono). Errors in individual route files are logged via `console.warn` — a bad route doesn't crash the app.

### `SpecContext`

Isolated adapter scope for a single spec generation. Each `buildOpenAPISpec()` creates a fresh context. Access conversion warnings via `context.warnings`.

```ts
const ctx = new SpecContext()
const spec = buildOpenAPISpec(routes, info, ctx)
console.log(ctx.warnings) // ["no adapter registered for vendor 'zod'", ...]
```

### `setOnValidationError(handler)`

Customize the response returned when request validation fails. Returns a restore function.

```ts
import { setOnValidationError } from 'peta-hono'

const restore = setOnValidationError((issues, c) => {
  return c.json({ error: 'Invalid request', details: issues }, 422)
})

// later: restore()  // resets to default handler
```

Default returns `{ error: 'Validation failed', issues }` with status 400. The handler receives the validation issues array and the Hono context. Must return a `Response`.

### `Infer<T>`

Extracts the output type from a Standard Schema — useful for typing `c.req.json()` results with non-ArkType vendors.

```ts
import type { Infer } from 'peta-hono'
import { z } from 'zod'

const Pet = z.object({ name: z.string(), species: z.string() })
body = await c.req.json() as Infer<typeof Pet>
// body: { name: string; species: string }
```

Works with both sync and async `validate` methods.

For ArkType schemas, use the built-in `typeof schema.infer` instead (it handles ArkType's intersection types correctly).

### `StatusCode`

Union of common HTTP status codes for use in response definitions. Provides autocomplete while accepting any string.

```ts
import type { StatusCode } from 'peta-hono'

type Code = StatusCode // '200' | '201' | '400' | '404' | '500' | (string & {})
```

Built into `RouteConfig.responses` — you don't need to use it directly unless defining shared response types.

### `registerAdapter(vendor, fn)`

Register a schema adapter for a custom Standard Schema vendor.

```ts
registerAdapter('zod', (schema) => {
  return zodToJsonSchema(schema)
})
```

### `registerArkType()`

Register the built-in ArkType adapter explicitly. Not required — the adapter is registered lazily on first schema conversion. Only needed for eager registration.

```ts
import { registerArkType } from 'peta-hono'
registerArkType()
```

## Schema Adapters

| Vendor | Status | Registration |
|---|---|---|
| ArkType | Built-in | Automatic (lazy, on first schema conversion) |
| Zod | Manual | `registerAdapter('zod', zodToJsonSchema)` |
| Valibot | Manual | `registerAdapter('valibot', valibotToJsonSchema)` |

## How it works

1. **`defineRoute()`** attaches the route config to the handler via a `Symbol` property. If the config contains Standard Schema values, it generates Hono validator middleware that runs before the handler.
2. **`getOpenAPISpec()`** iterates `app.routes[]` (via `RouteScanner`), extracts the Symbol metadata, converts schemas via vendor adapters, and builds an OpenAPI 3.1 document.
3. **`serveScalarUI()`** returns a handler that serves an HTML page loading the Scalar web component from CDN, pointed at the OpenAPI spec URL.

No Hono subclass, no monkey-patching — works with vanilla `new Hono()`.

## Diagnostics

`SpecContext` collects structured warnings during schema conversion:

```ts
const ctx = new SpecContext()
const spec = getOpenAPISpec(app, info, undefined, ctx)
if (ctx.warnings.length > 0) {
  console.warn('Spec generation warnings:', ctx.warnings)
}
```

`honoScanner` also warns via `console.warn` if `app.routes` is missing or malformed (e.g., if Hono's internal route storage changes).

## Build

```bash
bun run build    # tsdown → dist/index.mjs + dist/index.d.mts
bun run test     # 77 tests
```

## License

MIT
