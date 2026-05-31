export interface StandardSchemaV2<Input = unknown, Output = Input> {
	"~standard": {
		version: 1 | 2;
		vendor: string;
		validate: (value: unknown) =>
			| {
					issues?: Iterable<{ message?: string; path?: (string | number)[] }>;
					value?: Output;
			  }
			| Promise<{
					issues?: Iterable<{ message?: string; path?: (string | number)[] }>;
					value?: Output;
			  }>;
	};
}

export type SchemaObject = Record<string, unknown>;

export type SchemaAdapter = (
	schema: unknown,
) => SchemaObject | undefined | null;

/** Extract the output type from any Standard Schema */
type Unwrap<T> = T extends Promise<infer U> ? U : T;

export type Infer<T> = T extends {
	"~standard": {
		validate: (...args: any[]) => infer R;
	};
}
	? Unwrap<R> extends { value?: infer O }
		? O
		: never
	: never;

export interface InfoObject {
	title: string;
	version: string;
	description?: string;
	summary?: string;
}

export interface ServerObject {
	url: string;
	description?: string;
}

export interface ParameterObject {
	name: string;
	in: "query" | "path" | "header" | "cookie";
	description?: string;
	required?: boolean;
	deprecated?: boolean;
	schema: SchemaObject;
}

export interface MediaTypeObject {
	schema: SchemaObject;
}

export interface RequestBodyObject {
	description?: string;
	required?: boolean;
	content: Record<string, MediaTypeObject>;
}

export interface ResponseObject {
	description: string;
	content?: Record<string, MediaTypeObject>;
}

export type ResponsesObject = Record<string, ResponseObject>;

export interface OperationObject {
	summary?: string;
	description?: string;
	operationId?: string;
	tags?: string[];
	parameters?: ParameterObject[];
	requestBody?: RequestBodyObject;
	responses?: ResponsesObject;
	deprecated?: boolean;
}

export interface PathItemObject {
	summary?: string;
	description?: string;
	get?: OperationObject;
	post?: OperationObject;
	put?: OperationObject;
	delete?: OperationObject;
	patch?: OperationObject;
	parameters?: ParameterObject[];
}

export type PathsObject = Record<string, PathItemObject>;

export interface OpenAPIObject {
	openapi: string;
	info: InfoObject;
	jsonSchemaDialect?: string;
	servers?: ServerObject[];
	paths?: PathsObject;
	components?: Record<string, unknown>;
	security?: Record<string, string[]>[];
	tags?: { name: string; description?: string }[];
}

export type StatusCode =
	| "200"
	| "201"
	| "202"
	| "204"
	| "301"
	| "304"
	| "400"
	| "401"
	| "403"
	| "404"
	| "405"
	| "409"
	| "422"
	| "429"
	| "500"
	| "502"
	| "503"
	| (string & {});

export type ResponseValue =
	| string
	| { "~standard": { vendor: string } }
	| { description?: string; content?: Record<string, { schema: unknown }> };

export type StandardSchema = {
	"~standard": { vendor: string; validate?: (v: unknown) => any };
};

export interface RouteConfig {
	summary?: string;
	description?: string;
	operationId?: string;
	tags?: string[];
	query?: StandardSchema;
	params?: StandardSchema;
	headers?: StandardSchema;
	requestBody?:
		| StandardSchema
		| {
				description?: string;
				required?: boolean;
				content: Record<string, { schema: unknown }>;
		  };
	responses: Partial<Record<StatusCode, ResponseValue>>;
	handler: (...args: unknown[]) => unknown;
}

export interface RouteEntry {
	path: string;
	method: string;
	config: RouteConfig;
}

export interface RouteScanner {
	scan(app: unknown): RouteEntry[];
}
