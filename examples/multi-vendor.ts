import { Hono } from 'hono'
import { defineRoute, getOpenAPISpec, serveScalarUI, registerAdapter } from '../src/index.ts'

interface MySchema {
  '~standard': { version: 1; vendor: 'my-custom'; validate: (v: unknown) => { value: unknown } }
  type: 'string' | 'number' | 'boolean'
  description?: string
}

registerAdapter('my-custom', (schema: unknown) => {
  const s = schema as MySchema
  return { type: s.type, description: s.description }
})

function my(type: 'string' | 'number' | 'boolean', description?: string): MySchema {
  return { '~standard': { version: 1, vendor: 'my-custom', validate: (v) => ({ value: v }) }, type, description }
}

async function tryRegisterAdapter(name: string, pkg: string, convert: (schema: unknown) => any) {
  try {
    const mod = await import(pkg)
    registerAdapter(name, (schema: unknown) => {
      try { return convert(mod.default?.(schema) ?? mod.default(schema)) ?? undefined } catch { return undefined }
    })
  } catch { console.warn(`${pkg} not installed, skipping ${name}`) }
}

const app = new Hono()

app.get('/custom/:id', defineRoute({
  summary: 'Custom adapter example',
  params: my('string', 'The item ID'),
  query: my('string', 'Filter by category'),
  headers: my('string', 'API authorization token'),
  responses: { 200: my('string', 'Result data') },
  handler: (c) => c.json({ id: c.req.param('id') }),
}))

app.get('/zod-example', defineRoute({
  summary: 'Zod-powered endpoint',
  responses: { 200: 'OK' },
  handler: (c) => c.json({ vendor: 'zod' }),
}))

app.get('/valibot-example', defineRoute({
  summary: 'Valibot-powered endpoint',
  responses: { 200: 'OK' },
  handler: (c) => c.json({ vendor: 'valibot' }),
}))

const info = { title: 'Multi-Vendor API', version: '1.0.0' }

app.get('/openapi.json', (c) => c.json(getOpenAPISpec(app, info)))
app.get('/docs', serveScalarUI({ specUrl: '/openapi.json', title: 'Multi-Vendor Docs' }))

async function main() {
  await tryRegisterAdapter('zod', 'zod-to-json-schema', (s: any) => s)
  await tryRegisterAdapter('valibot', 'valibot-to-json-schema', (s: any) => s)
  const port = Number(process.env.PORT) || 3098
  console.log(`Listening on http://localhost:${port}\nDocs at http://localhost:${port}/docs`)
  ;Bun.serve({ fetch: app.fetch, port }) // For Node: `npm i @hono/node-server` + `serve({ fetch, port })` from it
}

main()
