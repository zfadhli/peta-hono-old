# peta-hono

OpenAPI + [Scalar](https://scalar.com) docs for [Hono](https://hono.dev), powered by [Standard Schema](https://standardschema.dev).

Define routes once with Standard Schema types (ArkType, Zod, Valibot) — get an OpenAPI 3.1 spec, auto-generated request validation, and an interactive API reference UI.

## Features

- **Standard Schema first** — works with any Standard Schema library (ArkType built-in)
- **Auto-validation** — schemas from `defineRoute()` generate runtime validators for `c.req.valid('json' | 'query' | 'param' | 'header')`
- **Shorthand responses** — `200: Pet` instead of `200: { description, content: { 'application/json': { schema: Pet } } }`
- **OpenAPI 3.1** — full JSON Schema 2020-12 compatibility
- **Scalar UI** — one-liner to serve the Scalar API reference
- **Extensible** — `registerAdapter()` for custom schema vendors

## Install

```bash
bun add peta-hono hono arktype
```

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
  responses: { 200: type({ items: Pet }) },
  handler: (c) => {
    const { limit, offset } = c.req.valid('query')
    return c.json([{ id: 1, name: 'Fido', species: 'dog' }])
  },
}))

app.post('/pets', defineRoute({
  summary: 'Create a pet',
  requestBody: type({ name: 'string>0', species: "'cat'|'dog'" }),
  responses: { 201: Pet, 400: 'Invalid input' },
  handler: (c) => {
    const body = c.req.valid('json')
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

Returns a Hono handler with OpenAPI metadata attached and runtime validation composed in. Same signature as `app.get()` / `app.post()` — pass it directly.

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
  responses: Record<string,
    | StandardSchema               // 200: Pet → auto "OK" + application/json
    | string                       // 404: 'Not found' → description only
    | { description?: string       // full config (backward compat)
        content?: Record<string, { schema: StandardSchema }>
      }>
  handler: Handler
})
```

Standard Schema values in `requestBody`, `query`, `params`, `headers` generate Hono validator middleware. On validation failure, the route returns `{ error: 'Validation failed', issues: [...] }` with status 400. Access validated values in your handler via `c.req.valid('json' | 'query' | 'param' | 'header')`.

### `getOpenAPISpec(app, info, scanner?, context?)`

Scans `app.routes` for handlers with OpenAPI metadata and builds the OpenAPI 3.1 document.

```ts
getOpenAPISpec(app, info, scanner?, context?): OpenAPIObject
```

Optional `scanner: RouteScanner` and `context: SpecContext` for testing or custom route discovery.

### `serveScalarUI(options)`

Returns a handler that serves the Scalar API reference page.

```ts
serveScalarUI({
  specUrl: string
  title?: string          // default: 'API Reference'
  theme?: string          // default: 'purple'
  showSidebar?: boolean   // default: true
})
```

Uses the `<scalar-api-reference>` web component loaded from CDN.

### `SpecContext`

Isolated adapter scope for a single spec generation. Each `buildOpenAPISpec()` creates a fresh context. Access conversion warnings via `context.warnings`.

```ts
const ctx = new SpecContext()
const spec = buildOpenAPISpec(routes, info, ctx)
console.log(ctx.warnings) // ["no adapter registered for vendor 'zod'", ...]
```

### `setOnValidationError(handler)`

Customize the response returned when request validation fails. The default returns `{ error: 'Validation failed', issues }` with status 400.

```ts
import { setOnValidationError } from 'peta-hono'

setOnValidationError((issues, c) => {
  return c.json({ error: 'Invalid request', details: issues }, 422)
})
```

The handler receives the validation issues array and the Hono context. It must return a `Response`.

### `registerAdapter(vendor, fn)`

Register a schema adapter for a custom Standard Schema vendor.

```ts
registerAdapter('zod', (schema) => {
  return zodToJsonSchema(schema)
})
```

### `registerArkType()`

Register the built-in ArkType adapter explicitly. Not required — the adapter is registered lazily on first schema conversion. Only needed if you want eager registration before the first conversion.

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

1. **`defineRoute()`** attaches the route config to the handler via a `Symbol` property. If the config contains Standard Schema values for `requestBody`, `query`, `params`, or `headers`, it generates Hono validator middleware that runs before the handler.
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

## License

MIT
