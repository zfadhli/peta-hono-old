import type { SchemaObject } from "./types.ts";

/** Detect ArkType types — they're functions with toJsonSchema() */
function isArkType(schema: unknown): boolean {
	return typeof schema === "function" && "toJsonSchema" in schema;
}

/**
 * Convert an ArkType schema (or plain JSON Schema object) to an OpenAPI
 * Schema Object. Wraps ArkType's toJsonSchema() with error handling.
 */
export function toOpenAPISchema(schema: unknown): SchemaObject {
	if (schema === null || schema === undefined) return {};

	if (isArkType(schema)) {
		try {
			return (
				schema as unknown as { toJsonSchema(): Record<string, unknown> }
			).toJsonSchema();
		} catch (err) {
			console.warn(
				"[peta-hono] schema conversion failed:",
				err instanceof Error ? err.message : err,
			);
			return {};
		}
	}

	if (typeof schema === "object" && !Array.isArray(schema)) {
		return schema as SchemaObject;
	}

	return {};
}
