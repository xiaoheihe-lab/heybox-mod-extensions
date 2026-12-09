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

// extensions/Mewgenics/index.ts
var index_exports = {};
__export(index_exports, {
  DLLS_MANIFEST_NAME: () => DLLS_MANIFEST_NAME,
  DLLS_MANIFEST_RELPATH: () => DLLS_MANIFEST_RELPATH,
  DLL_TYPE_ID: () => DLL_TYPE_ID,
  EXECUTABLE: () => EXECUTABLE,
  GAME_ID: () => GAME_ID,
  GAME_NAME: () => GAME_NAME,
  HYBRID_TYPE_ID: () => HYBRID_TYPE_ID,
  LAUNCH_TOOL_ID: () => LAUNCH_TOOL_ID,
  LOADER_CONFIG: () => LOADER_CONFIG,
  LOADER_DLL: () => LOADER_DLL,
  LOADER_TYPE_ID: () => LOADER_TYPE_ID,
  MEWJECTOR_REQUIRED_MOD_ID: () => MEWJECTOR_REQUIRED_MOD_ID,
  MODPATHS_MANIFEST_NAME: () => MODPATHS_MANIFEST_NAME,
  MODPATHS_MANIFEST_RELPATH: () => MODPATHS_MANIFEST_RELPATH,
  MODS_DIR: () => MODS_DIR,
  MULTI_MOD_ARCHIVE_ERROR: () => MULTI_MOD_ARCHIVE_ERROR,
  RESOURCE_TYPE_ID: () => RESOURCE_TYPE_ID,
  createInstallers: () => createInstallers,
  default: () => main,
  mergeDllsFragments: () => mergeDllsFragments,
  mergeModPathsFragments: () => mergeModPathsFragments,
  naturalCompare: () => naturalCompare,
  parseDllsManifest: () => parseDllsManifest,
  parseModPathsManifest: () => parseModPathsManifest,
  registerMewgenics: () => registerMewgenics,
  sanitizeModFolderName: () => sanitizeModFolderName,
  serializeDllsFragment: () => serializeDllsFragment,
  serializeModPathsFragment: () => serializeModPathsFragment
});
module.exports = __toCommonJS(index_exports);

// extensions/Mewgenics/src/manifest.ts
var MODPATHS_MANIFEST_NAME = ".heybox-mewgenics-modpaths.json";
var DLLS_MANIFEST_NAME = ".heybox-mewgenics-dlls.json";
var MODPATHS_MANIFEST_RELPATH = `mods/${MODPATHS_MANIFEST_NAME}`;
var DLLS_MANIFEST_RELPATH = `mods/${DLLS_MANIFEST_NAME}`;
function naturalCompare(a, b) {
  return a.localeCompare(b, "zh-CN", { numeric: true, sensitivity: "base" }) || a.localeCompare(b);
}
function isSafeSingleSegment(name) {
  if (typeof name !== "string" || !name || name === "." || name === "..") return false;
  return !/[\\/:*?"<>|\u0000-\u001f]/.test(name);
}
function serializeModPathsFragment(mods) {
  const payload = {
    schemaVersion: 1,
    mods: mods.filter((entry) => isSafeSingleSegment(entry.name)).map((entry) => ({ name: entry.name, hasModInfo: Boolean(entry.hasModInfo) }))
  };
  return `${JSON.stringify(payload, null, 2)}
`;
}
function parseModPathsManifest(raw) {
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.schemaVersion !== 1 || !Array.isArray(parsed.mods)) return [];
    const result = [];
    for (const item of parsed.mods) {
      if (item && typeof item === "object" && isSafeSingleSegment(item.name)) {
        result.push({
          name: item.name,
          hasModInfo: Boolean(item.hasModInfo)
        });
      }
    }
    return result;
  } catch {
    return [];
  }
}
function mergeModPathsFragments(fragments) {
  const byKey = /* @__PURE__ */ new Map();
  for (const raw of fragments) {
    for (const entry of parseModPathsManifest(raw)) {
      const key = entry.name.toLowerCase();
      const existing = byKey.get(key);
      if (existing) {
        existing.hasModInfo = existing.hasModInfo || entry.hasModInfo;
      } else {
        byKey.set(key, { ...entry });
      }
    }
  }
  const merged = [...byKey.values()].sort((a, b) => naturalCompare(a.name, b.name));
  return serializeModPathsFragment(merged);
}
function serializeDllsFragment(dlls) {
  const payload = {
    schemaVersion: 1,
    dlls: dlls.filter(isSafeSingleSegment)
  };
  return `${JSON.stringify(payload, null, 2)}
`;
}
function parseDllsManifest(raw) {
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.schemaVersion !== 1 || !Array.isArray(parsed.dlls)) return [];
    return parsed.dlls.filter(isSafeSingleSegment);
  } catch {
    return [];
  }
}
function mergeDllsFragments(fragments) {
  const byKey = /* @__PURE__ */ new Map();
  for (const raw of fragments) {
    for (const dll of parseDllsManifest(raw)) {
      const key = dll.toLowerCase();
      if (!byKey.has(key)) byKey.set(key, dll);
    }
  }
  const merged = [...byKey.values()].sort(naturalCompare);
  return serializeDllsFragment(merged);
}

// extensions/Mewgenics/src/adapter.ts
var GAME_ID = 686060;
var GAME_NAME = "Mewgenics";
var EXECUTABLE = "Mewgenics.exe";
var MODS_DIR = "mods";
var LOADER_DLL = "version.dll";
var LOADER_CONFIG = "chainloader.ini";
var MEWJECTOR_REQUIRED_MOD_ID = void 0;
var LOADER_TYPE_ID = `${GAME_ID}-loader`;
var HYBRID_TYPE_ID = `${GAME_ID}-hybrid`;
var DLL_TYPE_ID = `${GAME_ID}-dll`;
var RESOURCE_TYPE_ID = `${GAME_ID}-resource`;
var LAUNCH_TOOL_ID = `mewgenics-modded-launch-${GAME_ID}`;
var MULTI_MOD_ARCHIVE_ERROR = "\u68C0\u6D4B\u5230\u591A\u6A21\u7EC4\u5408\u96C6\u538B\u7F29\u5305\uFF0C\u8BF7\u89E3\u538B\u540E\u6309\u5355\u4E2A\u6A21\u7EC4\u5206\u522B\u5BFC\u5165";
var EXCLUDED_SYSTEM_DLLS = /* @__PURE__ */ new Set([
  "version.dll",
  "steam_api64.dll",
  "steam_api.dll",
  "d3d9.dll",
  "d3d11.dll",
  "dxgi.dll",
  "dinput8.dll",
  "winmm.dll",
  "vcruntime140.dll",
  "vcruntime140_1.dll",
  "msvcp140.dll",
  "ucrtbase.dll",
  "zlib1.dll",
  "libcrypto-3.dll",
  "libssl-3.dll"
]);
var RESOURCE_DIRS = /* @__PURE__ */ new Set(["data", "swfs", "textures", "item_pools", "audio", "shaders"]);
var RESOURCE_EXACT_FILES = /* @__PURE__ */ new Set(["modinfo.gon"]);
var RESOURCE_EXT_RE = /\.(?:gon(?:\.(?:patch|merge|append))?|csv(?:\.append)?|swf)$/i;
var FLAT_DLL_IGNORED_FILES = /* @__PURE__ */ new Set([
  "description.json",
  "info.json",
  "manifest.json",
  "modinfo.gon"
]);
var WINDOWS_RESERVED_NAMES = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;
function fileBasename(filePath) {
  return filePath.slice(filePath.lastIndexOf("/") + 1);
}
function parentPrefix(filePath) {
  const index = filePath.lastIndexOf("/");
  return index >= 0 ? filePath.slice(0, index + 1) : "";
}
function archiveFiles(input) {
  return input.filter((file) => !/[\\/]$/.test(file)).map((source) => {
    const normalized = source.replace(/\\/g, "/").replace(/^\.\//, "");
    const parts = normalized.split("/");
    if (!normalized || parts.some((part) => !part || part === "." || part === ".." || /[:\u0000-\u001f]/.test(part))) {
      throw new Error(`Unsafe archive path: ${source}`);
    }
    return { source, path: normalized };
  });
}
function isIgnoredMetaFile(file) {
  const parts = file.path.split("/");
  const baseLower = fileBasename(file.path).toLowerCase();
  if (parts.some((part) => {
    const lower = part.toLowerCase();
    return lower === "fomod" || lower === "__macosx" || lower === ".git";
  })) {
    return true;
  }
  return baseLower === "vortex_override_instructions.json" || baseLower === ".ds_store" || baseLower === "thumbs.db" || baseLower === ".gitignore" || baseLower === ".gitattributes";
}
function isFlatDocFile(filePath) {
  return /^(?:readme|license|changelog|notice|third_party_notices)(?:\.[^.]+)?$/i.test(fileBasename(filePath));
}
function isExcludedSystemDll(fileNameLower) {
  return EXCLUDED_SYSTEM_DLLS.has(fileNameLower) || fileNameLower.startsWith("api-ms-win-");
}
function isUserModDll(file) {
  const name = fileBasename(file.path).toLowerCase();
  if (!name.endsWith(".dll")) return false;
  return !isExcludedSystemDll(name);
}
function commonDirectoryPrefix(paths) {
  if (!paths.length) return "";
  const split = paths.map((p) => p.split("/").filter(Boolean));
  const first = split[0];
  let len = 0;
  while (len < first.length && split.every((parts) => parts[len]?.toLowerCase() === first[len].toLowerCase())) {
    len++;
  }
  return len ? `${first.slice(0, len).join("/")}/` : "";
}
function loaderAnchor(files) {
  const loaders = files.filter((file) => fileBasename(file.path).toLowerCase() === LOADER_DLL);
  if (!loaders.length) return void 0;
  const roots = [...new Set(loaders.map((file) => parentPrefix(file.path)))];
  if (roots.length > 1) {
    throw new Error("Multiple Mewjector packages: select one package before installing");
  }
  return roots[0];
}
function userDllAnchor(files) {
  const dlls = files.filter(isUserModDll);
  if (!dlls.length) return void 0;
  const byName = /* @__PURE__ */ new Map();
  for (const dll of dlls) {
    const key = fileBasename(dll.path).toLowerCase();
    const set = byName.get(key) || /* @__PURE__ */ new Set();
    set.add(parentPrefix(dll.path).toLowerCase());
    byName.set(key, set);
  }
  for (const dirs of byName.values()) {
    if (dirs.size > 1) {
      throw new Error("Multiple DLL mod variants: select one variant before installing");
    }
  }
  const dirPrefixes = [...new Set(dlls.map((dll) => parentPrefix(dll.path)))];
  const prefix = commonDirectoryPrefix(dirPrefixes);
  const depths = dlls.map((dll) => dll.path.slice(prefix.length).split("/").length);
  const minDepth = Math.min(...depths);
  const entryDlls = dlls.filter((dll) => dll.path.slice(prefix.length).split("/").length === minDepth);
  return { prefix, entryDlls };
}
function resourceAnchor(files) {
  const roots = /* @__PURE__ */ new Set();
  for (const file of files) {
    const parts = file.path.split("/");
    const index = parts.findIndex((part, i) => {
      const lower = part.toLowerCase();
      return i < parts.length - 1 ? RESOURCE_DIRS.has(lower) : RESOURCE_EXACT_FILES.has(lower) || RESOURCE_EXT_RE.test(lower);
    });
    if (index >= 0) {
      roots.add(parts.slice(0, index).join("/") + (index > 0 ? "/" : ""));
    }
  }
  if (roots.size > 1) {
    throw new Error(MULTI_MOD_ARCHIVE_ERROR);
  }
  return [...roots][0];
}
function sanitizeModFolderName(input, fallback) {
  const cleaned = String(input || "").replace(/[<>:"/\\|?*\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").replace(/^[.\s]+|[.\s]+$/g, "").slice(0, 80);
  if (!cleaned || WINDOWS_RESERVED_NAMES.test(cleaned)) {
    return fallback;
  }
  return cleaned;
}
async function readMetadataTitle(context, files, prefix, options) {
  const sourceMap = options?.sourcePathByFile;
  if (!context?.api?.util?.fs?.readFile || !sourceMap) return void 0;
  for (const metaName of ["description.json", "info.json"]) {
    const match = files.find((f) => f.path.toLowerCase() === `${prefix.toLowerCase()}${metaName}`);
    if (!match) continue;
    const physical = sourceMap[match.source];
    if (!physical) continue;
    try {
      const raw = String(await context.api.util.fs.readFile(physical, "utf8"));
      const parsed = JSON.parse(raw);
      if (typeof parsed?.title === "string" && parsed.title.trim()) {
        return parsed.title.trim();
      }
    } catch {
    }
  }
  return void 0;
}
async function resolveModFolderName(context, files, resPrefix, fallbackBase, options) {
  if (resPrefix) {
    const folderSeg = resPrefix.replace(/\/$/, "").split("/").at(-1);
    if (folderSeg) {
      return sanitizeModFolderName(folderSeg, fallbackBase);
    }
  }
  const metaTitle = await readMetadataTitle(context, files, resPrefix, options);
  if (metaTitle) {
    return sanitizeModFolderName(metaTitle, fallbackBase);
  }
  const optionMod = options?.mod;
  if (typeof optionMod?.name === "string" && optionMod.name.trim()) {
    return sanitizeModFolderName(optionMod.name, fallbackBase);
  }
  return sanitizeModFolderName(fallbackBase, "mewgenics_mod");
}
function buildCopyInstructions(entries) {
  const seen = /* @__PURE__ */ new Set();
  return entries.map(({ source, destination }) => {
    const key = destination.toLowerCase();
    if (seen.has(key)) {
      throw new Error(`Duplicate Windows destination: ${destination}`);
    }
    seen.add(key);
    const verification = /\.(?:ini|toml|json|cfg|txt|gon)$/i.test(destination) ? "exists" : void 0;
    return verification ? { type: "copy", source, destination, verification } : { type: "copy", source, destination };
  });
}
function hasPrefixModInfo(files, prefix) {
  const target = `${prefix.toLowerCase()}modinfo.gon`;
  return files.some((f) => f.path.toLowerCase() === target);
}
function isTargetRelativeFile(targetPath, gamePath, relativePath, join) {
  const expected = join(gamePath, relativePath).replace(/\\/g, "/").toLowerCase();
  const actual = String(targetPath || "").replace(/\\/g, "/").toLowerCase();
  return actual === expected;
}
async function isFilePresent(context, filePath) {
  try {
    return Boolean((await context.api.util.fs.stat(filePath)).isFile);
  } catch {
    return false;
  }
}
async function isDirectoryPresent(context, dirPath) {
  try {
    return Boolean((await context.api.util.fs.stat(dirPath)).isDirectory);
  } catch {
    return false;
  }
}
async function readManagedManifests(context, gamePath) {
  const join = context.api.util.path.join;
  const readSafe = async (rel) => {
    try {
      return String(await context.api.util.fs.readFile(join(gamePath, rel), "utf8"));
    } catch {
      return "";
    }
  };
  const [modRaw, dllRaw] = await Promise.all([
    readSafe(MODPATHS_MANIFEST_RELPATH),
    readSafe(DLLS_MANIFEST_RELPATH)
  ]);
  return {
    modEntries: parseModPathsManifest(modRaw),
    dlls: parseDllsManifest(dllRaw)
  };
}
function createInstallers(context) {
  function classify(input, gameId) {
    if (Number(gameId) !== GAME_ID) return "none";
    try {
      const files = archiveFiles(input).filter((file) => !isIgnoredMetaFile(file));
      if (files.some((file) => fileBasename(file.path).toLowerCase() === EXECUTABLE.toLowerCase())) {
        return "none";
      }
      if (loaderAnchor(files) !== void 0) return "loader";
      const dll = userDllAnchor(files);
      const res = resourceAnchor(files);
      if (dll !== void 0 && res !== void 0) return "hybrid";
      if (dll !== void 0) return "dll";
      if (res !== void 0) return "resource";
      return "none";
    } catch {
      return "none";
    }
  }
  const testLoader = (files, gameId) => ({ supported: classify(files, gameId) === "loader" });
  const testHybrid = (files, gameId) => ({ supported: classify(files, gameId) === "hybrid" });
  const testDll = (files, gameId) => ({ supported: classify(files, gameId) === "dll" });
  const testResources = (files, gameId) => ({ supported: classify(files, gameId) === "resource" });
  const installLoader = (input) => {
    const files = archiveFiles(input).filter((file) => !isIgnoredMetaFile(file));
    const prefix = loaderAnchor(files);
    if (prefix === void 0) {
      throw new Error("\u672A\u68C0\u6D4B\u5230 Mewjector \u6838\u5FC3\u6587\u4EF6\uFF08version.dll\uFF09");
    }
    const entries = files.filter((file) => file.path.startsWith(prefix)).map((file) => ({
      source: file.source,
      destination: file.path.slice(prefix.length)
    }));
    return {
      instructions: buildCopyInstructions(entries),
      modType: LOADER_TYPE_ID
    };
  };
  const installHybrid = async (input, _dest, options) => {
    const files = archiveFiles(input).filter((file) => !isIgnoredMetaFile(file));
    if (loaderAnchor(files) !== void 0) {
      throw new Error("\u8BF7\u4F7F\u7528\u524D\u7F6E\u52A0\u8F7D\u5668\u5B89\u88C5\u5668\u5B89\u88C5 Mewjector");
    }
    const dllInfo = userDllAnchor(files);
    const resPrefix = resourceAnchor(files);
    if (!dllInfo || resPrefix === void 0) {
      throw new Error("\u672A\u68C0\u6D4B\u5230\u6709\u6548\u7684 Mewgenics \u6DF7\u5408\u578B\uFF08DLL + \u8D44\u6E90\uFF09\u6A21\u7EC4\u7ED3\u6784");
    }
    const fallbackStem = fileBasename(dllInfo.entryDlls[0]?.path || "mewgenics_mod").replace(/\.dll$/i, "");
    const modFolderName = await resolveModFolderName(context, files, resPrefix, fallbackStem, options);
    const dllDirSet = new Set(dllInfo.entryDlls.map((d) => parentPrefix(d.path).toLowerCase()));
    const movedSources = /* @__PURE__ */ new Set();
    const copyEntries = [];
    const installedDllNames = [];
    for (const file of files) {
      const base = fileBasename(file.path);
      const baseLower = base.toLowerCase();
      const dirLower = parentPrefix(file.path).toLowerCase();
      if (isUserModDll(file)) {
        movedSources.add(file.source);
        copyEntries.push({ source: file.source, destination: base });
        installedDllNames.push(base);
      } else if (dllDirSet.has(dirLower) && /\.(?:ini|toml)$/i.test(baseLower)) {
        movedSources.add(file.source);
        copyEntries.push({ source: file.source, destination: base });
      }
    }
    for (const file of files) {
      if (movedSources.has(file.source) || !file.path.startsWith(resPrefix)) continue;
      const rel = file.path.slice(resPrefix.length);
      copyEntries.push({
        source: file.source,
        destination: `${modFolderName}/${rel}`
      });
    }
    const hasModInfo = hasPrefixModInfo(files, resPrefix);
    const instructions = [
      ...buildCopyInstructions(copyEntries),
      {
        type: "generatefile",
        source: "__heybox_mewgenics_modpaths__",
        destination: MODPATHS_MANIFEST_NAME,
        data: serializeModPathsFragment([{ name: modFolderName, hasModInfo }]),
        conflictPolicy: "overwrite",
        verification: "exists"
      },
      {
        type: "generatefile",
        source: "__heybox_mewgenics_dlls__",
        destination: DLLS_MANIFEST_NAME,
        data: serializeDllsFragment(installedDllNames),
        conflictPolicy: "overwrite",
        verification: "exists"
      }
    ];
    return {
      instructions,
      modType: HYBRID_TYPE_ID
    };
  };
  const installDll = (input) => {
    const files = archiveFiles(input).filter((file) => !isIgnoredMetaFile(file));
    if (loaderAnchor(files) !== void 0) {
      throw new Error("\u8BF7\u4F7F\u7528\u524D\u7F6E\u52A0\u8F7D\u5668\u5B89\u88C5\u5668\u5B89\u88C5 Mewjector");
    }
    const dllInfo = userDllAnchor(files);
    if (!dllInfo) {
      throw new Error("\u672A\u68C0\u6D4B\u5230\u6709\u6548\u7684 Mewgenics DLL \u6A21\u7EC4\u7ED3\u6784");
    }
    const installedDllNames = [];
    const copyEntries = [];
    for (const file of files) {
      if (!file.path.startsWith(dllInfo.prefix)) continue;
      const rel = file.path.slice(dllInfo.prefix.length);
      if (!rel.includes("/")) {
        const lower = rel.toLowerCase();
        if (isFlatDocFile(rel) || FLAT_DLL_IGNORED_FILES.has(lower)) continue;
      }
      if (isUserModDll(file)) {
        installedDllNames.push(fileBasename(file.path));
      }
      copyEntries.push({ source: file.source, destination: rel });
    }
    const instructions = [
      ...buildCopyInstructions(copyEntries),
      {
        type: "generatefile",
        source: "__heybox_mewgenics_dlls__",
        destination: DLLS_MANIFEST_NAME,
        data: serializeDllsFragment(installedDllNames),
        conflictPolicy: "overwrite",
        verification: "exists"
      }
    ];
    return {
      instructions,
      modType: DLL_TYPE_ID
    };
  };
  const installResources = async (input, _dest, options) => {
    const files = archiveFiles(input).filter((file) => !isIgnoredMetaFile(file));
    if (loaderAnchor(files) !== void 0) {
      throw new Error("\u8BF7\u4F7F\u7528\u524D\u7F6E\u52A0\u8F7D\u5668\u5B89\u88C5\u5668\u5B89\u88C5 Mewjector");
    }
    const resPrefix = resourceAnchor(files);
    if (resPrefix === void 0) {
      throw new Error("\u672A\u68C0\u6D4B\u5230\u6709\u6548\u7684 Mewgenics \u8D44\u6E90\u6216\u8865\u4E01\u6A21\u7EC4\u7ED3\u6784");
    }
    const modFolderName = await resolveModFolderName(context, files, resPrefix, "mewgenics_mod", options);
    const copyEntries = files.filter((file) => file.path.startsWith(resPrefix)).map((file) => ({
      source: file.source,
      destination: `${modFolderName}/${file.path.slice(resPrefix.length)}`
    }));
    const hasModInfo = hasPrefixModInfo(files, resPrefix);
    const instructions = [
      ...buildCopyInstructions(copyEntries),
      {
        type: "generatefile",
        source: "__heybox_mewgenics_modpaths__",
        destination: MODPATHS_MANIFEST_NAME,
        data: serializeModPathsFragment([{ name: modFolderName, hasModInfo }]),
        conflictPolicy: "overwrite",
        verification: "exists"
      }
    ];
    return {
      instructions,
      modType: RESOURCE_TYPE_ID
    };
  };
  return {
    testLoader,
    testHybrid,
    testDll,
    testResources,
    installLoader,
    installHybrid,
    installDll,
    installResources
  };
}
function registerMewgenics(context) {
  const join = context.api.util.path.join;
  const installers = createInstallers(context);
  context.registerGame({
    id: GAME_ID,
    name: GAME_NAME,
    shortName: GAME_NAME,
    executable: EXECUTABLE,
    requiredFiles: [EXECUTABLE],
    mergeMods: true,
    requiresCleanup: true,
    modPath: MODS_DIR,
    modPathIsRelative: true,
    queryPath: async () => {
      const game = await context.api.util.GameStoreHelper.findByAppId(GAME_ID);
      return game?.gamePath;
    },
    environment: {
      SteamAPPId: String(GAME_ID)
    },
    details: {
      steamAppId: GAME_ID,
      supportsSymlinks: true,
      ignoreConflicts: ["**/readme*", "**/changelog*", "**/license*"],
      ignoreDeploy: ["**/fomod/**", "**/vortex_override_instructions.json"]
    },
    ...MEWJECTOR_REQUIRED_MOD_ID !== void 0 ? {
      localModFeatures: [
        {
          modId: MEWJECTOR_REQUIRED_MOD_ID,
          pinned: true,
          marked: true,
          mark: { type: "prerequisite", label: "\u524D\u7F6E\u52A0\u8F7D\u5668" }
        }
      ]
    } : {}
  });
  const registerTypeAndInstaller = (typeId, modTypePriority, installerPriority, targetTemplate, test, install, displayName) => {
    context.registerModType(
      typeId,
      modTypePriority,
      (gameId) => Number(gameId) === GAME_ID,
      () => targetTemplate,
      (input) => {
        if (!Array.isArray(input)) return false;
        const res = test(input.map(String), GAME_ID);
        return typeof res === "boolean" ? res : Boolean(res?.supported);
      },
      { name: displayName }
    );
    context.registerInstaller(typeId, installerPriority, test, install);
  };
  registerTypeAndInstaller(
    LOADER_TYPE_ID,
    50,
    50,
    "{gamePath}",
    installers.testLoader,
    installers.installLoader,
    "Mewjector DLL \u524D\u7F6E\u52A0\u8F7D\u5668"
  );
  registerTypeAndInstaller(
    HYBRID_TYPE_ID,
    40,
    40,
    `{gamePath}/${MODS_DIR}`,
    installers.testHybrid,
    installers.installHybrid,
    "Mewgenics \u6DF7\u5408\u578B\u6A21\u7EC4 (DLL + \u8D44\u6E90)"
  );
  registerTypeAndInstaller(
    DLL_TYPE_ID,
    30,
    30,
    `{gamePath}/${MODS_DIR}`,
    installers.testDll,
    installers.installDll,
    "Mewgenics DLL \u63D2\u4EF6\u6A21\u7EC4"
  );
  registerTypeAndInstaller(
    RESOURCE_TYPE_ID,
    20,
    20,
    `{gamePath}/${MODS_DIR}`,
    installers.testResources,
    installers.installResources,
    "Mewgenics \u6570\u636E/\u8D44\u6E90\u8865\u4E01\u6A21\u7EC4"
  );
  const registerFileMerge = context.registerFileMerge;
  if (typeof registerFileMerge === "function") {
    registerFileMerge({
      id: `mewgenics-modpaths-${GAME_ID}`,
      test: (targetPath, gamePath) => isTargetRelativeFile(targetPath, gamePath, MODPATHS_MANIFEST_RELPATH, join),
      merge: async (mergeContext) => {
        const fragments = [];
        for (const item of mergeContext.files) {
          fragments.push(String(await context.api.util.fs.readFile(item.path, "utf8")));
        }
        return { data: mergeModPathsFragments(fragments) };
      }
    });
    registerFileMerge({
      id: `mewgenics-dlls-${GAME_ID}`,
      test: (targetPath, gamePath) => isTargetRelativeFile(targetPath, gamePath, DLLS_MANIFEST_RELPATH, join),
      merge: async (mergeContext) => {
        const fragments = [];
        for (const item of mergeContext.files) {
          fragments.push(String(await context.api.util.fs.readFile(item.path, "utf8")));
        }
        return { data: mergeDllsFragments(fragments) };
      }
    });
  }
  const registerModTool = context.registerModTool;
  if (typeof registerModTool === "function") {
    registerModTool({
      id: LAUNCH_TOOL_ID,
      title: "\u542F\u52A8\u300A\u55B5\u55B5\u7684\u7ED3\u5408\u300B\uFF08\u52A0\u8F7D\u5DF2\u542F\u7528 Mod\uFF09",
      status: async (input) => {
        const gamePath = input.gamePath;
        if (!gamePath) {
          return {
            installed: false,
            attention: true,
            message: "\u672A\u627E\u5230\u300A\u55B5\u55B5\u7684\u7ED3\u5408\u300B\u5B89\u88C5\u76EE\u5F55"
          };
        }
        const [hasExe, hasLoader, manifests] = await Promise.all([
          isFilePresent(context, join(gamePath, EXECUTABLE)),
          isFilePresent(context, join(gamePath, LOADER_DLL)),
          readManagedManifests(context, gamePath)
        ]);
        if (!hasExe) {
          return {
            installed: false,
            attention: true,
            message: `\u672A\u68C0\u6D4B\u5230 ${EXECUTABLE}\uFF0C\u8BF7\u6838\u5BF9\u6E38\u620F\u5B89\u88C5\u8DEF\u5F84`
          };
        }
        const existingMods = [];
        for (const entry of manifests.modEntries) {
          const dirPath = join(gamePath, MODS_DIR, entry.name);
          if (!await isDirectoryPresent(context, dirPath)) continue;
          const hasModInfo = entry.hasModInfo || await isFilePresent(context, join(dirPath, "modinfo.gon"));
          existingMods.push({ name: entry.name, hasModInfo });
        }
        const missingLoaderForDll = manifests.dlls.length > 0 && !hasLoader;
        const missingModInfoCount = existingMods.filter((m) => !m.hasModInfo).length;
        const parts = [];
        if (existingMods.length === 0 && manifests.dlls.length === 0) {
          parts.push("\u5F53\u524D\u672A\u542F\u7528\u4EFB\u4F55\u53D7\u7BA1 Mod\uFF0C\u5C06\u4EE5\u539F\u7248\u53C2\u6570\u542F\u52A8");
        } else {
          const segments = [];
          if (existingMods.length > 0) segments.push(`${existingMods.length} \u4E2A\u8D44\u6E90/\u8865\u4E01 Mod (-modpaths)`);
          if (manifests.dlls.length > 0) segments.push(`${manifests.dlls.length} \u4E2A DLL Mod`);
          parts.push(`\u5C31\u7EEA\uFF1A\u5C06\u52A0\u8F7D ${segments.join("\u3001")}`);
        }
        if (missingLoaderForDll) {
          parts.push(`\u8B66\u544A\uFF1A\u5DF2\u542F\u7528 DLL Mod\uFF0C\u4F46\u6E38\u620F\u6839\u76EE\u5F55\u7F3A\u5C11 Mewjector (${LOADER_DLL})\uFF0C\u8BF7\u5148\u5B89\u88C5\u524D\u7F6E\u52A0\u8F7D\u5668`);
        } else if (missingModInfoCount > 0) {
          parts.push(`\u63D0\u793A\uFF1A\u6709 ${missingModInfoCount} \u4E2A Mod \u7F3A\u5C11 modinfo.gon\uFF081.1 \u53EF\u6B63\u5E38\u52A0\u8F7D\uFF0C\u5347\u7EA7\u81F3 1.2 \u540E\u9700\u8865\u9F50\uFF09`);
        }
        return {
          installed: hasExe,
          attention: missingLoaderForDll,
          message: parts.join("\uFF1B"),
          outputs: [
            ...existingMods.map((m) => ({ name: `${MODS_DIR}/${m.name}`, missing: false })),
            ...manifests.dlls.map((dll) => ({ name: `${MODS_DIR}/${dll}`, missing: !hasLoader }))
          ]
        };
      },
      executable: async (input) => {
        const gamePath = input.gamePath;
        if (!gamePath || !await isFilePresent(context, join(gamePath, EXECUTABLE))) {
          throw new Error(`\u672A\u627E\u5230 ${EXECUTABLE}\uFF0C\u65E0\u6CD5\u542F\u52A8\u6E38\u620F\u3002`);
        }
        const [hasLoader, manifests] = await Promise.all([
          isFilePresent(context, join(gamePath, LOADER_DLL)),
          readManagedManifests(context, gamePath)
        ]);
        if (manifests.dlls.length > 0 && !hasLoader) {
          throw new Error(`\u5DF2\u542F\u7528 ${manifests.dlls.length} \u4E2A DLL Mod\uFF0C\u8BF7\u5148\u5B89\u88C5\u5E76\u542F\u7528 Mewjector\uFF08${LOADER_DLL}\uFF09\u540E\u518D\u542F\u52A8\u3002`);
        }
        const activeDirs = [];
        for (const entry of manifests.modEntries) {
          const dirPath = join(gamePath, MODS_DIR, entry.name);
          if (await isDirectoryPresent(context, dirPath)) {
            activeDirs.push(dirPath);
          }
        }
        const args = activeDirs.length > 0 ? ["-modpaths", ...activeDirs] : [];
        return {
          path: join(gamePath, EXECUTABLE),
          cwd: gamePath,
          args
        };
      }
    });
  }
  return true;
}

// extensions/Mewgenics/index.ts
function main(context) {
  return registerMewgenics(context);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  DLLS_MANIFEST_NAME,
  DLLS_MANIFEST_RELPATH,
  DLL_TYPE_ID,
  EXECUTABLE,
  GAME_ID,
  GAME_NAME,
  HYBRID_TYPE_ID,
  LAUNCH_TOOL_ID,
  LOADER_CONFIG,
  LOADER_DLL,
  LOADER_TYPE_ID,
  MEWJECTOR_REQUIRED_MOD_ID,
  MODPATHS_MANIFEST_NAME,
  MODPATHS_MANIFEST_RELPATH,
  MODS_DIR,
  MULTI_MOD_ARCHIVE_ERROR,
  RESOURCE_TYPE_ID,
  createInstallers,
  mergeDllsFragments,
  mergeModPathsFragments,
  naturalCompare,
  parseDllsManifest,
  parseModPathsManifest,
  registerMewgenics,
  sanitizeModFolderName,
  serializeDllsFragment,
  serializeModPathsFragment
});
