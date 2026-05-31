import { type } from "arktype";
import { Hono } from "hono";
import { defineRoute } from "../../../../src/index.ts";
import { CreateSpecies, Species } from "./schema.ts";

export function createSpeciesRouter() {
	const app = new Hono();

	let nextId = 1;
	const species = [
		{ id: nextId++, name: "dog" },
		{ id: nextId++, name: "cat" },
		{ id: nextId++, name: "bird" },
	];

	app.get(
		"/",
		defineRoute({
			summary: "List all species",
			responses: {
			200: {
				description: "A list of species",
				content: {
					"application/json": {
						schema: {
							type: "array",
							items: {
								type: "object",
								properties: {
									id: { type: "number" },
									name: { type: "string" },
								},
							},
						},
					},
				},
			},
		},
			handler: (c) => c.json(species),
		}),
	);

	app.post(
		"/",
		defineRoute({
			summary: "Create a species",
			requestBody: CreateSpecies,
			responses: { 201: Species, 400: "Invalid input" },
			handler: async (c) => {
				const body = await c.req.json() as typeof CreateSpecies.infer;
				const entry = { id: nextId++, name: body.name };
				species.push(entry);
				return c.json(entry, 201);
			},
		}),
	);

	return app;
}
