import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const apiRoot = path.resolve(__dirname, "..");
const repoRoot = path.resolve(apiRoot, "../..");
const canonicalPath = path.join(repoRoot, "swagger/openapi.yaml");
const bundledPath = path.join(apiRoot, "swagger/openapi.yaml");

const errors = [];
const canonicalText = fs.readFileSync(canonicalPath, "utf8");
const bundledText = fs.readFileSync(bundledPath, "utf8");

if (canonicalText !== bundledText) {
  errors.push("apps/api/swagger/openapi.yaml is out of sync with swagger/openapi.yaml");
}

let spec;
try {
  spec = parseYaml(canonicalText);
} catch (error) {
  console.error(`OpenAPI YAML parse failed: ${error.message}`);
  process.exit(1);
}

if (!spec?.openapi?.startsWith("3.")) {
  errors.push("openapi version must be 3.x");
}
if (!spec?.info?.title || !spec?.info?.version) {
  errors.push("info.title and info.version are required");
}
if (!spec?.paths || Object.keys(spec.paths).length === 0) {
  errors.push("paths must not be empty");
}

const methods = new Set(["get", "post", "put", "patch", "delete"]);
let operationCount = 0;

const resolveRef = (ref) => {
  if (typeof ref !== "string" || !ref.startsWith("#/")) return null;
  return ref
    .slice(2)
    .split("/")
    .reduce((node, key) => (node && key in node ? node[key] : null), spec);
};

for (const [route, pathItem] of Object.entries(spec.paths ?? {})) {
  if (!route.startsWith("/")) errors.push(`path must start with /: ${route}`);
  if (route.includes("/:")) errors.push(`path uses Express-style parameter: ${route}`);

  const pathParams = new Set(
    [...route.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]),
  );
  const declaredPathParams = new Set(
    (pathItem.parameters ?? [])
      .map((param) => (param.$ref ? resolveRef(param.$ref) : param))
      .filter((param) => param?.in === "path")
      .map((param) => param.name),
  );

  for (const [method, operation] of Object.entries(pathItem)) {
    if (!methods.has(method)) continue;
    operationCount += 1;
    if (!operation.summary) errors.push(`${method.toUpperCase()} ${route} is missing summary`);
    if (!Array.isArray(operation.tags) || operation.tags.length === 0) {
      errors.push(`${method.toUpperCase()} ${route} is missing tags`);
    }
    if (!operation.responses || Object.keys(operation.responses).length === 0) {
      errors.push(`${method.toUpperCase()} ${route} is missing responses`);
    }

    const operationPathParams = new Set(
      (operation.parameters ?? [])
        .map((param) => (param.$ref ? resolveRef(param.$ref) : param))
        .filter((param) => param?.in === "path")
        .map((param) => param.name),
    );

    for (const name of pathParams) {
      if (!declaredPathParams.has(name) && !operationPathParams.has(name)) {
        errors.push(`${method.toUpperCase()} ${route} is missing path parameter ${name}`);
      }
    }
  }
}

const walk = (value, location) => {
  if (Array.isArray(value)) {
    value.forEach((item, index) => walk(item, `${location}[${index}]`));
    return;
  }
  if (!value || typeof value !== "object") return;
  if (typeof value.$ref === "string") {
    if (!resolveRef(value.$ref)) errors.push(`unresolved $ref at ${location}: ${value.$ref}`);
  }
  for (const [key, child] of Object.entries(value)) {
    walk(child, `${location}.${key}`);
  }
};

walk(spec, "spec");

if (errors.length > 0) {
  console.error("OpenAPI validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(
  `OpenAPI valid: ${Object.keys(spec.paths).length} paths, ${operationCount} operations, bundled copy in sync.`,
);
