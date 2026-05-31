import { Hono } from 'hono'
import { defineRoute, getOpenAPISpec, serveScalarUI, registerAdapter } from '../src/index.ts'

/**
 * Example: registering adapters for Zod and Valibot.
 *
 * Run: bun run examples/zod-valibot.ts
 *
 * Requires: zod + zod-to-json-schema, valibot + valibot-to-json-schema
 *   bun add zod zod-to-json-schema valibot valibot-to-json-schema
 */

// ---------------------------------------------------------------------------
// Zod — register adapter for converting Zod schemas to JSON Schema
// ---------------------------------------------------------------------------
async function registerZod() {
  try {
    // @ts-ignore — optional dep
    const { default: zodToJsonSchema } = await import('zod-to-json-schema')
    registerAdapter('zod', (schema: unknown) => {
      try {
        const result = zodToJsonSchema(schema)
        return result && typeof result === 'object' ? result : undefined
      } catch {
        return undefined
      }
    })
    return true
  } catch {
    console.warn('zod-to-json-schema not installed — skipping Zod adapter')
    return false
  }
}

// ---------------------------------------------------------------------------
// Valibot — register adapter for converting Valibot schemas to JSON Schema
// ---------------------------------------------------------------------------
async function registerValibot() {
  try {
    // @ts-ignore — optional dep
    const { default: valibotToJsonSchema } = await import('valibot-to-json-schema')
    registerAdapter('valibot', (schema: unknown) => {
      try {
        return valibotToJsonSchema(schema) ?? undefined
      } catch {
        return undefined
      }
    })
    return true
  } catch {
    console.warn('valibot-to-json-schema not installed — skipping Valibot adapter')
    return false
  }
}

// ---------------------------------------------------------------------------
// App — only includes routes for adapters that were successfully registered
// ---------------------------------------------------------------------------
const app = new Hono()

const info = { title: 'Multi-Vendor API', version: '1.0.0' }

app.get('/openapi.json', (c) => c.json(getOpenAPISpec(app, info)))
app.get('/docs', serveScalarUI({ specUrl: '/openapi.json', title: 'Multi-Vendor Docs' }))

const port = Number(process.env.PORT) || 3097

async function main() {
  const zod = await registerZod()
  const valibot = await registerValibot()

  if (zod) {
    app.get('/zod-example', defineRoute({
      summary: 'Zod-powered endpoint',
      responses: { 200: 'OK' },
      handler: (c) => c.json({ vendor: 'zod' }),
    }))
    console.log('Zod routes registered')
  }

  if (valibot) {
    app.get('/valibot-example', defineRoute({
      summary: 'Valibot-powered endpoint',
      responses: { 200: 'OK' },
      handler: (c) => c.json({ vendor: 'valibot' }),
    }))
    console.log('Valibot routes registered')
  }

  console.log(`Listening on http://localhost:${port}\nDocs at http://localhost:${port}/docs`)
  ;Bun.serve({ fetch: app.fetch, port })
}

main()
