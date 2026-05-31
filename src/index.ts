export { defineRoute, getRouteMeta, setOnValidationError } from './route.ts'
export type { ValidationErrorHandler } from './route.ts'
export { registerAdapter, toOpenAPISchema, SpecContext } from './schemas.ts'
export { buildOpenAPISpec, getOpenAPISpec } from './spec.ts'
export { honoScanner } from './hono-scanner.ts'
export { init as registerArkType } from './adapters/arktype.ts'
export { serveScalarUI } from './scalar.ts'
export type { ScalarUIOptions, HtmlContext } from './scalar.ts'
export type {
  Infer,
  RouteConfig,
  StandardSchema,
  RouteEntry,
  StatusCode,
  RouteScanner,
  OpenAPIObject,
  InfoObject,
  SchemaObject,
  StandardSchemaV2,
  SchemaAdapter,
} from './types.ts'
