"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// extensions/HollowKnightSilksong/index.ts
var index_exports = {};
__export(index_exports, {
  default: () => main
});
module.exports = __toCommonJS(index_exports);

// utils/shared-utils/dist/platform.js
function getActivePlatformContext(context) {
  const candidate = context?.platform;
  if (!candidate || typeof candidate !== "object")
    return void 0;
  if (typeof candidate.platform !== "string" || !candidate.platform.trim())
    return void 0;
  return candidate;
}
function buildStoreQueries(config, preferredPlatform) {
  const steamQueries = (config.steamAppIds ?? []).map((id) => String(id).trim()).filter(Boolean).map((appId) => ({ store: "steam", appId }));
  const epicQueries = [
    ...(config.epicCatalogNamespaces ?? []).map((ns) => String(ns).trim()).filter(Boolean).map((catalogNamespace) => ({ store: "epic", catalogNamespace })),
    ...(config.epicAppNames ?? []).map((name) => String(name).trim()).filter(Boolean).map((appName) => ({ store: "epic", appName })),
    ...(config.epicCatalogItemIds ?? []).map((id) => String(id).trim()).filter(Boolean).map((catalogItemId) => ({ store: "epic", catalogItemId }))
  ];
  const gogQueries = (config.gogProductIds ?? []).map((id) => String(id).trim()).filter(Boolean).map((productId) => ({ store: "gog", productId }));
  const xboxQueries = (config.xboxPackageFamilyNames ?? []).map((id) => String(id).trim()).filter(Boolean).map((packageFamilyName) => ({ store: "xbox", packageFamilyName }));
  const extraQueries = [...config.extraQueries ?? []];
  if (preferredPlatform === "epic") {
    return [...epicQueries, ...steamQueries, ...gogQueries, ...xboxQueries, ...extraQueries];
  }
  if (preferredPlatform === "gog") {
    return [...gogQueries, ...steamQueries, ...epicQueries, ...xboxQueries, ...extraQueries];
  }
  if (preferredPlatform === "xbox") {
    return [...xboxQueries, ...steamQueries, ...epicQueries, ...gogQueries, ...extraQueries];
  }
  return [...steamQueries, ...epicQueries, ...gogQueries, ...xboxQueries, ...extraQueries];
}
async function resolveMultiPlatformGamePath(context, config, queryContext) {
  const injectedFromQuery = typeof queryContext?.gamePath === "string" ? queryContext.gamePath.trim() : "";
  if (injectedFromQuery)
    return injectedFromQuery;
  const activeCtx = getActivePlatformContext(context);
  const injectedFromContext = typeof activeCtx?.gamePath === "string" ? activeCtx.gamePath.trim() : "";
  if (injectedFromContext)
    return injectedFromContext;
  const storeHelper = context?.api?.util?.GameStoreHelper;
  if (!storeHelper)
    return void 0;
  const preferredPlatform = queryContext?.platform ?? activeCtx?.platform;
  const queries = buildStoreQueries(config, preferredPlatform);
  if (typeof storeHelper.findByStore === "function" && queries.length > 0) {
    try {
      const found = await storeHelper.findByStore(queries);
      if (found?.gamePath && found.gamePath.trim()) {
        return found.gamePath.trim();
      }
    } catch {
    }
  }
  const rawSteamIds = (config.steamAppIds ?? []).filter((id) => String(id ?? "").trim().length > 0);
  if (rawSteamIds.length > 0 && typeof storeHelper.findByAppId === "function") {
    const candidates = [
      rawSteamIds.length === 1 ? rawSteamIds[0] : [...rawSteamIds]
    ];
    if (rawSteamIds.length === 1) {
      const single = rawSteamIds[0];
      const alt = typeof single === "number" ? String(single) : /^[1-9]\d*$/.test(single) ? Number(single) : void 0;
      if (alt !== void 0)
        candidates.push(alt);
    }
    for (const arg of candidates) {
      try {
        const found = await storeHelper.findByAppId(arg);
        if (found?.gamePath && found.gamePath.trim()) {
          return found.gamePath.trim();
        }
      } catch {
      }
    }
  }
  return void 0;
}

// utils/fomod-utils/dist/security/paths.js
var DRIVE_OR_UNC = /^(?:[a-z]:|\\\\|\/\/)/i;
function normalizeArchivePath(input, allowEmpty = false) {
  const raw = String(input ?? "").replace(/\\/g, "/").trim();
  if (!raw) {
    if (allowEmpty)
      return "";
    throw new Error("FOMOD path is empty");
  }
  if (raw.startsWith("/") || DRIVE_OR_UNC.test(raw) || raw.includes("\0")) {
    throw new Error(`Unsafe FOMOD path: ${raw}`);
  }
  const parts = [];
  for (const part of raw.split("/")) {
    if (!part || part === ".")
      continue;
    if (part === "..")
      throw new Error(`FOMOD path traversal is not allowed: ${raw}`);
    parts.push(part);
  }
  if (parts.length === 0 && !allowEmpty)
    throw new Error(`Invalid FOMOD path: ${raw}`);
  return parts.join("/");
}
function joinArchivePath(...parts) {
  return normalizeArchivePath(parts.filter((part) => String(part ?? "").trim()).join("/"), true);
}
function findFomodRoot(files) {
  const matches = files.map((source) => ({ source, normalized: normalizeArchivePath(source) })).filter(({ normalized }) => {
    const parts = normalized.split("/").filter(Boolean);
    if (parts.length !== 2 && parts.length !== 3)
      return false;
    return parts[parts.length - 2]?.toLowerCase() === "fomod" && parts[parts.length - 1]?.toLowerCase() === "moduleconfig.xml";
  });
  if (matches.length === 0)
    return null;
  const unique = new Map(matches.map((entry2) => [entry2.normalized.toLowerCase(), entry2]));
  if (unique.size !== 1)
    throw new Error("FOMOD package contains multiple ModuleConfig.xml files");
  const entry = [...unique.values()][0];
  const suffixLength = "fomod/moduleconfig.xml".length;
  return {
    configPath: entry.source,
    root: entry.normalized.slice(0, Math.max(0, entry.normalized.length - suffixLength)).replace(/\/$/, "")
  };
}

// utils/fomod-utils/dist/security/xml.js
var MAX_XML_BYTES = 2 * 1024 * 1024;
var MAX_OPTIONS = 2e3;
function decodeXmlContent(raw) {
  if (typeof raw === "string")
    return raw.replace(/^\uFEFF/, "");
  const buf = Buffer.isBuffer(raw) ? raw : Buffer.from(raw);
  if (buf.length >= 2) {
    if (buf[0] === 255 && buf[1] === 254) {
      return buf.subarray(2).toString("utf16le").replace(/^\uFEFF/, "");
    }
    if (buf[0] === 254 && buf[1] === 255) {
      const swapped = Buffer.allocUnsafe(buf.length - 2);
      for (let i = 2; i + 1 < buf.length; i += 2) {
        swapped[i - 2] = buf[i + 1];
        swapped[i - 1] = buf[i];
      }
      return swapped.toString("utf16le").replace(/^\uFEFF/, "");
    }
  }
  if (buf.length >= 3 && buf[0] === 239 && buf[1] === 187 && buf[2] === 191) {
    return buf.subarray(3).toString("utf8");
  }
  if (buf.length >= 4 && buf[0] === 60 && buf[1] === 0 && buf[3] === 0) {
    return buf.toString("utf16le").replace(/^\uFEFF/, "");
  }
  return buf.toString("utf8").replace(/^\uFEFF/, "");
}
function assertSafeXml(xml) {
  if (Buffer.byteLength(xml, "utf8") > MAX_XML_BYTES)
    throw new Error("FOMOD ModuleConfig.xml exceeds 2 MiB");
  if (/<!DOCTYPE|<!ENTITY/i.test(xml))
    throw new Error("FOMOD DTD and ENTITY declarations are not supported");
}
function assertSupportedXmlFeatures(xml, options = {}) {
  const unsupported = [
    ...!options.allowExtendedDependencies ? [
      [/<\s*gameDependency\b/i, "gameDependency"],
      [/<\s*fommDependency\b/i, "fommDependency"],
      [/<\s*fileDependency\b[^>]*\bstate\s*=\s*["']Inactive["']/i, "fileDependency Inactive state"]
    ] : [],
    [/<\s*enableplugin\b/i, "enableplugin"],
    [/<\s*enableallplugins\b/i, "enableallplugins"],
    [/<\s*iniedit\b/i, "iniedit"],
    [/<\s*generatefile\b/i, "generatefile"]
  ];
  const match = unsupported.find(([pattern]) => pattern.test(xml));
  if (!match)
    return;
  const error = new Error(`Unsupported FOMOD feature: ${match[1]}`);
  error.code = "FOMOD_UNSUPPORTED_FEATURE";
  throw error;
}

// utils/fomod-utils/dist/parser/xml-helpers.js
function list(value) {
  if (value === void 0 || value === null)
    return [];
  return Array.isArray(value) ? value : [value];
}
function first(value) {
  return list(value)[0];
}
function attr(node, name, fallback = "") {
  return String(node?.$?.[name] ?? fallback);
}
function text(node, fallback = "") {
  if (typeof node === "string" || typeof node === "number")
    return String(node);
  return String(node?._ ?? fallback).trim();
}
function boolAttr(node, name) {
  return attr(node, name, "false").toLowerCase() === "true";
}

// utils/fomod-utils/dist/parser/module-config.js
var OPTION_TYPES = /* @__PURE__ */ new Set(["Required", "Recommended", "Optional", "NotUsable", "CouldBeUsable"]);
var GROUP_TYPES = /* @__PURE__ */ new Set(["SelectAny", "SelectAll", "SelectExactlyOne", "SelectAtMostOne", "SelectAtLeastOne"]);
var fileOrder = 0;
function parseOrder(value) {
  const order = String(value || "Explicit");
  return order === "Ascending" || order === "Descending" ? order : "Explicit";
}
function ordered(items, order) {
  if (order === "Explicit")
    return items;
  const direction = order === "Ascending" ? 1 : -1;
  return [...items].sort((a, b) => direction * a.name.localeCompare(b.name, void 0, { sensitivity: "base" }));
}
function parseDependency(node, allowExtendedDependencies) {
  if (!node)
    return { kind: "all", children: [] };
  const children = [];
  for (const item of list(node.fileDependency)) {
    children.push({
      kind: "file",
      path: normalizeArchivePath(attr(item, "file")),
      state: attr(item, "state", "Active")
    });
  }
  for (const item of list(node.flagDependency)) {
    children.push({ kind: "flag", flag: attr(item, "flag"), value: attr(item, "value") });
  }
  for (const item of list(node.gameDependency)) {
    const version = attr(item, "version");
    children.push(allowExtendedDependencies ? { kind: "gameVersion", version } : { kind: "unsupported", feature: `gameDependency ${version}` });
  }
  for (const item of list(node.fommDependency)) {
    const version = attr(item, "version");
    children.push(allowExtendedDependencies ? { kind: "fommVersion", version } : { kind: "unsupported", feature: `fommDependency ${version}` });
  }
  for (const [tag, extender] of [
    ["foseDependency", "fose"],
    ["f4seDependency", "f4se"],
    ["skseDependency", "skse"]
  ]) {
    for (const item of list(node[tag])) {
      const version = attr(item, "version");
      if (allowExtendedDependencies) {
        children.push({ kind: "extenderVersion", extender, version });
      }
    }
  }
  for (const item of list(node.dependencies))
    children.push(parseDependency(item, allowExtendedDependencies));
  return { kind: attr(node, "operator", "And") === "Or" ? "any" : "all", children };
}
function parseFiles(node) {
  const output = [];
  for (const kind of ["file", "folder"]) {
    for (const item of list(node?.[kind])) {
      output.push({
        kind,
        source: normalizeArchivePath(attr(item, "source"), kind === "folder"),
        destination: normalizeArchivePath(attr(item, "destination"), true),
        priority: Number(attr(item, "priority", "0")) || 0,
        alwaysInstall: boolAttr(item, "alwaysInstall"),
        installIfUsable: boolAttr(item, "installIfUsable"),
        order: fileOrder++
      });
    }
  }
  return output;
}
function optionType(value, fallback = "Optional") {
  const type = String(value || fallback);
  return OPTION_TYPES.has(type) ? type : fallback;
}
function parseTypeDescriptor(node, allowExtendedDependencies) {
  const direct = first(node?.type);
  if (direct)
    return { defaultType: optionType(attr(direct, "name")), patterns: [] };
  const dependencyType = first(node?.dependencyType);
  if (!dependencyType)
    return { defaultType: "Optional", patterns: [] };
  const patterns = list(first(dependencyType.patterns)?.pattern).map((pattern) => ({
    dependency: parseDependency(first(pattern.dependencies), allowExtendedDependencies),
    type: optionType(attr(first(pattern.type), "name"))
  }));
  return {
    defaultType: optionType(attr(first(dependencyType.defaultType), "name")),
    patterns
  };
}
function parseOption(node, stepIndex, groupIndex, optionIndex, allowExtendedDependencies) {
  const flags = {};
  for (const flag of list(first(node.conditionFlags)?.flag))
    flags[attr(flag, "name")] = text(flag);
  return {
    id: `s${stepIndex}:g${groupIndex}:o${optionIndex}`,
    name: attr(node, "name", `Option ${optionIndex + 1}`),
    description: text(first(node.description)) || void 0,
    image: attr(first(node.image), "path") || void 0,
    files: parseFiles(first(node.files)),
    flags,
    type: parseTypeDescriptor(first(node.typeDescriptor), allowExtendedDependencies)
  };
}
function parseGroup(node, stepIndex, groupIndex, allowExtendedDependencies) {
  const rawType = attr(node, "type", "SelectAny");
  const options = list(first(node.plugins)?.plugin).map((plugin, optionIndex) => parseOption(plugin, stepIndex, groupIndex, optionIndex, allowExtendedDependencies));
  return {
    id: `s${stepIndex}:g${groupIndex}`,
    name: attr(node, "name", `Group ${groupIndex + 1}`),
    type: GROUP_TYPES.has(rawType) ? rawType : "SelectAny",
    options: ordered(options, parseOrder(attr(first(node.plugins), "order")))
  };
}
function parseStep(node, stepIndex, allowExtendedDependencies) {
  const groupsRoot = first(node.optionalFileGroups);
  const groups = list(groupsRoot?.group).map((group, groupIndex) => parseGroup(group, stepIndex, groupIndex, allowExtendedDependencies));
  return {
    id: `s${stepIndex}`,
    name: attr(node, "name", `Step ${stepIndex + 1}`),
    visible: first(node.visible) ? parseDependency(first(node.visible), allowExtendedDependencies) : void 0,
    groups: ordered(groups, parseOrder(attr(groupsRoot, "order")))
  };
}
function collectDependencyPaths(dependency, output) {
  if (!dependency)
    return;
  if (dependency.kind === "file" && dependency.path)
    output.add(dependency.path);
  for (const child of dependency.children || [])
    collectDependencyPaths(child, output);
}
function parseModuleConfig(parsed, options = {}) {
  fileOrder = 0;
  const allowExtendedDependencies = options.allowExtendedDependencies === true;
  const config = first(parsed.config);
  if (!config)
    throw new Error("FOMOD ModuleConfig.xml does not contain a config root");
  const stepsRoot = first(config.installSteps);
  const steps = list(stepsRoot?.installStep).map((step, index) => parseStep(step, index, allowExtendedDependencies));
  const optionCount = steps.reduce((sum, step) => sum + step.groups.reduce((n, group) => n + group.options.length, 0), 0);
  if (optionCount > MAX_OPTIONS)
    throw new Error(`FOMOD contains too many options: ${optionCount}`);
  const conditionalFiles = list(first(config.conditionalFileInstalls)?.patterns?.[0]?.pattern).map((pattern) => ({
    dependency: parseDependency(first(pattern.dependencies), allowExtendedDependencies),
    files: parseFiles(first(pattern.files))
  }));
  const model = {
    moduleName: text(first(config.moduleName), "FOMOD Installer"),
    moduleImage: attr(first(config.moduleImage), "path") || void 0,
    moduleDependencies: first(config.moduleDependencies) ? parseDependency(first(config.moduleDependencies), allowExtendedDependencies) : void 0,
    requiredFiles: parseFiles(first(config.requiredInstallFiles)),
    steps: ordered(steps, parseOrder(attr(stepsRoot, "order"))),
    conditionalFiles,
    allFileDependencyPaths: []
  };
  const paths = /* @__PURE__ */ new Set();
  collectDependencyPaths(model.moduleDependencies, paths);
  for (const step of model.steps) {
    collectDependencyPaths(step.visible, paths);
    for (const group of step.groups) {
      for (const option of group.options) {
        for (const pattern of option.type.patterns)
          collectDependencyPaths(pattern.dependency, paths);
      }
    }
  }
  for (const pattern of model.conditionalFiles)
    collectDependencyPaths(pattern.dependency, paths);
  model.allFileDependencyPaths = [...paths];
  return model;
}

// utils/fomod-utils/dist/parser/info.js
function parseInfoXml(parsed) {
  const root = first(parsed.fomod || parsed.Fomod || parsed.fomodInfo || Object.values(parsed)[0]);
  if (!root || typeof root !== "object")
    return {};
  return {
    name: text(first(root.Name || root.name)) || void 0,
    author: text(first(root.Author || root.author)) || void 0,
    version: text(first(root.Version || root.version)) || void 0,
    website: text(first(root.Website || root.website)) || void 0
  };
}

// utils/fomod-utils/dist/installer/errors.js
var FomodError = class extends Error {
  code;
  details;
  constructor(code, message, details) {
    super(message);
    this.name = "FomodError";
    this.code = code;
    this.details = details;
  }
};
function asFomodError(error, fallbackCode = "FOMOD_INVALID_CONFIG") {
  if (error instanceof FomodError)
    return error;
  const value = error;
  return new FomodError(String(value?.code || fallbackCode), String(value?.message || value || "FOMOD installation failed"), value?.details);
}

// utils/fomod-utils/dist/evaluator/dependencies.js
function compareVersionAtLeast(actual, required) {
  const req = String(required || "").trim();
  if (!req)
    return true;
  const cur = String(actual || "").trim();
  if (!cur)
    return true;
  const parse = (value) => value.split(/[^0-9]+/).filter(Boolean).map(Number);
  const left = parse(cur);
  const right = parse(req);
  if (right.length === 0)
    return true;
  if (left.length === 0)
    return true;
  const len = Math.max(left.length, right.length);
  for (let i = 0; i < len; i += 1) {
    const a = left[i] ?? 0;
    const b = right[i] ?? 0;
    if (a !== b)
      return a > b;
  }
  return true;
}
function lookupFileState(files, targetPath) {
  if (Object.prototype.hasOwnProperty.call(files, targetPath))
    return files[targetPath];
  const lowered = targetPath.toLowerCase();
  for (const [key, value] of Object.entries(files)) {
    if (key.toLowerCase() === lowered)
      return value;
  }
  return "Missing";
}
function evaluateDependency(dependency, state) {
  if (!dependency)
    return true;
  switch (dependency.kind) {
    case "all":
      return (dependency.children || []).every((child) => evaluateDependency(child, state));
    case "any":
      return (dependency.children || []).some((child) => evaluateDependency(child, state));
    case "flag":
      return state.flags[dependency.flag || ""] === String(dependency.value ?? "");
    case "file": {
      const expected = dependency.state || "Active";
      if (expected === "Inactive" && !state.allowInactiveFileState) {
        const error = new Error("Unsupported FOMOD feature: fileDependency Inactive state");
        error.code = "FOMOD_UNSUPPORTED_FEATURE";
        throw error;
      }
      return lookupFileState(state.files, dependency.path || "") === expected;
    }
    case "gameVersion":
      return compareVersionAtLeast(state.gameVersion, dependency.version);
    case "fommVersion":
      return compareVersionAtLeast(state.fommVersion, dependency.version);
    case "extenderVersion": {
      if (state.extenderVersions === void 0)
        return true;
      const kind = String(dependency.extender || "").toLowerCase();
      const actual = state.extenderVersions[kind];
      if (!actual)
        return false;
      return compareVersionAtLeast(actual, dependency.version);
    }
    case "unsupported": {
      const error = new Error(`Unsupported FOMOD feature: ${dependency.feature || "unknown dependency"}`);
      error.code = "FOMOD_UNSUPPORTED_FEATURE";
      throw error;
    }
  }
}
function resolveOptionType(descriptor, state) {
  for (const pattern of descriptor.patterns) {
    if (evaluateDependency(pattern.dependency, state))
      return pattern.type;
  }
  return descriptor.defaultType;
}

// utils/fomod-utils/dist/evaluator/selection.js
function defaultSelections(group, optionTypes2) {
  const usable = group.options.filter((option) => optionTypes2[option.id] !== "NotUsable");
  const required = usable.filter((option) => optionTypes2[option.id] === "Required").map((option) => option.id);
  if (group.type === "SelectAll")
    return usable.map((option) => option.id);
  if (group.type === "SelectExactlyOne") {
    const preferred = usable.find((option) => optionTypes2[option.id] === "Required") || usable.find((option) => optionTypes2[option.id] === "Recommended") || usable[0];
    return preferred ? [preferred.id] : [];
  }
  return [.../* @__PURE__ */ new Set([...required, ...usable.filter((option) => optionTypes2[option.id] === "Recommended").map((option) => option.id)])];
}
function validateStepSelections(step, selectedIds, optionTypes2) {
  const selected = new Set(selectedIds);
  const result = {};
  for (const group of step.groups) {
    const valid = group.options.filter((option) => selected.has(option.id) && optionTypes2[option.id] !== "NotUsable").map((option) => option.id);
    for (const option of group.options) {
      if (optionTypes2[option.id] === "Required" && !valid.includes(option.id))
        valid.push(option.id);
    }
    const usableCount = group.options.filter((option) => optionTypes2[option.id] !== "NotUsable").length;
    if (group.type === "SelectExactlyOne" && valid.length !== 1)
      throw new Error(`${group.name}: select exactly one option`);
    if (group.type === "SelectAtMostOne" && valid.length > 1)
      throw new Error(`${group.name}: select at most one option`);
    if (group.type === "SelectAtLeastOne" && valid.length < 1 && usableCount > 0)
      throw new Error(`${group.name}: select at least one option`);
    if (group.type === "SelectAll" && valid.length !== usableCount)
      throw new Error(`${group.name}: all usable options are required`);
    result[group.id] = valid;
  }
  return result;
}

// utils/fomod-utils/dist/installer/files.js
function expandFileItems(items, archiveFiles, packageRoot) {
  const byLower = new Map(archiveFiles.map((source) => [source.replace(/\\/g, "/").toLowerCase(), source]));
  const mappings = [];
  for (const item of items) {
    const sourceBase = joinArchivePath(packageRoot, item.source);
    if (item.kind === "file") {
      const actual = byLower.get(sourceBase.toLowerCase());
      if (!actual)
        throw new Error(`FOMOD source file does not exist: ${item.source}`);
      const destination = item.destination || item.source.split("/").pop() || "";
      mappings.push({ source: actual, destination: normalizeArchivePath(destination), priority: item.priority, order: item.order });
      continue;
    }
    const prefix = sourceBase ? `${sourceBase.toLowerCase().replace(/\/$/, "")}/` : "";
    const folderFiles = archiveFiles.filter((source) => {
      const normalized = source.replace(/\\/g, "/");
      if (normalized.endsWith("/"))
        return false;
      const lower = normalized.toLowerCase();
      if (!prefix) {
        return lower !== "fomod" && !lower.startsWith("fomod/");
      }
      return lower.startsWith(prefix);
    });
    for (const actual of folderFiles) {
      const normalizedActual = actual.replace(/\\/g, "/");
      const suffix = prefix ? normalizedActual.slice(sourceBase.length).replace(/^\//, "") : normalizedActual;
      if (!suffix)
        continue;
      mappings.push({
        source: actual,
        destination: joinArchivePath(item.destination, suffix),
        priority: item.priority,
        order: item.order
      });
    }
  }
  mappings.sort((a, b) => a.priority - b.priority || a.order - b.order);
  const finalByDestination = /* @__PURE__ */ new Map();
  for (const mapping of mappings)
    finalByDestination.set(mapping.destination.toLowerCase(), mapping);
  return [...finalByDestination.values()].sort((a, b) => a.priority - b.priority || a.order - b.order).map((mapping) => ({
    type: "copy",
    source: mapping.source,
    destination: mapping.destination,
    verification: "exists",
    conflictPolicy: "overwrite"
  }));
}

// utils/fomod-utils/dist/installer/images.js
var MAX_IMAGE_BYTES = 5 * 1024 * 1024;
var MIME_BY_EXT = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif"
};
async function loadImageDataUrl(imagePath, packageRoot, stagingPath, pathApi, fsApi) {
  if (!imagePath)
    return void 0;
  try {
    const relative = joinArchivePath(packageRoot, normalizeArchivePath(imagePath));
    const ext = relative.split(".").pop()?.toLowerCase() || "";
    const mime = MIME_BY_EXT[ext];
    if (!mime)
      return void 0;
    const content = await fsApi.readFileAsync(pathApi.join(stagingPath, relative));
    const buffer = Buffer.isBuffer(content) ? content : Buffer.from(content);
    if (buffer.length > MAX_IMAGE_BYTES)
      return void 0;
    return `data:${mime};base64,${buffer.toString("base64")}`;
  } catch {
    return void 0;
  }
}

// utils/fomod-utils/dist/installer/run.js
function flattenSelections(selections) {
  return new Set(Object.values(selections).flat());
}
function replayState(model, selections, depContext, throughStepIndex = model.steps.length - 1) {
  const state = { flags: {}, ...depContext };
  const selected = flattenSelections(selections);
  for (const step of model.steps.slice(0, throughStepIndex + 1)) {
    for (const group of step.groups) {
      for (const option of group.options) {
        if (selected.has(option.id))
          Object.assign(state.flags, option.flags);
      }
    }
  }
  return state;
}
function optionTypes(step, state) {
  return Object.fromEntries(step.groups.flatMap((group) => group.options.map((option) => [option.id, resolveOptionType(option.type, state)])));
}
function isStoredSelectionValid(model, stored, depContext) {
  try {
    const state = { flags: {}, ...depContext };
    if (!evaluateDependency(model.moduleDependencies, state))
      return false;
    for (const step of model.steps) {
      if (!evaluateDependency(step.visible, state)) {
        if ((stored.selections[step.id] || []).length > 0)
          return false;
        continue;
      }
      const knownIds = new Set(step.groups.flatMap((group) => group.options.map((option) => option.id)));
      if ((stored.selections[step.id] || []).some((id) => !knownIds.has(id)))
        return false;
      validateStepSelections(step, stored.selections[step.id] || [], optionTypes(step, state));
      const selected = new Set(stored.selections[step.id] || []);
      for (const group of step.groups) {
        for (const option of group.options) {
          if (selected.has(option.id))
            Object.assign(state.flags, option.flags);
        }
      }
    }
    return true;
  } catch {
    return false;
  }
}
async function buildUiGroups(step, selectedIds, types, options) {
  return Promise.all(step.groups.map(async (group) => {
    const isSingleSelect = group.type === "SelectExactlyOne" || group.type === "SelectAtMostOne";
    const hasRequiredOption = group.options.some((option) => types[option.id] === "Required");
    return {
      id: group.id,
      name: group.name,
      type: group.type,
      options: await Promise.all(group.options.map(async (option) => ({
        id: option.id,
        name: option.name,
        description: option.description,
        imageDataUrl: await loadImageDataUrl(option.image, options.packageRoot, options.stagingPath, options.pathApi, options.fsApi),
        type: types[option.id],
        selected: selectedIds.has(option.id),
        disabled: types[option.id] === "Required" || types[option.id] === "NotUsable" || group.type === "SelectAll" || isSingleSelect && hasRequiredOption
      })))
    };
  }));
}
function selectedOptions(model, selections) {
  const selected = flattenSelections(selections);
  return model.steps.flatMap((step) => step.groups.flatMap((group) => group.options.filter((option) => selected.has(option.id))));
}
function collectInstallFiles(model, selections, state) {
  const output = [...model.requiredFiles];
  const selected = flattenSelections(selections);
  for (const step of model.steps) {
    for (const group of step.groups) {
      for (const option of group.options) {
        const type = resolveOptionType(option.type, state);
        const includeOption = selected.has(option.id);
        for (const file of option.files) {
          if (includeOption || file.alwaysInstall || file.installIfUsable && type !== "NotUsable")
            output.push(file);
        }
      }
    }
  }
  for (const conditional of model.conditionalFiles) {
    if (evaluateDependency(conditional.dependency, state))
      output.push(...conditional.files);
  }
  return output;
}
async function runFomod(options) {
  let depContext;
  if (typeof options.resolveDependencies === "function") {
    const resolved = await options.resolveDependencies(options.model.allFileDependencyPaths);
    depContext = {
      files: resolved?.files || {},
      allowInactiveFileState: options.allowInactiveFileState,
      gameVersion: resolved?.gameVersion,
      fommVersion: resolved?.fommVersion,
      extenderVersions: resolved?.extenderVersions
    };
  } else {
    const dependencyResult = await options.api.resolveFileDependencies(options.model.allFileDependencyPaths);
    depContext = {
      files: dependencyResult?.states || {},
      allowInactiveFileState: options.allowInactiveFileState
    };
  }
  let selections = {};
  const stored = options.storedState;
  const hasMatchingStoredState = stored?.schemaVersion === 1 && stored.protocolVersion === "1.0" && stored.configHash === options.configHash;
  const canReuse = Boolean(hasMatchingStoredState && (options.reuseOnly || isStoredSelectionValid(options.model, stored, depContext)));
  if (options.reuseOnly && !canReuse) {
    throw new FomodError("FOMOD_INVALID_CONFIG", "A compatible saved FOMOD selection is required for silent reuse");
  }
  if (canReuse)
    selections = Object.fromEntries(Object.entries(stored.selections).map(([key, value]) => [key, [...value]]));
  let sessionId;
  if (!canReuse || options.forceInteractive) {
    sessionId = `fomod:${Date.now()}:${Math.random().toString(36).slice(2)}`;
    const moduleImageDataUrl = await loadImageDataUrl(options.model.moduleImage, options.packageRoot, options.stagingPath, options.pathApi, options.fsApi);
    let cursor = 0;
    try {
      while (cursor < options.model.steps.length) {
        const state2 = replayState(options.model, selections, depContext, cursor - 1);
        if (!evaluateDependency(options.model.moduleDependencies, state2))
          throw new FomodError("FOMOD_INVALID_CONFIG", "FOMOD module dependencies are not satisfied");
        const step = options.model.steps[cursor];
        if (!evaluateDependency(step.visible, state2)) {
          delete selections[step.id];
          cursor += 1;
          continue;
        }
        const types = optionTypes(step, state2);
        const existing = selections[step.id] || step.groups.flatMap((group) => defaultSelections(group, types));
        const projectedSelections = { ...selections, [step.id]: existing };
        const projectedState = replayState(options.model, projectedSelections, depContext, cursor);
        const response = await options.api.requestStep({
          sessionId,
          moduleName: options.model.moduleName === "FOMOD Installer" && options.info?.name ? options.info.name : options.model.moduleName,
          moduleAuthor: options.info?.author,
          moduleVersion: options.info?.version,
          moduleWebsite: options.info?.website,
          moduleImageDataUrl,
          stepId: step.id,
          stepName: step.name,
          stepIndex: cursor,
          totalSteps: options.model.steps.length,
          canGoBack: options.model.steps.slice(0, cursor).some((candidate, index) => evaluateDependency(candidate.visible, replayState(options.model, selections, depContext, index - 1))),
          isLastStep: options.model.steps.slice(cursor + 1).every((candidate) => !evaluateDependency(candidate.visible, projectedState)),
          groups: await buildUiGroups(step, new Set(existing), types, options)
        });
        if (response.action === "cancel")
          throw new FomodError("FOMOD_INSTALL_CANCELLED", "FOMOD installation was cancelled");
        if (response.action === "back") {
          delete selections[step.id];
          let previous = cursor - 1;
          while (previous > 0) {
            const candidate = options.model.steps[previous];
            const candidateState = replayState(options.model, selections, depContext, previous - 1);
            if (evaluateDependency(candidate.visible, candidateState))
              break;
            delete selections[candidate.id];
            previous -= 1;
          }
          cursor = Math.max(0, previous);
          continue;
        }
        const validated = validateStepSelections(step, response.selectedOptionIds || [], types);
        selections[step.id] = Object.values(validated).flat();
        for (const later of options.model.steps.slice(cursor + 1))
          delete selections[later.id];
        cursor += 1;
      }
    } catch (error) {
      await options.api.closeSession({ sessionId, status: error?.code === "FOMOD_INSTALL_CANCELLED" ? "cancelled" : "failed", message: String(error?.message || error) });
      throw error;
    }
  }
  const finalState = replayState(options.model, selections, depContext);
  for (const option of selectedOptions(options.model, selections))
    Object.assign(finalState.flags, option.flags);
  const selected = flattenSelections(selections);
  const groupSelections = Object.fromEntries(options.model.steps.flatMap((step) => step.groups.map((group) => [
    group.id,
    group.options.filter((option) => selected.has(option.id)).map((option) => option.id)
  ])));
  const state = {
    schemaVersion: 1,
    protocolVersion: "1.0",
    configHash: options.configHash,
    selections,
    groupSelections
  };
  const instructions = [
    ...expandFileItems(collectInstallFiles(options.model, selections, finalState), options.archiveFiles, options.packageRoot),
    { type: "attribute", key: "fomod", value: state }
  ];
  if (sessionId)
    await options.api.closeSession({ sessionId, status: "completed" });
  return { instructions, state };
}

// utils/fomod-utils/dist/installer/register.js
async function sha256(value) {
  const bytes = new TextEncoder().encode(value);
  const cryptoApi = globalThis.crypto?.subtle;
  if (cryptoApi) {
    const digest = await cryptoApi.digest("SHA-256", bytes);
    return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  }
  throw new FomodError("FOMOD_UNSUPPORTED_FEATURE", "SHA-256 is unavailable in the extension runtime");
}
function isFomodPackage(files) {
  return findFomodRoot(files) !== null;
}
function registerFomodInstaller(contextValue, options) {
  const context = contextValue;
  const isTargetGame = (gameId) => String(gameId) === String(options.gameId);
  const targetPathOption = options.targetPath;
  const getTargetPath = typeof targetPathOption === "function" ? targetPathOption : () => targetPathOption || "{gamePath}";
  context.registerModType(options.typeId, options.modTypePriority ?? 1e3, isTargetGame, getTargetPath, () => false, {
    name: options.name || "FOMOD Installer"
  });
  context.registerInstaller(options.typeId, options.priority ?? 100, (files, gameId) => ({
    supported: isTargetGame(gameId) && isFomodPackage(files)
  }), async (files, stagingPath = "", deploymentOptions = {}) => {
    const located = findFomodRoot(files);
    if (!located)
      throw new FomodError("FOMOD_INVALID_CONFIG", "FOMOD ModuleConfig.xml was not found");
    if (files.some((file) => /(?:^|\/)fomod\/.*\.cs$/i.test(file.replace(/\\/g, "/")))) {
      throw new FomodError("FOMOD_UNSUPPORTED_FEATURE", "C# scripted FOMOD installers are not supported");
    }
    try {
      const configPhysicalPath = context.api.util.path.join(stagingPath, located.configPath);
      const raw = await context.api.util.fs.readFileAsync(configPhysicalPath);
      const xml = decodeXmlContent(raw);
      assertSafeXml(xml);
      assertSupportedXmlFeatures(xml, { allowExtendedDependencies: options.allowExtendedDependencies });
      const parsed = await context.api.util.fileParseApi.parseXmlToObject(xml);
      const model = parseModuleConfig(parsed, { allowExtendedDependencies: options.allowExtendedDependencies });
      let info;
      const expectedInfoPath = `${located.root ? `${located.root}/` : ""}fomod/info.xml`.toLowerCase();
      const infoPath = files.find((file) => file.replace(/\\/g, "/").toLowerCase() === expectedInfoPath);
      if (infoPath) {
        try {
          const infoRaw = await context.api.util.fs.readFileAsync(context.api.util.path.join(stagingPath, infoPath));
          const infoXml = decodeXmlContent(infoRaw);
          assertSafeXml(infoXml);
          info = parseInfoXml(await context.api.util.fileParseApi.parseXmlToObject(infoXml));
        } catch (error) {
          console.warn("[FOMOD] Failed to read optional info.xml metadata", error);
        }
      }
      const fomodOptions = deploymentOptions?.fomod || {};
      const result = await runFomod({
        model,
        configHash: await sha256(xml),
        archiveFiles: files,
        packageRoot: located.root,
        stagingPath,
        storedState: fomodOptions.storedState,
        forceInteractive: fomodOptions.mode === "reconfigure",
        reuseOnly: fomodOptions.mode === "reuse",
        info,
        allowInactiveFileState: options.allowExtendedDependencies === true,
        ...options.resolveDependencies ? { resolveDependencies: (filePaths) => options.resolveDependencies({ filePaths, stagingPath }) } : null,
        api: context.api.util.fomod,
        pathApi: context.api.util.path,
        fsApi: context.api.util.fs
      });
      const instructions = options.transformInstructions ? await options.transformInstructions(result.instructions, { archiveFiles: files, stagingPath, packageRoot: located.root }) : result.instructions;
      return { instructions, modTypeId: options.typeId };
    } catch (error) {
      if (error?.code === "EXTENSION_REQUIRED_MODS_MISSING" || error?.result?.code === "EXTENSION_REQUIRED_MODS_MISSING") {
        throw error;
      }
      throw asFomodError(error);
    }
  });
}

// extensions/HollowKnightSilksong/src/installer.ts
var GAME_ID = 1030300;
var DATA_FOLDER = "Hollow Knight Silksong_Data";
var FOMOD_TYPE = `${GAME_ID}-fomod`;
var BRIDGE_TYPE = `${GAME_ID}-melon-bepinex-bridge`;
var BEPINEX_RUNTIME_TYPE = `${GAME_ID}-bepinex-runtime`;
var MELONLOADER_RUNTIME_TYPE = `${GAME_ID}-melonloader-runtime`;
var GAME_DATA_TYPE = `${GAME_ID}-game-data`;
var ASSEMBLY_TYPE = `${GAME_ID}-assembly-dll`;
var MELON_MOD_TYPE = `${GAME_ID}-melonloader-mod`;
var PLUGIN_TYPE = `${GAME_ID}-bepinex-plugin`;
var SKIN_TYPE = `${GAME_ID}-skin`;
var ASSETS_TYPE = `${GAME_ID}-assets`;
var INSTALLER_SPECS = [
  { kind: "bridge", modType: BRIDGE_TYPE, priority: 100, name: "BepInEx 5 + MelonLoader Bridge" },
  { kind: "bepinex-runtime", modType: BEPINEX_RUNTIME_TYPE, priority: 90, name: "BepInEx \u6846\u67B6" },
  { kind: "melonloader-runtime", modType: MELONLOADER_RUNTIME_TYPE, priority: 89, name: "MelonLoader \u6846\u67B6" },
  { kind: "game-data", modType: GAME_DATA_TYPE, priority: 70, name: "\u6E38\u620F\u6570\u636E / \u6839\u76EE\u5F55 Mod" },
  { kind: "assembly-dll", modType: ASSEMBLY_TYPE, priority: 65, name: "Assembly \u7A0B\u5E8F\u96C6\u66FF\u6362" },
  { kind: "melonloader-mod", modType: MELON_MOD_TYPE, priority: 55, name: "MelonLoader \u6A21\u7EC4" },
  { kind: "bepinex-plugin", modType: PLUGIN_TYPE, priority: 40, name: "BepInEx \u63D2\u4EF6" },
  { kind: "skin", modType: SKIN_TYPE, priority: 30, name: "\u76AE\u80A4 Mod (Customizer)" },
  { kind: "assets", modType: ASSETS_TYPE, priority: 20, name: "Unity \u8D44\u4EA7\u66FF\u6362" }
];
var metadata = /^(?:manifest\.json|icon\.png|(?:readme|changes|changelog|licen[cs]e|copying|third.party.notices?|使用说明|安装说明|说明)(?:[._ -].*)?|(?:preview|screenshot)\.(?:png|jpe?g|webp))$/i;
var deviceName = /^(?:con|prn|aux|nul|conin\$|conout\$|(?:com|lpt)[1-9¹²³]) *(?:\.|$)/i;
var invalidCharacter = /[<>:"|?*\x00-\x1f]/;
var foreignFolder = /^(?:core|monomod|managed|monobleedingedge|doorstop_libs|melonloader|mlloader|mods|userdata|userlibs|.+_data)$/i;
var runtimeFile = /^(?:winhttp\.dll|version\.dll|dxgi\.dll|d3d11\.dll|doorstop_config\.ini|\.doorstop_version|bepinex\.dll|bepinex\.core\.dll|0harmony\.dll|unityplayer\.dll)$/i;
var assemblyFile = /^assembly-csharp(?:-firstpass)?\.dll$/i;
var assetExt = /\.(?:assets|resource|ress)$/i;
var scriptFile = /\.(?:bat|cmd|exe|ps1|sh|msi|mm\.dll)$/i;
var systemFile = /^(?:\.ds_store|thumbs\.db|desktop\.ini|\._.*)$/i;
var saveFile = /^user\d+\.dat(?:\.bak\d*)?$/i;
var dataFolderLower = DATA_FOLDER.toLowerCase();
function readEntries(files) {
  const entries = [];
  const paths = /* @__PURE__ */ new Set();
  for (const source of files) {
    const normalized = source.replaceAll("\\", "/").replace(/^(?:\.\/)+/, "");
    if (!normalized) continue;
    const directory = normalized.endsWith("/");
    const parts = (directory ? normalized.slice(0, -1) : normalized).split("/");
    if (parts.some((part) => !part || part === "." || part === ".." || /[. ]$/.test(part) || invalidCharacter.test(part) || deviceName.test(part))) {
      throw new Error("\u538B\u7F29\u5305\u8DEF\u5F84\u65E0\u6548\uFF1A" + source);
    }
    const name = parts.at(-1);
    if (directory || parts.some((part) => part.toLowerCase() === "__macosx") || systemFile.test(name)) continue;
    const key = normalized.toLowerCase();
    if (paths.has(key)) throw new Error("\u538B\u7F29\u5305\u6587\u4EF6\u91CD\u590D\uFF1A" + source);
    paths.add(key);
    if (scriptFile.test(name)) {
      throw new Error("\u6B64\u538B\u7F29\u5305\u5305\u542B\u52A0\u8F7D\u5668\u6216\u5176\u4ED6\u5B89\u88C5\u7A0B\u5E8F\uFF1A" + source);
    }
    entries.push({ source, parts, lower: parts.map((part) => part.toLowerCase()) });
  }
  return entries;
}
function hasFomodConfig(entries) {
  return entries.some(({ lower }) => lower.length >= 2 && lower.at(-1) === "moduleconfig.xml" && lower.at(-2) === "fomod");
}
function hasPrefix(lower, prefix) {
  return lower.length > prefix.length && prefix.every((seg, idx) => lower[idx] === seg);
}
function hasSiblingDir(entries, root, dirName) {
  const target = dirName.toLowerCase();
  return entries.some(({ lower }) => lower.length > root.length + 1 && root.every((seg, idx) => lower[idx] === seg) && lower[root.length] === target);
}
function hasSiblingFile(entries, root, ...segments) {
  const target = [...root, ...segments.map((seg) => seg.toLowerCase())];
  return entries.some(({ lower }) => lower.length === target.length && target.every((seg, idx) => lower[idx] === seg));
}
function uniqueRoots(roots) {
  const unique = /* @__PURE__ */ new Map();
  for (const root of roots) unique.set(root.join("/"), root);
  if (unique.size !== 1) return void 0;
  return [...unique.values()][0];
}
function findBridgeRoot(entries) {
  const roots = [];
  for (const { lower } of entries) {
    if (lower.at(-1) !== "winhttp.dll") continue;
    const root = lower.slice(0, -1);
    if (hasSiblingDir(entries, root, "bepinex") && hasSiblingDir(entries, root, "mlloader")) {
      roots.push(root);
    }
  }
  return uniqueRoots(roots);
}
function findBepInExRuntimeRoot(entries) {
  if (findBridgeRoot(entries) !== void 0) return void 0;
  const roots = [];
  for (const { lower } of entries) {
    if (lower.at(-1) !== "winhttp.dll") continue;
    const root = lower.slice(0, -1);
    const hasCore = hasSiblingFile(entries, root, "bepinex", "core", "bepinex.dll") || hasSiblingFile(entries, root, "bepinex", "core", "bepinex.core.dll") || hasSiblingFile(entries, root, "doorstop_config.ini") && hasSiblingDir(entries, root, "bepinex");
    const hasMelonRuntime = hasSiblingFile(entries, root, "version.dll") && hasSiblingDir(entries, root, "melonloader");
    if (hasCore && !hasMelonRuntime) roots.push(root);
  }
  return uniqueRoots(roots);
}
function findMelonLoaderRuntimeRoot(entries) {
  if (findBridgeRoot(entries) !== void 0 || findBepInExRuntimeRoot(entries) !== void 0) return void 0;
  const roots = [];
  for (const { lower } of entries) {
    if (lower.at(-1) !== "version.dll") continue;
    const root = lower.slice(0, -1);
    if (hasSiblingDir(entries, root, "melonloader")) roots.push(root);
  }
  return uniqueRoots(roots);
}
function assertNoRuntimeFiles(entries) {
  for (const entry of entries) {
    const name = entry.parts.at(-1);
    if (runtimeFile.test(name)) {
      throw new Error("\u6B64\u538B\u7F29\u5305\u5305\u542B\u52A0\u8F7D\u5668\u6216\u5176\u4ED6\u5B89\u88C5\u7A0B\u5E8F\uFF1A" + entry.source);
    }
  }
}
function collectSafeCopies(items) {
  const copies = [];
  const destinations = /* @__PURE__ */ new Set();
  const directories = /* @__PURE__ */ new Set();
  for (const { source, destination, mutable } of items) {
    const key = destination.toLowerCase();
    if (destinations.has(key) || directories.has(key)) throw new Error("\u76EE\u6807\u8DEF\u5F84\u91CD\u590D\uFF1A" + destination);
    const pieces = key.split("/");
    pieces.pop();
    while (pieces.length) {
      const parent = pieces.join("/");
      if (destinations.has(parent)) throw new Error("\u6587\u4EF6\u963B\u6321\u4E86\u76EE\u6807\u76EE\u5F55\uFF1A" + destination);
      directories.add(parent);
      pieces.pop();
    }
    destinations.add(key);
    copies.push({
      type: "copy",
      source,
      destination,
      ...mutable ? { verification: "exists", conflictPolicy: "overwrite" } : {}
    });
  }
  return copies;
}
function planRuntime(entries, root) {
  const items = [];
  for (const entry of entries) {
    if (!hasPrefix(entry.lower, root)) continue;
    const destination = entry.parts.slice(root.length).join("/");
    if (!destination) continue;
    const destLower = destination.toLowerCase();
    const mutable = destLower === "doorstop_config.ini" || destLower === "bepinex/config/bepinex.cfg" || destLower === "userdata/loader.cfg" || destLower === "mlloader/userdata/loader.cfg";
    items.push({ source: entry.source, destination, mutable });
  }
  if (!items.length) throw new Error("\u6846\u67B6\u538B\u7F29\u5305\u5185\u7F3A\u5C11\u6709\u6548\u6587\u4EF6");
  return collectSafeCopies(items);
}
function isAttachment(parts, outsidePayload) {
  if (/^(?:docs?|screenshots?|artwork)$/i.test(parts[0]) && outsidePayload) return true;
  if (parts.length !== 1) return false;
  const name = parts[0];
  return metadata.test(name) || /\.md$/i.test(name) || saveFile.test(name) || outsidePayload && /\.(?:txt|png|jpe?g|webp|dat)$/i.test(name);
}
function findGameDataRoot(entries) {
  const roots = [];
  for (const { lower } of entries) {
    const idx = lower.indexOf(dataFolderLower);
    if (idx >= 0 && idx < lower.length - 1) roots.push(lower.slice(0, idx));
  }
  return uniqueRoots(roots);
}
function planGameData(entries) {
  assertNoRuntimeFiles(entries);
  const root = findGameDataRoot(entries);
  if (!root) throw new Error(`\u6CA1\u6709\u627E\u5230 ${DATA_FOLDER} \u76EE\u5F55`);
  const items = [];
  for (const entry of entries) {
    if (!hasPrefix(entry.lower, root)) {
      if (isAttachment(entry.parts, true)) continue;
      throw new Error("\u65E0\u6CD5\u786E\u5B9A\u6587\u4EF6\u7684\u5B89\u88C5\u76EE\u5F55\uFF1A" + entry.source);
    }
    const relParts = entry.parts.slice(root.length);
    const top = relParts[0].toLowerCase();
    if (top === dataFolderLower || top === "bepinex" || top === "mlloader") {
      if (top === "bepinex" && relParts.slice(1).join("/").toLowerCase() === "config/bepinex.cfg") {
        throw new Error("\u4E0D\u652F\u6301\u6B64 BepInEx \u914D\u7F6E\u6587\u4EF6\uFF1A" + entry.source);
      }
      items.push({ source: entry.source, destination: relParts.join("/") });
    } else if (isAttachment(relParts, true)) {
      continue;
    } else {
      throw new Error("\u65E0\u6CD5\u786E\u5B9A\u6587\u4EF6\u7684\u5B89\u88C5\u76EE\u5F55\uFF1A" + entry.source);
    }
  }
  if (!items.length) throw new Error(`\u6CA1\u6709\u627E\u5230 ${DATA_FOLDER} \u6709\u6548\u6587\u4EF6`);
  return appendSkinActiveFiles(collectSafeCopies(items));
}
function planAssembly(entries) {
  assertNoRuntimeFiles(entries);
  const matches = entries.filter(({ parts }) => assemblyFile.test(parts.at(-1)));
  if (!matches.length) throw new Error("\u6CA1\u6709\u627E\u5230 Assembly-CSharp \u7A0B\u5E8F\u96C6\u6587\u4EF6");
  const root = uniqueRoots(matches.map(({ lower }) => lower.slice(0, -1)));
  if (!root) throw new Error("\u65E0\u6CD5\u786E\u5B9A Assembly \u7A0B\u5E8F\u96C6\u6839\u76EE\u5F55");
  const items = [];
  for (const entry of entries) {
    if (!hasPrefix(entry.lower, root)) {
      if (isAttachment(entry.parts, true)) continue;
      throw new Error("\u65E0\u6CD5\u786E\u5B9A\u6587\u4EF6\u7684\u5B89\u88C5\u76EE\u5F55\uFF1A" + entry.source);
    }
    const relParts = entry.parts.slice(root.length);
    if (isAttachment(relParts, false)) continue;
    items.push({
      source: entry.source,
      destination: [DATA_FOLDER, "Managed", ...relParts].join("/")
    });
  }
  return collectSafeCopies(items);
}
var bareAtlasPng = /^atlas\d*\.png$/i;
var customizerPrefixLower = `${dataFolderLower}/mods/customizer/`;
function appendSkinActiveFiles(copies) {
  const customizerCopies = copies.filter((item) => item.destination.toLowerCase().startsWith(customizerPrefixLower));
  if (!customizerCopies.length) return copies;
  const hasExplicitActive = customizerCopies.some((item) => item.destination.toLowerCase().endsWith("/active.txt"));
  if (hasExplicitActive) return copies;
  const skinFolders = /* @__PURE__ */ new Map();
  for (const item of customizerCopies) {
    const rest = item.destination.slice(customizerPrefixLower.length);
    const slash = rest.indexOf("/");
    if (slash <= 0) continue;
    const folder = rest.slice(0, slash);
    const key = folder.toLowerCase();
    if (key === "texture2d") continue;
    if (!skinFolders.has(key)) skinFolders.set(key, folder);
  }
  if (!skinFolders.size) return copies;
  const instructions = [...copies];
  for (const folder of skinFolders.values()) {
    instructions.push({
      type: "generatefile",
      destination: [DATA_FOLDER, "Mods", "Customizer", folder, "active.txt"].join("/"),
      data: ""
    });
  }
  return instructions;
}
function hasCustomizerFolder(entries) {
  return !entries.some(({ lower }) => lower.at(-1).endsWith(".dll")) && entries.some(({ lower }) => {
    const idx = lower.indexOf("customizer");
    return idx >= 0 && idx < lower.length - 1;
  });
}
function isTexture2DPng(entry) {
  const idx = entry.lower.indexOf("texture2d");
  return idx >= 0 && idx < entry.lower.length - 1 && entry.lower.at(-1).endsWith(".png");
}
function hasSkinAssets(entries) {
  if (entries.some(({ lower }) => lower.at(-1).endsWith(".dll"))) return false;
  if (entries.some(isTexture2DPng)) return true;
  if (entries.some(({ lower }) => lower.at(-1).endsWith(".png") && lower.at(-1).includes("atlas"))) return true;
  const hasActiveTxt = entries.some(({ lower }) => lower.at(-1) === "active.txt");
  const hasAnyPng = entries.some(({ lower }) => lower.at(-1).endsWith(".png"));
  return hasActiveTxt && hasAnyPng;
}
function isSkinArchive(entries) {
  if (hasCustomizerFolder(entries)) return true;
  if (entries.some(({ lower }) => lower.includes("bepinex") || lower.includes("mlloader"))) return false;
  return hasSkinAssets(entries);
}
function detectLooseSkinRoots(entries) {
  const rawRoots = [];
  for (const entry of entries) {
    const name = entry.lower.at(-1);
    if (name === "active.txt") {
      rawRoots.push(entry.lower.slice(0, -1));
      continue;
    }
    if (isTexture2DPng(entry)) {
      rawRoots.push(entry.lower.slice(0, entry.lower.indexOf("texture2d")));
      continue;
    }
    if (name.endsWith(".png") && name.includes("atlas")) {
      if (bareAtlasPng.test(name)) {
        rawRoots.push(entry.lower.length >= 2 ? entry.lower.slice(0, -2) : []);
      } else {
        rawRoots.push(entry.lower.slice(0, -1));
      }
    }
  }
  const unique = /* @__PURE__ */ new Map();
  for (const root of rawRoots) unique.set(root.join("/"), root);
  const list2 = [...unique.values()];
  return list2.filter((root) => !list2.some((other) => other.length < root.length && other.every((seg, idx) => root[idx] === seg)));
}
function commonPathPrefix(paths) {
  if (!paths.length) return [];
  const first2 = paths[0];
  let len = first2.length;
  for (const current of paths.slice(1)) {
    let i = 0;
    while (i < len && i < current.length && first2[i] === current[i]) i++;
    len = i;
  }
  return first2.slice(0, len);
}
function deriveFlatSkinFolder(entries) {
  const collectionDir = entries.find((entry) => entry.parts.length >= 2 && entry.lower[0] !== "texture2d" && !isAttachment(entry.parts, true))?.parts[0];
  if (collectionDir && !deviceName.test(collectionDir)) return collectionDir;
  const firstPng = entries.find((entry) => entry.lower.at(-1).endsWith(".png"))?.parts.at(-1);
  if (firstPng) {
    const stem = firstPng.slice(0, -4).replace(/[. ]+$/, "");
    if (stem && !deviceName.test(stem)) return stem;
  }
  return "CustomSkin";
}
function planSkin(entries) {
  assertNoRuntimeFiles(entries);
  if (entries.some(({ lower }) => lower.at(-1).endsWith(".dll"))) {
    throw new Error("\u76AE\u80A4\u538B\u7F29\u5305\u4E0D\u5E94\u5305\u542B DLL \u6587\u4EF6");
  }
  const customizerRoots = [];
  for (const { lower } of entries) {
    const idx = lower.indexOf("customizer");
    if (idx >= 0 && idx < lower.length - 1) customizerRoots.push(lower.slice(0, idx + 1));
  }
  const explicitRoot = uniqueRoots(customizerRoots);
  const items = [];
  if (explicitRoot) {
    for (const entry of entries) {
      if (!hasPrefix(entry.lower, explicitRoot)) continue;
      const relParts = entry.parts.slice(explicitRoot.length);
      if (!relParts.length || isAttachment(relParts, false)) continue;
      items.push({
        source: entry.source,
        destination: [DATA_FOLDER, "Mods", "Customizer", ...relParts].join("/")
      });
    }
  } else {
    const skinRoots = detectLooseSkinRoots(entries);
    if (!skinRoots.length) throw new Error("\u6CA1\u6709\u627E\u5230\u76AE\u80A4\u8D34\u56FE\u6587\u4EF6");
    if (skinRoots.some((root) => root.length === 0)) {
      const flatPayload = entries.filter((entry) => !isAttachment(entry.parts, false));
      const skinFolder = deriveFlatSkinFolder(flatPayload);
      for (const entry of flatPayload) {
        items.push({
          source: entry.source,
          destination: [DATA_FOLDER, "Mods", "Customizer", skinFolder, ...entry.parts].join("/")
        });
      }
    } else {
      const wrapper = commonPathPrefix(skinRoots.map((root) => root.slice(0, -1)));
      for (const entry of entries) {
        if (!skinRoots.some((skinRoot) => hasPrefix(entry.lower, skinRoot))) continue;
        const relParts = entry.parts.slice(wrapper.length);
        if (!relParts.length || isAttachment(relParts, false)) continue;
        items.push({
          source: entry.source,
          destination: [DATA_FOLDER, "Mods", "Customizer", ...relParts].join("/")
        });
      }
    }
  }
  if (!items.length) throw new Error("\u6CA1\u6709\u627E\u5230\u53EF\u5B89\u88C5\u7684\u76AE\u80A4\u6587\u4EF6");
  return appendSkinActiveFiles(collectSafeCopies(items));
}
function planAssets(entries) {
  assertNoRuntimeFiles(entries);
  if (entries.some(({ lower }) => lower.at(-1).endsWith(".dll"))) {
    throw new Error("\u8D44\u4EA7\u66FF\u6362\u5305\u4E0D\u5E94\u5305\u542B DLL \u6587\u4EF6");
  }
  const assetEntries = entries.filter(({ parts }) => assetExt.test(parts.at(-1)));
  if (!assetEntries.length) throw new Error("\u6CA1\u6709\u627E\u5230 Unity \u8D44\u4EA7\u6587\u4EF6");
  const firstDir = assetEntries[0].lower.slice(0, -1);
  let commonLen = firstDir.length;
  for (const entry of assetEntries.slice(1)) {
    const dir = entry.lower.slice(0, -1);
    let i = 0;
    while (i < commonLen && i < dir.length && firstDir[i] === dir[i]) i++;
    commonLen = i;
  }
  const root = firstDir.slice(0, commonLen);
  const items = [];
  for (const entry of entries) {
    if (!hasPrefix(entry.lower, root)) continue;
    const relParts = entry.parts.slice(root.length);
    if (!relParts.length || isAttachment(relParts, false)) continue;
    items.push({
      source: entry.source,
      destination: [DATA_FOLDER, ...relParts].join("/")
    });
  }
  if (!items.length) throw new Error("\u6CA1\u6709\u627E\u5230\u53EF\u5B89\u88C5\u7684 Unity \u8D44\u4EA7\u6587\u4EF6");
  return collectSafeCopies(items);
}
function melonRouteOf(parts) {
  const lower = parts.map((part) => part.toLowerCase());
  const mlloaderIdx = lower.indexOf("mlloader");
  if (mlloaderIdx >= 0 && mlloaderIdx + 2 < parts.length) {
    const sub = lower[mlloaderIdx + 1];
    const route = canonicalMelonRoute(sub);
    if (route) return { route, offset: mlloaderIdx + 2 };
  }
  for (let i = 0; i < lower.length - 1; i++) {
    const seg = lower[i];
    if (seg === "mods" || seg === "userdata" || seg === "userlibs") {
      if (seg === "mods" && lower[i + 1] === "customizer") return void 0;
      return { route: canonicalMelonRoute(seg), offset: i + 1 };
    }
  }
  return void 0;
}
function canonicalMelonRoute(segment) {
  switch (segment.toLowerCase()) {
    case "mods":
      return "Mods";
    case "plugins":
      return "Plugins";
    case "userdata":
      return "UserData";
    case "userlibs":
      return "UserLibs";
    default:
      return void 0;
  }
}
function hasExplicitMelonStructure(entries) {
  if (entries.some(({ lower }) => lower.includes("melonloader"))) return false;
  if (entries.some(({ lower }) => lower.includes("bepinex"))) return false;
  if (entries.some(({ parts }) => assemblyFile.test(parts.at(-1)))) return false;
  return entries.some(({ parts }) => melonRouteOf(parts) !== void 0);
}
function planMelonMod(entries, layout = "mlloader") {
  assertNoRuntimeFiles(entries);
  if (entries.some(({ lower }) => lower.includes("melonloader"))) {
    throw new Error("\u6B64\u538B\u7F29\u5305\u5305\u542B\u4E0D\u5B8C\u6574\u7684 MelonLoader \u6846\u67B6\u76EE\u5F55");
  }
  if (entries.some(({ parts }) => assemblyFile.test(parts.at(-1)))) {
    throw new Error("MelonLoader \u6A21\u7EC4\u4E0D\u5E94\u5305\u542B Assembly-CSharp \u7A0B\u5E8F\u96C6");
  }
  const anchorPrefixes = [];
  for (const { parts, lower } of entries) {
    const explicit = melonRouteOf(parts);
    if (!explicit) continue;
    const anchorStart = lower.indexOf("mlloader") >= 0 ? lower.indexOf("mlloader") : explicit.offset - 1;
    anchorPrefixes.push(lower.slice(0, anchorStart));
  }
  const wrapper = anchorPrefixes.length ? uniqueRoots(anchorPrefixes) ?? [] : [];
  const payloads = [];
  for (const entry of entries) {
    const explicit = melonRouteOf(entry.parts);
    if (!explicit) {
      const relParts = hasPrefix(entry.lower, wrapper) ? entry.parts.slice(wrapper.length) : entry.parts;
      if (isAttachment(relParts, true)) continue;
      const pluginsIdx = entry.lower.indexOf("plugins");
      if (pluginsIdx >= 0 && pluginsIdx < entry.parts.length - 1) {
        payloads.push({
          source: entry.source,
          route: "Plugins",
          relative: entry.parts.slice(pluginsIdx + 1).join("/")
        });
        continue;
      }
      throw new Error("\u65E0\u6CD5\u786E\u5B9A MelonLoader \u6A21\u7EC4\u6587\u4EF6\u7684\u5B89\u88C5\u76EE\u5F55\uFF1A" + entry.source);
    }
    const relative = entry.parts.slice(explicit.offset);
    if (relative.slice(0, -1).some((part) => /^(?:bepinex|mlloader|melonloader|.+_data)$/i.test(part))) {
      throw new Error("MelonLoader \u6A21\u7EC4\u76EE\u5F55\u4E2D\u5305\u542B\u53E6\u4E00\u5957\u5B89\u88C5\u5E03\u5C40\uFF1A" + entry.source);
    }
    payloads.push({
      source: entry.source,
      route: explicit.route,
      relative: relative.join("/")
    });
  }
  if (!payloads.length) throw new Error("\u6CA1\u6709\u627E\u5230\u53EF\u5B89\u88C5\u7684 MelonLoader \u6A21\u7EC4\u6587\u4EF6");
  const basePrefix = layout === "standalone" ? [] : ["MLLoader"];
  return collectSafeCopies(payloads.map(({ source, route, relative }) => ({
    source,
    destination: [...basePrefix, route, relative].join("/")
  })));
}
function routeOf(parts) {
  const offset = parts[0].toLowerCase() === "bepinex" ? 1 : 0;
  const route = parts[offset]?.toLowerCase();
  if (parts.length > offset + 1 && (route === "plugins" || route === "patchers" || route === "config")) {
    return { route, offset: offset + 1 };
  }
}
function findPackageRoot(entries) {
  let folder;
  let scoped = entries;
  while (true) {
    const dlls = scoped.filter((entry) => /\.dll$/i.test(entry.parts.at(-1)));
    const hasRoute = scoped.some((entry) => routeOf(entry.parts));
    if (hasRoute || dlls.some((entry) => entry.parts.length === 1)) break;
    if (!dlls.length) {
      const candidate = scoped.find((entry) => entry.parts.length > 1 && !isAttachment(entry.parts, true));
      const next2 = candidate?.parts[0];
      if (!next2 || /^bepinex$/i.test(next2) || foreignFolder.test(next2)) {
        throw new Error("\u6CA1\u6709\u627E\u5230 BepInEx \u63D2\u4EF6 DLL");
      }
      const sameFolder2 = (entry) => entry.parts.length > 1 && entry.parts[0].toLowerCase() === next2.toLowerCase();
      if (scoped.some((entry) => !sameFolder2(entry) && !isAttachment(entry.parts, true))) {
        throw new Error("\u6CA1\u6709\u627E\u5230 BepInEx \u63D2\u4EF6 DLL");
      }
      scoped = scoped.filter(sameFolder2).map((entry) => ({
        source: entry.source,
        parts: entry.parts.slice(1),
        lower: entry.lower.slice(1)
      }));
      folder = next2;
      continue;
    }
    const pluginDirectories = new Set(dlls.filter(({ parts }) => parts.length === 2 && !foreignFolder.test(parts[0]) && parts[1].toLowerCase() === parts[0].toLowerCase() + ".dll").map(({ parts }) => parts[0].toLowerCase()));
    if (pluginDirectories.size > 1) {
      const inPlugin = ({ parts }) => parts.length > 1 && pluginDirectories.has(parts[0].toLowerCase());
      if (scoped.every((entry) => inPlugin(entry) || isAttachment(entry.parts, true))) {
        return { scoped: scoped.filter(inPlugin), siblings: true, folder: void 0 };
      }
    }
    const next = dlls[0].parts[0];
    const sameFolder = (entry) => entry.parts.length > 1 && entry.parts[0].toLowerCase() === next.toLowerCase();
    if (/^bepinex$/i.test(next) || foreignFolder.test(next) || scoped.some((entry) => !sameFolder(entry) && !isAttachment(entry.parts, true))) {
      throw new Error("\u65E0\u6CD5\u786E\u5B9A\u538B\u7F29\u5305\u7684\u63D2\u4EF6\u6839\u76EE\u5F55");
    }
    scoped = scoped.filter(sameFolder).map((entry) => ({
      source: entry.source,
      parts: entry.parts.slice(1),
      lower: entry.lower.slice(1)
    }));
    folder = next;
  }
  return { scoped, folder, siblings: false };
}
function privatePluginFolder(payload, alwaysWrap) {
  const plugins = payload.filter((file) => file.route === "plugins");
  const names = new Set(plugins.map((file) => file.relative.toLowerCase()));
  const dlls = plugins.map((file) => file.relative).filter((name) => !name.includes("/") && /\.dll$/i.test(name)).sort();
  if (!dlls.length) return;
  const stems = dlls.map((name) => name.slice(0, -4));
  const stem = stems.find((name) => names.has(name.toLowerCase() + ".deps.json")) ?? stems.find((name) => names.has(name.toLowerCase() + ".pdb")) ?? stems[0];
  if (!alwaysWrap) {
    const symbols = [stem + ".dll", stem + ".pdb", stem + ".xml"].map((name) => name.toLowerCase());
    if (plugins.every((file) => symbols.includes(file.relative.toLowerCase()))) return;
  }
  if (!stem || /[. ]$/.test(stem) || deviceName.test(stem)) throw new Error("\u63D2\u4EF6\u540D\u79F0\u4E0D\u80FD\u7528\u4F5C\u76EE\u5F55\uFF1A" + stem);
  return stem;
}
function melonManifest(name) {
  return JSON.stringify(
    {
      name,
      version_number: "1.0.0",
      description: `${name} (installed by Heybox)`,
      dependencies: []
    },
    null,
    2
  );
}
function planBepInExPlugin(entries, options) {
  assertNoRuntimeFiles(entries);
  if (entries.some(({ parts }) => assemblyFile.test(parts.at(-1)))) {
    throw new Error("\u6B64\u538B\u7F29\u5305\u5305\u542B Assembly \u7A0B\u5E8F\u96C6\u66FF\u6362\u6587\u4EF6");
  }
  const { scoped, folder, siblings } = findPackageRoot(entries);
  const looseDll = scoped.some((entry) => entry.parts.length === 1 && /\.dll$/i.test(entry.parts[0]));
  const packageRoute = (parts) => looseDll && folder && parts[0].toLowerCase() === "config" ? void 0 : routeOf(parts);
  const hasExplicit = scoped.some((entry) => packageRoute(entry.parts));
  const mirroredResources = /* @__PURE__ */ new Set();
  for (const { parts } of scoped) {
    const explicit = routeOf(parts);
    if (explicit?.route !== "plugins") continue;
    const relative = parts.slice(explicit.offset).join("/");
    if (/^(?:languages\/[^/]+\.json|audio\/[^/]+\.wav)$/i.test(relative)) mirroredResources.add(relative);
  }
  const payload = [];
  for (const { source, parts } of scoped) {
    const explicit = packageRoute(parts);
    if (!explicit && mirroredResources.has(parts.join("/"))) continue;
    if (!explicit && parts.length === 1 && saveFile.test(parts[0])) continue;
    if (!explicit && !(folder && !hasExplicit) && isAttachment(parts, !looseDll)) continue;
    if (!explicit && (!looseDll && !siblings || foreignFolder.test(parts[0]) || /^bepinex$/i.test(parts[0]))) {
      throw new Error("\u65E0\u6CD5\u786E\u5B9A\u6587\u4EF6\u7684\u5B89\u88C5\u76EE\u5F55\uFF1A" + source);
    }
    const relative = parts.slice(explicit?.offset ?? 0);
    if (relative.slice(0, -1).some((part) => /^(?:bepinex|monobleedingedge|melonloader|mlloader|.+_data)$/i.test(part))) {
      throw new Error("\u63D2\u4EF6\u76EE\u5F55\u4E2D\u5305\u542B\u53E6\u4E00\u5957\u5B89\u88C5\u5E03\u5C40\uFF1A" + source);
    }
    const route = explicit?.route ?? "plugins";
    if (route === "config" && (/\.dll$/i.test(relative.at(-1)) || relative.join("/").toLowerCase() === "bepinex.cfg")) {
      throw new Error("\u4E0D\u652F\u6301\u6B64 BepInEx \u914D\u7F6E\u6587\u4EF6\uFF1A" + source);
    }
    payload.push({ source, route, relative: relative.join("/") });
  }
  if (!payload.length) throw new Error("\u6CA1\u6709\u627E\u5230\u53EF\u5B89\u88C5\u7684 BepInEx \u63D2\u4EF6\u6587\u4EF6");
  if (!hasExplicit && !payload.some((file) => file.route !== "config" && /\.dll$/i.test(file.relative))) {
    throw new Error("\u6CA1\u6709\u627E\u5230 BepInEx \u63D2\u4EF6 DLL");
  }
  const dllHint = options?.dllHint ?? "unknown";
  const hasExplicitBepInExAnchor = scoped.some(({ lower }) => lower[0] === "bepinex");
  if (!hasExplicitBepInExAnchor && (dllHint === "melon-mod" || dllHint === "melon-plugin")) {
    const layout = options?.melonLayout ?? "mlloader";
    const basePrefix = layout === "standalone" ? [] : ["MLLoader"];
    const melonRoute = dllHint === "melon-plugin" ? "Plugins" : "Mods";
    const melonPayload = layout === "mlloader" && !hasExplicit ? payload.filter((item) => !isAttachment(item.relative.split("/"), false)) : payload;
    const needsCompanionFolder = privatePluginFolder(melonPayload, false);
    const wrapFolder = layout === "standalone" ? !hasExplicit && folder ? folder : privatePluginFolder(melonPayload, !hasExplicit) : needsCompanionFolder ? !hasExplicit && folder ? folder : needsCompanionFolder : void 0;
    const items2 = melonPayload.map(({ source, route, relative }) => {
      const targetRoute = route === "config" ? "UserData" : melonRoute;
      const destParts = [
        ...basePrefix,
        targetRoute,
        ...targetRoute !== "UserData" && wrapFolder ? [wrapFolder] : [],
        relative
      ];
      return { source, destination: destParts.join("/") };
    });
    const instructions = collectSafeCopies(items2);
    if (layout === "standalone" && wrapFolder) {
      const hasManifest = items2.some((item) => item.destination.toLowerCase().endsWith("/manifest.json"));
      if (!hasManifest) {
        instructions.push({
          type: "generatefile",
          destination: [...basePrefix, melonRoute, wrapFolder, "manifest.json"].join("/"),
          data: melonManifest(wrapFolder)
        });
      }
    }
    return { instructions, modType: MELON_MOD_TYPE };
  }
  const pluginFolder = !hasExplicit && folder ? folder : privatePluginFolder(payload, !hasExplicit);
  const items = payload.map(({ source, route, relative }) => {
    const resolvedRoute = !hasExplicit && route === "plugins" && dllHint === "bepinex-patcher" ? "patchers" : route;
    const destination = [
      "BepInEx",
      resolvedRoute,
      ...resolvedRoute === "plugins" && pluginFolder ? [pluginFolder] : [],
      ...resolvedRoute === "patchers" && !hasExplicit && pluginFolder ? [pluginFolder] : [],
      relative
    ].join("/");
    return { source, destination };
  });
  return { instructions: collectSafeCopies(items), modType: PLUGIN_TYPE };
}
function detectDllLoaderFromText(contents) {
  let isBep = false;
  let isBepPatcher = false;
  let isMelon = false;
  let isMelonPlugin = false;
  for (const content of contents) {
    if (content.includes("BepInEx")) {
      isBep = true;
      if (content.includes("BepInEx.Preloader.Core.Patching")) isBepPatcher = true;
    } else if (content.includes("MelonLoader")) {
      isMelon = true;
      if (content.includes("MelonPlugin")) isMelonPlugin = true;
    }
  }
  if (isBep && !isMelon) return isBepPatcher ? "bepinex-patcher" : "bepinex-plugin";
  if (isMelon && !isBep) return isMelonPlugin ? "melon-plugin" : "melon-mod";
  return "unknown";
}
function classifyArchive(files) {
  let entries;
  try {
    entries = readEntries(files);
  } catch {
    return void 0;
  }
  if (!entries.length || hasFomodConfig(entries)) return void 0;
  if (findBridgeRoot(entries) !== void 0) return "bridge";
  if (findBepInExRuntimeRoot(entries) !== void 0) return "bepinex-runtime";
  if (findMelonLoaderRuntimeRoot(entries) !== void 0) return "melonloader-runtime";
  try {
    assertNoRuntimeFiles(entries);
  } catch {
    return void 0;
  }
  if (findGameDataRoot(entries) !== void 0) {
    try {
      return planGameData(entries).length > 0 ? "game-data" : void 0;
    } catch {
      return void 0;
    }
  }
  if (entries.some(({ parts }) => assemblyFile.test(parts.at(-1)))) {
    try {
      return planAssembly(entries).length > 0 ? "assembly-dll" : void 0;
    } catch {
      return void 0;
    }
  }
  if (isSkinArchive(entries)) {
    try {
      return planSkin(entries).length > 0 ? "skin" : void 0;
    } catch {
      return void 0;
    }
  }
  if (hasExplicitMelonStructure(entries)) {
    try {
      return planMelonMod(entries).length > 0 ? "melonloader-mod" : void 0;
    } catch {
      return void 0;
    }
  }
  try {
    if (planBepInExPlugin(entries).instructions.length > 0) return "bepinex-plugin";
  } catch {
  }
  if (entries.some(({ parts }) => assetExt.test(parts.at(-1)))) {
    try {
      return planAssets(entries).length > 0 ? "assets" : void 0;
    } catch {
      return void 0;
    }
  }
  return void 0;
}
function testKind(kind, files, gameId) {
  const supported = String(gameId) === String(GAME_ID) && classifyArchive(files) === kind;
  return { supported, requiredFiles: [] };
}
function installKind(kind, files, options) {
  const entries = readEntries(files);
  if (!entries.length) throw new Error("\u538B\u7F29\u5305\u5185\u6CA1\u6709\u53EF\u5B89\u88C5\u7684\u6587\u4EF6");
  if (hasFomodConfig(entries)) throw new Error("FOMOD \u5B89\u88C5\u5305\u5E94\u7531 FOMOD \u5B89\u88C5\u5668\u5904\u7406");
  switch (kind) {
    case "bridge": {
      const root = findBridgeRoot(entries);
      if (!root) throw new Error("\u6CA1\u6709\u627E\u5230 BepInEx + MLLoader Bridge \u6839\u76EE\u5F55");
      return { instructions: planRuntime(entries, root), modType: BRIDGE_TYPE };
    }
    case "bepinex-runtime": {
      const root = findBepInExRuntimeRoot(entries);
      if (!root) throw new Error("\u6CA1\u6709\u627E\u5230 BepInEx \u6846\u67B6\u6839\u76EE\u5F55");
      return { instructions: planRuntime(entries, root), modType: BEPINEX_RUNTIME_TYPE };
    }
    case "melonloader-runtime": {
      const root = findMelonLoaderRuntimeRoot(entries);
      if (!root) throw new Error("\u6CA1\u6709\u627E\u5230 MelonLoader \u6846\u67B6\u6839\u76EE\u5F55");
      return { instructions: planRuntime(entries, root), modType: MELONLOADER_RUNTIME_TYPE };
    }
    case "game-data":
      return { instructions: planGameData(entries), modType: GAME_DATA_TYPE };
    case "assembly-dll":
      return { instructions: planAssembly(entries), modType: ASSEMBLY_TYPE };
    case "melonloader-mod":
      return {
        instructions: planMelonMod(entries, options?.melonLayout ?? "mlloader"),
        modType: MELON_MOD_TYPE
      };
    case "bepinex-plugin":
      return planBepInExPlugin(entries, options);
    case "skin":
      return { instructions: planSkin(entries), modType: SKIN_TYPE };
    case "assets":
      return { instructions: planAssets(entries), modType: ASSETS_TYPE };
  }
}

// extensions/HollowKnightSilksong/index.ts
var EXECUTABLE = "Hollow Knight Silksong.exe";
var BRIDGE_MOD_ID = "139363";
var CONFIG_PRESET = /^BepInEx\/config\/.+\.(?:cfg|conf|ini|json5?|toml|xml|ya?ml)$/i;
var BRIDGE_REQUIRED_FILES = ["winhttp.dll", "doorstop_config.ini", "BepInEx/core/BepInEx.dll"];
var BRIDGE_REQUIRED_DIRS = ["MLLoader"];
function getBridgeRequirement() {
  return {
    key: "silksong-melon-bepinex-bridge",
    name: "BepInEx 5 + MelonLoader Bridge",
    modId: BRIDGE_MOD_ID,
    mod_id: BRIDGE_MOD_ID,
    modType: BRIDGE_TYPE,
    openModDetailDialog: false,
    requirement: "enabled"
  };
}
function main(context) {
  const { fs, path, GameStoreHelper } = context.api.util;
  let selectedPath;
  async function hasFile(root, relative) {
    if (!root || !fs || !path) return false;
    try {
      return Boolean((await fs.stat(path.join(root, ...relative.split("/")))).isFile);
    } catch {
      return false;
    }
  }
  async function hasDirectory(root, relative) {
    if (!root || !fs || !path) return false;
    try {
      return Boolean((await fs.stat(path.join(root, ...relative.split("/")))).isDirectory);
    } catch {
      return false;
    }
  }
  async function queryPath(queryCtx) {
    const injected = typeof queryCtx?.gamePath === "string" ? queryCtx.gamePath.trim() : "";
    if (injected && await hasFile(injected, EXECUTABLE)) return injected;
    if (selectedPath && await hasFile(selectedPath, EXECUTABLE)) return selectedPath;
    const resolved = await resolveMultiPlatformGamePath(context, { steamAppIds: [GAME_ID] }, queryCtx);
    return resolved && await hasFile(resolved, EXECUTABLE) ? resolved : void 0;
  }
  async function getRequirementStatus(gamePath) {
    const resolvedGamePath = String(gamePath || await queryPath() || "");
    const [filesOk, dirsOk] = await Promise.all([
      Promise.all(BRIDGE_REQUIRED_FILES.map((file) => hasFile(resolvedGamePath, file))),
      Promise.all(BRIDGE_REQUIRED_DIRS.map((dir) => hasDirectory(resolvedGamePath, dir)))
    ]);
    const installed = Boolean(resolvedGamePath) && filesOk.every(Boolean) && dirsOk.every(Boolean);
    const requirements = installed ? [] : [getBridgeRequirement()];
    return {
      installed,
      gamePath: resolvedGamePath,
      requirements
    };
  }
  async function getExtensionRequiredMods(gamePath) {
    const status = await getRequirementStatus(gamePath);
    if (status.installed) return status;
    const code = "EXTENSION_REQUIRED_MODS_MISSING";
    return {
      ...status,
      code,
      requirement: {
        code,
        requirements: status.requirements
      }
    };
  }
  async function resolveMelonLayout() {
    const gamePath = selectedPath ?? await queryPath();
    if (!gamePath) return "mlloader";
    const [hasMLLoader, hasStandaloneMelon] = await Promise.all([
      hasDirectory(gamePath, "MLLoader"),
      hasDirectory(gamePath, "MelonLoader")
    ]);
    if (!hasMLLoader && hasStandaloneMelon) return "standalone";
    return "mlloader";
  }
  async function inspectDllLoader(files, destinationPath, options) {
    const dllFiles = files.filter((file) => /\.dll$/i.test(file));
    if (!dllFiles.length) return "unknown";
    const sourceMap = options?.sourcePathByFile;
    if (!sourceMap && !destinationPath) return "unknown";
    if (!fs?.readFile) return "unknown";
    const contents = [];
    for (const file of dllFiles) {
      const normalized = file.replaceAll("\\", "/").replace(/^(?:\.\/)+/, "");
      const physicalPath = sourceMap?.[file] ?? sourceMap?.[normalized] ?? (destinationPath && path ? path.join(destinationPath, ...normalized.split("/")) : void 0);
      if (!physicalPath) continue;
      try {
        const raw = await fs.readFile(physicalPath, "latin1");
        contents.push(typeof raw === "string" ? raw : raw.toString("latin1"));
      } catch {
      }
    }
    return contents.length ? detectDllLoaderFromText(contents) : "unknown";
  }
  async function configIsMissing(gamePath, destination) {
    const parts = destination.split("/");
    let current = gamePath;
    for (const [index, part] of parts.entries()) {
      current = path.join(current, part);
      let stat;
      try {
        stat = await fs.stat(current);
      } catch (error) {
        const code = error && typeof error === "object" && "code" in error ? error.code : void 0;
        const message = error && typeof error === "object" && "message" in error ? String(error.message) : String(error);
        if (code === "ENOENT" || code === void 0 && /^ENOENT\b/.test(message)) return true;
        throw new Error(`\u65E0\u6CD5\u68C0\u67E5\u914D\u7F6E\u8DEF\u5F84 ${current}\uFF1A${message}`);
      }
      const leaf = index === parts.length - 1;
      if (stat.isSymbolicLink || !(leaf ? stat.isFile : stat.isDirectory)) {
        throw new Error(`\u914D\u7F6E\u8DEF\u5F84\u4E0D\u662F${leaf ? "\u666E\u901A\u6587\u4EF6" : "\u76EE\u5F55"}\uFF1A${current}`);
      }
    }
    return false;
  }
  async function installForKind(kind, files, destinationPath, options) {
    if (kind === "melonloader-mod") {
      const melonLayout2 = await resolveMelonLayout();
      return installKind(kind, files, { melonLayout: melonLayout2 });
    }
    if (kind !== "bepinex-plugin") {
      return installKind(kind, files);
    }
    const dllHint = await inspectDllLoader(files, destinationPath, options);
    const melonLayout = dllHint === "melon-mod" || dllHint === "melon-plugin" ? await resolveMelonLayout() : "mlloader";
    const result = installKind(kind, files, { dllHint, melonLayout });
    if (!result.instructions.some((instruction) => instruction.type === "copy" && CONFIG_PRESET.test(instruction.destination))) {
      return result;
    }
    const gamePath = selectedPath ?? await queryPath();
    if (!gamePath || selectedPath && !await hasFile(gamePath, EXECUTABLE)) {
      throw new Error("\u65E0\u6CD5\u786E\u5B9A\u6E38\u620F\u76EE\u5F55\uFF0C\u4E0D\u80FD\u5B89\u5168\u5B89\u88C5\u914D\u7F6E\u9884\u8BBE");
    }
    const instructions = [];
    for (const instruction of result.instructions) {
      if (instruction.type !== "copy" || !CONFIG_PRESET.test(instruction.destination)) {
        instructions.push(instruction);
      } else if (await configIsMissing(gamePath, instruction.destination)) {
        instructions.push({ ...instruction, verification: "exists", conflictPolicy: "prompt" });
      }
    }
    return { ...result, instructions };
  }
  context.registerGame({
    id: GAME_ID,
    name: "\u7A7A\u6D1E\u9A91\u58EB\uFF1A\u4E1D\u4E4B\u6B4C",
    executable: EXECUTABLE,
    requiredFiles: [EXECUTABLE],
    queryPath,
    modPath: ".",
    modPathIsRelative: true,
    queryModPath: () => ".",
    mergeMods: true,
    requiresCleanup: true,
    localModFeatures: [
      {
        modId: Number(BRIDGE_MOD_ID),
        marked: true,
        mark: { type: "prerequisite", label: "\u524D\u7F6E\u6A21\u7EC4" }
      }
    ],
    details: {
      steamAppId: GAME_ID,
      nexusGameDomainName: "hollowknightsilksong",
      customOpenModsPath: "BepInEx/plugins",
      ignoreConflicts: ["README.md", "README.txt", "CHANGELOG.md", "LICENSE", "manifest.json", "icon.png"]
    },
    environment: { SteamAPPId: String(GAME_ID) },
    setup: async (discovery) => {
      const candidate = discovery?.path || discovery?.gamePath || await queryPath();
      if (!candidate || !await hasFile(candidate, EXECUTABLE)) {
        throw new Error(`\u8BF7\u9009\u62E9\u5305\u542B ${EXECUTABLE} \u7684\u6E38\u620F\u5B89\u88C5\u76EE\u5F55\u3002`);
      }
      selectedPath = candidate;
      return getExtensionRequiredMods(candidate);
    }
  });
  const fomodContext = Object.create(context);
  fomodContext.registerInstaller = (id, priority, test, install) => {
    context.registerInstaller(id, priority, (files, gameId) => {
      try {
        return test(files, gameId);
      } catch {
        return { supported: false };
      }
    }, install);
  };
  registerFomodInstaller(fomodContext, {
    gameId: GAME_ID,
    typeId: FOMOD_TYPE,
    priority: 200,
    name: "FOMOD \u5B89\u88C5\u5305"
  });
  for (const { kind, modType, priority, name } of INSTALLER_SPECS) {
    const test = (files, id) => testKind(kind, files, id);
    context.registerModType(
      modType,
      priority,
      (id) => Number(id) === GAME_ID,
      () => "{gamePath}",
      (input) => {
        const files = Array.isArray(input) ? input : input && typeof input === "object" && "files" in input ? input.files : void 0;
        return Array.isArray(files) && test(files, GAME_ID).supported;
      },
      { name }
    );
    context.registerInstaller(
      modType,
      priority,
      test,
      (files, destinationPath, options) => installForKind(kind, files, destinationPath, options)
    );
  }
  context.registerExtensionAction(GAME_ID, "getExtensionRequiredMods", async (gamePath) => getExtensionRequiredMods(typeof gamePath === "string" ? gamePath : void 0));
  return true;
}
