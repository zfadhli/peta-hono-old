import { type } from "arktype";
import { Hono } from "hono";
import { getOpenAPISpec, route, serveScalarUI } from "./src/index.ts";

const app = new Hono();

const Pet = type({ id: "number", name: "string>0", species: "'cat'|'dog'" });

app.get(
	"/pets/:id",
	route()
		.summary("Get a pet by ID")
		.params(type({ id: "string" }))
		.response(200, Pet)
		.response(404, "Not found")
		.handle((c) => {
			const pets = {
				"1": { id: 1, name: "Fido", species: "dog" },
				"2": { id: 2, name: "Whiskers", species: "cat" },
			};
			const pet = pets[c.req.param("id") as keyof typeof pets];
			return pet ? c.json(pet) : c.json({ error: "not found" }, 404);
		}),
);

app.get(
	"/pets",
	route()
		.summary("List all pets")
		.query(type({ limit: "string", offset: "string" }))
		.response(200, type({ items: Pet }))
		.handle((c) => {
			const all = [
				{ id: 1, name: "Fido", species: "dog" },
				{ id: 2, name: "Whiskers", species: "cat" },
			];
			const limit = Number(c.req.query("limit") ?? 10);
			const offset = Number(c.req.query("offset") ?? 0);
			return c.json(all.slice(offset, offset + limit));
		}),
);

app.post(
	"/pets",
	route()
		.summary("Create a pet")
		.requestBody(type({ name: "string>0", species: "'cat'|'dog'" }))
		.response(201, Pet)
		.handle((c) => c.json({ id: 3, name: "New Pet", species: "dog" }, 201)),
);

const info = {
	title: "Pet Store API",
	version: "1.0.0",
	description: "A sample API for pets",
};

app.get("/openapi.json", (c) => c.json(getOpenAPISpec(app, info)));
app.get(
	"/docs",
	serveScalarUI({ specUrl: "/openapi.json", title: "Pet Store API Reference" }),
);

const port = Number(process.env.PORT) || 3099;
console.log(`Server running at http://localhost:${port}`);
Bun.serve({ fetch: app.fetch, port });

export default app;
