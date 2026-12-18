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

// extensions/DrunkenGoddessReflux/index.ts
var index_exports = {};
__export(index_exports, {
  default: () => src_default,
  ensureSetupDirectories: () => ensureSetupDirectories,
  findGamePath: () => findGamePath,
  getExtensionRequiredMods: () => getExtensionRequiredMods,
  getLocalModFeatures: () => getLocalModFeatures,
  getRequirementItems: () => getRequirementItems,
  getRequirementStatus: () => getRequirementStatus,
  getSetupDirectories: () => getSetupDirectories,
  getUe4ssPaths: () => getUe4ssPaths,
  installBinaries: () => installBinaries,
  installBinaryDll: () => installBinaryDll,
  installCombo: () => installCombo,
  installContent: () => installContent,
  installDll: () => installDll,
  installLogic: () => installLogic,
  installLua: () => installLua,
  installPak: () => installPak,
  installPakAlt: () => installPakAlt,
  installPreset: () => installPreset,
  installProxy: () => installProxy,
  installReshade: () => installReshade,
  installRoot: () => installRoot,
  installScript: () => installScript,
  installUe4ss: () => installUe4ss,
  installUe4ssFolder: () => installUe4ssFolder,
  installUe4ssFolderOrLua: () => installUe4ssFolderOrLua,
  isFomodPackage: () => isFomodPackage2,
  normalizeFomodDestination: () => normalizeFomodDestination,
  setupExtension: () => setupExtension,
  testBinaries: () => testBinaries,
  testBinaryDll: () => testBinaryDll,
  testCombo: () => testCombo,
  testContent: () => testContent,
  testDll: () => testDll,
  testLogic: () => testLogic,
  testLua: () => testLua,
  testPak: () => testPak,
  testPakAlt: () => testPakAlt,
  testPreset: () => testPreset,
  testProxy: () => testProxy,
  testReshade: () => testReshade,
  testRoot: () => testRoot,
  testScript: () => testScript,
  testUe4ss: () => testUe4ss,
  testUe4ssFolder: () => testUe4ssFolder,
  testUe4ssFolderOrLua: () => testUe4ssFolderOrLua
});
module.exports = __toCommonJS(index_exports);

// extensions/DrunkenGoddessReflux/src/constants.ts
var GAME_ID = 4150720;
var GAME_NAME = "Drunken Goddess Reflux";
var GAME_SHORT_NAME = "DGR";
var STEAM_APP_ID = "4150720";
var NEXUS_GAME_DOMAIN = "drunkengoddessreflux";
var GAME_FOLDER = "PUKEY_GODDESS_SHOT_TRICK";
var EXECUTABLE = "PUKEY_GODDESS_SHOT_TRICK.exe";
var SHIPPING_EXECUTABLE = `${GAME_FOLDER}/Binaries/Win64/PUKEY_GODDESS_SHOT_TRICK-Win64-Shipping.exe`;
var BINARIES_PATH = `${GAME_FOLDER}/Binaries/Win64`;
var UE4SS_RUNTIME_PATH = `${BINARIES_PATH}/ue4ss`;
var UE4SS_MODS_PATH = `${UE4SS_RUNTIME_PATH}/Mods`;
var PAK_ROOT_PATH = `${GAME_FOLDER}/Content/Paks`;
var PAK_MODS_PATH = `${PAK_ROOT_PATH}/~mods`;
var LOGIC_MODS_PATH = `${PAK_ROOT_PATH}/LogicMods`;
var ROOT_DIRECTORIES = ["Engine", GAME_FOLDER];
var CONTENT_ROOT_DIRECTORIES = ["Content", "Config", "Binaries"];
var UE4SS_DWMAPI = "dwmapi.dll";
var UE4SS_DLL = "UE4SS.dll";
var UE4SS_SETTINGS = "UE4SS-settings.ini";
var UE4SS_PROXY_DLLS = [UE4SS_DWMAPI, "xinput1_3.dll", "xinput1_4.dll"];
var VERSION_PROXY_DLL = "version.dll";
var UE4SS_REQUIREMENT_MOD_ID = "149829";
var UE4SS_SOURCE_URL = "https://github.com/UE4SS-RE/RE-UE4SS/releases";
var MODS_FILE = "mods.txt";
var MODS_JSON_FILE = "mods.json";
var ENABLED_FILE = "enabled.txt";
var PAK_EXTENSIONS = [".pak", ".ucas", ".utoc", ".sig"];
var LUA_EXTENSIONS = [".lua"];
var DLL_EXTENSIONS = [".dll"];
var UE_CONFIG_INI_NAMES = [
  "engine.ini",
  "game.ini",
  "gameusersettings.ini",
  "input.ini",
  "scalability.ini"
];
var MOD_TYPE_UE4SS = `${GAME_ID}-ue4ss`;
var MOD_TYPE_COMBO = `${GAME_ID}-combo`;
var MOD_TYPE_LOGIC = `${GAME_ID}-logic-mod`;
var MOD_TYPE_SCRIPT = `${GAME_ID}-ue4ss-script`;
var MOD_TYPE_DLL = `${GAME_ID}-ue4ss-dll`;
var MOD_TYPE_UE4SS_FOLDER = `${GAME_ID}-ue4ss-mod-folder`;
var MOD_TYPE_CONTENT = `${GAME_ID}-content`;
var MOD_TYPE_PAK_ALT = `${GAME_ID}-pak-alt`;
var MOD_TYPE_PAK = `${GAME_ID}-pak`;
var MOD_TYPE_BINARIES = `${GAME_ID}-binaries`;
var MOD_TYPE_ROOT = `${GAME_ID}-root`;
var MOD_TYPE_FOMOD = `${GAME_ID}-fomod`;
var MOD_TYPE_PRIORITY = {
  fomod: 1e3,
  ue4ss: 200,
  combo: 190,
  logic: 185,
  script: 180,
  dll: 175,
  ue4ssFolder: 172,
  pak: 170,
  pakAlt: 168,
  content: 165,
  binaries: 160,
  root: 100
};
var INSTALLER_PRIORITY = {
  ue4ss: 1,
  combo: 10,
  logic: 11,
  script: 14,
  dll: 15,
  ue4ssFolder: 16,
  content: 17,
  pakAlt: 25,
  pak: 30,
  binaries: 35,
  root: 40,
  fomod: 100
};

// utils/fomod-utils/src/security/paths.ts
var DRIVE_OR_UNC = /^(?:[a-z]:|\\\\|\/\/)/i;
function normalizeArchivePath(input, allowEmpty = false) {
  const raw = String(input ?? "").replace(/\\/g, "/").trim();
  if (!raw) {
    if (allowEmpty) return "";
    throw new Error("FOMOD path is empty");
  }
  if (raw.startsWith("/") || DRIVE_OR_UNC.test(raw) || raw.includes("\0")) {
    throw new Error(`Unsafe FOMOD path: ${raw}`);
  }
  const parts = [];
  for (const part of raw.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") throw new Error(`FOMOD path traversal is not allowed: ${raw}`);
    parts.push(part);
  }
  if (parts.length === 0 && !allowEmpty) throw new Error(`Invalid FOMOD path: ${raw}`);
  return parts.join("/");
}
function joinArchivePath(...parts) {
  return normalizeArchivePath(parts.filter((part) => String(part ?? "").trim()).join("/"), true);
}
function findFomodRoot(files) {
  const matches = files.map((source) => ({ source, normalized: normalizeArchivePath(source) })).filter(({ normalized }) => {
    const parts = normalized.split("/").filter(Boolean);
    if (parts.length !== 2 && parts.length !== 3) return false;
    return parts[parts.length - 2]?.toLowerCase() === "fomod" && parts[parts.length - 1]?.toLowerCase() === "moduleconfig.xml";
  });
  if (matches.length === 0) return null;
  const unique = new Map(matches.map((entry2) => [entry2.normalized.toLowerCase(), entry2]));
  if (unique.size !== 1) throw new Error("FOMOD package contains multiple ModuleConfig.xml files");
  const entry = [...unique.values()][0];
  const suffixLength = "fomod/moduleconfig.xml".length;
  return {
    configPath: entry.source,
    root: entry.normalized.slice(0, Math.max(0, entry.normalized.length - suffixLength)).replace(/\/$/, "")
  };
}

// utils/fomod-utils/src/security/xml.ts
var MAX_XML_BYTES = 2 * 1024 * 1024;
var MAX_OPTIONS = 2e3;
function decodeXmlContent(raw) {
  if (typeof raw === "string") return raw.replace(/^\uFEFF/, "");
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
  if (Buffer.byteLength(xml, "utf8") > MAX_XML_BYTES) throw new Error("FOMOD ModuleConfig.xml exceeds 2 MiB");
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error("FOMOD DTD and ENTITY declarations are not supported");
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
  if (!match) return;
  const error = new Error(`Unsupported FOMOD feature: ${match[1]}`);
  error.code = "FOMOD_UNSUPPORTED_FEATURE";
  throw error;
}

// utils/fomod-utils/src/parser/xml-helpers.ts
function list(value) {
  if (value === void 0 || value === null) return [];
  return Array.isArray(value) ? value : [value];
}
function first(value) {
  return list(value)[0];
}
function attr(node, name, fallback = "") {
  return String(node?.$?.[name] ?? fallback);
}
function text(node, fallback = "") {
  if (typeof node === "string" || typeof node === "number") return String(node);
  return String(node?._ ?? fallback).trim();
}
function boolAttr(node, name) {
  return attr(node, name, "false").toLowerCase() === "true";
}

// utils/fomod-utils/src/parser/module-config.ts
var OPTION_TYPES = /* @__PURE__ */ new Set(["Required", "Recommended", "Optional", "NotUsable", "CouldBeUsable"]);
var GROUP_TYPES = /* @__PURE__ */ new Set(["SelectAny", "SelectAll", "SelectExactlyOne", "SelectAtMostOne", "SelectAtLeastOne"]);
var fileOrder = 0;
function parseOrder(value) {
  const order = String(value || "Explicit");
  return order === "Ascending" || order === "Descending" ? order : "Explicit";
}
function ordered(items, order) {
  if (order === "Explicit") return items;
  const direction = order === "Ascending" ? 1 : -1;
  return [...items].sort((a, b) => direction * a.name.localeCompare(b.name, void 0, { sensitivity: "base" }));
}
function parseDependency(node, allowExtendedDependencies) {
  if (!node) return { kind: "all", children: [] };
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
  for (const item of list(node.dependencies)) children.push(parseDependency(item, allowExtendedDependencies));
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
  if (direct) return { defaultType: optionType(attr(direct, "name")), patterns: [] };
  const dependencyType = first(node?.dependencyType);
  if (!dependencyType) return { defaultType: "Optional", patterns: [] };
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
  for (const flag of list(first(node.conditionFlags)?.flag)) flags[attr(flag, "name")] = text(flag);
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
  if (!dependency) return;
  if (dependency.kind === "file" && dependency.path) output.add(dependency.path);
  for (const child of dependency.children || []) collectDependencyPaths(child, output);
}
function parseModuleConfig(parsed, options = {}) {
  fileOrder = 0;
  const allowExtendedDependencies = options.allowExtendedDependencies === true;
  const config = first(parsed.config);
  if (!config) throw new Error("FOMOD ModuleConfig.xml does not contain a config root");
  const stepsRoot = first(config.installSteps);
  const steps = list(stepsRoot?.installStep).map((step, index) => parseStep(step, index, allowExtendedDependencies));
  const optionCount = steps.reduce((sum, step) => sum + step.groups.reduce((n, group) => n + group.options.length, 0), 0);
  if (optionCount > MAX_OPTIONS) throw new Error(`FOMOD contains too many options: ${optionCount}`);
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
        for (const pattern of option.type.patterns) collectDependencyPaths(pattern.dependency, paths);
      }
    }
  }
  for (const pattern of model.conditionalFiles) collectDependencyPaths(pattern.dependency, paths);
  model.allFileDependencyPaths = [...paths];
  return model;
}

// utils/fomod-utils/src/parser/info.ts
function parseInfoXml(parsed) {
  const root = first(parsed.fomod || parsed.Fomod || parsed.fomodInfo || Object.values(parsed)[0]);
  if (!root || typeof root !== "object") return {};
  return {
    name: text(first(root.Name || root.name)) || void 0,
    author: text(first(root.Author || root.author)) || void 0,
    version: text(first(root.Version || root.version)) || void 0,
    website: text(first(root.Website || root.website)) || void 0
  };
}

// utils/fomod-utils/src/installer/errors.ts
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
  if (error instanceof FomodError) return error;
  const value = error;
  return new FomodError(String(value?.code || fallbackCode), String(value?.message || value || "FOMOD installation failed"), value?.details);
}

// utils/fomod-utils/src/evaluator/dependencies.ts
function compareVersionAtLeast(actual, required) {
  const req = String(required || "").trim();
  if (!req) return true;
  const cur = String(actual || "").trim();
  if (!cur) return true;
  const parse = (value) => value.split(/[^0-9]+/).filter(Boolean).map(Number);
  const left = parse(cur);
  const right = parse(req);
  if (right.length === 0) return true;
  if (left.length === 0) return true;
  const len = Math.max(left.length, right.length);
  for (let i = 0; i < len; i += 1) {
    const a = left[i] ?? 0;
    const b = right[i] ?? 0;
    if (a !== b) return a > b;
  }
  return true;
}
function lookupFileState(files, targetPath) {
  if (Object.prototype.hasOwnProperty.call(files, targetPath)) return files[targetPath];
  const lowered = targetPath.toLowerCase();
  for (const [key, value] of Object.entries(files)) {
    if (key.toLowerCase() === lowered) return value;
  }
  return "Missing";
}
function evaluateDependency(dependency, state) {
  if (!dependency) return true;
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
      if (state.extenderVersions === void 0) return true;
      const kind = String(dependency.extender || "").toLowerCase();
      const actual = state.extenderVersions[kind];
      if (!actual) return false;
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
    if (evaluateDependency(pattern.dependency, state)) return pattern.type;
  }
  return descriptor.defaultType;
}

// utils/fomod-utils/src/evaluator/selection.ts
function defaultSelections(group, optionTypes2) {
  const usable = group.options.filter((option) => optionTypes2[option.id] !== "NotUsable");
  const required = usable.filter((option) => optionTypes2[option.id] === "Required").map((option) => option.id);
  if (group.type === "SelectAll") return usable.map((option) => option.id);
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
      if (optionTypes2[option.id] === "Required" && !valid.includes(option.id)) valid.push(option.id);
    }
    const usableCount = group.options.filter((option) => optionTypes2[option.id] !== "NotUsable").length;
    if (group.type === "SelectExactlyOne" && valid.length !== 1) throw new Error(`${group.name}: select exactly one option`);
    if (group.type === "SelectAtMostOne" && valid.length > 1) throw new Error(`${group.name}: select at most one option`);
    if (group.type === "SelectAtLeastOne" && valid.length < 1 && usableCount > 0) throw new Error(`${group.name}: select at least one option`);
    if (group.type === "SelectAll" && valid.length !== usableCount) throw new Error(`${group.name}: all usable options are required`);
    result[group.id] = valid;
  }
  return result;
}

// utils/fomod-utils/src/installer/files.ts
function expandFileItems(items, archiveFiles, packageRoot) {
  const byLower = new Map(archiveFiles.map((source) => [source.replace(/\\/g, "/").toLowerCase(), source]));
  const mappings = [];
  for (const item of items) {
    const sourceBase = joinArchivePath(packageRoot, item.source);
    if (item.kind === "file") {
      const actual = byLower.get(sourceBase.toLowerCase());
      if (!actual) throw new Error(`FOMOD source file does not exist: ${item.source}`);
      const destination = item.destination || item.source.split("/").pop() || "";
      mappings.push({ source: actual, destination: normalizeArchivePath(destination), priority: item.priority, order: item.order });
      continue;
    }
    const prefix = sourceBase ? `${sourceBase.toLowerCase().replace(/\/$/, "")}/` : "";
    const folderFiles = archiveFiles.filter((source) => {
      const normalized = source.replace(/\\/g, "/");
      if (normalized.endsWith("/")) return false;
      const lower = normalized.toLowerCase();
      if (!prefix) {
        return lower !== "fomod" && !lower.startsWith("fomod/");
      }
      return lower.startsWith(prefix);
    });
    for (const actual of folderFiles) {
      const normalizedActual = actual.replace(/\\/g, "/");
      const suffix = prefix ? normalizedActual.slice(sourceBase.length).replace(/^\//, "") : normalizedActual;
      if (!suffix) continue;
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
  for (const mapping of mappings) finalByDestination.set(mapping.destination.toLowerCase(), mapping);
  return [...finalByDestination.values()].sort((a, b) => a.priority - b.priority || a.order - b.order).map((mapping) => ({
    type: "copy",
    source: mapping.source,
    destination: mapping.destination,
    verification: "exists",
    conflictPolicy: "overwrite"
  }));
}

// utils/fomod-utils/src/installer/images.ts
var MAX_IMAGE_BYTES = 5 * 1024 * 1024;
var MIME_BY_EXT = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif"
};
async function loadImageDataUrl(imagePath, packageRoot, stagingPath, pathApi, fsApi) {
  if (!imagePath) return void 0;
  try {
    const relative = joinArchivePath(packageRoot, normalizeArchivePath(imagePath));
    const ext = relative.split(".").pop()?.toLowerCase() || "";
    const mime = MIME_BY_EXT[ext];
    if (!mime) return void 0;
    const content = await fsApi.readFileAsync(pathApi.join(stagingPath, relative));
    const buffer = Buffer.isBuffer(content) ? content : Buffer.from(content);
    if (buffer.length > MAX_IMAGE_BYTES) return void 0;
    return `data:${mime};base64,${buffer.toString("base64")}`;
  } catch {
    return void 0;
  }
}

// utils/fomod-utils/src/installer/run.ts
function flattenSelections(selections) {
  return new Set(Object.values(selections).flat());
}
function replayState(model, selections, depContext, throughStepIndex = model.steps.length - 1) {
  const state = { flags: {}, ...depContext };
  const selected = flattenSelections(selections);
  for (const step of model.steps.slice(0, throughStepIndex + 1)) {
    for (const group of step.groups) {
      for (const option of group.options) {
        if (selected.has(option.id)) Object.assign(state.flags, option.flags);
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
    if (!evaluateDependency(model.moduleDependencies, state)) return false;
    for (const step of model.steps) {
      if (!evaluateDependency(step.visible, state)) {
        if ((stored.selections[step.id] || []).length > 0) return false;
        continue;
      }
      const knownIds = new Set(step.groups.flatMap((group) => group.options.map((option) => option.id)));
      if ((stored.selections[step.id] || []).some((id) => !knownIds.has(id))) return false;
      validateStepSelections(step, stored.selections[step.id] || [], optionTypes(step, state));
      const selected = new Set(stored.selections[step.id] || []);
      for (const group of step.groups) {
        for (const option of group.options) {
          if (selected.has(option.id)) Object.assign(state.flags, option.flags);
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
          if (includeOption || file.alwaysInstall || file.installIfUsable && type !== "NotUsable") output.push(file);
        }
      }
    }
  }
  for (const conditional of model.conditionalFiles) {
    if (evaluateDependency(conditional.dependency, state)) output.push(...conditional.files);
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
  if (canReuse) selections = Object.fromEntries(Object.entries(stored.selections).map(([key, value]) => [key, [...value]]));
  let sessionId;
  if (!canReuse || options.forceInteractive) {
    sessionId = `fomod:${Date.now()}:${Math.random().toString(36).slice(2)}`;
    const moduleImageDataUrl = await loadImageDataUrl(options.model.moduleImage, options.packageRoot, options.stagingPath, options.pathApi, options.fsApi);
    let cursor = 0;
    try {
      while (cursor < options.model.steps.length) {
        const state2 = replayState(options.model, selections, depContext, cursor - 1);
        if (!evaluateDependency(options.model.moduleDependencies, state2)) throw new FomodError("FOMOD_INVALID_CONFIG", "FOMOD module dependencies are not satisfied");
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
          canGoBack: options.model.steps.slice(0, cursor).some(
            (candidate, index) => evaluateDependency(candidate.visible, replayState(options.model, selections, depContext, index - 1))
          ),
          isLastStep: options.model.steps.slice(cursor + 1).every((candidate) => !evaluateDependency(candidate.visible, projectedState)),
          groups: await buildUiGroups(step, new Set(existing), types, options)
        });
        if (response.action === "cancel") throw new FomodError("FOMOD_INSTALL_CANCELLED", "FOMOD installation was cancelled");
        if (response.action === "back") {
          delete selections[step.id];
          let previous = cursor - 1;
          while (previous > 0) {
            const candidate = options.model.steps[previous];
            const candidateState = replayState(options.model, selections, depContext, previous - 1);
            if (evaluateDependency(candidate.visible, candidateState)) break;
            delete selections[candidate.id];
            previous -= 1;
          }
          cursor = Math.max(0, previous);
          continue;
        }
        const validated = validateStepSelections(step, response.selectedOptionIds || [], types);
        selections[step.id] = Object.values(validated).flat();
        for (const later of options.model.steps.slice(cursor + 1)) delete selections[later.id];
        cursor += 1;
      }
    } catch (error) {
      await options.api.closeSession({ sessionId, status: error?.code === "FOMOD_INSTALL_CANCELLED" ? "cancelled" : "failed", message: String(error?.message || error) });
      throw error;
    }
  }
  const finalState = replayState(options.model, selections, depContext);
  for (const option of selectedOptions(options.model, selections)) Object.assign(finalState.flags, option.flags);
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
  if (sessionId) await options.api.closeSession({ sessionId, status: "completed" });
  return { instructions, state };
}

// utils/fomod-utils/src/installer/register.ts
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
  const isTargetGame3 = (gameId) => String(gameId) === String(options.gameId);
  const targetPathOption = options.targetPath;
  const getTargetPath = typeof targetPathOption === "function" ? targetPathOption : () => targetPathOption || "{gamePath}";
  context.registerModType(options.typeId, options.modTypePriority ?? 1e3, isTargetGame3, getTargetPath, () => false, {
    name: options.name || "FOMOD Installer"
  });
  context.registerInstaller(options.typeId, options.priority ?? 100, (files, gameId) => ({
    supported: isTargetGame3(gameId) && isFomodPackage(files)
  }), async (files, stagingPath = "", deploymentOptions = {}) => {
    const located = findFomodRoot(files);
    if (!located) throw new FomodError("FOMOD_INVALID_CONFIG", "FOMOD ModuleConfig.xml was not found");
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

// extensions/DrunkenGoddessReflux/src/paths.ts
function normalizeArchivePath2(filePath) {
  return String(filePath || "").replace(/\\/g, "/").replace(/^\/+/, "");
}
function splitArchivePath(filePath) {
  return normalizeArchivePath2(filePath).split("/").filter(Boolean);
}
function archiveBaseName(filePath) {
  const parts = splitArchivePath(filePath);
  return parts[parts.length - 1] || "";
}
function archiveExtName(filePath) {
  const base = archiveBaseName(filePath);
  const idx = base.lastIndexOf(".");
  return idx >= 0 ? base.slice(idx).toLowerCase() : "";
}
function archiveJoin(...parts) {
  return parts.flatMap((part) => splitArchivePath(part)).join("/");
}
function findSegment(filePath, name) {
  const lower = name.toLowerCase();
  return splitArchivePath(filePath).findIndex((segment) => segment.toLowerCase() === lower);
}
function removeLeadingSegments(filePath, count) {
  return splitArchivePath(filePath).slice(count).join("/");
}
function isDirectoryEntry(file, files) {
  const raw = String(file || "");
  if (/[\\/]$/.test(raw)) return true;
  const normalized = normalizeArchivePath2(raw).replace(/\/+$/, "");
  if (!normalized) return true;
  const prefix = `${normalized.toLowerCase()}/`;
  return files.some((candidate) => normalizeArchivePath2(candidate).toLowerCase().startsWith(prefix));
}
function isArchiveFile(file, files) {
  return Boolean(archiveBaseName(file)) && !isDirectoryEntry(file, files);
}
function safeArchivePath(source) {
  const file = String(source ?? "").replace(/\\/g, "/").replace(/^(\.\/)+/, "");
  if (!file || file.endsWith("/")) return void 0;
  if (file.startsWith("/") || /^[a-z]:/i.test(file) || file.includes("://") || file.includes("\0")) return void 0;
  const parts = file.split("/");
  if (parts.some((part) => !part || part === "." || part === ".." || /[. ]$/.test(part))) return void 0;
  return file;
}
function fallbackFolderId(stagingPath, fallback = "DrunkenGoddessRefluxMod") {
  const clean = String(stagingPath || "").replace(/[\\/]+$/, "");
  const leaf = clean.split(/[\\/]/).pop() || fallback;
  return leaf.replace(/\.installing$/i, "").replace(/\.(zip|rar|7z)$/i, "") || fallback;
}

// extensions/DrunkenGoddessReflux/src/installers.ts
var FOMOD_CONFIG = /(^|\/)fomod\/moduleconfig\.xml$/i;
var CONTENT_MARKERS = new Set(CONTENT_ROOT_DIRECTORIES.map((dir) => dir.toLowerCase()));
var ROOT_MARKERS = new Set(ROOT_DIRECTORIES.map((dir) => dir.toLowerCase()));
var UE4SS_DATA_FOLDERS = /* @__PURE__ */ new Set([
  "content",
  "data",
  "config",
  "configs",
  "binaries",
  "plugins",
  "paks",
  "icons",
  "menu",
  "assets"
]);
var SCRIPT_MARKER = { segment: "scripts", extensions: LUA_EXTENSIONS };
var DLL_MARKER = { segment: "dlls", extensions: DLL_EXTENSIONS };
function isTargetGame(gameId) {
  return Number(gameId) === GAME_ID;
}
function testResult(supported) {
  return { supported, requiredFiles: [] };
}
function collectEntries(files) {
  return files.flatMap((source) => {
    const file = safeArchivePath(source);
    return file && isArchiveFile(file, files) ? [{ source, file }] : [];
  });
}
function hasBaseName(files, name) {
  const lower = name.toLowerCase();
  return collectEntries(files).some(({ file }) => archiveBaseName(file).toLowerCase() === lower);
}
function isFomodPackage2(files) {
  return collectEntries(files).some(({ file }) => FOMOD_CONFIG.test(file));
}
function isPakLike(file) {
  return PAK_EXTENSIONS.includes(archiveExtName(file));
}
function isProxyDll(filePath) {
  const base = archiveBaseName(filePath).toLowerCase();
  return UE4SS_PROXY_DLLS.some((proxy) => proxy.toLowerCase() === base);
}
function isSettingsFile(filePath) {
  return archiveBaseName(filePath).toLowerCase() === UE4SS_SETTINGS.toLowerCase();
}
function isVersionProxyDll(filePath) {
  return archiveBaseName(filePath).toLowerCase() === VERSION_PROXY_DLL.toLowerCase();
}
function isReShadeIni(filePath) {
  return archiveBaseName(filePath).toLowerCase() === "reshade.ini";
}
function isUeConfigIni(filePath) {
  return UE_CONFIG_INI_NAMES.includes(archiveBaseName(filePath).toLowerCase());
}
function isLoosePresetIni(filePath) {
  return archiveExtName(filePath) === ".ini" && !isReShadeIni(filePath) && !isUeConfigIni(filePath);
}
function isSaveFile(filePath) {
  return archiveExtName(filePath) === ".sav";
}
function pushUnique(instructions, instruction) {
  const destination = String(instruction.destination).toLowerCase();
  const previous = instructions.find((item) => String(item.destination).toLowerCase() === destination);
  if (!previous) {
    instructions.push(instruction);
    return;
  }
  if (previous.type === instruction.type && previous.source === instruction.source) return;
  throw new Error(`Drunken Goddess Reflux: multiple archive files target ${instruction.destination}`);
}
function matchesPrefix(segments, prefix) {
  return prefix.every((segment, index) => segments[index]?.toLowerCase() === segment.toLowerCase());
}
function filesUnderRoot(files, rootSegments) {
  const result = [];
  for (const { source, file } of collectEntries(files)) {
    const segments = splitArchivePath(file);
    if (!matchesPrefix(segments, rootSegments)) continue;
    const relative = segments.slice(rootSegments.length).join("/");
    if (!relative) continue;
    result.push({ source, relative });
  }
  return result;
}
function deploySubtree(files, rootSegments, placeAt) {
  return filesUnderRoot(files, rootSegments).map(({ source, relative }) => ({
    type: "copy",
    source,
    destination: archiveJoin(placeAt, relative)
  }));
}
function findLoaderAnchors(files) {
  const entries = collectEntries(files);
  const anchors = [];
  const seenRoots = /* @__PURE__ */ new Set();
  for (const { file } of entries) {
    if (!isProxyDll(file) && !isSettingsFile(file)) continue;
    const rootSegments = splitArchivePath(file).slice(0, -1);
    const rootKey = rootSegments.map((segment) => segment.toLowerCase()).join("/");
    if (seenRoots.has(rootKey)) continue;
    const proxies = [];
    let hasRuntime = false;
    for (const candidate of entries) {
      const segments = splitArchivePath(candidate.file);
      if (!matchesPrefix(segments, rootSegments)) continue;
      const relative = segments.slice(rootSegments.length);
      if (isProxyDll(candidate.file) && relative.length === 1) proxies.push(candidate.source);
      if (relative.length === 1 && archiveBaseName(candidate.file).toLowerCase() === UE4SS_DLL.toLowerCase()) {
        hasRuntime = true;
      }
      if (relative.length === 2 && relative[0].toLowerCase() === "ue4ss" && archiveBaseName(candidate.file).toLowerCase() === UE4SS_DLL.toLowerCase()) {
        hasRuntime = true;
      }
    }
    if (hasRuntime) {
      seenRoots.add(rootKey);
      anchors.push({ rootSegments, proxyFiles: proxies });
    }
  }
  return anchors.filter((candidate) => !anchors.some((other) => other !== candidate && other.rootSegments.length < candidate.rootSegments.length && matchesPrefix(candidate.rootSegments, other.rootSegments)));
}
function findLoaderAnchor(files) {
  const anchors = findLoaderAnchors(files);
  if (anchors.length === 0) return null;
  if (anchors.length > 1) {
    throw new Error("Ambiguous package: multiple UE4SS runtime roots found in archive");
  }
  return anchors[0];
}
function isPureLoaderPackage(files) {
  let anchor;
  try {
    anchor = findLoaderAnchor(files);
  } catch {
    return true;
  }
  if (!anchor) return false;
  if (!isGameRelativeLayout(files)) return true;
  return collectEntries(files).every(({ file }) => matchesPrefix(splitArchivePath(file), anchor.rootSegments));
}
function hasLoaderLayout(files) {
  return findLoaderAnchors(files).length > 0;
}
function findRootAnchor(file) {
  const segments = splitArchivePath(file);
  for (let index = 0; index < segments.length; index += 1) {
    if (ROOT_MARKERS.has(segments[index].toLowerCase()) && segments.length > index + 1) {
      return { anchorIndex: index };
    }
  }
  return null;
}
function isGameRelativeLayout(files) {
  return collectEntries(files).some(({ file }) => findRootAnchor(file) !== null);
}
function findContentAnchor(filePaths) {
  const parsed = filePaths.map(splitArchivePath).filter((segments) => segments.length > 0);
  if (parsed.length === 0) return null;
  const at = (segments, index) => segments.length > index + 1 && CONTENT_MARKERS.has(segments[index].toLowerCase());
  if (parsed.some((segments) => at(segments, 0)) && parsed.every((segments) => segments.length === 1 || CONTENT_MARKERS.has(segments[0].toLowerCase()))) {
    return 0;
  }
  const top = parsed[0][0].toLowerCase();
  if (parsed.every((segments) => segments[0].toLowerCase() === top) && parsed.every((segments) => segments.length >= 2) && parsed.some((segments) => at(segments, 1))) {
    return 1;
  }
  return null;
}
function hasInstallablePak(files) {
  const byStem = /* @__PURE__ */ new Map();
  for (const entry of collectEntries(files)) {
    const ext = archiveExtName(entry.file);
    if (!PAK_EXTENSIONS.includes(ext)) continue;
    const stem = entry.file.slice(0, -ext.length).toLowerCase();
    const extensions = byStem.get(stem) || /* @__PURE__ */ new Set();
    extensions.add(ext);
    byStem.set(stem, extensions);
  }
  for (const extensions of byStem.values()) {
    if (extensions.has(".pak") || extensions.has(".utoc") && extensions.has(".ucas")) return true;
  }
  return false;
}
function groupPaks(files) {
  const entries = collectEntries(files);
  const byStem = /* @__PURE__ */ new Map();
  for (const entry of entries) {
    const ext = archiveExtName(entry.file);
    if (!PAK_EXTENSIONS.includes(ext)) continue;
    const stem = entry.file.slice(0, -ext.length).toLowerCase();
    const list2 = byStem.get(stem) || [];
    list2.push({ ...entry, extension: ext });
    byStem.set(stem, list2);
  }
  const groups = [];
  for (const items of byStem.values()) {
    const pak = items.find((item) => item.extension === ".pak");
    const utoc = items.find((item) => item.extension === ".utoc");
    const ucas = items.find((item) => item.extension === ".ucas");
    const primary = pak ?? utoc ?? ucas;
    if (!primary) {
      throw new Error(
        `Drunken Goddess Reflux: ${normalizeArchivePath2(items[0].file)} is a signature file without a .pak or IO Store chunk`
      );
    }
    if (Boolean(utoc) !== Boolean(ucas)) {
      throw new Error(
        `Drunken Goddess Reflux: incomplete IO Store pair for ${normalizeArchivePath2(primary.file)}`
      );
    }
    const companions = items.filter((item) => item !== primary);
    const baseName = archiveBaseName(primary.file);
    const logicIndex = findSegment(primary.file, "LogicMods");
    groups.push({
      primary: primary.source,
      baseName,
      stem: baseName.slice(0, -primary.extension.length),
      logicRoot: logicIndex >= 0 ? splitArchivePath(primary.file).slice(0, logicIndex) : void 0,
      companions: companions.map((item) => ({ source: item.source, extension: item.extension }))
    });
  }
  return groups;
}
function pakInstructions(group) {
  const instructions = [];
  if (group.logicRoot) {
    const relative = removeLeadingSegments(group.primary, group.logicRoot.length + 1);
    instructions.push({
      type: "copy",
      source: group.primary,
      destination: archiveJoin(LOGIC_MODS_PATH, relative)
    });
    for (const companion of group.companions) {
      const companionFile = safeArchivePath(companion.source) || "";
      const relativeCompanion = removeLeadingSegments(companionFile, group.logicRoot.length + 1);
      instructions.push({
        type: "copy",
        source: companion.source,
        destination: archiveJoin(LOGIC_MODS_PATH, relativeCompanion)
      });
    }
    return instructions;
  }
  instructions.push({
    type: "copy",
    source: group.primary,
    destination: archiveJoin(PAK_MODS_PATH, group.baseName)
  });
  for (const companion of group.companions) {
    instructions.push({
      type: "copy",
      source: companion.source,
      destination: archiveJoin(PAK_MODS_PATH, `${group.stem}${companion.extension}`)
    });
  }
  return instructions;
}
function findLogicAnchor(files) {
  for (const { file } of collectEntries(files)) {
    if (!isPakLike(file)) continue;
    const idx = findSegment(file, "LogicMods");
    if (idx >= 0) return splitArchivePath(file).slice(0, idx);
  }
  return null;
}
function findPaksAnchor(files) {
  for (const { file } of collectEntries(files)) {
    if (!isPakLike(file)) continue;
    const idx = findSegment(file, "Paks");
    if (idx < 0) continue;
    const segments = splitArchivePath(file);
    if (segments.some((segment) => segment.toLowerCase() === "~mods")) continue;
    if (segments.some((segment) => segment.toLowerCase() === "logicmods")) continue;
    return idx;
  }
  return null;
}
function isDataFolder(segment) {
  return UE4SS_DATA_FOLDERS.has(segment.toLowerCase());
}
function splitModRoot(root) {
  for (let index = root.length - 1; index >= 0; index -= 1) {
    if (isDataFolder(root[index])) continue;
    return { prefixLength: index + 1, folderId: root[index] };
  }
  return { prefixLength: root.length, folderId: "" };
}
function findUe4ssModRoot(files, marker) {
  const markers = marker ? [marker] : [SCRIPT_MARKER, DLL_MARKER];
  for (const { segment, extensions } of markers) {
    for (const { file } of collectEntries(files)) {
      if (!extensions.includes(archiveExtName(file))) continue;
      const segments = splitArchivePath(file);
      const markerIndex = segments.findIndex((part) => part.toLowerCase() === segment);
      if (markerIndex < 0) continue;
      return segments.slice(0, markerIndex);
    }
  }
  return null;
}
function collectUe4ssModRoots(files) {
  const found = [];
  const seen = /* @__PURE__ */ new Set();
  const entries = collectEntries(files);
  const pushPrefix = (prefix, folderId) => {
    const key = prefix.map((part) => part.toLowerCase()).join("/");
    if (seen.has(key)) return;
    seen.add(key);
    found.push({ prefix, folderId });
  };
  const pushMarker = (markerIndex, segments) => {
    const root = segments.slice(0, markerIndex);
    const { prefixLength, folderId } = splitModRoot(root);
    pushPrefix(root.slice(0, prefixLength), folderId);
  };
  for (const { file } of entries) {
    if (isPakLike(file)) continue;
    const segments = splitArchivePath(file);
    const lower = segments.map((segment) => segment.toLowerCase());
    const ue4ssIndex = lower.lastIndexOf("ue4ss");
    const modsIndex = lower.lastIndexOf("mods");
    if (modsIndex >= 0 && (ue4ssIndex === -1 || modsIndex > ue4ssIndex)) {
      if (segments.length > modsIndex + 2) {
        const modName = segments[modsIndex + 1];
        if (modName && !isDataFolder(modName)) {
          pushPrefix(segments.slice(0, modsIndex + 2), modName);
        }
      }
      continue;
    }
    if (ue4ssIndex >= 0 && segments.length > ue4ssIndex + 2) {
      const child = segments[ue4ssIndex + 1];
      if (child.toLowerCase() !== "mods" && !isDataFolder(child)) {
        pushPrefix(segments.slice(0, ue4ssIndex + 2), child);
      }
    }
  }
  for (const { segment, extensions } of [SCRIPT_MARKER, DLL_MARKER]) {
    for (const { file } of entries) {
      if (!extensions.includes(archiveExtName(file))) continue;
      const segments = splitArchivePath(file);
      const markerIndex = segments.findIndex((part) => part.toLowerCase() === segment);
      if (markerIndex < 0) continue;
      pushMarker(markerIndex, segments);
    }
  }
  for (const { file } of entries) {
    if (archiveBaseName(file).toLowerCase() !== ENABLED_FILE.toLowerCase()) continue;
    const segments = splitArchivePath(file);
    if (segments.length < 2) continue;
    pushMarker(segments.length - 1, segments);
  }
  return found.filter((candidate) => !found.some((other) => other !== candidate && other.prefix.length < candidate.prefix.length && matchesPrefix(candidate.prefix, other.prefix)));
}
function findMarkerDir(files, predicate) {
  for (const { file } of collectEntries(files)) {
    if (predicate(file)) return splitArchivePath(file).slice(0, -1);
  }
  return null;
}
function findVersionProxyDirs(files) {
  const dirs = [];
  const seen = /* @__PURE__ */ new Set();
  for (const { file } of collectEntries(files)) {
    if (!isVersionProxyDll(file)) continue;
    const dir = splitArchivePath(file).slice(0, -1);
    const key = dir.map((part) => part.toLowerCase()).join("/");
    if (seen.has(key)) continue;
    seen.add(key);
    dirs.push(dir);
  }
  return dirs;
}
function hasVersionProxy(files) {
  return findVersionProxyDirs(files).length > 0;
}
function findWin64Dir(files) {
  for (const { file } of collectEntries(files)) {
    if (isPakLike(file) || isUeConfigIni(file) || isSaveFile(file)) continue;
    const idx = findSegment(file, "Win64");
    if (idx >= 0) {
      const segments = splitArchivePath(file);
      if (segments.length > idx + 1) return segments.slice(0, idx + 1);
    }
  }
  return null;
}
function testUe4ss(files, gameId) {
  return testResult(
    isTargetGame(gameId) && !isFomodPackage2(files) && hasLoaderLayout(files) && isPureLoaderPackage(files)
  );
}
function testCombo(files, gameId) {
  if (!isTargetGame(gameId) || isFomodPackage2(files) || hasLoaderLayout(files) || isGameRelativeLayout(files)) {
    return testResult(false);
  }
  const hasPak = hasInstallablePak(files);
  const hasUe4ss = collectUe4ssModRoots(files).length > 0;
  const hasProxy = hasVersionProxy(files);
  const kinds = Number(hasPak) + Number(hasUe4ss) + Number(hasProxy);
  if (kinds < 2) return testResult(false);
  if (!hasPak && hasProxy && hasUe4ss) {
    const proxyDirs = findVersionProxyDirs(files);
    const ue4ssRoots = collectUe4ssModRoots(files);
    const allInsideProxyUe4ss = ue4ssRoots.every((root) => proxyDirs.some((proxyDir) => matchesPrefix(root.prefix, [...proxyDir, "ue4ss"])));
    if (allInsideProxyUe4ss) return testResult(false);
  }
  return testResult(true);
}
function testLogic(files, gameId) {
  return testResult(
    isTargetGame(gameId) && !isFomodPackage2(files) && !hasLoaderLayout(files) && !isGameRelativeLayout(files) && !testCombo(files, gameId).supported && findLogicAnchor(files) !== null
  );
}
function testScript(files, gameId) {
  return testResult(
    isTargetGame(gameId) && !isFomodPackage2(files) && !hasLoaderLayout(files) && !isGameRelativeLayout(files) && !testCombo(files, gameId).supported && !hasVersionProxy(files) && findUe4ssModRoot(files, SCRIPT_MARKER) !== null
  );
}
function testDll(files, gameId) {
  return testResult(
    isTargetGame(gameId) && !isFomodPackage2(files) && !hasLoaderLayout(files) && !isGameRelativeLayout(files) && !testCombo(files, gameId).supported && !hasVersionProxy(files) && findUe4ssModRoot(files, DLL_MARKER) !== null
  );
}
function testUe4ssFolder(files, gameId) {
  if (!isTargetGame(gameId) || isFomodPackage2(files) || hasLoaderLayout(files) || isGameRelativeLayout(files)) {
    return testResult(false);
  }
  if (hasInstallablePak(files) || hasVersionProxy(files)) return testResult(false);
  if (findUe4ssModRoot(files) !== null) return testResult(false);
  const paths = collectEntries(files).map((entry) => entry.file);
  if (findContentAnchor(paths) !== null) return testResult(false);
  return testResult(collectUe4ssModRoots(files).length > 0);
}
function testLua(files, gameId) {
  if (!isTargetGame(gameId) || isFomodPackage2(files) || hasLoaderLayout(files) || isGameRelativeLayout(files)) {
    return testResult(false);
  }
  if (findUe4ssModRoot(files) !== null || hasInstallablePak(files) || hasVersionProxy(files)) return testResult(false);
  if (collectUe4ssModRoots(files).length > 0 || hasBaseName(files, ENABLED_FILE)) return testResult(false);
  const paths = collectEntries(files).map((entry) => entry.file);
  if (findContentAnchor(paths) !== null) return testResult(false);
  return testResult(findMarkerDir(files, (filePath) => archiveExtName(filePath) === ".lua") !== null);
}
function testUe4ssFolderOrLua(files, gameId) {
  const folder = testUe4ssFolder(files, gameId);
  return folder.supported ? folder : testLua(files, gameId);
}
function testContent(files, gameId) {
  if (!isTargetGame(gameId) || isFomodPackage2(files) || hasLoaderLayout(files) || isGameRelativeLayout(files)) {
    return testResult(false);
  }
  const paths = collectEntries(files).map((entry) => entry.file);
  return testResult(findContentAnchor(paths) !== null);
}
function testPakAlt(files, gameId) {
  if (!isTargetGame(gameId) || isFomodPackage2(files) || hasLoaderLayout(files) || isGameRelativeLayout(files)) {
    return testResult(false);
  }
  if (!hasInstallablePak(files) || findLogicAnchor(files) !== null) return testResult(false);
  if (testCombo(files, gameId).supported) return testResult(false);
  return testResult(findPaksAnchor(files) !== null);
}
function testPak(files, gameId) {
  if (!isTargetGame(gameId) || isFomodPackage2(files) || hasLoaderLayout(files) || isGameRelativeLayout(files)) {
    return testResult(false);
  }
  if (!hasInstallablePak(files) || findLogicAnchor(files) !== null || findPaksAnchor(files) !== null) {
    return testResult(false);
  }
  const paths = collectEntries(files).map((entry) => entry.file);
  if (findContentAnchor(paths) !== null) return testResult(false);
  if (collectUe4ssModRoots(files).length > 0 || hasBaseName(files, ENABLED_FILE)) return testResult(false);
  if (hasVersionProxy(files)) return testResult(false);
  return testResult(true);
}
function testProxy(files, gameId) {
  if (!isTargetGame(gameId) || isFomodPackage2(files) || hasLoaderLayout(files) || isGameRelativeLayout(files)) {
    return testResult(false);
  }
  if (hasInstallablePak(files)) return testResult(false);
  if (testCombo(files, gameId).supported) return testResult(false);
  const paths = collectEntries(files).map((entry) => entry.file);
  if (findContentAnchor(paths) !== null) return testResult(false);
  return testResult(hasVersionProxy(files));
}
function testReshade(files, gameId) {
  if (!isTargetGame(gameId) || isFomodPackage2(files) || hasLoaderLayout(files) || isGameRelativeLayout(files)) {
    return testResult(false);
  }
  if (hasInstallablePak(files)) return testResult(false);
  return testResult(hasBaseName(files, "ReShade.ini"));
}
function testPreset(files, gameId) {
  if (!isTargetGame(gameId) || isFomodPackage2(files) || hasLoaderLayout(files) || isGameRelativeLayout(files)) {
    return testResult(false);
  }
  if (hasInstallablePak(files) || hasBaseName(files, ENABLED_FILE) || hasBaseName(files, "ReShade.ini")) {
    return testResult(false);
  }
  if (collectUe4ssModRoots(files).length > 0) return testResult(false);
  return testResult(findMarkerDir(files, isLoosePresetIni) !== null);
}
function testBinaryDll(files, gameId) {
  if (!isTargetGame(gameId) || isFomodPackage2(files) || hasLoaderLayout(files) || isGameRelativeLayout(files)) {
    return testResult(false);
  }
  if (hasInstallablePak(files) || hasBaseName(files, ENABLED_FILE) || hasBaseName(files, "ReShade.ini")) {
    return testResult(false);
  }
  if (collectUe4ssModRoots(files).length > 0) return testResult(false);
  const paths = collectEntries(files).map((entry) => entry.file);
  if (findContentAnchor(paths) !== null) return testResult(false);
  return testResult(
    findMarkerDir(files, (filePath) => archiveExtName(filePath) === ".dll") !== null || findWin64Dir(files) !== null
  );
}
function testBinaries(files, gameId) {
  const proxy = testProxy(files, gameId);
  if (proxy.supported) return proxy;
  const reshade = testReshade(files, gameId);
  if (reshade.supported) return reshade;
  const preset = testPreset(files, gameId);
  if (preset.supported) return preset;
  return testBinaryDll(files, gameId);
}
function testRoot(files, gameId) {
  if (!isTargetGame(gameId) || isFomodPackage2(files)) return testResult(false);
  return testResult(isGameRelativeLayout(files));
}
function installUe4ss(files) {
  const anchor = findLoaderAnchor(files);
  if (!anchor) return { instructions: [], modType: MOD_TYPE_UE4SS };
  const instructions = [];
  for (const { source, relative } of filesUnderRoot(files, anchor.rootSegments)) {
    pushUnique(instructions, {
      type: "copy",
      source,
      destination: archiveJoin(BINARIES_PATH, relative)
    });
  }
  return { instructions, modType: MOD_TYPE_UE4SS };
}
function installLogic(files) {
  const instructions = [];
  for (const { source, file } of collectEntries(files)) {
    const idx = findSegment(file, "LogicMods");
    if (idx < 0) continue;
    const relative = splitArchivePath(file).slice(idx + 1).join("/");
    if (!relative) continue;
    pushUnique(instructions, {
      type: "copy",
      source,
      destination: archiveJoin(LOGIC_MODS_PATH, relative)
    });
  }
  return { instructions, modType: MOD_TYPE_LOGIC };
}
function installUe4ssMod(files, stagingPath, modType) {
  const roots = collectUe4ssModRoots(files);
  if (roots.length === 0) return { instructions: [], modType };
  const fallbackId = fallbackFolderId(stagingPath);
  const resolved = roots.map((root) => ({
    prefix: root.prefix,
    folderId: root.folderId || fallbackId
  }));
  const claimed = /* @__PURE__ */ new Map();
  for (const root of resolved) {
    const key = root.folderId.toLowerCase();
    const prefixKey = root.prefix.join("/").toLowerCase();
    const previous = claimed.get(key);
    if (previous !== void 0 && previous !== prefixKey) {
      throw new Error(
        `Drunken Goddess Reflux: two UE4SS mods in this archive are named "${root.folderId}" (${previous || "<archive root>"} and ${prefixKey || "<archive root>"}); rename one so the folders stay separate`
      );
    }
    claimed.set(key, prefixKey);
  }
  const ordered2 = [...resolved].sort((a, b) => b.prefix.length - a.prefix.length);
  const instructions = [
    { type: "attribute", key: "drunkenGoddessRefluxUe4ssFolderId", value: resolved[0].folderId }
  ];
  if (resolved.length > 1) {
    instructions.push({
      type: "attribute",
      key: "drunkenGoddessRefluxUe4ssFolderIds",
      value: resolved.map((root) => root.folderId)
    });
  }
  const enabledFolders = /* @__PURE__ */ new Set();
  for (const { source, file } of collectEntries(files)) {
    if (isPakLike(file)) continue;
    const segments = splitArchivePath(file);
    const owner = ordered2.find((root) => matchesPrefix(segments, root.prefix));
    if (!owner) continue;
    let destination = null;
    const ue4ssModsIndex = segments.findIndex((segment, index) => segment.toLowerCase() === "ue4ss" && segments[index + 1]?.toLowerCase() === "mods");
    if (ue4ssModsIndex >= 0 && segments.length > ue4ssModsIndex + 2) {
      const relativePath = segments.slice(ue4ssModsIndex + 2).join("/");
      if (relativePath) destination = archiveJoin(UE4SS_MODS_PATH, relativePath);
    }
    if (!destination) {
      const relativePath = segments.slice(owner.prefix.length).join("/");
      if (!relativePath) continue;
      destination = archiveJoin(UE4SS_MODS_PATH, owner.folderId, relativePath);
    }
    if (archiveBaseName(file).toLowerCase() === ENABLED_FILE.toLowerCase()) {
      enabledFolders.add(destination.split("/").slice(0, -1).join("/").toLowerCase());
    }
    pushUnique(instructions, { type: "copy", source, destination });
  }
  for (const root of resolved) {
    const folderPath = archiveJoin(UE4SS_MODS_PATH, root.folderId);
    const deployed = instructions.some((instruction) => instruction.type === "copy" && String(instruction.destination).toLowerCase().startsWith(`${folderPath.toLowerCase()}/`));
    if (!deployed || enabledFolders.has(folderPath.toLowerCase())) continue;
    instructions.push({
      type: "generatefile",
      data: "",
      destination: archiveJoin(folderPath, ENABLED_FILE)
    });
  }
  return { instructions, modType };
}
function installScript(files, stagingPath) {
  return installUe4ssMod(files, stagingPath, MOD_TYPE_SCRIPT);
}
function installDll(files, stagingPath) {
  return installUe4ssMod(files, stagingPath, MOD_TYPE_DLL);
}
function installUe4ssFolder(files, stagingPath) {
  return installUe4ssMod(files, stagingPath, MOD_TYPE_UE4SS_FOLDER);
}
function installLua(files, stagingPath) {
  const anchor = findMarkerDir(files, (filePath) => archiveExtName(filePath) === ".lua");
  if (!anchor) return { instructions: [], modType: MOD_TYPE_UE4SS_FOLDER };
  const folderId = anchor.length > 0 ? anchor[anchor.length - 1] : fallbackFolderId(stagingPath);
  const rootSegments = anchor.length > 0 ? anchor : [];
  const instructions = [
    { type: "attribute", key: "drunkenGoddessRefluxUe4ssFolderId", value: folderId },
    ...deploySubtree(files, rootSegments, archiveJoin(UE4SS_MODS_PATH, folderId)),
    {
      type: "generatefile",
      data: "",
      destination: archiveJoin(UE4SS_MODS_PATH, folderId, ENABLED_FILE)
    }
  ];
  return { instructions, modType: MOD_TYPE_UE4SS_FOLDER };
}
function installUe4ssFolderOrLua(files, stagingPath) {
  return testUe4ssFolder(files, GAME_ID).supported ? installUe4ssFolder(files, stagingPath) : installLua(files, stagingPath);
}
function installContent(files) {
  const paths = collectEntries(files).map((entry) => entry.file);
  const anchor = findContentAnchor(paths);
  if (anchor === null) return { instructions: [], modType: MOD_TYPE_CONTENT };
  const instructions = [];
  for (const { source, file } of collectEntries(files)) {
    const segments = splitArchivePath(file);
    const relativePath = segments.slice(anchor).join("/");
    if (!relativePath) continue;
    pushUnique(instructions, {
      type: "copy",
      source,
      destination: archiveJoin(GAME_FOLDER, relativePath)
    });
  }
  return { instructions, modType: MOD_TYPE_CONTENT };
}
function installPakAlt(files) {
  const anchor = findPaksAnchor(files);
  if (anchor === null) return { instructions: [], modType: MOD_TYPE_PAK_ALT };
  const instructions = [];
  for (const { source, file } of collectEntries(files)) {
    const segments = splitArchivePath(file);
    if (segments.length <= anchor) continue;
    const relativePath = segments.slice(anchor).join("/");
    pushUnique(instructions, {
      type: "copy",
      source,
      destination: archiveJoin(GAME_FOLDER, "Content", relativePath)
    });
  }
  return { instructions, modType: MOD_TYPE_PAK_ALT };
}
function installPak(files) {
  const groups = groupPaks(files);
  const instructions = [];
  for (const group of groups) {
    for (const instruction of pakInstructions(group)) pushUnique(instructions, instruction);
  }
  if (instructions.length > 0) {
    instructions.unshift({
      type: "attribute",
      key: "drunkenGoddessRefluxPakFiles",
      value: groups.map((group) => group.baseName)
    });
  }
  return { instructions, modType: MOD_TYPE_PAK };
}
function installIntoBinaries(files, anchor, modType) {
  if (!anchor) return { instructions: [], modType };
  const instructions = [];
  for (const instruction of deploySubtree(files, anchor, BINARIES_PATH)) {
    pushUnique(instructions, instruction);
  }
  return { instructions, modType };
}
function installProxy(files, excludedSources = /* @__PURE__ */ new Set()) {
  const dirs = findVersionProxyDirs(files);
  const instructions = [];
  for (const dir of dirs) {
    for (const { source, relative } of filesUnderRoot(files, dir)) {
      if (excludedSources.has(source)) continue;
      pushUnique(instructions, {
        type: "copy",
        source,
        destination: archiveJoin(BINARIES_PATH, relative)
      });
    }
  }
  return { instructions, modType: MOD_TYPE_BINARIES };
}
function installReshade(files) {
  return installIntoBinaries(files, findMarkerDir(files, isReShadeIni), MOD_TYPE_BINARIES);
}
function installPreset(files) {
  return installIntoBinaries(files, findMarkerDir(files, isLoosePresetIni), MOD_TYPE_BINARIES);
}
function installBinaryDll(files) {
  const anchors = [];
  const seen = /* @__PURE__ */ new Set();
  for (const { file } of collectEntries(files)) {
    if (archiveExtName(file) !== ".dll") continue;
    const dir = splitArchivePath(file).slice(0, -1);
    const key = dir.map((part) => part.toLowerCase()).join("/");
    if (seen.has(key)) continue;
    seen.add(key);
    anchors.push(dir);
  }
  if (anchors.length === 0) {
    const win64 = findWin64Dir(files);
    return installIntoBinaries(files, win64, MOD_TYPE_BINARIES);
  }
  const instructions = [];
  for (const anchor of anchors) {
    for (const instruction of deploySubtree(files, anchor, BINARIES_PATH)) {
      pushUnique(instructions, instruction);
    }
  }
  return { instructions, modType: MOD_TYPE_BINARIES };
}
function installBinaries(files) {
  if (testProxy(files, GAME_ID).supported) return installProxy(files);
  if (testReshade(files, GAME_ID).supported) return installReshade(files);
  if (testPreset(files, GAME_ID).supported) return installPreset(files);
  return installBinaryDll(files);
}
function installCombo(files, stagingPath) {
  const instructions = [];
  const claimedSources = /* @__PURE__ */ new Set();
  const pakGroups = hasInstallablePak(files) ? groupPaks(files) : [];
  if (pakGroups.length > 0) {
    for (const instruction of installLogic(files).instructions) {
      pushUnique(instructions, instruction);
      if (typeof instruction.source === "string") claimedSources.add(instruction.source);
    }
    for (const group of pakGroups) {
      if (group.logicRoot) continue;
      for (const instruction of pakInstructions(group)) {
        pushUnique(instructions, instruction);
        if (typeof instruction.source === "string") claimedSources.add(instruction.source);
      }
    }
  }
  const modInstall = installUe4ssMod(files, stagingPath, MOD_TYPE_COMBO);
  for (const instruction of modInstall.instructions) {
    if (instruction.type === "attribute") continue;
    pushUnique(instructions, instruction);
    if (typeof instruction.source === "string") claimedSources.add(instruction.source);
  }
  if (hasVersionProxy(files)) {
    const proxyInstall = installProxy(files, claimedSources);
    for (const instruction of proxyInstall.instructions) {
      pushUnique(instructions, instruction);
    }
  }
  if (pakGroups.length > 0 && instructions.length > 0) {
    instructions.unshift({
      type: "attribute",
      key: "drunkenGoddessRefluxPakFiles",
      value: pakGroups.map((group) => group.baseName)
    });
  }
  return { instructions, modType: MOD_TYPE_COMBO };
}
function installRoot(files) {
  const instructions = [];
  for (const { source, file } of collectEntries(files)) {
    const anchor = findRootAnchor(file);
    if (!anchor) continue;
    const destination = splitArchivePath(file).slice(anchor.anchorIndex).join("/");
    pushUnique(instructions, { type: "copy", source, destination });
  }
  return { instructions, modType: MOD_TYPE_ROOT };
}
function normalizeFomodDestination(destination) {
  const normalized = normalizeArchivePath2(destination).replace(/^(\.\/)+/, "");
  if (!normalized) return normalized;
  const segments = splitArchivePath(normalized);
  const first2 = segments[0]?.toLowerCase() || "";
  if (ROOT_MARKERS.has(first2)) return segments.join("/");
  if (CONTENT_MARKERS.has(first2)) return archiveJoin(GAME_FOLDER, ...segments);
  if (first2 === "~mods" || first2 === "logicmods") return archiveJoin(PAK_ROOT_PATH, ...segments);
  if (first2 === "paks") return archiveJoin(GAME_FOLDER, "Content", ...segments);
  if (first2 === "ue4ss") return archiveJoin(BINARIES_PATH, ...segments);
  if (isPakLike(normalized)) return archiveJoin(PAK_MODS_PATH, ...segments);
  return segments.join("/");
}

// extensions/DrunkenGoddessReflux/src/policy.ts
var MUTABLE_UE4SS_FILES = /* @__PURE__ */ new Set([
  `${BINARIES_PATH}/${UE4SS_SETTINGS}`.toLowerCase(),
  `${BINARIES_PATH}/ue4ss/${UE4SS_SETTINGS}`.toLowerCase(),
  `${BINARIES_PATH}/ue4ss/Mods/${MODS_FILE}`.toLowerCase(),
  `${BINARIES_PATH}/ue4ss/Mods/${MODS_JSON_FILE}`.toLowerCase()
]);
function normalizeDestination(value) {
  return String(value ?? "").replace(/\\/g, "/").replace(/^\.\//, "").toLowerCase();
}
function applyMutableFilePolicies(result) {
  if (!result || !Array.isArray(result.instructions)) return result;
  return {
    ...result,
    instructions: result.instructions.map((instruction) => {
      if (!instruction || !MUTABLE_UE4SS_FILES.has(normalizeDestination(instruction.destination))) return instruction;
      return { ...instruction, verification: "exists", conflictPolicy: "overwrite" };
    })
  };
}

// extensions/DrunkenGoddessReflux/src/modTypes.ts
function isTargetGame2(gameId) {
  return Number(gameId) === GAME_ID;
}
function filesFromLocalInfo(input) {
  if (Array.isArray(input)) return input.map(String);
  const value = input;
  return Array.isArray(value?.files) ? value.files.map(String) : [];
}
function register(context, typeId, priority, name, installerPriority, test, install) {
  context.registerModType(
    typeId,
    priority,
    isTargetGame2,
    () => "{gamePath}",
    (input) => test(filesFromLocalInfo(input), GAME_ID).supported,
    { name }
  );
  context.registerInstaller(typeId, installerPriority, test, async (...args) => applyMutableFilePolicies(await install(...args)));
}
function registerDrunkenGoddessRefluxModTypes(context) {
  const fomodContext = Object.create(context, {
    registerInstaller: {
      configurable: true,
      enumerable: true,
      writable: true,
      value: (id, priority, test, install) => {
        context.registerInstaller(id, priority, (files, gameId) => {
          try {
            return test(files, gameId);
          } catch {
            return { supported: false };
          }
        }, install);
      }
    }
  });
  registerFomodInstaller(fomodContext, {
    gameId: GAME_ID,
    typeId: MOD_TYPE_FOMOD,
    priority: INSTALLER_PRIORITY.fomod,
    modTypePriority: MOD_TYPE_PRIORITY.fomod,
    name: "FOMOD Installer",
    transformInstructions: (instructions) => applyMutableFilePolicies({
      instructions: instructions.map((instruction) => instruction.type === "copy" ? { ...instruction, destination: normalizeFomodDestination(instruction.destination) } : instruction)
    }).instructions
  });
  register(
    context,
    MOD_TYPE_UE4SS,
    MOD_TYPE_PRIORITY.ue4ss,
    "UE4SS for Drunken Goddess Reflux",
    INSTALLER_PRIORITY.ue4ss,
    testUe4ss,
    (files) => installUe4ss(files)
  );
  register(
    context,
    MOD_TYPE_COMBO,
    MOD_TYPE_PRIORITY.combo,
    "UE4SS + Pak / Proxy Combo",
    INSTALLER_PRIORITY.combo,
    testCombo,
    (files, stagingPath) => installCombo(files, stagingPath)
  );
  register(
    context,
    MOD_TYPE_LOGIC,
    MOD_TYPE_PRIORITY.logic,
    "UE4SS LogicMod",
    INSTALLER_PRIORITY.logic,
    testLogic,
    installLogic
  );
  register(
    context,
    MOD_TYPE_SCRIPT,
    MOD_TYPE_PRIORITY.script,
    "UE4SS Script Mod",
    INSTALLER_PRIORITY.script,
    testScript,
    (files, stagingPath) => installScript(files, stagingPath)
  );
  register(
    context,
    MOD_TYPE_DLL,
    MOD_TYPE_PRIORITY.dll,
    "UE4SS DLL Mod",
    INSTALLER_PRIORITY.dll,
    testDll,
    (files, stagingPath) => installDll(files, stagingPath)
  );
  register(
    context,
    MOD_TYPE_UE4SS_FOLDER,
    MOD_TYPE_PRIORITY.ue4ssFolder,
    "UE4SS Mod Folder (Mods / enabled.txt / bare Lua)",
    INSTALLER_PRIORITY.ue4ssFolder,
    testUe4ssFolderOrLua,
    (files, stagingPath) => installUe4ssFolderOrLua(files, stagingPath)
  );
  register(
    context,
    MOD_TYPE_CONTENT,
    MOD_TYPE_PRIORITY.content,
    "Project Content Folder",
    INSTALLER_PRIORITY.content,
    testContent,
    installContent
  );
  register(
    context,
    MOD_TYPE_PAK_ALT,
    MOD_TYPE_PRIORITY.pakAlt,
    "UE5 Pak Mod (Paks folder)",
    INSTALLER_PRIORITY.pakAlt,
    testPakAlt,
    installPakAlt
  );
  register(
    context,
    MOD_TYPE_PAK,
    MOD_TYPE_PRIORITY.pak,
    "UE5 Pak Mod",
    INSTALLER_PRIORITY.pak,
    testPak,
    (files) => installPak(files)
  );
  register(
    context,
    MOD_TYPE_BINARIES,
    MOD_TYPE_PRIORITY.binaries,
    "Binaries (Proxy DLL / ReShade / Win64 Plugins)",
    INSTALLER_PRIORITY.binaries,
    testBinaries,
    installBinaries
  );
  register(
    context,
    MOD_TYPE_ROOT,
    MOD_TYPE_PRIORITY.root,
    "Root Game Folder Mod",
    INSTALLER_PRIORITY.root,
    testRoot,
    installRoot
  );
}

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

// extensions/DrunkenGoddessReflux/src/requirements.ts
async function fileExists(context, filePath) {
  try {
    const stat = await context.api.util.fs.stat(filePath);
    return Boolean(stat?.isFile);
  } catch {
    return false;
  }
}
async function findGamePath(context, queryCtx) {
  return resolveMultiPlatformGamePath(context, { steamAppIds: [GAME_ID] }, queryCtx);
}
function getRequirementItems() {
  return [
    {
      key: "drunken-goddess-reflux-ue4ss",
      name: "UE4SS for Drunken Goddess Reflux",
      modId: UE4SS_REQUIREMENT_MOD_ID,
      mod_id: UE4SS_REQUIREMENT_MOD_ID,
      modType: MOD_TYPE_UE4SS,
      openModDetailDialog: false,
      requirement: "enabled",
      sourceUrl: UE4SS_SOURCE_URL,
      url: UE4SS_SOURCE_URL
    }
  ];
}
function getLocalModFeatures() {
  return getRequirementItems().filter((item) => /^[1-9]\d*$/.test(String(item.modId))).map((item) => ({
    modId: Number(item.modId),
    marked: true,
    mark: { type: "prerequisite", label: "\u524D\u7F6E\u6A21\u7EC4" }
  }));
}
function getUe4ssPaths(context, gamePath) {
  const join = context.api.util.path.join;
  const binaries = gamePath ? join(gamePath, ...BINARIES_PATH.split("/")) : "";
  return {
    binaries,
    dwmapi: binaries ? join(binaries, UE4SS_DWMAPI) : "",
    ue4ssDll: binaries ? join(binaries, "ue4ss", UE4SS_DLL) : ""
  };
}
function getSetupDirectories(context, gamePath) {
  if (!gamePath) return [];
  const join = context.api.util.path.join;
  return [PAK_MODS_PATH, LOGIC_MODS_PATH, UE4SS_MODS_PATH].map(
    (relative) => join(gamePath, ...relative.split("/"))
  );
}
async function ensureSetupDirectories(context, gamePath) {
  let fs;
  try {
    fs = require("fs");
  } catch {
    return;
  }
  if (!fs?.promises?.mkdir) return;
  for (const directory of getSetupDirectories(context, String(gamePath || ""))) {
    try {
      await fs.promises.mkdir(directory, { recursive: true });
    } catch {
    }
  }
}
async function getRequirementStatus(context, gamePath) {
  const resolvedGamePath = String(gamePath || await findGamePath(context) || "");
  const paths = getUe4ssPaths(context, resolvedGamePath);
  const hasUe4ss = Boolean(resolvedGamePath) && await fileExists(context, paths.dwmapi) && await fileExists(context, paths.ue4ssDll);
  const requirements = hasUe4ss ? [] : getRequirementItems();
  return {
    installed: requirements.length === 0,
    gamePath: resolvedGamePath,
    requirements
  };
}
async function getExtensionRequiredMods(context, gamePath) {
  const status = await getRequirementStatus(context, gamePath);
  if (status.installed) return status;
  return {
    ...status,
    code: "EXTENSION_REQUIRED_MODS_MISSING",
    requirement: {
      code: "EXTENSION_REQUIRED_MODS_MISSING",
      requirements: status.requirements
    }
  };
}
async function setupExtension(context, gamePath) {
  const resolved = String(gamePath || await findGamePath(context) || "");
  await ensureSetupDirectories(context, resolved);
  return getExtensionRequiredMods(context, resolved);
}

// extensions/DrunkenGoddessReflux/src/index.ts
function extractGamePath(input) {
  if (typeof input === "string") return input;
  if (input && typeof input === "object") {
    const value = input;
    if (typeof value.path === "string") return value.path;
    if (typeof value.gamePath === "string") return value.gamePath;
  }
  return void 0;
}
async function main(context) {
  let setupPath = "";
  const resolveGamePath = async (explicitPath) => String(explicitPath || setupPath || await findGamePath(context) || "");
  context.registerGame({
    id: GAME_ID,
    name: GAME_NAME,
    shortName: GAME_SHORT_NAME,
    executable: EXECUTABLE,
    queryPath: (queryCtx) => findGamePath(context, queryCtx),
    requiredFiles: [EXECUTABLE, `${GAME_FOLDER}/Content/Paks`],
    setup: async (discovery) => {
      setupPath = await resolveGamePath(extractGamePath(discovery));
      return setupExtension(context, setupPath);
    },
    localModFeatures: getLocalModFeatures(),
    environment: {
      SteamAPPId: STEAM_APP_ID
    },
    details: {
      steamAppId: GAME_ID,
      nexusGameDomainName: NEXUS_GAME_DOMAIN,
      customOpenModsPath: PAK_MODS_PATH,
      // Game ships UE5 IoStore containers (global.utoc / global.ucas); symlinks break Zen loader reads.
      supportsSymlinks: false,
      ignoreConflicts: ["UE4SS-settings.ini", "mods.txt", "mods.json", "enabled.txt"]
    }
  });
  registerDrunkenGoddessRefluxModTypes(context);
  context.registerExtensionAction(GAME_ID, "getExtensionRequiredMods", async (input) => getExtensionRequiredMods(context, await resolveGamePath(extractGamePath(input))));
  return true;
}
var src_default = main;
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  ensureSetupDirectories,
  findGamePath,
  getExtensionRequiredMods,
  getLocalModFeatures,
  getRequirementItems,
  getRequirementStatus,
  getSetupDirectories,
  getUe4ssPaths,
  installBinaries,
  installBinaryDll,
  installCombo,
  installContent,
  installDll,
  installLogic,
  installLua,
  installPak,
  installPakAlt,
  installPreset,
  installProxy,
  installReshade,
  installRoot,
  installScript,
  installUe4ss,
  installUe4ssFolder,
  installUe4ssFolderOrLua,
  isFomodPackage,
  normalizeFomodDestination,
  setupExtension,
  testBinaries,
  testBinaryDll,
  testCombo,
  testContent,
  testDll,
  testLogic,
  testLua,
  testPak,
  testPakAlt,
  testPreset,
  testProxy,
  testReshade,
  testRoot,
  testScript,
  testUe4ss,
  testUe4ssFolder,
  testUe4ssFolderOrLua
});
