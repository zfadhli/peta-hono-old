import type { Context, MiddlewareHandler, Next } from "hono";
import { validator } from "hono/validator";
import type { ArkTypeSchema, RouteConfig, TypedContext } from "./types.ts";

const OPENAPI_META = Symbol("openapi-meta");

interface HandlerWithMeta {
	[OPENAPI_META]?: RouteConfig;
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

function createValidator(
	target: "json" | "query" | "param" | "header",
	schema: unknown,
): MiddlewareHandler {
	return validator(target, async (value, c) => {
		const std = (
			schema as {
				"~standard": {
					validate: (v: unknown) => {
						issues?: Iterable<unknown>;
						value?: unknown;
					};
				};
			}
		)["~standard"];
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
// RouteBuilder — fluent chain API
// ---------------------------------------------------------------------------
export class RouteBuilder<B = never, Q = never, P = never, Hd = never> {
	private _config: {
		summary?: string;
		description?: string;
		operationId?: string;
		tags?: string[];
		deprecated?: boolean;
		requestBody?: unknown;
		query?: unknown;
		params?: unknown;
		headers?: unknown;
		responses: Record<string, unknown>;
	} = { responses: {} };

	summary(s: string): this {
		this._config.summary = s;
		return this;
	}

	description(s: string): this {
		this._config.description = s;
		return this;
	}

	operationId(s: string): this {
		this._config.operationId = s;
		return this;
	}

	tags(...t: string[]): this {
		this._config.tags = t;
		return this;
	}

	deprecated(d = true): this {
		this._config.deprecated = d;
		return this;
	}

	requestBody<S extends ArkTypeSchema>(schema: S): RouteBuilder<S, Q, P, Hd> {
		this._config.requestBody = schema;
		return this as unknown as RouteBuilder<S, Q, P, Hd>;
	}

	query<S extends ArkTypeSchema>(schema: S): RouteBuilder<B, S, P, Hd> {
		this._config.query = schema;
		return this as unknown as RouteBuilder<B, S, P, Hd>;
	}

	params<S extends ArkTypeSchema>(schema: S): RouteBuilder<B, Q, S, Hd> {
		this._config.params = schema;
		return this as unknown as RouteBuilder<B, Q, S, Hd>;
	}

	headers<S extends ArkTypeSchema>(schema: S): RouteBuilder<B, Q, P, S> {
		this._config.headers = schema;
		return this as unknown as RouteBuilder<B, Q, P, S>;
	}

	response(
		status: number | string,
		value: ArkTypeSchema | string | Record<string, unknown>,
	): this {
		this._config.responses[String(status)] = value;
		return this;
	}

	handle(
		handler: (c: TypedContext<B, Q, P, Hd>) => Response | Promise<Response>,
	): MiddlewareHandler {
		const validators: MiddlewareHandler[] = [];

		if (this._config.requestBody != null) {
			validators.push(createValidator("json", this._config.requestBody));
		}
		if (this._config.query != null) {
			validators.push(createValidator("query", this._config.query));
		}
		if (this._config.params != null) {
			validators.push(createValidator("param", this._config.params));
		}
		if (this._config.headers != null) {
			validators.push(createValidator("header", this._config.headers));
		}

		const routeConfig: RouteConfig = {
			...this._config,
			responses: this._config.responses as RouteConfig["responses"],
			handler: handler as (...args: unknown[]) => unknown,
		};

		const wrapped = (
			validators.length === 0
				? (c: Context) => handler(c as unknown as TypedContext<B, Q, P, Hd>)
				: async (c: Context, next: Next) => {
						let i = 0;
						const run = async (): Promise<Response | undefined> => {
							if (i < validators.length) {
								const result = await validators[i++]!(
									c,
									run as unknown as Next,
								);
								return result ?? undefined;
							}
							const result = await handler(
								c as unknown as TypedContext<B, Q, P, Hd>,
							);
							return result ?? undefined;
						};
						return run();
					}
		) as MiddlewareHandler;

		Object.defineProperty(wrapped, OPENAPI_META, {
			value: routeConfig,
			writable: false,
		});

		return wrapped;
	}
}

export function route<
	B = never,
	Q = never,
	P = never,
	Hd = never,
>(): RouteBuilder<B, Q, P, Hd> {
	return new RouteBuilder<B, Q, P, Hd>();
}

export function getRouteMeta(handler: unknown): RouteConfig | undefined {
	if (typeof handler !== "function") return undefined;
	return (handler as HandlerWithMeta)[OPENAPI_META];
}
