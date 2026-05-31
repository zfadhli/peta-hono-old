import { Hono } from "hono";
import { defineRoute } from "../../../../src/index.ts";

const app = new Hono();

app.get(
	"/",
	defineRoute({
		summary: "Test route",
		responses: { 200: { description: "OK" } },
		handler: () => new Response(),
	}),
);

export default app;
