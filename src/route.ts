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

/** @deprecated Use {@link RouteBuilder.onValidationError} on the route chain instead. Per-route handlers take precedence over the global handler. */
export function setOnValidationError(
	handler: ValidationErrorHandler,
): () => void {
	const prev = onValidationError;
	onValidationError = handler;
	return () => {
		onValidationError = prev;
	};
}

/** @internal */
export function createValidator(
	target: "json" | "query" | "param" | "header",
	schema: ArkTypeSchema,
	onError: ValidationErrorHandler,
): MiddlewareHandler {
	return validator(target, async (value, c) => {
		const result = await schema["~standard"].validate(value);

		if (Array.isArray(result)) {
			return onError(result, c);
		}

		const r = result as { issues?: Iterable<unknown>; value?: unknown };
		if (r.issues) {
			return onError([...r.issues], c);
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
		requestBody?: ArkTypeSchema;
		query?: ArkTypeSchema;
		params?: ArkTypeSchema;
		headers?: ArkTypeSchema;
		responses: Record<string, ArkTypeSchema | string | Record<string, unknown>>;
		onValidationError?: ValidationErrorHandler;
	} = { responses: {} };

	private static readonly VALIDATOR_MAP = [
		["requestBody", "json"] as const,
		["query", "query"] as const,
		["params", "param"] as const,
		["headers", "header"] as const,
	] as const;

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

	onValidationError(handler: ValidationErrorHandler): this {
		this._config.onValidationError = handler;
		return this;
	}

	handle(
		handler: (c: TypedContext<B, Q, P, Hd>) => Response | Promise<Response>,
	): MiddlewareHandler {
		const onError = this._config.onValidationError ?? onValidationError;
		const validators = this.buildValidators(onError);
		const routeConfig = this.buildRouteConfig(
			handler as (...args: unknown[]) => unknown,
		);
		const wrapped = this.composeHandler(validators, handler);
		return this.attachRouteMeta(wrapped, routeConfig);
	}

	private buildValidators(
		onError: ValidationErrorHandler,
	): MiddlewareHandler[] {
		const validators: MiddlewareHandler[] = [];
		for (const [key, target] of RouteBuilder.VALIDATOR_MAP) {
			const schema = this._config[key];
			if (schema != null) {
				validators.push(createValidator(target, schema, onError));
			}
		}
		return validators;
	}

	private buildRouteConfig(
		handler: (...args: unknown[]) => unknown,
	): RouteConfig {
		return {
			...this._config,
			responses: this._config.responses as RouteConfig["responses"],
			handler,
		};
	}

	private composeHandler(
		validators: MiddlewareHandler[],
		handler: (c: TypedContext<B, Q, P, Hd>) => Response | Promise<Response>,
	): MiddlewareHandler {
		return async (c: Context, _next: Next): Promise<Response | undefined> => {
			const run = async (i: number): Promise<Response | undefined> => {
				if (i < validators.length) {
					const result = await validators[i]!(
						c,
						run.bind(null, i + 1) as unknown as Next,
					);
					return result ?? undefined;
				}
				return handler(c as unknown as TypedContext<B, Q, P, Hd>) ?? undefined;
			};
			return run(0);
		};
	}

	private attachRouteMeta(
		handler: MiddlewareHandler,
		config: RouteConfig,
	): MiddlewareHandler {
		Object.defineProperty(handler, OPENAPI_META, {
			value: config,
			writable: false,
		});
		return handler;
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
