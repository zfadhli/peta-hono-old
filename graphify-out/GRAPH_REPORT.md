# Graph Report - peta-hono  (2026-06-02)

## Corpus Check
- 27 files · ~13,328 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 339 nodes · 439 edges · 25 communities (17 shown, 8 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 1 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `9bc4ccb4`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 23|Community 23]]
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 27|Community 27]]

## God Nodes (most connected - your core abstractions)
1. `RouteBuilder` - 22 edges
2. `compilerOptions` - 20 edges
3. `buildOpenAPISpec()` - 13 edges
4. `peta-hono` - 8 edges
5. ``route()` — chain API` - 8 edges
6. ``loadRoutes(app, dir, options?)`` - 8 edges
7. ``setOnValidationError(handler)`` - 8 edges
8. `API` - 7 edges
9. ``StatusCode`` - 6 edges
10. `Build` - 6 edges

## Surprising Connections (you probably didn't know these)
- `buildOpenAPISpec()` --calls--> `s`  [INFERRED]
  src/spec.ts → test/index.test.ts
- `honoScanner` --references--> `Hono`  [EXTRACTED]
  src/hono-scanner.ts → package.json
- `toOpenAPISchema` --calls--> `ArkType`  [EXTRACTED]
  src/schemas.ts → package.json
- `src/index.ts (barrel)` --references--> `honoScanner`  [EXTRACTED]
  src/index.ts → src/hono-scanner.ts
- `src/index.ts (barrel)` --references--> `toOpenAPISchema`  [EXTRACTED]
  src/index.ts → src/schemas.ts

## Hyperedges (group relationships)
- **OpenAPI Spec Generation Pipeline** — spec_getOpenAPISpec, spec_buildOpenAPISpec, scanner_honoScanner, schemas_toOpenAPISchema, types_RouteEntry, types_RouteConfig, types_InfoObject, types_OpenAPIObject, route_getRouteMeta, route_OPENAPI_META_Symbol [EXTRACTED 1.00]
- **Route Definition and Validation Pipeline** — route_defineRoute, route_createValidator, route_setOnValidationError, route_ValidationErrorHandler, types_RouteConfig, hono_validator_middleware, standard_schema_protocol, auto_validation_pattern [EXTRACTED 1.00]
- **Project Config and Tooling** — ci_workflow, biome_config, tsdown_config, tsconfig_typescript, peta_hono_package [EXTRACTED 1.00]

## Communities (25 total, 8 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.17
Nodes (24): honoScanner, autoOperationId(), autoTags(), buildOpenAPISpec(), extractProperties(), getOpenAPISpec(), honoPathToOpenAPI(), isArkType() (+16 more)

### Community 1 - "Community 1"
Cohesion: 0.40
Nodes (6): ArkType, Hono, src/index.ts (barrel), peta-hono, honoScanner, toOpenAPISchema

### Community 2 - "Community 2"
Cohesion: 0.07
Nodes (29): default, dependencies, hono, description, devDependencies, @biomejs/biome, tsdown, @types/bun (+21 more)

### Community 3 - "Community 3"
Cohesion: 0.09
Nodes (21): compilerOptions, allowImportingTsExtensions, allowJs, jsx, lib, module, moduleDetection, moduleResolution (+13 more)

### Community 4 - "Community 4"
Cohesion: 0.09
Nodes (19): app, body, entry, species, CreateSpecies, Species, app, info (+11 more)

### Community 5 - "Community 5"
Cohesion: 0.07
Nodes (29): source, assist, actions, enabled, noUnusedFunctionParameters, files, includes, formatter (+21 more)

### Community 6 - "Community 6"
Cohesion: 0.13
Nodes (14): app, body, completed, CreateTodo, ErrorResponse, filtered, idx, info (+6 more)

### Community 7 - "Community 7"
Cohesion: 0.09
Nodes (24): app, pet, app, body, idx, pet, all, app (+16 more)

### Community 8 - "Community 8"
Cohesion: 0.14
Nodes (13): app, body, CreatePet, filtered, idx, info, limit, ListPetsQuery (+5 more)

### Community 9 - "Community 9"
Cohesion: 0.13
Nodes (29): API, `.auth(scheme?)`, Build, code:ts (.include(["author", "comments", "tags"])), code:ts (getOpenAPISpec(), code:ts (serveScalarUI({), code:ts (import { loadRoutes } from "peta-hono";), code:block14 (routes/) (+21 more)

### Community 11 - "Community 11"
Cohesion: 0.08
Nodes (25): getRouteMeta(), route(), setOnValidationError(), escapeHtml(), generateScalarHTML(), ScalarUIOptions, serveScalarUI(), app (+17 more)

### Community 12 - "Community 12"
Cohesion: 0.25
Nodes (7): skills, typescript-magician, computedHash, skillPath, source, sourceType, version

### Community 14 - "Community 14"
Cohesion: 0.70
Nodes (4): hasIndex(), loadRoutes(), toPathSegment(), walkDir()

### Community 19 - "Community 19"
Cohesion: 0.11
Nodes (21): HandlerWithMeta, OPENAPI_META, PaginationOptions, ValidationErrorHandler, isArkType(), toOpenAPISchema(), ArkTypeResult, ArkTypeSchema (+13 more)

### Community 20 - "Community 20"
Cohesion: 0.22
Nodes (8): code:bash (bun add peta-hono hono arktype), code:ts (import { Hono } from "hono";), Features, How it works, Install, License, peta-hono, Usage

## Knowledge Gaps
- **172 isolated node(s):** `Features`, `code:bash (bun add peta-hono hono arktype)`, `code:ts (import { Hono } from "hono";)`, `code:ts (route())`, `code:ts (.handle((c) => {)` (+167 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `RouteBuilder` connect `Community 13` to `Community 19`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **Why does `buildOpenAPISpec()` connect `Community 0` to `Community 11`?**
  _High betweenness centrality (0.010) - this node is a cross-community bridge._
- **Why does `API` connect `Community 9` to `Community 20`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **What connects `Features`, `code:bash (bun add peta-hono hono arktype)`, `code:ts (import { Hono } from "hono";)` to the rest of the system?**
  _172 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.06896551724137931 - nodes in this community are weakly interconnected._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.09090909090909091 - nodes in this community are weakly interconnected._
- **Should `Community 4` be split into smaller, more focused modules?**
  _Cohesion score 0.09057971014492754 - nodes in this community are weakly interconnected._