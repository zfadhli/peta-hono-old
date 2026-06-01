import { Hono } from "hono";
import { cors } from "hono/cors";
import { getOpenAPISpec, loadRoutes, serveScalarUI } from "../../src/index.ts";

const app = new Hono();

app.use("*", cors());

// Auto-load routes from ./routes directory, mounted under /api
await loadRoutes(app, new URL("./routes", import.meta.url).pathname, {
	basePath: "/api",
});

// Health check (not in OpenAPI docs)
app.get("/health", (c) => c.json({ status: "ok" }));

// OpenAPI spec + Scalar docs — basePath strips /api prefix so
// auto-tags derive "pets" / "species" instead of "api"
const info = {
	title: "Pet Store API",
	version: "1.0.0",
	description: "A structured Hono app with peta-hono.",
};

app.get("/openapi.json", (c) =>
	c.json(getOpenAPISpec(app, info, undefined, { basePath: "/api" })),
);
app.get(
	"/docs",
	serveScalarUI({ specUrl: "/openapi.json", title: "Pet Store API" }),
);

const port = Number(process.env.PORT) || 3096;
console.log(
	`Listening on http://localhost:${port}\nDocs at http://localhost:${port}/docs`,
);
Bun.serve({ fetch: app.fetch, port }); // For Node: `npm i @hono/node-server` + `serve({ fetch, port })` from it

export default app;
