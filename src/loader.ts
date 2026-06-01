import { readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { Hono } from "hono";

/**
 * Load routes from a directory where each subdirectory contains an index.ts
 * that exports a Hono app (default export) or a function that returns one.
 *
 * Convention:
 *   routes/
 *     pets/
 *       index.ts    → export default new Hono()  or  export function routes()
 *     species/
 *       index.ts    → export default new Hono()  or  export function routes()
 *
 * Each sub-router is mounted at `/${subdirectoryName}`, or at
 * `${basePath}/${subdirectoryName}` if `basePath` is provided.
 */
export async function loadRoutes(
	app: Hono<any, any, any>,
	dir: string,
	options?: { basePath?: string },
): Promise<void> {
	const resolvedDir = resolve(dir);

	let entries: string[];
	try {
		entries = readdirSync(resolvedDir);
	} catch {
		console.warn(`[peta-hono] could not read routes directory: ${dir}`);
		return;
	}

	const mount = (entry: string) =>
		options?.basePath
			? `${options.basePath.replace(/\/+$/, "")}/${entry}`
			: `/${entry}`;

	for (const entry of entries) {
		const fullPath = join(resolvedDir, entry);
		if (!statSync(fullPath).isDirectory()) continue;

		try {
			const mod = await import(join(fullPath, "index.ts"));
			const router: unknown = mod.default ?? mod.routes ?? mod.router;

			if (router instanceof Hono) {
				app.route(mount(entry), router);
			} else if (typeof router === "function") {
				const result = router();
				if (result instanceof Hono) {
					app.route(mount(entry), result);
				}
			}
		} catch (err) {
			console.warn(
				`[peta-hono] could not load routes from "${entry}": ${
					err instanceof Error ? err.message : err
				}`,
			);
		}
	}
}
