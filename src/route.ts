import type { Context, MiddlewareHandler } from "hono";
import { validator } from "hono/validator";
import type { RouteConfig } from "./types.ts";

const OPENAPI_META = Symbol("openapi-meta");

function isArkType(schema: unknown): boolean {
	return typeof schema === "function" && "toJsonSchema" in schema;
}

// ---------------------------------------------------------------------------
// Validation error handler — customize the response on validation failure
// ---------------------------------------------------------------------------
export type ValidationErrorHandler = (
	issues: unknown[],
	c: Context,
) => Response | Promise<Response>;

let onValidationError: ValidationErrorHandler = (issues, c) => {
	return c.json({ error: "Validation failed", issues }, 400);
};

export function setOnValidationError(
	handler: ValidationErrorHandler,
): () => void {
	const prev = onValidationError;
	onValidationError = handler;
	return () => {
		onValidationError = prev;
	};
}

function buildValidators(
	config: Omit<RouteConfig, "handler">,
): MiddlewareHandler[] {
	const mw: MiddlewareHandler[] = [];

	if (config.requestBody && isArkType(config.requestBody)) {
		mw.push(createValidator("json", config.requestBody));
	}
	if (config.query && isArkType(config.query)) {
		mw.push(createValidator("query", config.query));
	}
	if (config.params && isArkType(config.params)) {
		mw.push(createValidator("param", config.params));
	}
	if (config.headers && isArkType(config.headers)) {
		mw.push(createValidator("header", config.headers));
	}

	return mw;
}

function createValidator(
	target: "json" | "query" | "param" | "header",
	schema: unknown,
): MiddlewareHandler {
	return validator(target, async (value, c) => {
		const std = (schema as { "~standard": { validate: (v: unknown) => any } })[
			"~standard"
		];
		const result = await std.validate(value);

		if (Array.isArray(result)) {
			return onValidationError(result, c);
		}

		const r = result as { issues?: Iterable<unknown>; value?: unknown };
		if (r.issues) {
			return onValidationError([...r.issues], c);
		}

		if ("value" in r && r.value !== undefined) {
			return r.value;
		}

		return c.json({ error: "Validation returned no value" }, 400);
	});
}

// ---------------------------------------------------------------------------
// defineRoute — returns a single handler, with auto-validation when schemas
// are present in the config
// ---------------------------------------------------------------------------
export function defineRoute<T extends (c: Context, ...args: any[]) => any>(
	config: Omit<RouteConfig, "handler"> & { handler: T },
): T {
	const { handler } = config;
	const validators = buildValidators(config);

	if (validators.length === 0) {
		Object.defineProperty(handler, OPENAPI_META, {
			value: config as unknown as RouteConfig,
			writable: false,
		});
		return handler;
	}

	const wrapped: MiddlewareHandler = async (c, next) => {
		let i = 0;
		const run = async (): Promise<Response | undefined> => {
			if (i < validators.length) {
				const result = await validators[i++]!(c, run as any);
				return result ?? undefined;
			}
			const result = await handler(c, next);
			return result ?? undefined;
		};
		return run();
	};

	Object.defineProperty(wrapped, OPENAPI_META, {
		value: config as unknown as RouteConfig,
		writable: false,
	});
	return wrapped as T;
}

export function getRouteMeta(handler: unknown): RouteConfig | undefined {
	if (typeof handler !== "function") return undefined;
	return (handler as unknown as Record<symbol, unknown>)[OPENAPI_META] as
		| RouteConfig
		| undefined;
}
