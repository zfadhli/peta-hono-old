import { Hono } from "hono";
import { route } from "../../../../src/index.ts";
import { CreatePet, ListPetsQuery, Pet } from "./schema.ts";

export let nextId = 4;
export const pets: Array<{ id: number; name: string; species: string }> = [
	{ id: 1, name: "Fido", species: "dog" },
	{ id: 2, name: "Whiskers", species: "cat" },
	{ id: 3, name: "Tweety", species: "bird" },
];

const app = new Hono();

app.get(
	"/",
	route()
		.summary("List all pets")
		.paginated({ maxLimit: 50, defaultLimit: 10 })
		.query(ListPetsQuery)
		.response(200, {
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
							},
						},
					},
				},
			},
		})
		.handle((c) => {
			const q = c.req.valid("query");
			let filtered = [...pets];
			if (q.species) filtered = filtered.filter((p) => p.species === q.species);
			return c.json(filtered.slice(q.offset, q.offset + q.limit));
		}),
);

app.post(
	"/",
	route()
		.summary("Create a pet")
		.requestBody(CreatePet)
		.response(201, Pet)
		.response(400, "Invalid input")
		.handle((c) => {
			const body = c.req.valid("json");
			const pet = { id: nextId++, name: body.name, species: body.species };
			pets.push(pet);
			return c.json(pet, 201);
		}),
);

export default app;
