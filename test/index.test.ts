import { describe, expect, it, beforeAll } from 'bun:test'
import { Hono } from 'hono'
import { type } from 'arktype'
import { defineRoute, getRouteMeta } from '../src/route.ts'
import { toOpenAPISchema, registerAdapter, SpecContext, isStandardSchema } from '../src/schemas.ts'
import { init } from '../src/adapters/arktype.ts'
import { buildOpenAPISpec, getOpenAPISpec } from '../src/spec.ts'
import { honoScanner } from '../src/hono-scanner.ts'
import type { RouteScanner } from '../src/types.ts'
import { setOnValidationError } from '../src/route.ts'
import { serveScalarUI } from '../src/scalar.ts'

beforeAll(() => {
  init()
})

// ---------------------------------------------------------------------------
// route.ts
// ---------------------------------------------------------------------------
describe('defineRoute', () => {
  it('attaches metadata to the handler', () => {
    const handler = defineRoute({
      summary: 'Test route',
      responses: { 200: { description: 'OK' } },
      handler: () => new Response('ok'),
    })

    const meta = getRouteMeta(handler)
    expect(meta).toBeDefined()
    expect(meta!.summary).toBe('Test route')
  })

  it('handler still works when called', () => {
    const handler = defineRoute({
      responses: { 200: { description: 'OK' } },
      handler: () => new Response('called'),
    })

    const res = handler()
    expect(res).toBeInstanceOf(Response)
  })

  it('returns undefined for plain functions', () => {
    expect(getRouteMeta(() => {})).toBeUndefined()
  })

  it('returns undefined for non-functions', () => {
    expect(getRouteMeta(null)).toBeUndefined()
    expect(getRouteMeta({})).toBeUndefined()
  })

  it('stores full route config', () => {
    const Pet = type({ id: 'number', name: 'string' })
    const handler = defineRoute({
      summary: 'Create pet',
      description: 'Creates a new pet entry',
      operationId: 'createPet',
      tags: ['pets'],
      query: type({ limit: 'string' }),
      params: type({ id: 'string' }),
      requestBody: {
        required: true,
        content: { 'application/json': { schema: Pet } },
      },
      responses: {
        201: { description: 'Created', content: { 'application/json': { schema: Pet } } },
        400: { description: 'Bad request' },
      },
      handler: () => new Response('ok'),
    })

    const meta = getRouteMeta(handler)
    expect(meta!.summary).toBe('Create pet')
    expect(meta!.description).toBe('Creates a new pet entry')
    expect(meta!.operationId).toBe('createPet')
    expect(meta!.tags).toEqual(['pets'])
    expect((meta!.requestBody as any)?.required).toBe(true)
    expect((meta!.responses['400'] as any)?.description).toBe('Bad request')
  })
})

// ---------------------------------------------------------------------------
// schemas.ts
// ---------------------------------------------------------------------------
describe('toOpenAPISchema', () => {
  it('converts ArkType object schema', () => {
    const schema = type({ name: 'string', age: 'number' })
    const result = toOpenAPISchema(schema)

    expect(result.type).toBe('object')
    expect(result.properties).toBeDefined()
    expect((result.properties as any).name.type).toBe('string')
    expect((result.properties as any).age.type).toBe('number')
    expect(result.required).toContain('name')
    expect(result.required).toContain('age')
  })

  it('converts ArkType string schema', () => {
    const schema = type('string')
    const result = toOpenAPISchema(schema)

    expect(result.type).toBe('string')
  })

  it('converts ArkType union schema', () => {
    const schema = type("'cat'|'dog'")
    const result = toOpenAPISchema(schema)

    expect(result.enum).toBeDefined()
    expect(result.enum).toContain('cat')
    expect(result.enum).toContain('dog')
  })

  it('passes through plain JSON Schema objects', () => {
    const schema = { type: 'object', properties: { x: { type: 'string' } } }
    const result = toOpenAPISchema(schema)

    expect(result).toBe(schema)
  })

  it('returns empty object for null', () => {
    expect(toOpenAPISchema(null)).toEqual({})
  })

  it('returns empty object for undefined', () => {
    expect(toOpenAPISchema(undefined)).toEqual({})
  })

  it('handles unknown schema types gracefully', () => {
    const result = toOpenAPISchema(42)
    expect(result).toEqual({})
  })

  it('allows registering custom adapter', () => {
    registerAdapter('test-vendor', (schema: unknown) => {
      const s = schema as Record<string, unknown>
      if (s.description) return { type: 'string', description: s.description as string }
      return undefined
    })

    const fakeSchema = {
      '~standard': { vendor: 'test-vendor', validate: () => ({ value: '' }) },
      description: 'from custom adapter',
    }
    const result = toOpenAPISchema(fakeSchema)

    expect(result).toEqual({ type: 'string', description: 'from custom adapter' })
  })
})

// ---------------------------------------------------------------------------
// isStandardSchema
// ---------------------------------------------------------------------------
describe('isStandardSchema', () => {
  it('returns true for ArkType schemas', () => {
    expect(isStandardSchema(type({ name: 'string' }))).toBe(true)
    expect(isStandardSchema(type('string'))).toBe(true)
  })

  it('returns true for objects with ~standard.vendor', () => {
    const valid = { '~standard': { vendor: 'anything', validate: () => ({ value: '' }) } }
    expect(isStandardSchema(valid)).toBe(true)
  })

  it('returns false for null and undefined', () => {
    expect(isStandardSchema(null)).toBe(false)
    expect(isStandardSchema(undefined)).toBe(false)
  })

  it('returns false for primitives', () => {
    expect(isStandardSchema('string')).toBe(false)
    expect(isStandardSchema(42)).toBe(false)
    expect(isStandardSchema(true)).toBe(false)
  })

  it('returns false for objects without ~standard', () => {
    expect(isStandardSchema({})).toBe(false)
    expect(isStandardSchema({ type: 'object' })).toBe(false)
  })

  it('returns false for objects without vendor string', () => {
    const noVendor = { '~standard': { validate: () => ({ value: '' }) } }
    expect(isStandardSchema(noVendor)).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// SpecContext
// ---------------------------------------------------------------------------
describe('SpecContext', () => {
  it('clones default adapters on construction', () => {
    const ctx = new SpecContext()
    expect(ctx.toOpenAPISchema(type({ name: 'string' })).type).toBe('object')
  })

  it('isolates adapter registrations from other contexts', () => {
    const ctx1 = new SpecContext()
    const ctx2 = new SpecContext()

    const adapter = () => ({ type: 'string', description: 'from ctx1' })
    ctx1.registerAdapter('custom', adapter)

    const schema = {
      '~standard': { vendor: 'custom', validate: () => ({ value: '' }) },
    }

    expect(ctx1.toOpenAPISchema(schema)).toEqual({ type: 'string', description: 'from ctx1' })
    // ctx2 should not have access to ctx1's adapter — schema treated as JSON Schema object
    expect(ctx2.toOpenAPISchema(schema)).toBe(schema)
  })

  it('accepts explicit adapter map in constructor', () => {
    const ctx = new SpecContext([['inline', () => ({ type: 'number' })]])
    const schema = {
      '~standard': { vendor: 'inline', validate: () => ({ value: '' }) },
    }
    expect(ctx.toOpenAPISchema(schema)).toEqual({ type: 'number' })
  })

  it('does not mutate defaultAdapters when registering', () => {
    const ctx = new SpecContext()
    ctx.registerAdapter('ephemeral', () => ({ type: 'boolean' }))

    const schema = {
      '~standard': { vendor: 'ephemeral', validate: () => ({ value: '' }) },
    }

    expect(ctx.toOpenAPISchema(schema)).toEqual({ type: 'boolean' })
    // Free function should NOT see the ephemeral adapter — schema passed through as-is
    expect(toOpenAPISchema(schema)).toBe(schema)
  })

  it('can be passed to buildOpenAPISpec for isolation', () => {
    const ctx = new SpecContext()
    ctx.registerAdapter('custom-params', () => ({
      type: 'object',
      properties: { id: { type: 'string', description: 'from ctx' } },
      required: ['id'],
    }))

    const schema = {
      '~standard': { vendor: 'custom-params', validate: () => ({ value: '' }) },
    }

    const config = {
      params: schema,
      responses: { 200: { description: 'OK' } },
      handler: () => new Response(),
    }

    const spec = buildOpenAPISpec(
      [{ path: '/test/:id', method: 'get', config }],
      { title: 'Test', version: '1.0.0' },
      ctx,
    )

    const param = spec.paths!['/test/:id']!.get!.parameters![0]!
    expect(param.name).toBe('id')
    expect(param.schema.description).toBe('from ctx')
  })

  it('passing context through getOpenAPISpec', () => {
    const ctx = new SpecContext()
    ctx.registerAdapter('custom-resp', () => ({
      type: 'object',
      properties: { result: { type: 'string', description: 'ctx' } },
      required: ['result'],
    }))

    const schema = {
      '~standard': { vendor: 'custom-resp', validate: () => ({ value: '' }) },
    }

    const scanner: RouteScanner = {
      scan: () => [{
        path: '/t',
        method: 'get',
        config: { responses: { 200: { content: { 'application/json': { schema } } } }, handler: () => new Response() },
      }],
    }

    const spec = getOpenAPISpec(null, { title: 'Test', version: '1.0.0' }, scanner, ctx)
    const s = spec as any
    expect(s.paths['/t'].get.responses['200'].content['application/json'].schema.properties.result.description).toBe('ctx')
  })

  describe('warnings', () => {
    it('is empty on clean conversion', () => {
      const ctx = new SpecContext()
      ctx.toOpenAPISchema(type({ name: 'string' }))
      expect(ctx.warnings).toEqual([])
    })

    it('warns when no adapter registered for vendor', () => {
      const ctx = new SpecContext()
      ctx.toOpenAPISchema({ '~standard': { vendor: 'unknown-vendor', validate: () => ({ value: '' }) } })
      expect(ctx.warnings).toHaveLength(1)
      expect(ctx.warnings[0]).toContain('unknown-vendor')
    })

    it('warns when adapter returns no schema', () => {
      const ctx = new SpecContext()
      ctx.registerAdapter('returns-nothing', () => undefined)
      ctx.toOpenAPISchema({ '~standard': { vendor: 'returns-nothing', validate: () => ({ value: '' }) } })
      expect(ctx.warnings).toHaveLength(1)
      expect(ctx.warnings[0]).toContain('returned no schema')
    })

    it('warns on non-object, non-schema value', () => {
      const ctx = new SpecContext()
      ctx.toOpenAPISchema(42)
      expect(ctx.warnings).toHaveLength(1)
      expect(ctx.warnings[0]).toContain('number')
    })

    it('warns when adapter throws', () => {
      const ctx = new SpecContext()
      ctx.registerAdapter('throws', () => { throw new Error('boom') })
      ctx.toOpenAPISchema({ '~standard': { vendor: 'throws', validate: () => ({ value: '' }) } })
      expect(ctx.warnings).toHaveLength(1)
      expect(ctx.warnings[0]).toContain('boom')
    })

    it('does not warn for null or undefined', () => {
      const ctx = new SpecContext()
      ctx.toOpenAPISchema(null)
      ctx.toOpenAPISchema(undefined)
      expect(ctx.warnings).toEqual([])
    })

    it('collects multiple warnings', () => {
      const ctx = new SpecContext()
      ctx.toOpenAPISchema(42)
      ctx.toOpenAPISchema(true)
      ctx.toOpenAPISchema('string')
      expect(ctx.warnings).toHaveLength(3)
    })

    it('warnings are readable after buildOpenAPISpec', () => {
      const ctx = new SpecContext()
      const config = {
        query: 42 as any,
        responses: { 200: { description: 'OK' } },
        handler: () => new Response(),
      }
      buildOpenAPISpec([{ path: '/test', method: 'get', config }], { title: 'T', version: '1.0.0' }, ctx)
      expect(ctx.warnings.length).toBeGreaterThan(0)
      expect(ctx.warnings[0]).toContain('number')
    })
  })
})

// ---------------------------------------------------------------------------
// spec.ts — buildOpenAPISpec
// ---------------------------------------------------------------------------
describe('buildOpenAPISpec', () => {
  it('returns empty paths when no routes', () => {
    const spec = buildOpenAPISpec([], { title: 'Test', version: '1.0.0' })

    expect(spec.openapi).toBe('3.1.0')
    expect(spec.info.title).toBe('Test')
    expect(spec.info.version).toBe('1.0.0')
    expect(spec.paths).toEqual({})
  })

  it('generates path parameters from route pattern', () => {
    const spec = buildOpenAPISpec(
      [
        {
          path: '/pets/:id',
          method: 'get',
          config: {
            summary: 'Get pet',
            params: type({ id: 'string' }),
            responses: { 200: { description: 'OK' } },
            handler: () => new Response(),
          },
        },
      ],
      { title: 'Test', version: '1.0.0' },
    )

    const params = spec.paths!['/pets/:id']!.get!.parameters!
    expect(params).toHaveLength(1)
    expect(params[0]!.name).toBe('id')
    expect(params[0]!.in).toBe('path')
    expect(params[0]!.required).toBe(true)
    expect(params[0]!.schema.type).toBe('string')
  })

  it('generates query parameters', () => {
    const spec = buildOpenAPISpec(
      [
        {
          path: '/pets',
          method: 'get',
          config: {
            summary: 'List pets',
            query: type({ limit: 'string', offset: 'string' }),
            responses: { 200: { description: 'OK' } },
            handler: () => new Response(),
          },
        },
      ],
      { title: 'Test', version: '1.0.0' },
    )

    const params = spec.paths!['/pets']!.get!.parameters!
    expect(params).toHaveLength(2)
    expect(params[0]!.in).toBe('query')
    expect(params[1]!.in).toBe('query')
  })

  it('marks query parameters as required when in required array', () => {
    const spec = buildOpenAPISpec(
      [
        {
          path: '/pets',
          method: 'get',
          config: {
            summary: 'List pets',
            query: type({ limit: 'string', offset: 'string' }),
            responses: { 200: { description: 'OK' } },
            handler: () => new Response(),
          },
        },
      ],
      { title: 'Test', version: '1.0.0' },
    )

    const params = spec.paths!['/pets']!.get!.parameters!
    expect(params.every((p) => p.required === true)).toBe(true)
  })

  it('generates request body', () => {
    const schema = type({ name: 'string' })
    const spec = buildOpenAPISpec(
      [
        {
          path: '/pets',
          method: 'post',
          config: {
            summary: 'Create pet',
            requestBody: {
              required: true,
              content: { 'application/json': { schema } },
            },
            responses: { 201: { description: 'Created' } },
            handler: () => new Response(),
          },
        },
      ],
      { title: 'Test', version: '1.0.0' },
    )

    const s = spec as any
    const body = s.paths['/pets'].post.requestBody
    expect(body.required).toBe(true)
    expect(body.content['application/json']).toBeDefined()
    expect(body.content['application/json'].schema.type).toBe('object')
  })

  it('generates response schemas', () => {
    const Pet = type({ id: 'number', name: 'string' })
    const spec = buildOpenAPISpec(
      [
        {
          path: '/pets/:id',
          method: 'get',
          config: {
            summary: 'Get pet',
            responses: {
              200: {
                description: 'OK',
                content: { 'application/json': { schema: Pet } },
              },
              404: { description: 'Not found' },
            },
            handler: () => new Response(),
          },
        },
      ],
      { title: 'Test', version: '1.0.0' },
    )

    const s = spec as any
    const responses = s.paths['/pets/:id'].get.responses
    expect(responses['200'].description).toBe('OK')
    expect(responses['200'].content['application/json'].schema.properties).toBeDefined()
    expect(responses['404'].description).toBe('Not found')
    expect(responses['404'].content).toBeUndefined()
  })

  it('sets operation metadata', () => {
    const spec = buildOpenAPISpec(
      [
        {
          path: '/pets',
          method: 'get',
          config: {
            summary: 'List pets',
            description: 'Returns all pets',
            operationId: 'listPets',
            tags: ['pets'],
            responses: { 200: { description: 'OK' } },
            handler: () => new Response(),
          },
        },
      ],
      { title: 'Test', version: '1.0.0' },
    )

    const op = spec.paths!['/pets']!.get!
    expect(op.summary).toBe('List pets')
    expect(op.description).toBe('Returns all pets')
    expect(op.operationId).toBe('listPets')
    expect(op.tags).toEqual(['pets'])
  })

  it('handles multiple routes with different methods on same path', () => {
    const spec = buildOpenAPISpec(
      [
        {
          path: '/pets',
          method: 'get',
          config: { responses: { 200: { description: 'OK' } }, handler: () => new Response() },
        },
        {
          path: '/pets',
          method: 'post',
          config: { responses: { 201: { description: 'Created' } }, handler: () => new Response() },
        },
      ],
      { title: 'Test', version: '1.0.0' },
    )

    const pathItem = spec.paths!['/pets']!
    expect(pathItem.get).toBeDefined()
    expect(pathItem.post).toBeDefined()
  })

  it('handles header parameters', () => {
    const spec = buildOpenAPISpec(
      [
        {
          path: '/pets',
          method: 'get',
          config: {
            summary: 'List pets',
            headers: type({ 'x-api-key': 'string' }),
            responses: { 200: { description: 'OK' } },
            handler: () => new Response(),
          },
        },
      ],
      { title: 'Test', version: '1.0.0' },
    )

    const params = spec.paths!['/pets']!.get!.parameters!
    expect(params[0]!.name).toBe('x-api-key')
    expect(params[0]!.in).toBe('header')
  })

  it('handles schema-to-json error gracefully', () => {
    const spec = buildOpenAPISpec(
      [
        {
          path: '/pets',
          method: 'get',
          config: {
            summary: 'List pets',
            query: { '~standard': { vendor: 'bogus', validate: () => ({ value: '' }) } },
            responses: { 200: { description: 'OK' } },
            handler: () => new Response(),
          },
        },
      ],
      { title: 'Test', version: '1.0.0' },
    )

    const params = spec.paths!['/pets']!.get!.parameters
    expect(params).toBeUndefined()
  })
})

// ---------------------------------------------------------------------------
// spec.ts — getOpenAPISpec (integration with Hono)
// ---------------------------------------------------------------------------
describe('getOpenAPISpec', () => {
  it('scans Hono routes and generates spec', () => {
    const app = new Hono()

    app.get(
      '/pets',
      defineRoute({
        summary: 'List pets',
        responses: { 200: { description: 'OK' } },
        handler: () => new Response(),
      }),
    )

    const spec = getOpenAPISpec(app, { title: 'Test', version: '1.0.0' })

    expect(spec.paths!['/pets']?.get?.summary).toBe('List pets')
  })

  it('ignores routes without metadata', () => {
    const app = new Hono()

    app.get('/health', () => new Response('ok'))
    app.get(
      '/pets',
      defineRoute({
        summary: 'List pets',
        responses: { 200: { description: 'OK' } },
        handler: () => new Response(),
      }),
    )

    const spec = getOpenAPISpec(app, { title: 'Test', version: '1.0.0' })

    expect(spec.paths!['/health']).toBeUndefined()
    expect(spec.paths!['/pets']).toBeDefined()
  })

  it('returns empty paths for app with no documented routes', () => {
    const app = new Hono()
    app.get('/health', () => new Response('ok'))
    const spec = getOpenAPISpec(app, { title: 'Test', version: '1.0.0' })
    expect(spec.paths).toEqual({})
  })

  it('works with custom scanner', () => {
    const scanner: RouteScanner = {
      scan: () => [{
        path: '/pets',
        method: 'get',
        config: {
          summary: 'List pets',
          responses: { 200: { description: 'OK' } },
          handler: () => new Response(),
        },
      }],
    }

    const spec = getOpenAPISpec(null, { title: 'Test', version: '1.0.0' }, scanner)
    expect(spec.paths!['/pets']?.get?.summary).toBe('List pets')
  })
})

// ---------------------------------------------------------------------------
// hono-scanner.ts
// ---------------------------------------------------------------------------
describe('honoScanner', () => {
  it('returns entries from Hono routes with metadata', () => {
    const app = new Hono()

    app.get('/pets', defineRoute({
      summary: 'List pets',
      responses: { 200: { description: 'OK' } },
      handler: () => new Response(),
    }))

    const entries = honoScanner.scan(app)
    expect(entries).toHaveLength(1)
    expect(entries[0]!.path).toBe('/pets')
    expect(entries[0]!.method).toBe('GET')
    expect(entries[0]!.config.summary).toBe('List pets')
  })

  it('ignores routes without metadata', () => {
    const app = new Hono()

    app.get('/health', () => new Response('ok'))
    app.get('/metrics', () => new Response('ok'))

    const entries = honoScanner.scan(app)
    expect(entries).toHaveLength(0)
  })

  it('returns empty array for app with no routes', () => {
    const app = new Hono()
    expect(honoScanner.scan(app)).toEqual([])
  })

  it('returns empty array for non-Hono objects', () => {
    expect(honoScanner.scan({})).toEqual([])
    expect(honoScanner.scan(null)).toEqual([])
    expect(honoScanner.scan(undefined)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// scalar.ts
// ---------------------------------------------------------------------------
describe('serveScalarUI', () => {
  function mockHtml(html: string): { html(s: string): Response } {
    return { html: (s) => new Response(s) }
  }

  it('returns a function', () => {
    const handler = serveScalarUI({ specUrl: '/openapi.json' })
    expect(typeof handler).toBe('function')
  })

  it('generates HTML with spec URL', async () => {
    const handler = serveScalarUI({ specUrl: '/custom-spec.json' })
    const res = await handler(mockHtml(''))
    expect(await res.text()).toContain('/custom-spec.json')
  })

  it('generates HTML with custom title', async () => {
    const handler = serveScalarUI({ specUrl: '/spec.json', title: 'My API' })
    const res = await handler(mockHtml(''))
    expect(await res.text()).toContain('My API')
  })

  it('generates HTML with custom theme', async () => {
    const handler = serveScalarUI({ specUrl: '/spec.json', theme: 'dark' })
    const res = await handler(mockHtml(''))
    expect(await res.text()).toContain('dark')
  })

  it('includes Scalar CDN script', async () => {
    const handler = serveScalarUI({ specUrl: '/spec.json' })
    const res = await handler(mockHtml(''))
    expect(await res.text()).toContain('@scalar/api-reference')
  })

  it('escapes HTML in title', async () => {
    const handler = serveScalarUI({
      specUrl: '/spec.json',
      title: '<script>alert("xss")</script>',
    })
    const res = await handler(mockHtml(''))
    const html = await res.text()
    expect(html).not.toContain('<script>')
    expect(html).toContain('&lt;script&gt;')
  })
})

// ---------------------------------------------------------------------------
// Response / request body shorthand
// ---------------------------------------------------------------------------
describe('response shorthand', () => {
  it('accepts Standard Schema as response value (200: Pet)', () => {
    const Pet = type({ name: 'string' })
    const spec = buildOpenAPISpec(
      [{
        path: '/pets',
        method: 'get',
        config: { responses: { 200: Pet }, handler: () => new Response() },
      }],
      { title: 'Test', version: '1.0.0' },
    )
    const s = spec as any
    const resp = s.paths['/pets'].get.responses['200']
    expect(resp.description).toBe('OK')
    expect(resp.content['application/json'].schema.properties).toBeDefined()
  })

  it('accepts string as response value (404: "Not found")', () => {
    const spec = buildOpenAPISpec(
      [{
        path: '/pets',
        method: 'get',
        config: { responses: { 404: 'Not found' }, handler: () => new Response() },
      }],
      { title: 'Test', version: '1.0.0' },
    )
    const resp = spec.paths!['/pets']!.get!.responses!['404']!
    expect(resp.description).toBe('Not found')
    expect(resp.content).toBeUndefined()
  })

  it('auto-describes known status codes', () => {
    const spec = buildOpenAPISpec(
      [{
        path: '/pets',
        method: 'post',
        config: {
          responses: { 201: type({ id: 'number' }), 400: 'bad', 500: 'oops' },
          handler: () => new Response(),
        },
      }],
      { title: 'Test', version: '1.0.0' },
    )
    expect(spec.paths!['/pets']!.post!.responses!['201']!.description).toBe('Created')
    expect(spec.paths!['/pets']!.post!.responses!['400']!.description).toBe('bad')
    expect(spec.paths!['/pets']!.post!.responses!['500']!.description).toBe('oops')
  })
})

describe('request body shorthand', () => {
  it('accepts Standard Schema directly (requestBody: Pet)', () => {
    const Pet = type({ name: 'string' })
    const spec = buildOpenAPISpec(
      [{
        path: '/pets',
        method: 'post',
        config: {
          requestBody: Pet,
          responses: { 201: { description: 'Created' } },
          handler: () => new Response(),
        },
      }],
      { title: 'Test', version: '1.0.0' },
    )
    const s = spec as any
    const body = s.paths['/pets'].post.requestBody
    expect(body.required).toBe(true)
    expect(body.content['application/json'].schema.properties).toBeDefined()
  })
})

describe('auto operationId', () => {
  it('generates operationId from method + path', () => {
    const spec = buildOpenAPISpec(
      [
        { path: '/pets', method: 'get', config: { responses: { 200: { description: 'OK' } }, handler: () => new Response() } },
        { path: '/pets/:id', method: 'get', config: { responses: { 200: { description: 'OK' } }, handler: () => new Response() } },
        { path: '/pets', method: 'post', config: { responses: { 201: { description: 'Created' } }, handler: () => new Response() } },
        { path: '/pets/:id', method: 'delete', config: { responses: { 204: { description: 'Deleted' } }, handler: () => new Response() } },
      ],
      { title: 'Test', version: '1.0.0' },
    )
    expect(spec.paths!['/pets']!.get!.operationId).toBe('getPets')
    expect(spec.paths!['/pets']!.post!.operationId).toBe('postPets')
    expect(spec.paths!['/pets/:id']!.get!.operationId).toBe('getPetsById')
    expect(spec.paths!['/pets/:id']!.delete!.operationId).toBe('deletePetsById')
  })

  it('uses explicit operationId when provided', () => {
    const spec = buildOpenAPISpec(
      [{
        path: '/pets',
        method: 'get',
        config: { operationId: 'listAllPets', responses: { 200: { description: 'OK' } }, handler: () => new Response() },
      }],
      { title: 'Test', version: '1.0.0' },
    )
    expect(spec.paths!['/pets']!.get!.operationId).toBe('listAllPets')
  })
})

describe('auto tags', () => {
  it('derives tags from first path segment', () => {
    const spec = buildOpenAPISpec(
      [
        { path: '/pets', method: 'get', config: { responses: { 200: { description: 'OK' } }, handler: () => new Response() } },
        { path: '/pets/:id', method: 'get', config: { responses: { 200: { description: 'OK' } }, handler: () => new Response() } },
        { path: '/users', method: 'get', config: { responses: { 200: { description: 'OK' } }, handler: () => new Response() } },
        { path: '/health/status', method: 'get', config: { responses: { 200: { description: 'OK' } }, handler: () => new Response() } },
      ],
      { title: 'Test', version: '1.0.0' },
    )
    expect(spec.paths!['/pets']!.get!.tags).toEqual(['pets'])
    expect(spec.paths!['/pets/:id']!.get!.tags).toEqual(['pets'])
    expect(spec.paths!['/users']!.get!.tags).toEqual(['users'])
    expect(spec.paths!['/health/status']!.get!.tags).toEqual(['health'])
  })

  it('uses explicit tags when provided', () => {
    const spec = buildOpenAPISpec(
      [{
        path: '/pets',
        method: 'get',
        config: { tags: ['animals'], responses: { 200: { description: 'OK' } }, handler: () => new Response() },
      }],
      { title: 'Test', version: '1.0.0' },
    )
    expect(spec.paths!['/pets']!.get!.tags).toEqual(['animals'])
  })

  it('returns empty tags for root path', () => {
    const spec = buildOpenAPISpec(
      [{
        path: '/',
        method: 'get',
        config: { responses: { 200: { description: 'OK' } }, handler: () => new Response() },
      }],
      { title: 'Test', version: '1.0.0' },
    )
    expect(spec.paths!['/']!.get!.tags).toEqual([])
  })
})

describe('shorthand integration with Hono', () => {
  it('full pipeline with shorthand', () => {
    const app = new Hono()
    const Pet = type({ name: 'string' })

    app.get('/pets', defineRoute({
      responses: { 200: Pet },
      handler: () => new Response(),
    }))

    const spec = getOpenAPISpec(app, { title: 'Test', version: '1.0.0' })
    const s = spec as any
    expect(s.paths['/pets'].get.responses['200'].description).toBe('OK')
    expect(s.paths['/pets'].get.responses['200'].content['application/json'].schema.properties).toBeDefined()
  })
})

// ---------------------------------------------------------------------------
// Runtime validation
// ---------------------------------------------------------------------------
describe('runtime validation', () => {
  it('returns 400 for invalid request body', async () => {
    const app = new Hono()

    app.post('/pets', defineRoute({
      requestBody: type({ name: 'string>0' }),
      responses: { 201: { description: 'Created' } },
      handler: (c) => c.json({ ok: true }, 201),
    }))

    const res = await app.request('/pets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '' }),
    })
    const body: any = await res.json()

    expect(res.status).toBe(400)
    expect(body.error).toBe('Validation failed')
    expect(Array.isArray(body.issues)).toBe(true)
  })

  it('passes valid request body through to handler', async () => {
    const app = new Hono()

    app.post('/pets', defineRoute({
      requestBody: type({ name: 'string>0' }),
      responses: { 201: { description: 'Created' } },
      handler: async (c) => {
        const body = await c.req.json()
        return c.json(body, 201)
      },
    }))

    const res = await app.request('/pets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Fido' }),
    })

    expect(res.status).toBe(201)
    expect(await res.json()).toEqual({ name: 'Fido' })
  })

  it('validates query parameters', async () => {
    const app = new Hono()

    app.get('/search', defineRoute({
      query: type({ q: 'string>0' }),
      responses: { 200: { description: 'OK' } },
      handler: (c) => c.json({ ok: true }),
    }))

    const res = await app.request('/search?q=')
    expect(res.status).toBe(400)
  })

  it('validates path parameters', async () => {
    const app = new Hono()

    app.get('/users/:id', defineRoute({
      params: type({ id: 'number' }),
      responses: { 200: { description: 'OK' } },
      handler: (c) => c.json({ ok: true }),
    }))

    const res = await app.request('/users/abc')
    expect(res.status).toBe(400)
  })

  it('validates headers', async () => {
    const app = new Hono()

    app.get('/protected', defineRoute({
      headers: type({ 'x-api-key': 'string>0' }),
      responses: { 200: { description: 'OK' } },
      handler: (c) => c.json({ ok: true }),
    }))

    const res = await app.request('/protected', {
      headers: { 'x-api-key': '' },
    })
    expect(res.status).toBe(400)
  })

  it('respects custom validation error handler', async () => {
    const restore = setOnValidationError((issues, c) => c.json({ error: 'Invalid' }, 422))

    const app = new Hono()
    app.post('/pets', defineRoute({
      requestBody: type({ name: 'string>0' }),
      responses: { 201: { description: 'Created' } },
      handler: (c) => c.json({ ok: true }, 201),
    }))

    const res = await app.request('/pets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '' }),
    })

    expect(res.status).toBe(422)
    expect((await res.json()) as any).toEqual({ error: 'Invalid' })

    restore()
  })
})

// ---------------------------------------------------------------------------
// Integration — full pipeline
// ---------------------------------------------------------------------------
describe('integration', () => {
  it('full pipeline: define → spec → serve', async () => {
    const app = new Hono()
    const Pet = type({ id: 'number', name: 'string' })

    app.get(
      '/pets/:id',
      defineRoute({
        summary: 'Get pet',
        params: type({ id: 'string' }),
        responses: {
          200: { description: 'OK', content: { 'application/json': { schema: Pet } } },
        },
        handler: (c) => c.json({ id: 1, name: 'Fido' }),
      }),
    )

    const spec = getOpenAPISpec(app, { title: 'Pet Store', version: '1.0.0' })
    const s = spec as any

    expect(s.openapi).toBe('3.1.0')
    expect(s.info.title).toBe('Pet Store')

    const getOp = s.paths['/pets/:id'].get
    expect(getOp.summary).toBe('Get pet')
    expect(getOp.parameters).toHaveLength(1)
    expect(getOp.parameters[0].name).toBe('id')
    expect(getOp.responses['200'].content['application/json'].schema.properties).toBeDefined()
  })

  it('handles request body and response in one route', async () => {
    const app = new Hono()
    const Pet = type({ id: 'number', name: 'string' })
    const CreatePet = type({ name: 'string' })

    app.post(
      '/pets',
      defineRoute({
        summary: 'Create pet',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: CreatePet } },
        },
        responses: {
          201: { description: 'Created', content: { 'application/json': { schema: Pet } } },
        },
        handler: (c) => c.json({ id: 1, name: 'Fido' }, 201),
      }),
    )

    const spec = getOpenAPISpec(app, { title: 'Pet Store', version: '1.0.0' })
    const s = spec as any
    const postOp = s.paths['/pets'].post
    expect(postOp.requestBody.required).toBe(true)
    expect(postOp.requestBody.content['application/json'].schema.type).toBe('object')
    expect(postOp.responses['201'].content['application/json'].schema.type).toBe('object')
  })
})
