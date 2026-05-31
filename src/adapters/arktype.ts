import { registerAdapter } from "../schemas.ts";

export function init(): void {
	registerAdapter("arktype", (schema: unknown) => {
		if (schema && typeof schema === "function" && "toJsonSchema" in schema) {
			return (
				schema as unknown as { toJsonSchema(): Record<string, unknown> }
			).toJsonSchema();
		}
		return undefined;
	});
}
