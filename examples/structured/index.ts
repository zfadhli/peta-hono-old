import { Hono } from "hono";
import { cors } from "hono/cors";
import { getOpenAPISpec, serveScalarUI } from "../../src/index.ts";
import { createPetsRouter } from "./routes/pets/index.ts";
import { createSpeciesRouter } from "./routes/species/index.ts";

const app = new Hono();

app.use("*", cors());

// Mount sub-routers
app.route("/pets", createPetsRouter());
app.route("/species", createSpeciesRouter());

// Health check (not in OpenAPI docs — no defineRoute)
app.get("/health", (c) => c.json({ status: "ok" }));

// OpenAPI spec + Scalar docs — captures all routes including mounted ones
const info = {
	title: "Pet Store API",
	version: "1.0.0",
	description: "A structured Hono app with peta-hono.",
};

app.get("/openapi.json", (c) => c.json(getOpenAPISpec(app, info)));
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
