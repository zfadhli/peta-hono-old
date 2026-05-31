import type { Context } from "hono";
import type { OpenAPIObject, RouteEntry, RouteScanner } from "../src/index.ts";
import {
	buildOpenAPISpec,
	defineRoute,
	getOpenAPISpec,
	honoScanner,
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

// 4. honoScanner.scan returns RouteEntry[]
const _scanResult = honoScanner.scan({ routes: [] });
type _ScanResultType = Expect<AssertEqual<typeof _scanResult, RouteEntry[]>>;

// 5. RouteScanner is structurally typed
const _customScanner: RouteScanner = { scan: () => [] };
