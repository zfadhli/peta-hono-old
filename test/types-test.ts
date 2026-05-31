import type { Context } from "hono";
import type {
	Infer,
	OpenAPIObject,
	RouteEntry,
	RouteScanner,
	SchemaObject,
} from "../src/index.ts";
import {
	buildOpenAPISpec,
	defineRoute,
	getOpenAPISpec,
	honoScanner,
	SpecContext,
	toOpenAPISchema,
} from "../src/index.ts";

type AssertEqual<T, U> = [T] extends [U]
	? [U] extends [T]
		? true
		: false
	: false;
type Expect<T extends true> = T;

// 1. defineRoute preserves handler type
const _handler = defineRoute({
	responses: { 200: { description: "OK" } },
	handler: (c: Context) => "ok",
});
type _HandlerType = Expect<
	AssertEqual<typeof _handler, (c: Context) => string>
>;

// 2. buildOpenAPISpec returns OpenAPIObject
const _spec = buildOpenAPISpec([], { title: "T", version: "1.0.0" });
type _SpecType = Expect<AssertEqual<typeof _spec, OpenAPIObject>>;

// 3. getOpenAPISpec returns OpenAPIObject
const _specFromScanner = getOpenAPISpec(
	null,
	{ title: "T", version: "1.0.0" },
	{ scan: () => [] },
);
type _ScannerSpecType = Expect<
	AssertEqual<typeof _specFromScanner, OpenAPIObject>
>;

// 4. SpecContext.toOpenAPISchema returns SchemaObject
const _ctx = new SpecContext();
const _ctxSchema = _ctx.toOpenAPISchema({ type: "object" });
type _CtxSchemaType = Expect<AssertEqual<typeof _ctxSchema, SchemaObject>>;

// 5. Free function toOpenAPISchema returns SchemaObject
const _freeSchema = toOpenAPISchema({ type: "object" });
type _FreeSchemaType = Expect<AssertEqual<typeof _freeSchema, SchemaObject>>;

// 6. honoScanner.scan returns RouteEntry[]
const _scanResult = honoScanner.scan({ routes: [] });
type _ScanResultType = Expect<AssertEqual<typeof _scanResult, RouteEntry[]>>;

// 7. RouteScanner is structurally typed
const _customScanner: RouteScanner = { scan: () => [] };

// 8. buildOpenAPISpec accepts optional SpecContext
const _ctxSpec = buildOpenAPISpec(
	[],
	{ title: "T", version: "1.0.0" },
	new SpecContext(),
);

// 9. getOpenAPISpec accepts optional scanner + optional context
const _fullSpec = getOpenAPISpec(
	null,
	{ title: "T", version: "1.0.0" },
	undefined,
	new SpecContext(),
);

// 10. Infer extracts output type from Standard Schema
type _InferObject = Infer<{
	"~standard": {
		vendor: "x";
		validate: (v: unknown) => { value?: { name: string } };
	};
}>;
type _InferObjectTest = Expect<AssertEqual<_InferObject, { name: string }>>;

// 11. Infer extracts output type with Promise return
type _InferPromise = Infer<{
	"~standard": {
		vendor: "x";
		validate: (v: unknown) => Promise<{ value?: number }>;
	};
}>;
type _InferPromiseTest = Expect<AssertEqual<_InferPromise, number>>;

// 12. Infer's never branch is unreachable when used correctly — no test needed
