import { type } from "arktype";
import { Hono } from "hono";
import { defineRoute } from "../../../../src/index.ts";
import { CreatePet, ListPetsQuery, Pet, UpdatePet } from "./schema.ts";

export function createPetsRouter() {
	const app = new Hono();

	let nextId = 4;
	const pets = [
		{ id: 1, name: "Fido", species: "dog" },
		{ id: 2, name: "Whiskers", species: "cat" },
		{ id: 3, name: "Tweety", species: "bird" },
	];

	app.get(
		"/",
		defineRoute({
			summary: "List all pets",
			query: ListPetsQuery,
			responses: {
				200: {
					description: "A list of pets",
					content: {
						"application/json": {
							schema: {
								type: "array",
								items: {
									type: "object",
									properties: {
										id: { type: "number" },
										name: { type: "string" },
										species: { type: "string" },
									},
								},
							},
						},
					},
				},
			},
			handler: (c) => {
				let filtered = [...pets];
				const species = c.req.query("species");
				if (species) filtered = filtered.filter((p) => p.species === species);
				const limit = Number(c.req.query("limit") ?? 10);
				const offset = Number(c.req.query("offset") ?? 0);
				return c.json(filtered.slice(offset, offset + limit));
			},
		}),
	);

	app.post(
		"/",
		defineRoute({
			summary: "Create a pet",
			requestBody: CreatePet,
			responses: { 201: Pet, 400: "Invalid input" },
			handler: async (c) => {
				const body = await c.req.json() as typeof CreatePet.infer;
				const pet = { id: nextId++, name: body.name, species: body.species };
				pets.push(pet);
				return c.json(pet, 201);
			},
		}),
	);

	app.get(
		"/:id",
		defineRoute({
			summary: "Get a pet by ID",
			params: type({ id: "string" }),
			responses: { 200: Pet, 404: "Not found" },
			handler: (c) => {
				const pet = pets.find((p) => p.id === Number(c.req.param("id")));
				return pet ? c.json(pet) : c.json({ error: "not found" }, 404);
			},
		}),
	);

	app.patch(
		"/:id",
		defineRoute({
			summary: "Update a pet",
			params: type({ id: "string" }),
			requestBody: UpdatePet,
			responses: { 200: Pet, 404: "Not found" },
			handler: async (c) => {
				const pet = pets.find((p) => p.id === Number(c.req.param("id")));
				if (!pet) return c.json({ error: "not found" }, 404);
				const body = await c.req.json() as typeof UpdatePet.infer;
				if (body?.name) pet.name = body.name;
				if (body?.species) pet.species = body.species;
				return c.json(pet);
			},
		}),
	);

	app.delete(
		"/:id",
		defineRoute({
			summary: "Delete a pet",
			params: type({ id: "string" }),
			responses: { 204: "Deleted", 404: "Not found" },
			handler: (c) => {
				const idx = pets.findIndex((p) => p.id === Number(c.req.param("id")));
				if (idx === -1) return c.json({ error: "not found" }, 404);
				pets.splice(idx, 1);
				return c.newResponse(null, 204);
			},
		}),
	);

	return app;
}
