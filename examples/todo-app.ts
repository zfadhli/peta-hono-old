import { type } from "arktype";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { defineRoute, getOpenAPISpec, serveScalarUI, validate } from "../src/index.ts";

const app = new Hono();

app.use("*", cors());
app.use("*", logger());

const Todo = type({
	id: "number",
	title: "string>0",
	completed: "boolean",
	createdAt: "string",
});
const CreateTodo = type({ title: "string>0" });
const UpdateTodo = type({
	title: "string>0 | undefined",
	completed: "boolean | undefined",
	id: "never",
	createdAt: "never",
});
const ErrorResponse = type({ error: "string" });
const PaginationQuery = type({
	page: "string",
	limit: "string",
	completed: "boolean | undefined",
});

let nextId = 1;
const todos: Array<{
	id: number;
	title: string;
	completed: boolean;
	createdAt: string;
}> = [];

const NotFound = { 404: ErrorResponse };

const validateCreateTodo = validate("json", CreateTodo);
const validateUpdateTodo = validate("json", UpdateTodo);

app.post(
	"/todos",
	validateCreateTodo,
	defineRoute({
		summary: "Create a todo",
		requestBody: CreateTodo,
		responses: { 201: Todo, 400: ErrorResponse },
		handler: (c) => {
			const body = c.req.valid("json") as typeof CreateTodo.infer;
			if (!body?.title?.trim())
				return c.json({ error: "title is required" }, 400);
			const todo = {
				id: nextId++,
				title: body.title.trim(),
				completed: false,
				createdAt: new Date().toISOString(),
			};
			todos.push(todo);
			return c.json(todo, 201);
		},
	}),
);

app.get(
	"/todos",
	defineRoute({
		summary: "List todos",
		query: PaginationQuery,
		responses: { 200: type({ items: Todo }) },
		handler: (c) => {
			const page = Number(c.req.query("page") ?? 1);
			const limit = Number(c.req.query("limit") ?? 20);
			const completed = c.req.query("completed");
			let filtered = [...todos];
			if (completed === "true") filtered = filtered.filter((t) => t.completed);
			if (completed === "false")
				filtered = filtered.filter((t) => !t.completed);
			filtered.sort((a, b) => b.id - a.id);
			return c.json(
				filtered.slice((page - 1) * limit, (page - 1) * limit + limit),
			);
		},
	}),
);

app.get(
	"/todos/:id",
	defineRoute({
		summary: "Get a todo by ID",
		params: type({ id: "string" }),
		responses: { 200: Todo, ...NotFound },
		handler: (c) => {
			const todo = todos.find((t) => t.id === Number(c.req.param("id")));
			return todo ? c.json(todo) : c.json({ error: "not found" }, 404);
		},
	}),
);

app.patch(
	"/todos/:id",
	validateUpdateTodo,
	defineRoute({
		summary: "Update a todo",
		params: type({ id: "string" }),
		requestBody: UpdateTodo,
		responses: { 200: Todo, ...NotFound },
		handler: (c) => {
			const todo = todos.find((t) => t.id === Number(c.req.param("id")));
			if (!todo) return c.json({ error: "not found" }, 404);
			const body = c.req.valid("json") as typeof UpdateTodo.infer;
			if (body?.title?.trim()) todo.title = body.title.trim();
			if (body?.completed !== undefined) todo.completed = body.completed;
			return c.json(todo);
		},
	}),
);

app.delete(
	"/todos/:id",
	defineRoute({
		summary: "Delete a todo",
		params: type({ id: "string" }),
		responses: { 204: "Deleted", ...NotFound },
		handler: (c) => {
			const idx = todos.findIndex((t) => t.id === Number(c.req.param("id")));
			if (idx === -1) return c.json({ error: "not found" }, 404);
			todos.splice(idx, 1);
			return c.newResponse(null, 204);
		},
	}),
);

app.get("/health", (c) => c.json({ status: "ok", uptime: process.uptime() }));

const info = {
	title: "Todo API",
	version: "2.0.0",
	description: "A full-featured Todo API.",
};

app.get("/openapi.json", (c) => c.json(getOpenAPISpec(app, info)));
app.get(
	"/docs",
	serveScalarUI({ specUrl: "/openapi.json", title: "Todo API Docs" }),
);

const port = Number(process.env.PORT) || 3097;
console.log(
	`Listening on http://localhost:${port}\nDocs at http://localhost:${port}/docs`,
);
Bun.serve({ fetch: app.fetch, port }); // For Node: `npm i @hono/node-server` + `serve({ fetch, port })` from it
