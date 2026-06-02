import { type } from "arktype";
import { Hono } from "hono";
import { route } from "../../../../../src/index.ts";
import { pets } from "../index.ts";
import { Pet, UpdatePet } from "../schema.ts";

const app = new Hono();

app.get(
	"/",
	route()
		.summary("Get a pet by ID")
		.params(type({ id: "string" }))
		.response(200, Pet)
		.response(404, "Not found")
		.handle((c) => {
			const pet = pets.find((p) => p.id === Number(c.req.param("id")));
			return pet ? c.json(pet) : c.json({ error: "not found" }, 404);
		}),
);

app.patch(
	"/",
	route()
		.summary("Update a pet")
		.params(type({ id: "string" }))
		.requestBody(UpdatePet)
		.response(200, Pet)
		.response(404, "Not found")
		.handle((c) => {
			const pet = pets.find((p) => p.id === Number(c.req.param("id")));
			if (!pet) return c.json({ error: "not found" }, 404);
			const body = c.req.valid("json");
			if (body?.name) pet.name = body.name;
			if (body?.species) pet.species = body.species;
			return c.json(pet);
		}),
);

app.delete(
	"/",
	route()
		.summary("Delete a pet")
		.params(type({ id: "string" }))
		.response(204, "Deleted")
		.response(404, "Not found")
		.handle((c) => {
			const idx = pets.findIndex((p) => p.id === Number(c.req.param("id")));
			if (idx === -1) return c.json({ error: "not found" }, 404);
			pets.splice(idx, 1);
			return c.newResponse(null, 204);
		}),
);

export default app;
