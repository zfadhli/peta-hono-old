# Graph Report - peta-hono  (2026-06-01)

## Corpus Check
- 26 files · ~10,004 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 322 nodes · 399 edges · 29 communities (16 shown, 13 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.77)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ed5ea906`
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
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 22|Community 22]]
- [[_COMMUNITY_Community 23|Community 23]]
- [[_COMMUNITY_Community 24|Community 24]]
- [[_COMMUNITY_Community 25|Community 25]]
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 27|Community 27]]

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 20 edges
2. `RouteBuilder` - 17 edges
3. `buildOpenAPISpec()` - 12 edges
4. `src/index.ts (barrel)` - 9 edges
5. `peta-hono` - 8 edges
6. `API` - 7 edges
7. `scripts` - 6 edges
8. `isArkType()` - 5 edges
9. `rules` - 5 edges
10. `RouteScanner` - 5 edges

## Surprising Connections (you probably didn't know these)
- `buildOpenAPISpec()` --calls--> `s`  [INFERRED]
  src/spec.ts → test/index.test.ts
- `CI Workflow` --references--> `Hono`  [INFERRED]
  .github/workflows/ci.yml → package.json
- `peta-hono` --references--> `CI Workflow`  [EXTRACTED]
  package.json → .github/workflows/ci.yml
- `CI Workflow` --references--> `Biome Config`  [EXTRACTED]
  .github/workflows/ci.yml → biome.json
- `peta-hono` --references--> `StatusCode`  [EXTRACTED]
  package.json → src/types.ts

## Hyperedges (group relationships)
- **OpenAPI Spec Generation Pipeline** — spec_getOpenAPISpec, spec_buildOpenAPISpec, scanner_honoScanner, schemas_toOpenAPISchema, types_RouteEntry, types_RouteConfig, types_InfoObject, types_OpenAPIObject, route_getRouteMeta, route_OPENAPI_META_Symbol [EXTRACTED 1.00]
- **Route Definition and Validation Pipeline** — route_defineRoute, route_createValidator, route_setOnValidationError, route_ValidationErrorHandler, types_RouteConfig, hono_validator_middleware, standard_schema_protocol, auto_validation_pattern [EXTRACTED 1.00]
- **Project Config and Tooling** — ci_workflow, biome_config, tsdown_config, tsconfig_typescript, peta_hono_package [EXTRACTED 1.00]

## Communities (29 total, 13 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.12
Nodes (32): honoScanner, isArkType(), toOpenAPISchema(), autoOperationId(), autoTags(), buildOpenAPISpec(), extractProperties(), getOpenAPISpec() (+24 more)

### Community 1 - "Community 1"
Cohesion: 0.24
Nodes (15): ArkType, Biome Config, CI Workflow, Hono, src/index.ts (barrel), peta-hono, honoScanner, toOpenAPISchema (+7 more)

### Community 2 - "Community 2"
Cohesion: 0.07
Nodes (29): default, dependencies, hono, description, devDependencies, @biomejs/biome, tsdown, @types/bun (+21 more)

### Community 3 - "Community 3"
Cohesion: 0.09
Nodes (21): compilerOptions, allowImportingTsExtensions, allowJs, jsx, lib, module, moduleDetection, moduleResolution (+13 more)

### Community 4 - "Community 4"
Cohesion: 0.17
Nodes (11): AssertEqual, _customScanner, Expect, _handler, _HandlerType, _ScannerSpecType, _scanResult, _ScanResultType (+3 more)

### Community 5 - "Community 5"
Cohesion: 0.07
Nodes (29): source, assist, actions, enabled, noUnusedFunctionParameters, files, includes, formatter (+21 more)

### Community 6 - "Community 6"
Cohesion: 0.13
Nodes (14): app, body, completed, CreateTodo, ErrorResponse, filtered, idx, info (+6 more)

### Community 7 - "Community 7"
Cohesion: 0.17
Nodes (13): app, body, filtered, idx, limit, offset, pet, pets (+5 more)

### Community 8 - "Community 8"
Cohesion: 0.08
Nodes (22): app, body, CreatePet, filtered, idx, info, limit, ListPetsQuery (+14 more)

### Community 9 - "Community 9"
Cohesion: 0.09
Nodes (28): API, Build, code:bash (bun add peta-hono hono arktype), code:ts (const restore = setOnValidationError((issues, c) => {), code:ts (route()), code:ts (import type { StatusCode } from "peta-hono";), code:bash (bun run build    # tsdown → dist/index.mjs + dist/index.d.mt), code:ts (import { Hono } from "hono";) (+20 more)

### Community 10 - "Community 10"
Cohesion: 0.32
Nodes (6): app, body, entry, species, CreateSpecies, Species

### Community 11 - "Community 11"
Cohesion: 0.07
Nodes (29): getRouteMeta(), HandlerWithMeta, OPENAPI_META, route(), setOnValidationError(), ValidationErrorHandler, escapeHtml(), generateScalarHTML() (+21 more)

### Community 12 - "Community 12"
Cohesion: 0.25
Nodes (7): skills, typescript-magician, computedHash, skillPath, source, sourceType, version

## Knowledge Gaps
- **172 isolated node(s):** `$schema`, `plugin`, `graphify`, `Features`, `code:bash (bun add peta-hono hono arktype)` (+167 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `RouteBuilder` connect `Community 13` to `Community 11`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **Why does `buildOpenAPISpec()` connect `Community 0` to `Community 11`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **What connects `$schema`, `plugin`, `graphify` to the rest of the system?**
  _172 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.12233285917496443 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.06896551724137931 - nodes in this community are weakly interconnected._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.09090909090909091 - nodes in this community are weakly interconnected._
- **Should `Community 5` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._