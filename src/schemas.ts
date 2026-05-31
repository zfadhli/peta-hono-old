import type { SchemaAdapter, SchemaObject } from './types.ts'
import { init as initArkType } from './adapters/arktype.ts'

// ---------------------------------------------------------------------------
// Lazy built-in adapter registration (called on first schema conversion)
// ---------------------------------------------------------------------------
let builtinsRegistered = false
function ensureBuiltins(): void {
  if (builtinsRegistered) return
  builtinsRegistered = true
  initArkType()
}

// ---------------------------------------------------------------------------
// Standard Schema detection
// ---------------------------------------------------------------------------
export function isStandardSchema(value: unknown): value is { '~standard': { vendor: string } } {
  if (value === null || value === undefined) return false
  if (typeof value !== 'object' && typeof value !== 'function') return false
  const vendor = (value as Record<string, unknown>)?.['~standard'] as { vendor: string } | undefined
  return typeof vendor?.vendor === 'string'
}

// ---------------------------------------------------------------------------
// Default adapter template — cloned into each SpecContext
// ---------------------------------------------------------------------------
const defaultAdapters = new Map<string, SchemaAdapter>()

export function registerAdapter(vendor: string, adapter: SchemaAdapter): void {
  defaultAdapters.set(vendor, adapter)
}

// ---------------------------------------------------------------------------
// SpecContext — isolated adapter scope for a single spec generation
// ---------------------------------------------------------------------------
export class SpecContext {
  readonly #adapters: Map<string, SchemaAdapter>
  readonly #warnings: string[] = []
  readonly #consoleWarn: boolean

  constructor(adapters?: Iterable<[string, SchemaAdapter]>, consoleWarn = false) {
    ensureBuiltins()
    this.#adapters = adapters ? new Map(adapters) : new Map(defaultAdapters)
    this.#consoleWarn = consoleWarn
  }

  get warnings(): readonly string[] {
    return this.#warnings
  }

  #warn(msg: string): void {
    this.#warnings.push(msg)
    if (this.#consoleWarn) {
      console.warn('[peta-hono]', msg)
    }
  }

  registerAdapter(vendor: string, adapter: SchemaAdapter): void {
    this.#adapters.set(vendor, adapter)
  }

  toOpenAPISchema(schema: unknown): SchemaObject {
    if (schema === null || schema === undefined) return {}

    if (isStandardSchema(schema)) {
      const vendor = schema['~standard'].vendor
      const adapter = this.#adapters.get(vendor)
      if (adapter) {
        let result: SchemaObject | undefined | null
        try {
          result = adapter(schema)
        } catch (err) {
          this.#warn(`adapter '${vendor}' threw: ${err instanceof Error ? err.message : err}`)
          return {}
        }
        if (result) return result
        this.#warn(`adapter '${vendor}' returned no schema`)
        return {}
      }
      this.#warn(`no adapter registered for vendor '${vendor}'`)
    }

    if (typeof schema === 'object' && !Array.isArray(schema)) {
      return schema as SchemaObject
    }

    this.#warn(`cannot convert value of type '${typeof schema}' — expected a Standard Schema or JSON Schema object`)
    return {}
  }
}

// ---------------------------------------------------------------------------
// Free function — convenience, delegates to a fresh SpecContext
// ---------------------------------------------------------------------------
export function toOpenAPISchema(schema: unknown): SchemaObject {
  ensureBuiltins()
  return new SpecContext(undefined, true).toOpenAPISchema(schema)
}
