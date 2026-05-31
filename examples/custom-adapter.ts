import { Hono } from "hono";
import {
	defineRoute,
	getOpenAPISpec,
	registerAdapter,
	serveScalarUI,
} from "../src/index.ts";

/**
 * Example: writing a custom schema adapter from scratch.
 *
 * Demonstrates how to define a toy schema format with Standard Schema
 * compliance, register an adapter to convert it to JSON Schema for
 * OpenAPI docs, and use it in routes.
 *
 * Run: bun run examples/custom-adapter.ts
 */

// ---------------------------------------------------------------------------
// Define a custom schema format
// ---------------------------------------------------------------------------
interface MySchema {
	"~standard": {
		version: 1;
		vendor: "my-custom";
		validate: (v: unknown) => { value: unknown };
	};
	type: "string" | "number" | "boolean";
	description?: string;
}

function my(
	type: "string" | "number" | "boolean",
	description?: string,
): MySchema {
	return {
		"~standard": {
			version: 1,
			vendor: "my-custom",
			validate: (v) => ({ value: v }),
		},
		type,
		description,
	};
}

// ---------------------------------------------------------------------------
// Register the adapter — converts MySchema to JSON Schema for OpenAPI docs
// ---------------------------------------------------------------------------
registerAdapter("my-custom", (schema: unknown) => {
	const s = schema as MySchema;
	return { type: s.type, description: s.description };
});

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------
const app = new Hono();

app.get(
	"/custom/:id",
	defineRoute({
		summary: "Custom adapter example",
		params: my("string", "The item ID"),
		query: my("string", "Filter by category"),
		headers: my("string", "API authorization token"),
		responses: { 200: my("string", "Result data") },
		handler: (c) => c.json({ id: c.req.param("id") }),
	}),
);

const info = { title: "Custom Adapter API", version: "1.0.0" };

app.get("/openapi.json", (c) => c.json(getOpenAPISpec(app, info)));
app.get(
	"/docs",
	serveScalarUI({ specUrl: "/openapi.json", title: "Custom Adapter Docs" }),
);

const port = Number(process.env.PORT) || 3098;
console.log(
	`Listening on http://localhost:${port}\nDocs at http://localhost:${port}/docs`,
);
Bun.serve({ fetch: app.fetch, port });
