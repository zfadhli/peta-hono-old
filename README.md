# peta-hono

OpenAPI + [Scalar](https://scalar.com) docs for [Hono](https://hono.dev), powered by [ArkType](https://arktype.io).

Define routes with ArkType schemas — get an OpenAPI 3.1 spec, auto-generated request validation, and an interactive API reference UI.

## Features

- **ArkType-first** — schemas are ArkType types. Validation + docs from one definition.
- **Auto-validation** — schemas in `defineRoute()` generate runtime validators. Invalid requests return `{ error: 'Validation failed', issues }` with status 400 before the handler runs.
- **Auto-load routes** — `loadRoutes()` discovers and mounts route modules from the filesystem.
- **Shorthand responses** — `200: Pet` instead of `200: { description, content: { 'application/json': { schema: Pet } } }`.
- **Status code autocomplete** — `StatusCode` type provides autocomplete for `200`, `201`, `400`, `404`, `500`, etc.
- **OpenAPI 3.1** — full JSON Schema 2020-12 compatibility.
- **Scalar UI** — one-liner to serve the Scalar API reference.
- **`c.req.json() as typeof X.infer`** — typed body access with no extra imports.

## Install

```bash
bun add peta-hono hono arktype
```

## Usage

```ts
import { Hono } from "hono";
import { type } from "arktype";
import { defineRoute, getOpenAPISpec, serveScalarUI } from "peta-hono";

const app = new Hono();

const Pet = type({ id: "number", name: "string>0", species: "'cat'|'dog'" });

// defineRoute generates docs + runtime validation from the same schema
app.get("/pets/:id", defineRoute({
  summary: "Get a pet by ID",
  params: type({ id: "string" }),
  responses: { 200: Pet, 404: "Not found" },
  handler: (c) => c.json({ id: 1, name: "Fido", species: "dog" }),
}));

app.post("/pets", defineRoute({
  summary: "Create a pet",
  requestBody: type({ name: "string>0", species: "'cat'|'dog'" }),
  responses: { 201: Pet, 400: "Invalid input" },
  handler: async (c) => {
    const body = await c.req.json() as typeof Pet.infer;
    return c.json(body, 201);
  },
}));

const info = { title: "Pet Store API", version: "1.0.0" };
app.get("/openapi.json", (c) => c.json(getOpenAPISpec(app, info)));
app.get("/docs", serveScalarUI({ specUrl: "/openapi.json", title: "Pet Store API" }));

export default app;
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
  query?: ArkType type        // validates + documents query params
  params?: ArkType type       // validates + documents path params
  headers?: ArkType type      // validates + documents headers
  requestBody?: ArkType type  // validates + documents request body
  responses: Record<StatusCode,
    | ArkType type             // 200: Pet → auto "OK" + application/json
    | string                   // 404: 'Not found' → description only
    | { description?: string   // full config (backward compat)
        content?: Record<string, { schema: ArkType type }>
      }>
  handler: (c: Context) => Response
})
```

ArkType values in `requestBody`, `query`, `params`, `headers` generate Hono validator middleware. On validation failure, the route returns `{ error: 'Validation failed', issues: [...] }` with status 400.

The handler's `c` parameter is inferred as Hono's `Context`. Read validated body via `await c.req.json() as typeof X.infer`.

### `getOpenAPISpec(app, info, scanner?)`

Scans `app.routes` for handlers with OpenAPI metadata and builds the OpenAPI 3.1 document.

```ts
getOpenAPISpec(app: Hono, info: InfoObject, scanner?: RouteScanner): OpenAPIObject
```

Optional `scanner` for testing or custom route discovery.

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
import { loadRoutes } from "peta-hono";

await loadRoutes(app, "./routes");
```

Convention:

```
routes/
  pets/
    index.ts    → export default new Hono()   → mounted at /pets
  species/
    index.ts    → export default new Hono()   → mounted at /species
```

Also accepts factory functions. Errors in individual route files are logged — a bad route doesn't crash the app.

### `setOnValidationError(handler)`

Customize the response returned when request validation fails. Returns a restore function.

```ts
const restore = setOnValidationError((issues, c) => {
  return c.json({ error: "Invalid", details: issues }, 422);
});

// later: restore()  // resets to default handler
```

Default returns `{ error: 'Validation failed', issues }` with status 400.

### `StatusCode`

Union of common HTTP status codes for use in response definitions. Provides autocomplete while accepting any string.

```ts
import type { StatusCode } from "peta-hono";

type Code = StatusCode; // '200' | '201' | '400' | '404' | '500' | (string & {})
```

Built into `RouteConfig.responses`.

## How it works

1. **`defineRoute()`** attaches the route config to the handler via a `Symbol` property. If the config contains ArkType schemas, it generates Hono validator middleware that runs before the handler and converts schemas via `toJsonSchema()` for OpenAPI docs.
2. **`getOpenAPISpec()`** iterates `app.routes[]` (via `RouteScanner`), extracts the Symbol metadata, converts ArkType schemas to JSON Schema, and builds an OpenAPI 3.1 document.
3. **`serveScalarUI()`** returns a handler that serves an HTML page loading the Scalar web component from CDN, pointed at the OpenAPI spec URL.

No Hono subclass, no monkey-patching — works with vanilla `new Hono()`.

## Build

```bash
bun run build    # tsdown → dist/index.mjs + dist/index.d.mts
bun run test     # 49 tests
```

## License

MIT
