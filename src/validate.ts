import type { MiddlewareHandler } from "hono";

export function validate<Target extends "json" | "form" | "query" | "param" | "header">(
	target: Target,
	schema: { "~standard": { validate: (v: unknown) => any } },
): MiddlewareHandler<
	any,
	string,
	{ in: Record<Target, unknown>; out: Record<Target, unknown> }
> {
	return async (c, next) => {
		const value =
			target === "json"
				? await c.req.raw.clone().json()
				: target === "query"
					? c.req.query()
					: target === "param"
						? c.req.param()
						: c.req.header();

		const result = await schema["~standard"].validate(value);

		if (Array.isArray(result)) {
			return c.json({ error: "Validation failed", issues: result }, 400);
		}

		const r = result as { issues?: Iterable<unknown>; value?: unknown };
		if (r.issues) {
			return c.json({ error: "Validation failed", issues: [...r.issues] }, 400);
		}

		if ("value" in r && r.value !== undefined) {
			c.req.addValidatedData(target, r.value as {});
		} else {
			return c.json({ error: "Validation returned no value" }, 400);
		}

		return next?.();
	};
}
