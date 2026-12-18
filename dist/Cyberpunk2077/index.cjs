"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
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
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// extensions/Cyberpunk2077/index.ts
var index_exports = {};
__export(index_exports, {
  default: () => src_default
});
module.exports = __toCommonJS(index_exports);

// extensions/Cyberpunk2077/src/constants.ts
var GAME_ID = 1091500;
var GAME_NAME = "Cyberpunk 2077";
var EXECUTABLE = "bin/x64/Cyberpunk2077.exe";
var NEXUS_DOMAIN = "cyberpunk2077";
var REDMOD_PRELAUNCHER = "REDprelauncher.exe";
var REDMOD_DEPLOY_EXE = "tools/redmod/bin/redMod.exe";
var REDMOD_METADATA = "tools/redmod/metadata.json";
var REDMOD_STEAM_APP_ID = 2060310;
var REDMOD_STEAM_HEADER_IMAGE = "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2060310/header.jpg?t=1686740123";
var typeId = (name) => `${GAME_ID}-${name}`;
var MOD_TYPE = {
  fomod: typeId("fomod"),
  pipeline: typeId("pipeline"),
  coreCet: typeId("core-cet"),
  coreRedscript: typeId("core-redscript"),
  coreRed4ext: typeId("core-red4ext"),
  coreAudioware: typeId("core-audioware"),
  coreTweakXL: typeId("core-tweak-xl"),
  coreArchiveXL: typeId("core-archive-xl"),
  coreInputLoader: typeId("core-input-loader"),
  coreModSettings: typeId("core-mod-settings"),
  coreCyberCat: typeId("core-cybercat"),
  coreAmm: typeId("core-amm"),
  coreCyberScript: typeId("core-cyberscript"),
  asi: typeId("asi"),
  multiType: typeId("multi-type"),
  multiTypeRedmod: typeId("multi-type-redmod"),
  red4ext: typeId("red4ext"),
  redmod: typeId("redmod"),
  amm: typeId("amm"),
  cet: typeId("cet"),
  redscript: typeId("redscript"),
  audioware: typeId("audioware"),
  tweakXL: typeId("tweak-xl"),
  ini: typeId("ini"),
  jsonConfig: typeId("json-config"),
  xmlConfig: typeId("xml-config"),
  preset: typeId("character-preset"),
  archive: typeId("archive"),
  fallback: typeId("fallback")
};
var MOD_TYPE_NAMES = {
  [MOD_TYPE.fomod]: "FOMOD Installer",
  [MOD_TYPE.pipeline]: "Cyberpunk 2077 Installer Pipeline",
  [MOD_TYPE.coreCet]: "Cyber Engine Tweaks",
  [MOD_TYPE.coreRedscript]: "redscript",
  [MOD_TYPE.coreRed4ext]: "RED4ext",
  [MOD_TYPE.coreAudioware]: "Audioware",
  [MOD_TYPE.coreTweakXL]: "TweakXL",
  [MOD_TYPE.coreArchiveXL]: "ArchiveXL",
  [MOD_TYPE.coreInputLoader]: "Input Loader",
  [MOD_TYPE.coreModSettings]: "Mod Settings",
  [MOD_TYPE.coreCyberCat]: "CyberCAT Save Editor",
  [MOD_TYPE.coreAmm]: "Appearance Menu Mod",
  [MOD_TYPE.coreCyberScript]: "CyberScript",
  [MOD_TYPE.asi]: "ASI Mod",
  [MOD_TYPE.multiType]: "Multi-type Mod",
  [MOD_TYPE.multiTypeRedmod]: "Multi-type Mod with REDmod",
  [MOD_TYPE.red4ext]: "RED4ext Mod",
  [MOD_TYPE.redmod]: "REDmod",
  [MOD_TYPE.amm]: "Appearance Menu Mod Content",
  [MOD_TYPE.cet]: "Cyber Engine Tweaks Mod",
  [MOD_TYPE.redscript]: "redscript Mod",
  [MOD_TYPE.audioware]: "Audioware Mod",
  [MOD_TYPE.tweakXL]: "TweakXL Mod",
  [MOD_TYPE.ini]: "INI / ReShade Mod",
  [MOD_TYPE.jsonConfig]: "JSON Configuration Mod",
  [MOD_TYPE.xmlConfig]: "XML Configuration Mod",
  [MOD_TYPE.preset]: "Character Preset",
  [MOD_TYPE.archive]: "Archive / ArchiveXL Mod",
  [MOD_TYPE.fallback]: "Root Folder Mod"
};
var KNOWN_TOP_LEVEL_DIRS = /* @__PURE__ */ new Set(["archive", "bin", "engine", "r6", "red4ext", "mods"]);
var EXTRA_FILE_EXTENSIONS = /* @__PURE__ */ new Set([
  ".md",
  ".txt",
  ".pdf",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".svg",
  ".odt",
  ".rtf",
  ".doc"
]);
var PATHS = {
  cetMods: "bin/x64/plugins/cyber_engine_tweaks/mods",
  amm: "bin/x64/plugins/cyber_engine_tweaks/mods/AppearanceMenuMod",
  archive: "archive/pc/mod",
  legacyArchive: "archive/pc/patch",
  red4extPlugins: "red4ext/plugins",
  redscript: "r6/scripts",
  redscriptHints: "r6/config/redsUserHints",
  redscriptStorages: "r6/storages",
  tweakXL: "r6/tweaks",
  audioware: "r6/audioware",
  xmlConfig: "r6/config",
  xmlInput: "r6/input",
  iniConfig: "engine/config/platform/pc",
  reshade: "bin/x64",
  redmods: "mods",
  extras: "H2077/mod-extra-files",
  cyberCat: "CyberCAT",
  cyberCatPresets: "H2077/presets/cybercat",
  appearancePresets: "bin/x64/plugins/cyber_engine_tweaks/mods/AppearanceChangeUnlocker/character-presets"
};
var XML_PROTECTED_NAMES = /* @__PURE__ */ new Set([
  "inputcontexts.xml",
  "inputdeadzones.xml",
  "inputusermappings.xml",
  "uiinputactions.xml"
]);
var JSON_CANONICAL_PATHS = {
  "giweights.json": "engine/config/giweights.json",
  "bumperssettings.json": "r6/config/bumpersSettings.json"
};
var RED4EXT_RESERVED_DLLS = /* @__PURE__ */ new Set([
  "clrcompression.dll",
  "clrjit.dll",
  "coreclr.dll",
  "d3dcompiler_47_cor3.dll",
  "mscordaccore.dll",
  "penimc_cor3.dll",
  "presentationnative_cor3.dll",
  "vcruntime140_cor3.dll",
  "wpfgfx_cor3.dll"
]);

// extensions/Cyberpunk2077/src/loadOrder/deployer.ts
var import_fs = __toESM(require("fs"));
var import_path2 = __toESM(require("path"));
var import_child_process = require("child_process");

// extensions/Cyberpunk2077/src/loadOrder/provider.ts
var import_path = __toESM(require("path"));
var REDMOD_LOAD_ORDER_PROVIDER_ID = "redmod";
function isRedmodLoadOrderModRelevant(mod) {
  return Array.isArray(mod.metaInfo?.cyberpunkRedmodInfo) && mod.metaInfo.cyberpunkRedmodInfo.length > 0;
}
function normalizeRelativePath(value) {
  return String(value || "").replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
}
function createRedmodEntryId(modKey, relativePath) {
  return `${modKey}:${normalizeRelativePath(relativePath).toLowerCase()}`;
}
function getRedmodMetadata(context) {
  const entries = [];
  const seen = /* @__PURE__ */ new Set();
  for (const mod of context.mods) {
    const values = mod.metaInfo?.cyberpunkRedmodInfo;
    if (!Array.isArray(values)) continue;
    for (const value of values) {
      if (!value || typeof value !== "object") continue;
      const raw = value;
      const name = String(raw.name || "").trim();
      const version = String(raw.version || "").trim();
      const relativePath = normalizeRelativePath(raw.relativePath);
      if (!name || typeof raw.version !== "string" || !/^mods\/[^/]+$/i.test(relativePath)) continue;
      const id = createRedmodEntryId(mod.modKey, relativePath);
      if (seen.has(id)) continue;
      seen.add(id);
      const sourceName = String(mod.metaInfo?.name || mod.metaInfo?.title || mod.modKey);
      entries.push({
        id,
        ownerModKey: mod.modKey,
        name: `${name} ${version}\uFF08\u6765\u81EA ${sourceName}\uFF09`,
        enabled: mod.enabled,
        data: { name, version, relativePath, sourceModKey: mod.modKey }
      });
    }
  }
  return entries;
}
function deserializeRedmodLoadOrder(context) {
  const entries = getRedmodMetadata(context);
  const savedIndex = new Map(context.savedOrder.map((id, index) => [id, index]));
  const newIndex = context.savedOrder.length;
  return entries.sort((left, right) => {
    const leftIndex = savedIndex.get(left.id) ?? newIndex;
    const rightIndex = savedIndex.get(right.id) ?? newIndex;
    if (leftIndex !== rightIndex) return leftIndex - rightIndex;
    const leftPath = import_path.default.basename(String(left.data.relativePath || ""));
    const rightPath = import_path.default.basename(String(right.data.relativePath || ""));
    const pathOrder = leftPath < rightPath ? -1 : leftPath > rightPath ? 1 : 0;
    return pathOrder || (left.id < right.id ? -1 : left.id > right.id ? 1 : 0);
  });
}
function getEnabledRedmodNames(entries) {
  return entries.filter((entry) => entry.enabled).map((entry) => import_path.default.basename(String(entry.data?.relativePath || ""))).filter(Boolean);
}
function validateRedmodLoadOrder(_previous, current) {
  const seen = /* @__PURE__ */ new Set();
  for (const entry of current) {
    const data = entry.data || {};
    const relativePath = normalizeRelativePath(data.relativePath);
    if (!/^mods\/[^/]+$/i.test(relativePath)) {
      throw new Error(`Invalid REDmod path: ${relativePath}`);
    }
    const modName = import_path.default.basename(relativePath).toLowerCase();
    if (seen.has(modName)) throw new Error(`Duplicate REDmod name: ${import_path.default.basename(relativePath)}`);
    seen.add(modName);
  }
}

// extensions/Cyberpunk2077/src/loadOrder/deployer.ts
var H2077_DIR = "H2077";
var LOAD_ORDER_DIR = import_path2.default.join(H2077_DIR, "Load Order");
var MODLIST_PATH = import_path2.default.join(H2077_DIR, "modlist.txt");
var LOAD_ORDER_PATH = import_path2.default.join(LOAD_ORDER_DIR, "heybox-managed.json");
var atomicWriteSequence = 0;
var RedmodDeploymentError = class extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
    this.name = "RedmodDeploymentError";
  }
};
async function fileExists(filePath) {
  try {
    return (await import_fs.default.promises.stat(filePath)).isFile();
  } catch {
    return false;
  }
}
async function atomicWrite(filePath, data) {
  await import_fs.default.promises.mkdir(import_path2.default.dirname(filePath), { recursive: true });
  atomicWriteSequence += 1;
  const randomSuffix = Math.random().toString(36).slice(2);
  const temporaryPath = `${filePath}.${Date.now()}.${atomicWriteSequence}.${randomSuffix}.tmp`;
  try {
    await import_fs.default.promises.writeFile(temporaryPath, data, "utf8");
    await import_fs.default.promises.rename(temporaryPath, filePath);
  } catch (error) {
    try {
      await import_fs.default.promises.unlink(temporaryPath);
    } catch {
    }
    throw error;
  }
}
function buildRedmodDeployArgs(gamePath, modlistPath) {
  return [
    "deploy",
    "-reportProgress",
    "-root",
    gamePath,
    `-rttiSchemaPath=${import_path2.default.join(gamePath, REDMOD_METADATA)}`,
    `-modlist=${modlistPath}`
  ];
}
function redmodFailureReason(exitCode, output) {
  if (exitCode !== null && exitCode >>> 0 === 3221225786) return "REDmod was interrupted";
  const lines = output.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const failedAt = lines.indexOf("Commandlet deploy has failed.");
  const reason = failedAt >= 0 ? lines[failedAt - 1] : void 0;
  return reason && !reason.startsWith("[DEPLOY]") ? reason : `REDmod exited with code ${exitCode}`;
}
function redmodNeedsRebuild(previous, next) {
  if (previous === void 0) return true;
  return [...previous].sort().join("\n") === [...next].sort().join("\n") && previous.join("\n") !== next.join("\n");
}
function runRedmod(executable, gamePath, modlistPath) {
  return new Promise((resolve, reject) => {
    const child = (0, import_child_process.spawn)(executable, buildRedmodDeployArgs(gamePath, modlistPath), {
      cwd: import_path2.default.dirname(executable),
      windowsHide: true,
      shell: false
    });
    let output = "";
    const collect = (chunk) => {
      output = (output + chunk.toString()).slice(-131072);
    };
    child.stdout?.on("data", collect);
    child.stderr?.on("data", collect);
    child.on("error", (error) => reject(new RedmodDeploymentError("REDMOD_DEPLOY_FAILED", error.message)));
    child.on("close", (code, signal) => {
      if (code === 0) return resolve();
      reject(new RedmodDeploymentError("REDMOD_DEPLOY_FAILED", signal ? `REDmod was interrupted (${signal})` : redmodFailureReason(code, output)));
    });
  });
}
var defaultDependencies = {
  fileExists,
  atomicWrite,
  runRedmod,
  readModlist: async (filePath) => {
    try {
      return (await import_fs.default.promises.readFile(filePath, "utf8")).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    } catch {
      return void 0;
    }
  },
  resetCache: async (gamePath) => {
    const cachePath = import_path2.default.join(gamePath, "r6/cache/modded");
    await import_fs.default.promises.rm(cachePath, { recursive: true, force: true });
    await import_fs.default.promises.mkdir(cachePath, { recursive: true });
  }
};
async function serializeAndDeployRedmods(entries, context, dependencies = defaultDependencies) {
  const gamePath = String(context.gamePath || "");
  if (!gamePath) throw new RedmodDeploymentError("REDMOD_GAME_PATH_MISSING", "\u672A\u627E\u5230 Cyberpunk 2077 \u6E38\u620F\u76EE\u5F55\u3002");
  const executable = import_path2.default.join(gamePath, REDMOD_DEPLOY_EXE);
  const metadataPath = import_path2.default.join(gamePath, REDMOD_METADATA);
  const modlistPath = import_path2.default.join(gamePath, MODLIST_PATH);
  const loadOrderPath = import_path2.default.join(gamePath, LOAD_ORDER_PATH);
  const previous = await dependencies.readModlist(modlistPath);
  const enabledRedmods = getEnabledRedmodNames(entries);
  const diagnostic = {
    schemaVersion: 1,
    providerId: REDMOD_LOAD_ORDER_PROVIDER_ID,
    revision: context.revision,
    generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    entries
  };
  await dependencies.atomicWrite(modlistPath, enabledRedmods.join("\r\n"));
  await dependencies.atomicWrite(loadOrderPath, `${JSON.stringify(diagnostic, null, 2)}
`);
  if (!await dependencies.fileExists(executable) || !await dependencies.fileExists(metadataPath)) {
    throw new RedmodDeploymentError(
      "REDMOD_TOOL_MISSING",
      "Steam REDmod DLC \u672A\u5B89\u88C5\u6216\u4E0D\u5B8C\u6574\uFF1BLoad Order \u5DF2\u4FDD\u5B58\uFF0C\u4F46\u5C1A\u672A\u8FD0\u884C redMod.exe\u3002"
    );
  }
  if (redmodNeedsRebuild(previous, enabledRedmods)) await dependencies.resetCache(gamePath);
  console.log("[Cyberpunk2077][REDmod] Starting REDmod compilation", {
    enabledRedmods,
    executable,
    args: buildRedmodDeployArgs(gamePath, modlistPath)
  });
  try {
    await dependencies.runRedmod(executable, gamePath, modlistPath);
    console.log("[Cyberpunk2077][REDmod] REDmod compilation completed", { enabledRedmods });
  } catch (error) {
    console.error("[Cyberpunk2077][REDmod] REDmod compilation failed", { enabledRedmods, error });
    throw error;
  }
}
async function prepareRedmodDirectories(gamePath) {
  if (!gamePath) return;
  await Promise.all([
    import_fs.default.promises.mkdir(import_path2.default.join(gamePath, "mods"), { recursive: true }),
    import_fs.default.promises.mkdir(import_path2.default.join(gamePath, "r6/cache/modded"), { recursive: true }),
    import_fs.default.promises.mkdir(import_path2.default.join(gamePath, LOAD_ORDER_DIR), { recursive: true })
  ]);
}

// extensions/Cyberpunk2077/src/redmod/attributes.ts
var import_fs2 = __toESM(require("fs"));
var import_path3 = __toESM(require("path"));

// extensions/Cyberpunk2077/src/package.ts
function normalizeRelativePath2(value) {
  const normalized = String(value ?? "").replace(/\\/g, "/").replace(/^\.\//, "").replace(/^\/+/, "").replace(/\/{2,}/g, "/").replace(/\/$/, "");
  if (!normalized) return "";
  const segments = normalized.split("/");
  if (segments.includes("..") || /^[A-Za-z]:/.test(normalized)) {
    throw new Error(`Unsafe archive path: ${value}`);
  }
  return normalized;
}
function sanitizePackageName(value) {
  const cleaned = String(value ?? "").replace(/[<>:"/\\|?*\x00-\x1F]/g, " ").replace(/\s+/g, " ").trim().replace(/[. ]+$/, "");
  return cleaned || "Cyberpunk2077Mod";
}
function commonWrapper(paths) {
  if (paths.length === 0) return void 0;
  const first2 = paths[0].split("/")[0];
  if (!first2 || paths.some((file) => file.split("/")[0].toLowerCase() !== first2.toLowerCase())) return void 0;
  if (KNOWN_TOP_LEVEL_DIRS.has(first2.toLowerCase())) return void 0;
  const unwrapped = paths.map((file) => file.slice(first2.length + 1)).filter(Boolean);
  if (unwrapped.length !== paths.length) return void 0;
  const revealsKnownRoot = unwrapped.some((file) => KNOWN_TOP_LEVEL_DIRS.has(file.split("/")[0].toLowerCase()));
  return revealsKnownRoot ? first2 : void 0;
}
function preparePackage(inputFiles, identity) {
  const normalized = inputFiles.map(normalizeRelativePath2).filter(Boolean);
  const wrapper = commonWrapper(normalized);
  const files = normalized.map((source) => {
    const path6 = wrapper ? source.slice(wrapper.length + 1) : source;
    return { source, path: path6, lower: path6.toLowerCase() };
  });
  const fallbackName = files.find((file) => file.path.includes("/") && !KNOWN_TOP_LEVEL_DIRS.has(file.lower.split("/")[0]))?.path.split("/")[0] || files[0]?.path.split("/").pop()?.replace(/\.[^.]+$/, "") || "Cyberpunk2077Mod";
  return {
    files,
    wrapper,
    packageName: sanitizePackageName(identity?.name || wrapper || identity?.modKey || fallbackName),
    packageVersion: identity?.version || void 0
  };
}
function extname(filePath) {
  const name = filePath.split("/").pop() || "";
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot).toLowerCase() : "";
}
function basename(filePath) {
  return filePath.split("/").pop() || "";
}
function dirname(filePath) {
  const index = filePath.lastIndexOf("/");
  return index < 0 ? "" : filePath.slice(0, index);
}
function isUnder(file, prefix) {
  const normalized = normalizeRelativePath2(prefix).toLowerCase();
  return file.lower === normalized || file.lower.startsWith(`${normalized}/`);
}
function relativeTo(file, prefix) {
  const normalized = normalizeRelativePath2(prefix);
  return file.path.slice(normalized.length).replace(/^\//, "");
}
function hasPath(files, expected) {
  const lower = normalizeRelativePath2(expected).toLowerCase();
  return files.some((file) => file.lower === lower);
}
function hasAllPaths(files, expected) {
  return expected.every((path6) => hasPath(files, path6));
}

// extensions/Cyberpunk2077/src/redmod/metadata.ts
var SCRIPT_DIRS = /* @__PURE__ */ new Set(["core", "cyberpunk", "exec", "samples", "tests"]);
var TWEAK_DIRS = ["base/gameplay/static_data", "ep1/gameplay/static_data"];
function hasRedmodInfo(files, canonicalOnly = false) {
  return files.some((file) => {
    if (canonicalOnly) return /^mods\/[^/]+\/info\.json$/i.test(file.path);
    return file.lower === "info.json" || /^mods\/[^/]+\/info\.json$/i.test(file.path) || /^[^/]+\/info\.json$/i.test(file.path);
  });
}
var SOUND_TYPES = /* @__PURE__ */ new Set([
  "mod_skip",
  "mod_sfx_2d",
  "mod_sfx_city",
  "mod_sfx_low_occlusion",
  "mod_sfx_occlusion",
  "mod_sfx_radio",
  "mod_sfx_room",
  "mod_sfx_street",
  "mod_sfx_ui"
]);
async function decodeInfo(file, readText2, version) {
  let value;
  try {
    value = JSON.parse(await readText2(file));
  } catch (error) {
    throw new Error(`REDmod info.json \u65E0\u6CD5\u89E3\u6790\uFF1A${file.path} (${String(error)})`);
  }
  const info = value;
  if (!info || typeof info.name !== "string" || !info.name.trim() || typeof info.version !== "string") {
    throw new Error(`REDmod info.json \u7F3A\u5C11\u6709\u6548\u7684 name/version\uFF1A${file.path}`);
  }
  if (info.description !== void 0 && typeof info.description !== "string") throw new Error(`REDmod description \u65E0\u6548\uFF1A${file.path}`);
  if (info.customSounds !== void 0 && (!Array.isArray(info.customSounds) || info.customSounds.some(
    (sound) => !sound || typeof sound.name !== "string" || !SOUND_TYPES.has(sound.type) || sound.file !== void 0 && typeof sound.file !== "string" || sound.gain !== void 0 && (typeof sound.gain !== "number" || !Number.isFinite(sound.gain)) || sound.pitch !== void 0 && (typeof sound.pitch !== "number" || !Number.isFinite(sound.pitch))
  ))) throw new Error(`REDmod customSounds \u58F0\u660E\u65E0\u6548\uFF1A${file.path}`);
  return { ...info, version: info.version || version || "" };
}
async function findRedmodRoots(pkg, readText2, canonicalOnly = false) {
  const roots = [];
  for (const file of pkg.files) {
    let sourceRoot = null;
    let destinationRoot = null;
    const canonical = file.path.match(/^mods\/([^/]+)\/info\.json$/i);
    const named = file.path.match(/^([^/]+)\/info\.json$/i);
    if (canonical) {
      sourceRoot = `mods/${canonical[1]}`;
      destinationRoot = sourceRoot;
    } else if (!canonicalOnly && file.lower === "info.json") {
      sourceRoot = "";
    } else if (!canonicalOnly && named) {
      sourceRoot = named[1];
      destinationRoot = `mods/${named[1]}`;
    }
    if (sourceRoot === null) continue;
    const info = await decodeInfo(file, readText2, pkg.packageVersion);
    destinationRoot ||= `mods/${sanitizePackageName(info.name || pkg.packageName)}`;
    roots.push({ infoFile: file, sourceRoot, destinationRoot, info });
  }
  return roots;
}
function relativeFromRedmodRoot(file, root) {
  if (!root) return file.path;
  if (file.path.toLowerCase() === root.toLowerCase()) return "";
  if (!file.path.toLowerCase().startsWith(`${root.toLowerCase()}/`)) return null;
  return file.path.slice(root.length + 1);
}
function isValidRedmodFile(relativePath) {
  const lower = relativePath.toLowerCase();
  if (lower === "info.json") return true;
  const segments = lower.split("/");
  if (segments[0] === "archives") return [".archive", ".xl"].includes(extname(lower));
  if (segments[0] === "customsounds") return extname(lower) === ".wav";
  if (segments[0] === "scripts") {
    return segments.length >= 3 && SCRIPT_DIRS.has(segments[1]) && [".script", ".ws"].includes(extname(lower));
  }
  if (segments[0] === "tweaks") {
    return TWEAK_DIRS.includes(segments.slice(1, -1).join("/")) && extname(lower) === ".tweak";
  }
  return false;
}
function validateRedmodRoot(pkg, root) {
  const scopedFiles = pkg.files.filter((file) => relativeFromRedmodRoot(file, root.sourceRoot) !== null);
  const invalid = scopedFiles.find((file) => {
    const relative = relativeFromRedmodRoot(file, root.sourceRoot) || "";
    return !isValidRedmodFile(relative) && !EXTRA_FILE_EXTENSIONS.has(extname(file.path));
  });
  if (invalid) throw new Error(`REDmod \u5305\u542B\u65E0\u6548\u76EE\u5F55\u6216\u6587\u4EF6\u7C7B\u578B\uFF1A${invalid.path}`);
  const rootFiles = scopedFiles.filter((file) => isValidRedmodFile(relativeFromRedmodRoot(file, root.sourceRoot) || ""));
  const payloadFiles = rootFiles.filter((file) => file.source !== root.infoFile.source);
  const sounds = root.info.customSounds || [];
  const requiresSoundFiles = sounds.some((sound) => sound.type !== "mod_skip");
  const hasSoundFiles = payloadFiles.some((file) => (relativeFromRedmodRoot(file, root.sourceRoot) || "").toLowerCase().startsWith("customsounds/"));
  if (requiresSoundFiles !== hasSoundFiles) {
    throw new Error(`REDmod customSounds \u58F0\u660E\u4E0E\u97F3\u9891\u6587\u4EF6\u4E0D\u4E00\u81F4\uFF1A${root.infoFile.path}`);
  }
  if (payloadFiles.length === 0) {
    if (sounds.length === 0 || sounds.some((sound) => sound?.type !== "mod_skip")) {
      throw new Error(`REDmod \u53EA\u6709 info.json\uFF0C\u4F46\u672A\u58F0\u660E\u7EAF mod_skip \u97F3\u9891\u6761\u76EE\uFF1A${root.infoFile.path}`);
    }
  }
  return rootFiles;
}
function metadataFromRoots(roots) {
  return roots.map((root) => ({
    name: root.info.name,
    version: root.info.version,
    relativePath: root.destinationRoot
  }));
}
function emptySoundDirectories(roots) {
  return roots.filter((root) => root.info.customSounds?.length && root.info.customSounds.every((sound) => sound.type === "mod_skip")).map((root) => `${root.destinationRoot}/customSounds`);
}

// extensions/Cyberpunk2077/src/redmod/attributes.ts
async function listFiles(root, current = "") {
  const directory = import_path3.default.join(root, current);
  const entries = await import_fs2.default.promises.readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const relative = current ? `${current}/${entry.name}` : entry.name;
    if (entry.isDirectory()) files.push(...await listFiles(root, relative));
    else if (entry.isFile()) files.push(relative.replace(/\\/g, "/"));
  }
  return files;
}
async function extractRedmodAttributes(modInfo, stagingPath) {
  try {
    const info = modInfo;
    const pkg = preparePackage(await listFiles(stagingPath), {
      version: String(info?.version || info?.metaInfo?.version || info?.metaInfo?.versionDesc || "")
    });
    if (pkg.files.some((file) => /(^|\/)fomod\/moduleconfig\.xml$/i.test(file.path))) return {};
    const roots = await findRedmodRoots(
      pkg,
      async (file) => import_fs2.default.promises.readFile(import_path3.default.join(stagingPath, file.source), "utf8")
    );
    if (roots.length === 0) return {};
    for (const root of roots) validateRedmodRoot(pkg, root);
    return {
      cyberpunkRedmodInfo: metadataFromRoots(roots),
      cyberpunkRedmodRequiresDeploy: true,
      cyberpunkRedmodEmptySoundDirs: emptySoundDirectories(roots)
    };
  } catch {
    return {};
  }
}

// extensions/Cyberpunk2077/src/redmod/fomodAttributes.ts
function invalidFomodRedmod(message, cause) {
  const error = new Error(message);
  error.code = "FOMOD_INVALID_CONFIG";
  if (cause !== void 0) error.cause = cause;
  return error;
}
function normalizeDeploymentPath(value, gamePath) {
  let raw = String(value ?? "").replace(/\\/g, "/");
  const gameRoot = String(gamePath || "").replace(/\\/g, "/").replace(/\/+$/, "");
  if (gameRoot && raw.toLowerCase().startsWith(`${gameRoot.toLowerCase()}/`)) raw = raw.slice(gameRoot.length + 1);
  if (!raw || raw.startsWith("/") || /^[A-Za-z]:/.test(raw)) {
    throw invalidFomodRedmod(`FOMOD REDmod target path must be relative to the game directory: ${raw}`);
  }
  try {
    return normalizeRelativePath2(raw);
  } catch (error) {
    throw invalidFomodRedmod(`FOMOD REDmod target path is unsafe: ${raw}`, error);
  }
}
function projectSelectedCopies(context) {
  const copiesByDestination = /* @__PURE__ */ new Map();
  for (const instruction of context.instructions) {
    if (instruction.type !== "copy") continue;
    const destination = normalizeDeploymentPath(instruction.destination, context.gamePath);
    const source = normalizeRelativePath2(instruction.source);
    const key = destination.toLowerCase();
    copiesByDestination.delete(key);
    copiesByDestination.set(key, { source, path: destination, lower: key });
  }
  const files = Array.from(copiesByDestination.values());
  const firstRoot = files.find((file) => /^mods\/[^/]+\//i.test(file.path))?.path.split("/")[1];
  return {
    files,
    packageName: sanitizePackageName(firstRoot || "FomodRedmod"),
    packageVersion: context.mod?.version
  };
}
async function extractFomodRedmodAttributes(contextValue, context) {
  if (context.modTypeId !== MOD_TYPE.fomod && context.installerTypeId !== MOD_TYPE.fomod) return {};
  const pkg = projectSelectedCopies(context);
  const hasCanonicalInfo = pkg.files.some((file) => /^mods\/[^/]+\/info\.json$/i.test(file.path));
  if (!hasCanonicalInfo) {
    return {
      cyberpunkRedmodInfo: [],
      cyberpunkRedmodRequiresDeploy: false,
      cyberpunkRedmodEmptySoundDirs: []
    };
  }
  try {
    const roots = await findRedmodRoots(
      pkg,
      async (file) => String(await contextValue.api.util.fs.readFileAsync(
        contextValue.api.util.path.join(context.stagingPath, file.source),
        "utf8"
      )),
      true
    );
    for (const root of roots) validateRedmodRoot(pkg, root);
    console.log("[Cyberpunk2077][REDmod] FOMOD selected REDmod content", {
      redmods: metadataFromRoots(roots)
    });
    return {
      cyberpunkRedmodInfo: metadataFromRoots(roots),
      cyberpunkRedmodRequiresDeploy: roots.length > 0,
      cyberpunkRedmodEmptySoundDirs: emptySoundDirectories(roots)
    };
  } catch (error) {
    if (error?.code === "FOMOD_INVALID_CONFIG") throw error;
    throw invalidFomodRedmod(`The selected FOMOD REDmod content is invalid: ${String(error?.message || error)}`, error);
  }
}
function registerFomodRedmodAttributeExtractor(context) {
  context.registerPostInstallerAttributeExtractor(100, (payload) => extractFomodRedmodAttributes(context, payload));
}

// extensions/Cyberpunk2077/src/ui.ts
var INSTALL_CANCELLED = "Cyberpunk 2077 mod installation cancelled by user";
async function confirmInstall(context, title, content, confirmText = "\u7EE7\u7EED\u5B89\u88C5") {
  const response = await context.api.util.ui.request({
    type: "mod_install_confirmation",
    title,
    content,
    confirm: { text: confirmText, type: "primary", visible: true },
    cancel: { text: "\u53D6\u6D88", type: "cancel", visible: true }
  }, { timeoutMs: 10 * 60 * 1e3 });
  if (!response?.confirmed) throw new Error(INSTALL_CANCELLED);
}
function notify(context, title, content, variant = "warning") {
  context.api.util.ui.notify({
    type: "cyberpunk2077_extension_notice",
    display: "toast",
    variant,
    title,
    content
  });
}

// extensions/Cyberpunk2077/src/launchOptions/arguments.ts
var REDMOD_STEAM_ARGUMENT = "-modded";
function hasLaunchOptionArgument(launchOptions, argument = REDMOD_STEAM_ARGUMENT) {
  const expected = String(argument || "").toLowerCase();
  if (!expected) return false;
  const value = String(launchOptions || "");
  const tokens = [];
  let token = "";
  let quoted = false;
  for (let index = 0; index < value.length; index += 1) {
    const character = value[index];
    if (character === '"') {
      quoted = !quoted;
      continue;
    }
    if (/\s/.test(character) && !quoted) {
      if (token) tokens.push(token);
      token = "";
      continue;
    }
    token += character;
  }
  if (token) tokens.push(token);
  return tokens.some((value2) => value2.toLowerCase() === expected);
}

// extensions/Cyberpunk2077/src/launchOptions/prompt.ts
function buildRedmodLaunchOptionPrompt(missingUserCount) {
  const userText = missingUserCount === 1 ? "1 \u4E2A\u672C\u5730 Steam \u7528\u6237" : `${missingUserCount} \u4E2A\u672C\u5730 Steam \u7528\u6237`;
  return [
    '<div style="display:flex;flex-direction:column;gap:10px;text-align:left;">',
    `<strong>\u68C0\u6D4B\u5230 ${userText}\u5C1A\u672A\u914D\u7F6E REDmod \u542F\u52A8\u53C2\u6570\u3002</strong>`,
    `<code style="word-break:break-all;white-space:pre-wrap;">${REDMOD_STEAM_ARGUMENT}</code>`,
    "<span>\u786E\u8BA4\u540E\u4F1A\u5148\u5173\u95ED Steam\uFF0C\u518D\u53EA\u4E3A\u7F3A\u5C11\u8BE5\u53C2\u6570\u7684\u7528\u6237\u8FFD\u52A0\u542F\u52A8\u9879\uFF1B\u5DF2\u6709\u7684\u5176\u4ED6\u542F\u52A8\u53C2\u6570\u4F1A\u4FDD\u6301\u4E0D\u53D8\u3002</span>",
    "<small>Heybox \u4EE5\u540E\u4E0D\u4F1A\u81EA\u52A8\u5220\u9664\u8FD9\u4E2A\u53C2\u6570\u3002\u82E5\u6682\u4E0D\u6DFB\u52A0\uFF0C\u540E\u7EED REDmod \u6210\u529F\u90E8\u7F72\u65F6\u4ECD\u4F1A\u518D\u6B21\u63D0\u9192\u3002</small>",
    "</div>"
  ].join("");
}

// extensions/Cyberpunk2077/src/launchOptions/coordinator.ts
function responsePayload(response) {
  return response?.payload && typeof response.payload === "object" ? response.payload : {};
}
var RedmodSteamLaunchOptionCoordinator = class {
  constructor(context) {
    this.context = context;
  }
  async afterDeploy(entries) {
    if (!entries.some((entry) => entry.enabled)) return;
    const activePlatform = String(
      this.context.platform?.platform || ""
    ).trim().toLowerCase();
    if (activePlatform && activePlatform !== "steam") {
      const reason = `REDmod \u6A21\u7EC4\u5DF2\u90E8\u7F72\u5B8C\u6210\u3002\u5F53\u524D\u4E3A ${activePlatform === "epic" ? "Epic" : activePlatform} \u5E73\u53F0\uFF0C\u8BF7\u5728\u5BF9\u5E94\u542F\u52A8\u5668\uFF08\u5982 Epic Games Launcher \u8BBE\u7F6E \u2192 \u7BA1\u7406\u6E38\u620F \u2192 \u989D\u5916\u547D\u4EE4\u884C\u53C2\u6570\uFF09\u4E2D\u6DFB\u52A0 ${REDMOD_STEAM_ARGUMENT} \u540E\u542F\u52A8\u6E38\u620F\u3002`;
      const launchUtil = this.context.api?.util?.launch;
      if (typeof launchUtil?.guideLaunchArguments === "function") {
        await launchUtil.guideLaunchArguments({ args: REDMOD_STEAM_ARGUMENT, reason }).catch(() => void 0);
      } else {
        notify(this.context, "\u8BF7\u4E3A REDmod \u914D\u7F6E\u542F\u52A8\u53C2\u6570", reason, "info");
      }
      return;
    }
    try {
      const current = await this.context.api.util.steam.getLaunchOptions(GAME_ID);
      if (current.length === 0) {
        notify(
          this.context,
          "\u65E0\u6CD5\u914D\u7F6E Steam \u542F\u52A8\u9879",
          "\u6CA1\u6709\u627E\u5230\u53EF\u5199\u5165\u7684\u672C\u5730 Steam \u7528\u6237\u914D\u7F6E\uFF1BREDmod \u5DF2\u5B8C\u6210\u90E8\u7F72\uFF0C\u8BF7\u786E\u8BA4 Steam \u5DF2\u5728\u672C\u673A\u767B\u5F55\u540E\u91CD\u8BD5\u90E8\u7F72\u3002",
          "error"
        );
        return;
      }
      const missing2 = current.filter((entry) => !hasLaunchOptionArgument(entry.launchOptions));
      if (missing2.length === 0) return;
      const response = await this.context.api.util.ui.request({
        type: "steam_launch_options_confirm",
        title: "\u4E3A Cyberpunk 2077 \u6DFB\u52A0 REDmod \u542F\u52A8\u9879",
        content: buildRedmodLaunchOptionPrompt(missing2.length),
        confirm: { text: "\u6DFB\u52A0\u5E76\u91CD\u542F Steam", type: "primary", visible: true },
        cancel: { text: "\u6682\u4E0D\u6DFB\u52A0", type: "cancel", visible: true },
        requiresSteamClosed: true,
        relaunchSteamAfterWrite: true
      });
      if (!response?.confirmed) return;
      const payload = responsePayload(response);
      if (payload.steamClosed === false) {
        notify(this.context, "Steam \u672A\u5173\u95ED", "\u8BF7\u5B8C\u5168\u9000\u51FA Steam \u540E\uFF0C\u5728\u4E0B\u4E00\u6B21 REDmod \u90E8\u7F72\u65F6\u91CD\u8BD5\u3002", "error");
        return;
      }
      const ensured = await this.context.api.util.steam.ensureLaunchOptionArgument(GAME_ID, REDMOD_STEAM_ARGUMENT);
      const verified = await this.context.api.util.steam.getLaunchOptions(GAME_ID);
      const verifiedUserIds = new Set(verified.map((entry) => entry.userId));
      const success2 = ensured.failures.length === 0 && ensured.entries.length > 0 && verified.length === ensured.entries.length && current.every((entry) => verifiedUserIds.has(entry.userId)) && verified.every((entry) => hasLaunchOptionArgument(entry.launchOptions));
      if (!success2) {
        notify(
          this.context,
          "Steam \u542F\u52A8\u9879\u5199\u5165\u4E0D\u5B8C\u6574",
          "\u90E8\u5206\u672C\u5730 Steam \u7528\u6237\u672A\u80FD\u6DFB\u52A0 -modded\uFF1B\u5DF2\u6210\u529F\u5199\u5165\u7684\u7528\u6237\u4F1A\u4FDD\u6301\u4E0D\u53D8\uFF0C\u4E0B\u6B21 REDmod \u90E8\u7F72\u65F6\u5C06\u7EE7\u7EED\u8865\u5145\u7F3A\u5931\u7528\u6237\u3002",
          "error"
        );
        return;
      }
      notify(
        this.context,
        "Steam \u542F\u52A8\u9879\u5DF2\u8BBE\u7F6E",
        `\u5DF2\u4E3A\u7F3A\u5C11\u53C2\u6570\u7684 Steam \u7528\u6237\u6DFB\u52A0 ${REDMOD_STEAM_ARGUMENT}\uFF0C\u6B63\u5728\u91CD\u65B0\u6253\u5F00 Steam\u3002`,
        "success"
      );
      if (payload.relaunchSteam === false) return;
      const launchResponse = await this.context.api.util.steam.launchClient();
      const launchPayload = responsePayload(launchResponse);
      if (launchResponse?.confirmed && launchPayload.success !== false) return;
      notify(
        this.context,
        "Steam \u542F\u52A8\u5931\u8D25",
        String(launchPayload.error || "\u542F\u52A8\u9879\u5DF2\u5199\u5165\uFF0C\u4F46 Steam \u672A\u80FD\u81EA\u52A8\u542F\u52A8\uFF0C\u8BF7\u624B\u52A8\u6253\u5F00 Steam\u3002"),
        "error"
      );
    } catch (error) {
      notify(
        this.context,
        "Steam \u542F\u52A8\u9879\u914D\u7F6E\u5931\u8D25",
        error instanceof Error ? error.message : String(error),
        "error"
      );
    }
  }
};

// extensions/Cyberpunk2077/src/loadOrder/archive.ts
var import_promises = __toESM(require("fs/promises"));
var import_path4 = __toESM(require("path"));
var ARCHIVE_LOAD_ORDER_PROVIDER_ID = "archive";
function orderArchives(names, listed) {
  const byLower = new Map(names.map((name) => [name.toLowerCase(), name]));
  const ordered2 = [...new Set(listed.map((name) => byLower.get(name.toLowerCase())).filter((name) => !!name))];
  for (const name of names.filter((name2) => !ordered2.includes(name2)).sort()) {
    const before = ordered2.filter((other) => other < name).sort().pop();
    const after = [...ordered2].sort()[0];
    const index = before ? ordered2.indexOf(before) + 1 : after ? ordered2.indexOf(after) : 0;
    ordered2.splice(index, 0, name);
  }
  return ordered2;
}
async function diskArchives(gamePath) {
  try {
    return (await import_promises.default.readdir(import_path4.default.join(gamePath, PATHS.archive), { withFileTypes: true })).filter((entry) => entry.isFile() && /\.archive$/i.test(entry.name)).map((entry) => entry.name);
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}
async function deserializeArchiveLoadOrder(context) {
  const names = await diskArchives(context.gamePath);
  let listed;
  try {
    listed = (await import_promises.default.readFile(import_path4.default.join(context.gamePath, PATHS.archive, "modlist.txt"), "utf8")).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    listed = [];
  }
  const status = context.deploymentStatus;
  if (status && status !== "clean" && context.savedOrder.length) {
    listed = context.savedOrder.map((id) => id.replace(/^archive:/, ""));
  }
  const owners = /* @__PURE__ */ new Map();
  for (const mod of context.mods) {
    const paths = mod.deployedPaths || [];
    for (const target of paths) {
      const match = target.replace(/\\/g, "/").match(/^archive\/pc\/mod\/([^/]+\.archive)$/i);
      if (match) owners.set(match[1].toLowerCase(), mod.modKey);
    }
  }
  return orderArchives(names, listed).map((name) => {
    const ownerModKey = owners.get(name.toLowerCase()) || "";
    return { id: `archive:${name}`, ownerModKey, name, enabled: true, ...!ownerModKey ? { external: true } : {} };
  });
}
async function serializeArchiveLoadOrder(entries, context) {
  const names = entries.map((entry) => entry.name);
  const onDisk = await diskArchives(context.gamePath);
  if (names.length !== onDisk.length || names.some((name) => !onDisk.includes(name))) {
    throw new Error("Archive \u6587\u4EF6\u5DF2\u53D8\u5316\uFF0C\u8BF7\u5237\u65B0\u52A0\u8F7D\u987A\u5E8F\u540E\u91CD\u8BD5\u3002");
  }
  const target = import_path4.default.join(context.gamePath, PATHS.archive, "modlist.txt");
  if (names.every((name, index) => index === 0 || names[index - 1] <= name)) {
    await import_promises.default.rm(target, { force: true });
  } else {
    await atomicWrite(target, names.join("\r\n"));
  }
}
function registerArchiveLoadOrder(context) {
  const registration = {
    id: ARCHIVE_LOAD_ORDER_PROVIDER_ID,
    gameId: GAME_ID,
    title: "Archive \u52A0\u8F7D\u987A\u5E8F",
    usageInstructions: [
      "\u4EC5\u5217\u51FA archive/pc/mod \u4E0B\u5DF2\u90E8\u7F72\u7684\u76F4\u63A5 .archive \u6587\u4EF6\uFF0C\u5305\u62EC\u624B\u52A8\u5B89\u88C5\u6587\u4EF6\u3002",
      "\u8D8A\u9760\u524D\u4F18\u5148\u7EA7\u8D8A\u9AD8\uFF1BArchive \u4F18\u5148\u4E8E REDmod\u3002\u4E00\u822C\u4FDD\u6301\u9ED8\u8BA4 ASCII \u6587\u4EF6\u540D\u987A\u5E8F\u5373\u53EF\u3002",
      "\u6062\u590D\u6587\u4EF6\u540D\u987A\u5E8F\u540E\u4F1A\u79FB\u9664 modlist.txt\uFF1B\u65B0\u6587\u4EF6\u53CA\u91CD\u65B0\u542F\u7528\u6587\u4EF6\u8FDB\u5165\u5176\u5B57\u6BCD\u90BB\u4F4D\u3002"
    ],
    modTypes: Object.values(MOD_TYPE),
    allowExternalEntries: true,
    deserializeLoadOrder: deserializeArchiveLoadOrder,
    serializeLoadOrder: serializeArchiveLoadOrder
  };
  context.registerLoadOrder(registration);
}

// extensions/Cyberpunk2077/src/loadOrder/index.ts
function registerRedmodLoadOrder(context) {
  const launchOptions = new RedmodSteamLaunchOptionCoordinator(context);
  context.registerAttributeExtractor(100, extractRedmodAttributes);
  registerFomodRedmodAttributeExtractor(context);
  context.registerLoadOrder({
    id: REDMOD_LOAD_ORDER_PROVIDER_ID,
    gameId: GAME_ID,
    title: "REDmod \u52A0\u8F7D\u987A\u5E8F",
    usageInstructions: [
      "\u8D8A\u9760\u524D\u7684 REDmod \u4F18\u5148\u7EA7\u8D8A\u9AD8\u3002",
      "\u7981\u7528\u9879\u76EE\u4ECD\u4F1A\u4FDD\u7559\u4F4D\u7F6E\uFF0C\u4F46\u4E0D\u4F1A\u5199\u5165\u672C\u6B21 REDmod \u90E8\u7F72\u3002"
    ],
    modTypes: [MOD_TYPE.redmod, MOD_TYPE.multiTypeRedmod, MOD_TYPE.fomod],
    isModRelevant: isRedmodLoadOrderModRelevant,
    deserializeLoadOrder: deserializeRedmodLoadOrder,
    validate: validateRedmodLoadOrder,
    serializeLoadOrder: serializeAndDeployRedmods,
    onDidDeploy: (entries) => launchOptions.afterDeploy(entries)
  });
  context.registerExtensionAction(GAME_ID, "deployRedmods", () => context.api.loadOrder.deploy(REDMOD_LOAD_ORDER_PROVIDER_ID));
  registerArchiveLoadOrder(context);
}

// extensions/Cyberpunk2077/src/requirements/redmod.ts
async function fileExists2(context, filePath) {
  try {
    return Boolean((await context.api.util.fs.stat(filePath))?.isFile);
  } catch {
    return false;
  }
}
async function resolveGamePath(context) {
  const injected = context.platform?.gamePath;
  if (typeof injected === "string" && injected.trim()) return injected.trim();
  const helper = context.api?.util?.GameStoreHelper;
  const activePlatform = String(context.platform?.platform || "").trim().toLowerCase();
  if (typeof helper?.findByStore === "function") {
    const epicQueries = [
      { store: "epic", catalogNamespace: "77f2b98e2cef40c8a7437518bfac20e7" },
      { store: "epic", appName: "Ginger" }
    ];
    const steamQueries = [{ store: "steam", appId: GAME_ID }];
    const found = await helper.findByStore(activePlatform === "epic" ? [...epicQueries, ...steamQueries] : [...steamQueries, ...epicQueries]).catch(() => void 0);
    if (found?.gamePath) return String(found.gamePath);
  }
  return String((await context.api.util.GameStoreHelper.findByAppId(GAME_ID))?.gamePath || "");
}
async function getRedmodStatus(context, gamePath) {
  const resolvedGamePath = String(gamePath || await resolveGamePath(context));
  const join = context.api.util.path.join;
  const checks = resolvedGamePath ? await Promise.all([
    fileExists2(context, join(resolvedGamePath, REDMOD_PRELAUNCHER)),
    fileExists2(context, join(resolvedGamePath, REDMOD_DEPLOY_EXE)),
    fileExists2(context, join(resolvedGamePath, REDMOD_METADATA))
  ]) : [false, false, false];
  return {
    installed: checks[1] && checks[2],
    gamePath: resolvedGamePath,
    files: {
      prelauncher: checks[0],
      deployExecutable: checks[1],
      metadata: checks[2]
    }
  };
}
function createRedmodSteamPrerequisite(context) {
  return {
    id: "cyberpunk-redmod",
    steamAppId: REDMOD_STEAM_APP_ID,
    isRequired: ({ mods }) => (mods || []).some(isRedmodLoadOrderModRelevant),
    presentation: {
      title: "\u5B89\u88C5 REDmod",
      content: "REDmod \u662F Cyberpunk 2077 \u7684\u514D\u8D39\u5B98\u65B9 Mod \u5DE5\u5177 DLC\u3002\u8BF7\u5148\u5728 Steam \u4E2D\u5B8C\u6210\u5B89\u88C5\uFF0C\u7136\u540E\u8FD4\u56DE\u6B64\u5904\u91CD\u65B0\u68C0\u67E5\u3002\u666E\u901A\u975E REDmod \u6A21\u7EC4\u4ECD\u53EF\u7EE7\u7EED\u7BA1\u7406\u3002",
      imageUrl: REDMOD_STEAM_HEADER_IMAGE,
      installButtonText: "\u524D\u5F80 Steam \u5B89\u88C5",
      openingText: "\u6B63\u5728\u6253\u5F00 Steam\u2026",
      openFailedText: "\u65E0\u6CD5\u6253\u5F00 Steam \u5546\u5E97\u9875\u9762\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002",
      recheckButtonText: "\u91CD\u65B0\u68C0\u67E5",
      checkingText: "\u6B63\u5728\u68C0\u67E5 REDmod\u2026",
      notFoundText: "\u6682\u672A\u68C0\u6D4B\u5230 REDmod\u3002\u8BF7\u786E\u8BA4 Steam \u5DF2\u5B8C\u6210\u4E0B\u8F7D\u548C\u5B89\u88C5\uFF0C\u7136\u540E\u91CD\u65B0\u68C0\u67E5\u3002",
      checkFailedText: "\u68C0\u67E5 REDmod \u65F6\u53D1\u751F\u9519\u8BEF\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002"
    },
    check: async ({ gamePath }) => (await getRedmodStatus(context, gamePath)).installed
  };
}

// extensions/Cyberpunk2077/src/game.ts
var EPIC_CATALOG_NAMESPACES = ["77f2b98e2cef40c8a7437518bfac20e7"];
var EPIC_APP_NAMES = ["Ginger"];
function getActivePlatform(context) {
  const platform = context.platform?.platform;
  return typeof platform === "string" && platform.trim() ? platform.trim().toLowerCase() : "steam";
}
async function findGamePath(context, queryCtx) {
  const injectedQueryPath = typeof queryCtx?.gamePath === "string" ? queryCtx.gamePath.trim() : "";
  if (injectedQueryPath) return injectedQueryPath;
  const activeCtx = context.platform;
  if (typeof activeCtx?.gamePath === "string" && activeCtx.gamePath.trim()) {
    return activeCtx.gamePath.trim();
  }
  const helper = context.api?.util?.GameStoreHelper;
  const preferredPlatform = String(queryCtx?.platform || activeCtx?.platform || "").trim().toLowerCase();
  if (typeof helper?.findByStore === "function") {
    const steamQueries = [{ store: "steam", appId: GAME_ID }];
    const epicQueries = [
      ...EPIC_CATALOG_NAMESPACES.map((catalogNamespace) => ({ store: "epic", catalogNamespace })),
      ...EPIC_APP_NAMES.map((appName) => ({ store: "epic", appName }))
    ];
    const ordered2 = preferredPlatform === "epic" ? [...epicQueries, ...steamQueries] : [...steamQueries, ...epicQueries];
    try {
      const found = await helper.findByStore(ordered2);
      if (found?.gamePath) return found.gamePath;
    } catch {
    }
  }
  if (preferredPlatform === "epic") return void 0;
  return (await context.api.util.GameStoreHelper.findByAppId(GAME_ID))?.gamePath;
}
async function setup(context, gamePath) {
  await prepareRedmodDirectories(gamePath);
}
function registerCyberpunkGame(context) {
  const activePlatform = getActivePlatform(context);
  const isSteam = activePlatform === "steam";
  context.registerGame({
    id: GAME_ID,
    name: GAME_NAME,
    shortName: GAME_NAME,
    executable: EXECUTABLE,
    queryPath: (queryCtx) => findGamePath(context, queryCtx),
    requiredFiles: [EXECUTABLE],
    ...isSteam ? { steamPrerequisites: [createRedmodSteamPrerequisite(context)] } : {},
    setup: async (discovery) => setup(context, String(discovery?.path || discovery?.gamePath || "")),
    environment: { SteamAPPId: String(GAME_ID) },
    details: {
      steamAppId: GAME_ID,
      nexusGameDomainName: NEXUS_DOMAIN,
      customOpenModsPath: PATHS.archive,
      supportsSymlinks: false,
      mergeMods: true
    }
  });
  context.registerExtensionAction(GAME_ID, "getRedmodStatus", (gamePath) => getRedmodStatus(context, String(gamePath || "")));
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

// extensions/Cyberpunk2077/src/installers/shared.ts
function copy(file, destination = file.path) {
  return { type: "copy", source: file.source, destination };
}
function copySame(files) {
  return files.map((file) => copy(file));
}
function filesUnder(files, prefix) {
  return files.filter((file) => isUnder(file, prefix));
}
function extraDestination(input, file) {
  return `${PATHS.extras}/${input.pkg.packageName}/${file.path}`;
}
function findUnsafeUnmappedFiles(input, mapped) {
  return input.pkg.files.filter((file) => !mapped.has(file.source) && !EXTRA_FILE_EXTENSIONS.has(extname(file.path)));
}
async function finalizeMappedInstall(input, modTypeId, mapped, attributes = []) {
  const unsafeRemaining = findUnsafeUnmappedFiles(input, mapped);
  if (unsafeRemaining.length > 0) {
    return installFallback(
      input,
      `\u8BC6\u522B\u51FA\u7684\u5B89\u88C5\u89C4\u5219\u672A\u8986\u76D6 ${unsafeRemaining.length} \u4E2A\u6587\u4EF6\uFF08\u4F8B\u5982 ${basename(unsafeRemaining[0].path)}\uFF09\u3002\u4E3A\u907F\u514D\u9759\u9ED8\u4E22\u6587\u4EF6\uFF0C\u5C06\u6309\u538B\u7F29\u5305\u539F\u59CB\u7ED3\u6784\u5B89\u88C5\u3002`
    );
  }
  const instructions = input.pkg.files.map((file) => mapped.get(file.source) || copy(file, extraDestination(input, file)));
  return { modTypeId, instructions: [...attributes, ...instructions] };
}
async function installFallback(input, reason) {
  await confirmInstall(
    input.context,
    "\u672A\u8BC6\u522B\u7684 Cyberpunk 2077 Mod \u7ED3\u6784",
    `${reason ? `${reason}

` : ""}\u6B64 Mod \u5C06\u6309\u538B\u7F29\u5305\u4E2D\u7684\u76F8\u5BF9\u8DEF\u5F84\u90E8\u7F72\u5230\u6E38\u620F\u6839\u76EE\u5F55\u3002\u8BF7\u786E\u8BA4\u538B\u7F29\u5305\u672C\u8EAB\u5DF2\u7ECF\u4F7F\u7528\u6B63\u786E\u7684\u6E38\u620F\u76EE\u5F55\u7ED3\u6784\u3002`
  );
  return { modTypeId: MOD_TYPE.fallback, instructions: copySame(input.pkg.files) };
}
async function readText(input, file) {
  const fullPath = input.context.api.util.path.join(input.stagingPath, file.source);
  const result = await input.context.api.util.fs.readFile(fullPath, "utf8");
  return typeof result === "string" ? result : result.toString("utf8");
}
function mapInstruction(mapped, file, destination = file.path) {
  mapped.set(file.source, copy(file, destination));
}
function mapSame(mapped, files) {
  for (const file of files) mapInstruction(mapped, file);
}

// extensions/Cyberpunk2077/src/installers/amm.ts
var AMM_COLLAB_DIRS = [
  "Custom Appearances",
  "Custom Entities",
  "Custom Poses",
  "Custom Props"
];
var AMM_USER_DIRS = ["Decor", "Locations", "Scripts", "Themes"];
function isCanonicalAmm(file) {
  return isUnder(file, `${PATHS.amm}/Collabs`) || isUnder(file, `${PATHS.amm}/User`);
}
function isTopLevelAmmTree(file) {
  return isUnder(file, "Collabs") || isUnder(file, "User");
}
async function looseAmmDestination(input, file) {
  if (file.path.includes("/")) return null;
  const extension = extname(file.path);
  if (![".lua", ".json"].includes(extension)) return null;
  let text2;
  try {
    text2 = await readText(input, file);
  } catch {
    return null;
  }
  if (extension === ".lua") {
    const matchers = [
      [[/modder\s*=/i, /unique_identifier\s*=/i, /entity_id\s*=/i, /appearances\s*=/i], AMM_COLLAB_DIRS[0]],
      [[/modder\s*=/i, /unique_identifier\s*=/i, /entity_info\s*=/i], AMM_COLLAB_DIRS[1]],
      [[/modder\s*=/i, /category\s*=/i, /entity_path\s*=/i, /anims\s*=/i], AMM_COLLAB_DIRS[2]],
      [[/modder\s*=/i, /unique_identifier\s*=/i, /props\s*=/i], AMM_COLLAB_DIRS[3]]
    ];
    const found = matchers.find(([patterns]) => patterns.every((pattern) => pattern.test(text2)));
    return found ? `${PATHS.amm}/Collabs/${found[1]}/${basename(file.path)}` : null;
  }
  try {
    const value = JSON.parse(text2);
    const keys = new Set(Object.keys(value));
    const matchers = [
      [["name", "props", "lights"], AMM_USER_DIRS[0]],
      [["x", "y", "z"], AMM_USER_DIRS[1]],
      [["title", "actors"], AMM_USER_DIRS[2]],
      [["Text", "Border"], AMM_USER_DIRS[3]]
    ];
    const found = matchers.find(([required]) => required.every((key) => keys.has(key)));
    return found ? `${PATHS.amm}/User/${found[1]}/${basename(file.path)}` : null;
  } catch {
    return null;
  }
}
async function hasAmm(input) {
  if (input.pkg.files.some((file) => isCanonicalAmm(file) || isTopLevelAmmTree(file))) return true;
  for (const file of input.pkg.files) {
    if (await looseAmmDestination(input, file)) return true;
  }
  return false;
}
var ammCandidate = {
  id: "Appearance Menu Mod Content",
  modTypeId: MOD_TYPE.amm,
  matches: hasAmm,
  install: async (input) => {
    const mapped = /* @__PURE__ */ new Map();
    mapSame(mapped, input.pkg.files.filter(isCanonicalAmm));
    for (const file of input.pkg.files.filter(isTopLevelAmmTree)) {
      mapInstruction(mapped, file, `${PATHS.amm}/${file.path}`);
    }
    for (const file of input.pkg.files) {
      if (mapped.has(file.source)) continue;
      const destination = await looseAmmDestination(input, file);
      if (destination) mapInstruction(mapped, file, destination);
    }
    return finalizeMappedInstall(input, MOD_TYPE.amm, mapped);
  }
};

// extensions/Cyberpunk2077/src/installers/config.ts
var JSON_PROTECTED_PATHS = /* @__PURE__ */ new Set([
  ...Object.values(JSON_CANONICAL_PATHS).map((path6) => path6.toLowerCase()),
  "r6/config/settings/options.json",
  "r6/config/settings/platform/pc/options.json"
]);
function isJsonInProtectedTree(file) {
  return (isUnder(file, "engine/config") || isUnder(file, "r6/config")) && extname(file.path) === ".json";
}
function hasJsonConfig(files, canonicalOnly = false) {
  if (files.some((file) => JSON_PROTECTED_PATHS.has(file.lower) || isJsonInProtectedTree(file))) return true;
  if (canonicalOnly) return false;
  return files.some((file) => !file.path.includes("/") && [...Object.keys(JSON_CANONICAL_PATHS), "options.json"].includes(basename(file.lower)));
}
function mapJsonConfig(files, mapped) {
  let protectedFiles = false;
  let unresolved = false;
  for (const file of files) {
    if (JSON_PROTECTED_PATHS.has(file.lower)) {
      protectedFiles = true;
      mapInstruction(mapped, file);
      continue;
    }
    if (file.path.includes("/") || extname(file.path) !== ".json") continue;
    const name = basename(file.lower);
    const target = JSON_CANONICAL_PATHS[name];
    if (target) {
      protectedFiles = true;
      mapInstruction(mapped, file, target);
    } else if (name === "options.json") {
      unresolved = true;
    }
  }
  return { protected: protectedFiles, unresolved };
}
function xmlKind(file) {
  if (extname(file.path) !== ".xml") return null;
  if (dirname(file.lower) === PATHS.xmlConfig.toLowerCase()) {
    return XML_PROTECTED_NAMES.has(basename(file.lower)) ? "protected" : "canonical";
  }
  if (dirname(file.lower) === PATHS.xmlInput.toLowerCase()) return "mergeable";
  if (!file.path.includes("/") && XML_PROTECTED_NAMES.has(basename(file.lower))) return "toplevel";
  return null;
}
function hasXmlConfig(files, canonicalOnly = false) {
  return files.some((file) => {
    const kind = xmlKind(file);
    return kind !== null && (!canonicalOnly || kind !== "toplevel");
  });
}
function mapXmlConfig(files, mapped) {
  let protectedFiles = false;
  for (const file of files) {
    const kind = xmlKind(file);
    if (!kind) continue;
    if (kind === "protected" || kind === "toplevel") protectedFiles = true;
    mapInstruction(mapped, file, kind === "toplevel" ? `${PATHS.xmlConfig}/${basename(file.path)}` : file.path);
  }
  return { protected: protectedFiles };
}
function hasIni(files) {
  const hasIniFile = files.some((file) => extname(file.path) === ".ini");
  const belongsToScriptMod = files.some((file) => basename(file.lower) === "init.lua" || extname(file.path) === ".reds");
  return hasIniFile && !belongsToScriptMod && !files.some((file) => file.lower === "bin/x64/global.ini");
}
async function looksLikeReshade(input, ini2) {
  try {
    const text2 = (await readText(input, ini2)).slice(0, 16384);
    return /(^|\r?\n)\s*(Techniques|TechniqueSorting|PreprocessorDefinitions|TextureSearchPaths|EffectSearchPaths)\s*=/im.test(text2) || /(^|\r?\n)\s*\[(GENERAL|INPUT|STYLE)\]\s*$/im.test(text2);
  } catch {
    return false;
  }
}
var jsonConfig = {
  id: "JSON Config",
  modTypeId: MOD_TYPE.jsonConfig,
  matches: ({ pkg }) => hasJsonConfig(pkg.files),
  install: async (input) => {
    const mapped = /* @__PURE__ */ new Map();
    const state = mapJsonConfig(input.pkg.files, mapped);
    if (state.unresolved) {
      return installFallback(input, "\u9876\u5C42 options.json \u65E0\u6CD5\u53EF\u9760\u5224\u65AD\u5C5E\u4E8E r6/config/settings \u8FD8\u662F platform/pc\u3002");
    }
    if (mapped.size === 0) return finalizeMappedInstall(input, MOD_TYPE.jsonConfig, mapped);
    if (findUnsafeUnmappedFiles(input, mapped).length > 0) {
      return finalizeMappedInstall(input, MOD_TYPE.jsonConfig, mapped);
    }
    if (state.protected) {
      await confirmInstall(input.context, "\u5B89\u88C5\u53D7\u4FDD\u62A4\u7684 JSON \u914D\u7F6E", "\u8BE5 Mod \u4F1A\u8986\u76D6 Cyberpunk 2077 \u7684\u6838\u5FC3 JSON \u914D\u7F6E\u6587\u4EF6\u3002\u8BF7\u786E\u8BA4\u5176\u4E0E\u5F53\u524D\u6E38\u620F\u7248\u672C\u517C\u5BB9\u3002");
    }
    return finalizeMappedInstall(input, MOD_TYPE.jsonConfig, mapped);
  }
};
var xmlConfig = {
  id: "XML Config",
  modTypeId: MOD_TYPE.xmlConfig,
  matches: ({ pkg }) => hasXmlConfig(pkg.files),
  install: async (input) => {
    const mapped = /* @__PURE__ */ new Map();
    const state = mapXmlConfig(input.pkg.files, mapped);
    if (findUnsafeUnmappedFiles(input, mapped).length > 0) {
      return finalizeMappedInstall(input, MOD_TYPE.xmlConfig, mapped);
    }
    if (state.protected) {
      await confirmInstall(input.context, "\u5B89\u88C5\u53D7\u4FDD\u62A4\u7684 XML \u914D\u7F6E", "\u8BE5 Mod \u4F1A\u8986\u76D6 inputContexts\u3001inputUserMappings \u7B49\u8F93\u5165\u914D\u7F6E\u3002\u8BF7\u786E\u8BA4\u5176\u4E0E\u5F53\u524D\u6E38\u620F\u7248\u672C\u53CA\u5176\u4ED6\u8F93\u5165 Mod \u517C\u5BB9\u3002");
    }
    return finalizeMappedInstall(input, MOD_TYPE.xmlConfig, mapped);
  }
};
var ini = {
  id: "INI / ReShade",
  modTypeId: MOD_TYPE.ini,
  matches: ({ pkg }) => hasIni(pkg.files),
  install: async (input) => {
    const mapped = /* @__PURE__ */ new Map();
    const iniFiles = input.pkg.files.filter((file) => extname(file.path) === ".ini");
    const reshade = iniFiles.length > 0 && await looksLikeReshade(input, iniFiles[0]);
    for (const file of iniFiles) {
      mapInstruction(mapped, file, `${reshade ? PATHS.reshade : PATHS.iniConfig}/${basename(file.path)}`);
    }
    if (reshade) {
      for (const file of input.pkg.files) {
        const marker = "/reshade-shaders/";
        const index = `/${file.lower}`.indexOf(marker);
        if (index < 0) continue;
        const suffix = file.path.slice(index);
        mapInstruction(mapped, file, `${PATHS.reshade}/${suffix}`);
      }
    }
    return finalizeMappedInstall(input, MOD_TYPE.ini, mapped);
  }
};
var CONFIG_CANDIDATES = { ini, jsonConfig, xmlConfig };

// extensions/Cyberpunk2077/src/installers/core.ts
var REDSCRIPT_CURRENT = [
  "engine/config/base/scripts.ini",
  "engine/tools/scc.exe",
  "r6/config/cybercmd/scc.toml"
];
var REDSCRIPT_DEPRECATED = [
  "engine/config/base/scripts.ini",
  "engine/tools/scc.exe",
  "r6/scripts/redscript.toml"
];
var RED4EXT_BASE = ["red4ext/license.txt", "red4ext/red4ext.dll"];
var RED4EXT_CURRENT_EXTRA = "red4ext/third_party_licenses.txt";
var CYBERCAT_EXECUTABLE = "cp2077saveeditor.exe";
var CYBERCAT = [
  CYBERCAT_EXECUTABLE,
  "d3dcompiler_47_cor3.dll",
  "e_sqlite3.dll",
  "kraken.dll",
  "penimc_cor3.dll",
  "presentationnative_cor3.dll",
  "vcruntime140_cor3.dll",
  "wpfgfx_cor3.dll"
];
var CYBERSCRIPT = [
  "bin/x64/plugins/immersiveroleplayframework.asi",
  `${PATHS.cetMods}/quest_mod/init.lua`
];
function success(input, modTypeId) {
  return { modTypeId, instructions: copySame(input.pkg.files) };
}
function missing(name) {
  throw new Error(`${name} \u538B\u7F29\u5305\u770B\u8D77\u6765\u4E0D\u5B8C\u6574\uFF0C\u5DF2\u62D2\u7EDD\u6309\u6846\u67B6\u672C\u4F53\u5B89\u88C5\u3002`);
}
function strictCandidate(id, modTypeId, marker, required) {
  return {
    id,
    modTypeId,
    matches: ({ pkg }) => hasPath(pkg.files, marker),
    install: (input) => {
      if (!hasAllPaths(input.pkg.files, required)) missing(id);
      return success(input, modTypeId);
    }
  };
}
function markerCandidate(id, modTypeId, marker) {
  return {
    id,
    modTypeId,
    matches: ({ pkg }) => hasPath(pkg.files, marker),
    install: (input) => success(input, modTypeId)
  };
}
var coreCet = {
  id: "Core CET",
  modTypeId: MOD_TYPE.coreCet,
  matches: ({ pkg }) => hasPath(pkg.files, "bin/x64/plugins/cyber_engine_tweaks.asi"),
  install: (input) => success(input, MOD_TYPE.coreCet)
};
var coreRedscript = {
  id: "Core redscript",
  modTypeId: MOD_TYPE.coreRedscript,
  matches: ({ pkg }) => hasPath(pkg.files, "engine/tools/scc.exe"),
  install: async (input) => {
    if (hasAllPaths(input.pkg.files, REDSCRIPT_CURRENT)) return success(input, MOD_TYPE.coreRedscript);
    if (!hasAllPaths(input.pkg.files, REDSCRIPT_DEPRECATED)) missing("redscript");
    await confirmInstall(input.context, "\u65E7\u7248 redscript", "\u8BE5\u538B\u7F29\u5305\u4F7F\u7528\u5DF2\u5F03\u7528\u7684 redscript \u5E03\u5C40\uFF0C\u53EF\u80FD\u4E0D\u517C\u5BB9\u5F53\u524D\u6E38\u620F\u7248\u672C\u3002");
    return success(input, MOD_TYPE.coreRedscript);
  }
};
var coreRed4ext = {
  id: "Core RED4ext",
  modTypeId: MOD_TYPE.coreRed4ext,
  matches: ({ pkg }) => hasPath(pkg.files, "red4ext/red4ext.dll"),
  install: async (input) => {
    const files = input.pkg.files;
    const baseOk = hasAllPaths(files, RED4EXT_BASE);
    const current = baseOk && hasPath(files, RED4EXT_CURRENT_EXTRA) && (hasPath(files, "bin/x64/winmm.dll") || hasPath(files, "bin/x64/d3d11.dll"));
    const deprecated = baseOk && hasPath(files, "bin/x64/powrprof.dll");
    if (!current && !deprecated) missing("RED4ext");
    if (deprecated) {
      await confirmInstall(input.context, "\u65E7\u7248 RED4ext", "\u8BE5\u538B\u7F29\u5305\u4F7F\u7528 powrprof.dll \u6CE8\u5165\u65B9\u5F0F\uFF0C\u5DF2\u88AB RED4ext \u5F03\u7528\u3002");
    }
    return success(input, MOD_TYPE.coreRed4ext);
  }
};
var blockedCsvMerge = {
  id: "Deprecated CSVMerge",
  modTypeId: MOD_TYPE.fallback,
  matches: ({ pkg }) => hasPath(pkg.files, "csvmerge/csvmerge.cmd"),
  install: () => {
    throw new Error("CSVMerge \u5DF2\u5F03\u7528\uFF0C\u8BF7\u6539\u7528 TweakXL / ArchiveXL\u3002");
  }
};
var blockedWolvenKit = {
  id: "Deprecated WolvenKit CLI",
  modTypeId: MOD_TYPE.fallback,
  matches: ({ pkg }) => pkg.files.some((file) => file.lower === "wolvenkit cli/wolvenkit.cli.exe" || file.lower.startsWith("wolvenkit desktop/")),
  install: () => {
    throw new Error("WolvenKit CLI/Desktop \u4E0D\u80FD\u4F5C\u4E3A\u6E38\u620F Mod \u5B89\u88C5\u3002");
  }
};
var coreCyberCat = {
  id: "Core CyberCAT",
  modTypeId: MOD_TYPE.coreCyberCat,
  matches: ({ pkg }) => hasPath(pkg.files, CYBERCAT_EXECUTABLE),
  install: (input) => {
    if (!hasAllPaths(input.pkg.files, CYBERCAT)) missing("CyberCAT");
    notify(input.context, "CyberCAT \u5DF2\u5B89\u88C5", "CyberCAT \u662F\u72EC\u7ACB\u5DE5\u5177\uFF1B\u542F\u7528\u5E76\u90E8\u7F72\u540E\u8BF7\u4ECE\u6E38\u620F\u76EE\u5F55\u7684 CyberCAT \u6587\u4EF6\u5939\u624B\u52A8\u542F\u52A8\u3002", "info");
    return {
      modTypeId: MOD_TYPE.coreCyberCat,
      instructions: input.pkg.files.map((file) => copy(file, `${PATHS.cyberCat}/${file.path}`))
    };
  }
};
var CORE_CANDIDATES = [
  coreCet,
  coreRedscript,
  coreRed4ext,
  blockedCsvMerge,
  blockedWolvenKit,
  markerCandidate("Core Audioware", MOD_TYPE.coreAudioware, "red4ext/plugins/audioware/audioware.dll"),
  markerCandidate("Core TweakXL", MOD_TYPE.coreTweakXL, "red4ext/plugins/tweakxl/tweakxl.dll"),
  markerCandidate("Core ArchiveXL", MOD_TYPE.coreArchiveXL, "red4ext/plugins/archivexl/archivexl.dll"),
  markerCandidate("Core Input Loader", MOD_TYPE.coreInputLoader, "red4ext/plugins/input_loader/input_loader.dll"),
  markerCandidate("Core Mod Settings", MOD_TYPE.coreModSettings, "red4ext/plugins/mod_settings/mod_settings.dll"),
  coreCyberCat,
  markerCandidate("Core Appearance Menu Mod", MOD_TYPE.coreAmm, `${PATHS.amm}/init.lua`),
  strictCandidate("Core CyberScript", MOD_TYPE.coreCyberScript, CYBERSCRIPT[0], CYBERSCRIPT)
];

// extensions/Cyberpunk2077/src/installers/red4ext/safety.ts
var RED4EXT_RESERVED_DLL_DIRECTORY = "bin/x64";
function isDangerousRed4extDll(file) {
  if (extname(file.path) !== ".dll") return false;
  const directory = dirname(file.lower);
  const isReservedDirectory = directory === RED4EXT_RESERVED_DLL_DIRECTORY;
  const isReservedTopLevelName = directory === "" && RED4EXT_RESERVED_DLLS.has(basename(file.lower));
  return isReservedDirectory || isReservedTopLevelName;
}
function findDangerousRed4extDlls(files) {
  return files.filter(isDangerousRed4extDll);
}
function assertSafeRed4ext(files) {
  const dangerous = findDangerousRed4extDlls(files);
  if (dangerous.length === 0) return;
  throw new Error(`RED4ext Mod \u5305\u542B\u7981\u6B62\u8986\u76D6\u7684\u8FD0\u884C\u5E93 DLL\uFF1A${dangerous.map((file) => file.path).join(", ")}`);
}

// extensions/Cyberpunk2077/src/installers/gameplay.ts
var CET_PREFIX = `${PATHS.cetMods.toLowerCase()}/`;
var REDSCRIPT_PREFIX = `${PATHS.redscript.toLowerCase()}/`;
var RED4EXT_PREFIX = `${PATHS.red4extPlugins.toLowerCase()}/`;
function hasAsi(files) {
  return files.some((file) => isUnder(file, "bin/x64/plugins") && extname(file.path) === ".asi");
}
function hasCet(files) {
  return files.some((file) => {
    if (!file.lower.startsWith(CET_PREFIX)) return false;
    const relative = file.lower.slice(CET_PREFIX.length).split("/");
    return relative.length === 2 && relative[1] === "init.lua";
  });
}
function hasRedscript(files, canonicalOnly = false) {
  const hasScripts = files.some((file) => file.lower.startsWith(REDSCRIPT_PREFIX) && extname(file.path) === ".reds");
  const hasHints = files.some((file) => isUnder(file, PATHS.redscriptHints) && extname(file.path) === ".toml");
  const topLevel = !canonicalOnly && files.some((file) => !file.path.includes("/") && extname(file.path) === ".reds");
  return hasScripts || hasHints || topLevel || files.some((file) => isUnder(file, PATHS.redscriptStorages));
}
function hasTweakXL(files) {
  return files.some((file) => isUnder(file, PATHS.tweakXL) && [".yaml", ".yml"].includes(extname(file.path)));
}
function hasAudioware(files) {
  return files.some((file) => isUnder(file, PATHS.audioware) && [".yaml", ".yml", ".wav", ".ogg", ".mp3", ".flac"].includes(extname(file.path)));
}
function hasArchive(files, canonicalOnly = false) {
  return files.some((file) => {
    if (file.lower.startsWith("mods/")) return false;
    const archive2 = [".archive", ".xl"].includes(extname(file.path));
    return archive2 && (!canonicalOnly || isUnder(file, PATHS.archive) || isUnder(file, PATHS.legacyArchive));
  });
}
function dllFiles(files) {
  return files.filter((file) => extname(file.path) === ".dll");
}
function hasRed4ext(files, canonicalOnly = false) {
  if (hasPath(files, "red4ext/red4ext.dll")) return false;
  return dllFiles(files).some((file) => {
    if (canonicalOnly) return file.lower.startsWith(RED4EXT_PREFIX);
    return isDangerousRed4extDll(file) || file.lower.startsWith(RED4EXT_PREFIX) || !file.path.includes("/") || dirname(file.path).split("/").length === 1;
  });
}
function mapArchiveFiles(files, mapped) {
  for (const file of files) {
    if (file.lower.startsWith("mods/")) continue;
    const extension = extname(file.path);
    if (![".archive", ".xl"].includes(extension)) continue;
    if (isUnder(file, PATHS.archive)) {
      mapInstruction(mapped, file);
    } else if (isUnder(file, PATHS.legacyArchive)) {
      mapInstruction(mapped, file, `${PATHS.archive}/${relativeTo(file, PATHS.legacyArchive)}`);
    } else {
      mapInstruction(mapped, file, `${PATHS.archive}/${file.path}`);
    }
  }
}
function mapCetFiles(files, mapped) {
  mapSame(mapped, filesUnder(files, PATHS.cetMods));
}
function mapRedscriptFiles(input, mapped, canonicalOnly = false) {
  const scripts = filesUnder(input.pkg.files, PATHS.redscript);
  const hasDirectReds = scripts.some((file) => dirname(file.lower) === PATHS.redscript.toLowerCase() && extname(file.path) === ".reds");
  for (const file of scripts) {
    const destination = hasDirectReds ? `${PATHS.redscript}/${input.pkg.packageName}/${relativeTo(file, PATHS.redscript)}` : file.path;
    mapInstruction(mapped, file, destination);
  }
  mapSame(mapped, filesUnder(input.pkg.files, PATHS.redscriptHints).filter((file) => extname(file.path) === ".toml"));
  mapSame(mapped, filesUnder(input.pkg.files, PATHS.redscriptStorages));
  if (!canonicalOnly) {
    const topLevelReds = input.pkg.files.filter((file) => !file.path.includes("/") && extname(file.path) === ".reds");
    if (topLevelReds.length > 0) {
      for (const file of input.pkg.files) {
        if (isUnder(file, PATHS.redscriptHints) || isUnder(file, PATHS.redscriptStorages)) continue;
        mapInstruction(mapped, file, `${PATHS.redscript}/${input.pkg.packageName}/${file.path}`);
      }
    }
  }
}
function mapTweakXLFiles(files, mapped) {
  for (const file of filesUnder(files, PATHS.tweakXL)) {
    if ([".yaml", ".yml"].includes(extname(file.path))) mapInstruction(mapped, file);
  }
}
function mapAudiowareFiles(files, mapped) {
  for (const file of filesUnder(files, PATHS.audioware)) {
    if ([".yaml", ".yml", ".wav", ".ogg", ".mp3", ".flac"].includes(extname(file.path))) mapInstruction(mapped, file);
  }
}
function mapRed4extFiles(input, mapped, canonicalOnly = false) {
  const files = input.pkg.files;
  try {
    assertSafeRed4ext(files);
  } catch (error) {
    notify(input.context, "\u5DF2\u963B\u6B62\u5371\u9669\u7684 RED4ext DLL", String(error?.message || error), "error");
    throw error;
  }
  const underBase = filesUnder(files, PATHS.red4extPlugins);
  const directDll = underBase.some((file) => dirname(file.lower) === PATHS.red4extPlugins.toLowerCase() && extname(file.path) === ".dll");
  if (underBase.length > 0) {
    for (const file of underBase) {
      const destination = directDll ? `${PATHS.red4extPlugins}/${input.pkg.packageName}/${relativeTo(file, PATHS.red4extPlugins)}` : file.path;
      mapInstruction(mapped, file, destination);
    }
    return;
  }
  if (canonicalOnly) return;
  const topLevelDll = files.some((file) => !file.path.includes("/") && extname(file.path) === ".dll");
  if (topLevelDll) {
    for (const file of files) {
      mapInstruction(mapped, file, `${PATHS.red4extPlugins}/${input.pkg.packageName}/${file.path}`);
    }
    return;
  }
  const dllRoots = new Set(
    dllFiles(files).filter((file) => dirname(file.path).split("/").length === 1).map((file) => file.path.split("/")[0])
  );
  if (dllRoots.size === 1) {
    const root = [...dllRoots][0];
    for (const file of files.filter((entry) => entry.path === root || entry.path.startsWith(`${root}/`))) {
      mapInstruction(mapped, file, `${PATHS.red4extPlugins}/${file.path}`);
    }
  }
}
var asi = {
  id: "ASI",
  modTypeId: MOD_TYPE.asi,
  matches: ({ pkg }) => hasAsi(pkg.files),
  install: async (input) => {
    const mapped = /* @__PURE__ */ new Map();
    mapSame(mapped, filesUnder(input.pkg.files, "bin/x64/plugins"));
    return finalizeMappedInstall(input, MOD_TYPE.asi, mapped);
  }
};
var red4ext = {
  id: "RED4ext Mod",
  modTypeId: MOD_TYPE.red4ext,
  matches: ({ pkg }) => hasRed4ext(pkg.files),
  install: async (input) => {
    const mapped = /* @__PURE__ */ new Map();
    mapRed4extFiles(input, mapped);
    return finalizeMappedInstall(input, MOD_TYPE.red4ext, mapped);
  }
};
var cet = {
  id: "CET Mod",
  modTypeId: MOD_TYPE.cet,
  matches: ({ pkg }) => hasCet(pkg.files),
  install: async (input) => {
    const mapped = /* @__PURE__ */ new Map();
    mapCetFiles(input.pkg.files, mapped);
    return finalizeMappedInstall(input, MOD_TYPE.cet, mapped);
  }
};
var redscript = {
  id: "redscript Mod",
  modTypeId: MOD_TYPE.redscript,
  matches: ({ pkg }) => hasRedscript(pkg.files),
  install: async (input) => {
    const mapped = /* @__PURE__ */ new Map();
    mapRedscriptFiles(input, mapped);
    return finalizeMappedInstall(input, MOD_TYPE.redscript, mapped);
  }
};
var audioware = {
  id: "Audioware Mod",
  modTypeId: MOD_TYPE.audioware,
  matches: ({ pkg }) => hasAudioware(pkg.files),
  install: async (input) => {
    const mapped = /* @__PURE__ */ new Map();
    mapAudiowareFiles(input.pkg.files, mapped);
    return finalizeMappedInstall(input, MOD_TYPE.audioware, mapped);
  }
};
var tweakXL = {
  id: "TweakXL Mod",
  modTypeId: MOD_TYPE.tweakXL,
  matches: ({ pkg }) => hasTweakXL(pkg.files),
  install: async (input) => {
    const mapped = /* @__PURE__ */ new Map();
    mapTweakXLFiles(input.pkg.files, mapped);
    return finalizeMappedInstall(input, MOD_TYPE.tweakXL, mapped);
  }
};
var archive = {
  id: "Archive / ArchiveXL Mod",
  modTypeId: MOD_TYPE.archive,
  matches: ({ pkg }) => hasArchive(pkg.files),
  install: async (input) => {
    const mapped = /* @__PURE__ */ new Map();
    mapArchiveFiles(input.pkg.files, mapped);
    const destinations = [...mapped.values()].filter((item) => item.type === "copy").map((item) => item.destination.toLowerCase());
    const nested = destinations.some((destination) => destination.slice(`${PATHS.archive}/`.length).includes("/"));
    const nestedXl = destinations.some((destination) => destination.endsWith(".xl") && destination.slice(`${PATHS.archive}/`.length).includes("/"));
    if (nested || nestedXl) {
      notify(
        input.context,
        "Archive Mod \u8DEF\u5F84\u9700\u8981\u68C0\u67E5",
        "\u6B64\u538B\u7F29\u5305\u4F1A\u5728 archive/pc/mod \u4E0B\u4FDD\u7559\u5B50\u76EE\u5F55\uFF1BCyberpunk 2077 \u6216 ArchiveXL \u4E0D\u4E00\u5B9A\u4F1A\u52A0\u8F7D\u8BE5\u5E03\u5C40\u3002"
      );
    }
    return finalizeMappedInstall(input, MOD_TYPE.archive, mapped);
  }
};
var GAMEPLAY_CANDIDATES = { asi, red4ext, cet, redscript, audioware, tweakXL, archive };

// extensions/Cyberpunk2077/src/installers/redmod.ts
function hasRedmod(files, canonicalOnly = false) {
  return hasRedmodInfo(files, canonicalOnly);
}
async function mapRedmods(input, mapped, canonicalOnly = false) {
  const roots = await findRedmodRoots(input.pkg, (file) => readText(input, file), canonicalOnly);
  if (roots.length === 0) return [];
  for (const root of roots) {
    const rootFiles = validateRedmodRoot(input.pkg, root);
    for (const file of rootFiles) {
      const relative = relativeFromRedmodRoot(file, root.sourceRoot) || basename(file.path);
      mapInstruction(mapped, file, `${root.destinationRoot}/${relative}`);
    }
  }
  console.log("[Cyberpunk2077][REDmod] REDmod install instructions created", {
    packageName: input.pkg.packageName,
    redmods: metadataFromRoots(roots)
  });
  return [
    { type: "attribute", key: "cyberpunkRedmodInfo", value: metadataFromRoots(roots) },
    { type: "attribute", key: "cyberpunkRedmodRequiresDeploy", value: true },
    { type: "attribute", key: "cyberpunkRedmodEmptySoundDirs", value: emptySoundDirectories(roots) }
  ];
}
var redmodCandidate = {
  id: "REDmod",
  modTypeId: MOD_TYPE.redmod,
  matches: ({ pkg }) => hasRedmod(pkg.files),
  install: async (input) => {
    const mapped = /* @__PURE__ */ new Map();
    const attributes = await mapRedmods(input, mapped);
    return finalizeMappedInstall(input, MOD_TYPE.redmod, mapped, attributes);
  }
};

// extensions/Cyberpunk2077/src/installers/multitype.ts
function detectedKinds(input) {
  const files = input.pkg.files;
  return [
    hasArchive(files, true) && "archive",
    hasAudioware(files) && "audioware",
    hasJsonConfig(files, true) && "json",
    hasXmlConfig(files, true) && "xml",
    hasCet(files) && "cet",
    hasRedmod(files, true) && "redmod",
    hasRedscript(files, true) && "redscript",
    hasRed4ext(files, true) && "red4ext",
    hasTweakXL(files) && "tweak-xl"
  ].filter((value) => Boolean(value));
}
var multiTypeCandidate = {
  id: "Multi-type Mod",
  modTypeId: MOD_TYPE.multiType,
  matches: (input) => detectedKinds(input).length >= 2,
  install: async (input) => {
    const kinds = detectedKinds(input);
    const mapped = /* @__PURE__ */ new Map();
    const attributes = [
      { type: "attribute", key: "cyberpunkModKinds", value: kinds }
    ];
    if (kinds.includes("archive")) mapArchiveFiles(input.pkg.files, mapped);
    if (kinds.includes("audioware")) mapAudiowareFiles(input.pkg.files, mapped);
    if (kinds.includes("cet")) mapCetFiles(input.pkg.files, mapped);
    if (kinds.includes("redscript")) mapRedscriptFiles(input, mapped, true);
    if (kinds.includes("red4ext")) mapRed4extFiles(input, mapped, true);
    if (kinds.includes("tweak-xl")) mapTweakXLFiles(input.pkg.files, mapped);
    let protectedConfig = false;
    let unresolvedConfig = false;
    if (kinds.includes("json")) {
      const state = mapJsonConfig(input.pkg.files, mapped);
      unresolvedConfig ||= state.unresolved;
      protectedConfig ||= state.protected;
    }
    if (kinds.includes("xml")) {
      protectedConfig ||= mapXmlConfig(input.pkg.files, mapped).protected;
    }
    if (kinds.includes("redmod")) {
      attributes.push(...await mapRedmods(input, mapped, true));
    }
    if (unresolvedConfig || findUnsafeUnmappedFiles(input, mapped).length > 0) {
      return finalizeMappedInstall(
        input,
        kinds.includes("redmod") ? MOD_TYPE.multiTypeRedmod : MOD_TYPE.multiType,
        mapped,
        attributes
      );
    }
    if (protectedConfig) {
      await confirmInstall(input.context, "\u5B89\u88C5\u53D7\u4FDD\u62A4\u7684\u6E38\u620F\u914D\u7F6E", "\u8BE5 Multi-type Mod \u4F1A\u8986\u76D6 Cyberpunk 2077 \u7684 JSON/XML \u6838\u5FC3\u914D\u7F6E\u3002");
    }
    return finalizeMappedInstall(
      input,
      kinds.includes("redmod") ? MOD_TYPE.multiTypeRedmod : MOD_TYPE.multiType,
      mapped,
      attributes
    );
  }
};

// extensions/Cyberpunk2077/src/installers/preset.ts
var CYBERCAT_KEYS = [
  "DataExists",
  "Unknown1",
  "UnknownFirstBytes",
  "FirstSection",
  "SecondSection",
  "ThirdSection",
  "StringTriples"
];
async function presetDestination(input, file) {
  if (isUnder(file, PATHS.cyberCatPresets) || isUnder(file, PATHS.appearancePresets)) return file.path;
  let text2;
  try {
    text2 = await readText(input, file);
  } catch {
    return null;
  }
  try {
    const value = JSON.parse(text2);
    if (CYBERCAT_KEYS.every((key) => Object.prototype.hasOwnProperty.call(value, key))) {
      return `${PATHS.cyberCatPresets}/${basename(file.path)}`;
    }
  } catch {
  }
  if (/LocKey#14444638123505366956:\d+/.test(text2)) {
    return `${PATHS.appearancePresets}/female/${basename(file.path)}`;
  }
  if (/LocKey#\d+:\d+/.test(text2)) {
    return `${PATHS.appearancePresets}/male/${basename(file.path)}`;
  }
  return null;
}
function presetFiles(files) {
  return files.filter((file) => extname(file.path) === ".preset");
}
var presetCandidate = {
  id: "Character Preset",
  modTypeId: MOD_TYPE.preset,
  matches: ({ pkg }) => presetFiles(pkg.files).length > 0,
  install: async (input) => {
    const mapped = /* @__PURE__ */ new Map();
    for (const file of presetFiles(input.pkg.files)) {
      const destination = await presetDestination(input, file);
      if (destination) mapInstruction(mapped, file, destination);
    }
    return finalizeMappedInstall(input, MOD_TYPE.preset, mapped);
  }
};

// extensions/Cyberpunk2077/src/installers/pipeline.ts
var PIPELINE = [
  ...CORE_CANDIDATES,
  GAMEPLAY_CANDIDATES.asi,
  multiTypeCandidate,
  GAMEPLAY_CANDIDATES.red4ext,
  redmodCandidate,
  ammCandidate,
  GAMEPLAY_CANDIDATES.cet,
  GAMEPLAY_CANDIDATES.redscript,
  GAMEPLAY_CANDIDATES.audioware,
  GAMEPLAY_CANDIDATES.tweakXL,
  CONFIG_CANDIDATES.ini,
  CONFIG_CANDIDATES.jsonConfig,
  CONFIG_CANDIDATES.xmlConfig,
  presetCandidate,
  GAMEPLAY_CANDIDATES.archive
];
function testCyberpunkPackage(_files, gameId) {
  return { supported: Number(gameId) === GAME_ID };
}
async function installCyberpunkPackage(context, files, stagingPath = "", options) {
  const input = { context, pkg: preparePackage(files, options?.mod), stagingPath };
  if (input.pkg.files.length === 0) throw new Error("Mod archive does not contain installable files.");
  for (const candidate of PIPELINE) {
    if (await candidate.matches(input)) return candidate.install(input);
  }
  return installFallback(input);
}

// extensions/Cyberpunk2077/src/modTypes.ts
function isCyberpunk(gameId) {
  return Number(gameId) === GAME_ID;
}
function registerType(context, typeId2, priority) {
  context.registerModType(
    typeId2,
    priority,
    isCyberpunk,
    () => "{gamePath}",
    () => false,
    { name: MOD_TYPE_NAMES[typeId2] }
  );
}
function registerCyberpunkModTypes(context) {
  const orderedTypes = Object.values(MOD_TYPE).filter((typeId2) => typeId2 !== MOD_TYPE.fomod);
  orderedTypes.forEach((typeId2, index) => registerType(context, typeId2, 200 - index));
  registerFomodInstaller(context, {
    gameId: GAME_ID,
    typeId: MOD_TYPE.fomod,
    priority: 100,
    name: MOD_TYPE_NAMES[MOD_TYPE.fomod]
  });
  context.registerInstaller(
    MOD_TYPE.pipeline,
    30,
    testCyberpunkPackage,
    (files, stagingPath, options) => installCyberpunkPackage(context, files, stagingPath, options)
  );
}

// extensions/Cyberpunk2077/src/deploymentDirectories.ts
var import_promises2 = __toESM(require("fs/promises"));
var import_path5 = __toESM(require("path"));
var FRAMEWORK_DIRECTORIES = {
  [MOD_TYPE.coreAudioware]: PATHS.audioware,
  [MOD_TYPE.coreTweakXL]: PATHS.tweakXL,
  [MOD_TYPE.coreInputLoader]: PATHS.xmlInput
};
async function prepareDeploymentDirectories(payload) {
  const gamePath = String(payload.gamePath || "");
  if (!gamePath) return;
  const frameworkDirectory = FRAMEWORK_DIRECTORIES[String(payload.modType || "")];
  const mod = payload.mod;
  const declared = mod?.metaInfo?.cyberpunkRedmodEmptySoundDirs;
  const sounds = Array.isArray(declared) ? declared.filter((value) => {
    if (typeof value !== "string") return false;
    const match = value.match(/^mods\/([^/\\:]+)\/customSounds$/);
    return Boolean(match && !/[. ]$/.test(match[1]));
  }) : [];
  await Promise.all([...sounds, ...frameworkDirectory ? [frameworkDirectory] : []].map((relative) => import_promises2.default.mkdir(import_path5.default.join(gamePath, relative), { recursive: true })));
}
function registerDeploymentDirectories(context) {
  context.registerManagedDeploymentHook("afterEnable", {}, prepareDeploymentDirectories);
}

// extensions/Cyberpunk2077/src/index.ts
async function main(context) {
  registerCyberpunkGame(context);
  registerCyberpunkModTypes(context);
  registerRedmodLoadOrder(context);
  registerDeploymentDirectories(context);
  return true;
}
var src_default = main;
