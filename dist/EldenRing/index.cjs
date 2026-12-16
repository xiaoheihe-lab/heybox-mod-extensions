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

// extensions/EldenRing/index.ts
var index_exports = {};
__export(index_exports, {
  ME2_CONFIG: () => ME2_CONFIG,
  SOTFS_CONFIG: () => SOTFS_CONFIG,
  default: () => index_default,
  game: () => game,
  getExtensionRequiredMods: () => getExtensionRequiredMods,
  installDll: () => installDll,
  installHybrid: () => installHybrid,
  installResources: () => installResources,
  installRoot: () => installRoot,
  installSeamless: () => installSeamless,
  parseDinput8ChainFragment: () => parseDinput8ChainFragment,
  parseExternalDllFragment: () => parseExternalDllFragment,
  parseManagedMe2Config: () => parseManagedMe2Config,
  renderDinput8Chain: () => renderDinput8Chain,
  renderMe2Config: () => renderMe2Config,
  serializeDinput8ChainFragment: () => serializeDinput8ChainFragment,
  serializeExternalDllFragment: () => serializeExternalDllFragment,
  testDll: () => testDll,
  testHybrid: () => testHybrid,
  testResources: () => testResources,
  testRoot: () => testRoot,
  testSeamless: () => testSeamless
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

// extensions/EldenRing/src/loader-config.ts
var ME2_EXTERNAL_DLL_FRAGMENT_KEY = "heyboxMe2ExternalDlls";
var DINPUT8_CHAIN_RELPATH = ".heybox-souls-loader/dinput8-chain.txt";
var DINPUT8_CHAIN_FRAGMENT_KEY = "heyboxDinput8Chain";
function normalizeExternalDllPath(input) {
  const normalized = String(input || "").replace(/\\/g, "/").replace(/^\.\//, "").trim();
  if (!normalized || normalized.startsWith("/") || /^[a-z]:/i.test(normalized)) return void 0;
  const parts = normalized.split("/");
  if (parts.some((part) => !part || part === "." || part === ".." || /[:\u0000-\u001f]/.test(part))) return void 0;
  if (!normalized.toLowerCase().endsWith(".dll")) return void 0;
  return parts.join("\\");
}
function normalizeChainDllPath(input) {
  const valid = normalizeExternalDllPath(input);
  if (!valid || !valid.includes("\\")) return void 0;
  return valid;
}
function renderMe2Config(externalDlls = []) {
  const seen = /* @__PURE__ */ new Set();
  const normalized = [];
  for (const entry of externalDlls) {
    const valid = normalizeExternalDllPath(entry);
    if (!valid) continue;
    const key = valid.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    normalized.push(valid);
  }
  const formatted = normalized.map((entry) => JSON.stringify(entry)).join(", ");
  return `[modengine]
debug = false
crash_reporting = false
external_dll_discovery = false
external_dlls = [${formatted}]
script_roots = []

[extension.mod_loader]
enabled = true
load_loose_params = false
mods = [{ enabled = true, name = "heybox", path = "heybox-mods" }]

[extension.scylla_hide]
enabled = false
`;
}
function parseManagedMe2Config(rawConfig) {
  const normalized = String(rawConfig || "").replace(/\r/g, "").trim();
  const match = normalized.match(/^external_dlls = (\[[^\n]*\])$/m);
  if (!match) return { valid: false, externalDlls: [] };
  let parsed;
  try {
    parsed = JSON.parse(match[1]);
  } catch {
    return { valid: false, externalDlls: [] };
  }
  if (!Array.isArray(parsed)) return { valid: false, externalDlls: [] };
  const externalDlls = [];
  for (const item of parsed) {
    if (typeof item !== "string") return { valid: false, externalDlls: [] };
    const valid = normalizeExternalDllPath(item);
    if (!valid) return { valid: false, externalDlls: [] };
    externalDlls.push(valid);
  }
  const expected = renderMe2Config(externalDlls).trim();
  return { valid: normalized === expected, externalDlls };
}
function serializeExternalDllFragment(externalDlls) {
  const valid = externalDlls.map(normalizeExternalDllPath).filter((item) => Boolean(item));
  return `${JSON.stringify({ [ME2_EXTERNAL_DLL_FRAGMENT_KEY]: valid }, null, 2)}
`;
}
function parseExternalDllFragment(raw) {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed[ME2_EXTERNAL_DLL_FRAGMENT_KEY])) {
      return void 0;
    }
    return parsed[ME2_EXTERNAL_DLL_FRAGMENT_KEY].filter((item) => typeof item === "string").map(normalizeExternalDllPath).filter((item) => Boolean(item));
  } catch {
    return void 0;
  }
}
function renderDinput8Chain(chainedDlls = []) {
  const seen = /* @__PURE__ */ new Set();
  const normalized = [];
  for (const entry of chainedDlls) {
    const valid = normalizeChainDllPath(entry);
    if (!valid) continue;
    const key = valid.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    normalized.push(valid);
  }
  return ["# Managed by Heybox Mod Manager (third-party dinput8.dll chain)", ...normalized, ""].join("\n");
}
function serializeDinput8ChainFragment(chainedDlls) {
  const valid = chainedDlls.map(normalizeChainDllPath).filter((item) => Boolean(item));
  return `${JSON.stringify({ [DINPUT8_CHAIN_FRAGMENT_KEY]: valid }, null, 2)}
`;
}
function parseDinput8ChainFragment(raw) {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed[DINPUT8_CHAIN_FRAGMENT_KEY])) {
      return void 0;
    }
    return parsed[DINPUT8_CHAIN_FRAGMENT_KEY].filter((item) => typeof item === "string").map(normalizeChainDllPath).filter((item) => Boolean(item));
  } catch {
    return void 0;
  }
}
var ME2_CONFIG = renderMe2Config([]);
var SOTFS_CONFIG = `[files]
loadLooseParams=0
loadUXMFiles=0
useModOverrideDirectory=1
cacheFilePaths=1
modOverrideDirectory=\\heybox-mods

[savefile]
useAlternateSaveFile=0

[misc]
chainDInput8DLLPath=
`;

// extensions/EldenRing/src/adapter.ts
function resolveSeamlessCoopConfig(game2) {
  if (!game2.seamlessCoop) return void 0;
  if (game2.seamlessCoop === true) return { launcher: SEAMLESS_COOP_LAUNCHER, dll: "ersc.dll" };
  return game2.seamlessCoop;
}
var OVERRIDE_DIRECTORY = "heybox-mods";
var DLL_MODS_DIRECTORY = "heybox-dll-mods";
var LOADER_MARKER = "heybox-souls-loader.json";
var SEAMLESS_COOP_LAUNCHER = "ersc_launcher.exe";
var ME2_LAUNCHER_RELPATH = ".heybox-souls-loader/modengine2_launcher.exe";
var NON_DINPUT8_PROXY_MARKERS = /* @__PURE__ */ new Set(["dxgi.dll", "d3d11.dll", "d3d9.dll", "winmm.dll", "version.dll"]);
var ROOT_PROXY_MARKERS = /* @__PURE__ */ new Set(["dinput8.dll", ...NON_DINPUT8_PROXY_MARKERS]);
var COMPETING_LOADER_MARKERS = /* @__PURE__ */ new Set(["modengine.ini", "modengine.toml", "modengine2.dll", "modengine2_launcher.exe"]);
var LOADER_RUNTIME_DLLS = /* @__PURE__ */ new Set(["modengine2.dll", "lua.dll"]);
var DEFAULT_NATIVE_DLLS = /* @__PURE__ */ new Set([
  "amd_ags_x64.dll",
  "bink2w64.dll",
  "eossdk-win64-shipping.dll",
  "oo2core_6_win64.dll",
  "steam_api64.dll",
  "fmod_event64.dll",
  "fmodex64.dll",
  "binkw64.dll"
]);
function archiveFiles(input) {
  return input.filter((file) => !/[\\/]$/.test(file)).map((source) => {
    const path = source.replace(/\\/g, "/").replace(/^\.\//, "");
    const parts = path.split("/");
    if (!path || parts.some((part) => !part || part === "." || part === ".." || /[:\u0000-\u001f]/.test(part))) {
      throw new Error(`Unsafe archive path: ${source}`);
    }
    return { source, path };
  });
}
function parentPrefix(filePath) {
  const index = filePath.lastIndexOf("/");
  return index >= 0 ? filePath.slice(0, index + 1) : "";
}
function fileBasename(filePath) {
  return filePath.slice(filePath.lastIndexOf("/") + 1);
}
function seamlessCoopAnchor(files, game2) {
  const seamless = resolveSeamlessCoopConfig(game2);
  if (!seamless) return void 0;
  const launcherName = seamless.launcher.toLowerCase();
  const launchers = files.filter((file) => fileBasename(file.path).toLowerCase() === launcherName);
  if (!launchers.length) return void 0;
  const roots = [...new Set(launchers.map((file) => parentPrefix(file.path)))];
  if (roots.length > 1) throw new Error("Multiple Seamless Co-op packages: select one package before installing");
  return roots[0];
}
function isCompetingLoaderArchive(files) {
  return files.some((file) => COMPETING_LOADER_MARKERS.has(fileBasename(file.path).toLowerCase()));
}
function hasLoaderMarker(files) {
  return files.some((file) => fileBasename(file.path).toLowerCase() === LOADER_MARKER);
}
function chainableDinput8Anchor(files, game2) {
  if ((game2.launchMode || "dinput8") !== "dinput8") return void 0;
  if (hasLoaderMarker(files) || isCompetingLoaderArchive(files)) return void 0;
  if (files.some((file) => NON_DINPUT8_PROXY_MARKERS.has(fileBasename(file.path).toLowerCase()))) return void 0;
  const dinputFiles = files.filter((file) => fileBasename(file.path).toLowerCase() === "dinput8.dll");
  if (!dinputFiles.length) return void 0;
  const roots = [...new Set(dinputFiles.map((file) => parentPrefix(file.path)))];
  if (roots.length > 1) throw new Error("Multiple dinput8.dll packages: select one package before installing");
  return { prefix: roots[0], dllFile: dinputFiles[0] };
}
function rootAnchor(files, game2) {
  const loaderProfiles = files.filter((file) => fileBasename(file.path).toLowerCase() === LOADER_MARKER);
  if (loaderProfiles.length) {
    const roots2 = [...new Set(loaderProfiles.map((file) => parentPrefix(file.path)))];
    if (roots2.length > 1) throw new Error("Multiple game-root packages: select one package before installing");
    return roots2[0];
  }
  const markers = files.filter((file) => ROOT_PROXY_MARKERS.has(fileBasename(file.path).toLowerCase()));
  const roots = [...new Set(markers.map((file) => parentPrefix(file.path)))];
  if (roots.length > 1) throw new Error("Multiple game-root packages: select one package before installing");
  if (!roots.length) return void 0;
  if (game2 && chainableDinput8Anchor(files, game2) !== void 0) return void 0;
  return roots[0];
}
function resourceAnchor(files, game2) {
  const dirs = new Set(game2.resourceDirectories.map((item) => item.toLowerCase()));
  const fileNames = new Set(game2.resourceFiles.map((item) => item.toLowerCase()));
  const roots = /* @__PURE__ */ new Set();
  for (const file of files) {
    const parts = file.path.split("/");
    const index = parts.findIndex((part, i) => i < parts.length - 1 ? dirs.has(part.toLowerCase()) : fileNames.has(part.toLowerCase()));
    if (index >= 0) roots.add(parts.slice(0, index).join("/") + (index ? "/" : ""));
  }
  if (roots.size > 1) throw new Error("Multiple resource roots: select one variant before installing");
  return [...roots][0];
}
function isUserModDll(file, game2) {
  const name = fileBasename(file.path).toLowerCase();
  if (!name.endsWith(".dll")) return false;
  if (ROOT_PROXY_MARKERS.has(name) || LOADER_RUNTIME_DLLS.has(name) || DEFAULT_NATIVE_DLLS.has(name)) return false;
  if (game2.gameNativeDlls?.some((item) => item.toLowerCase() === name)) return false;
  return true;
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
function userDllAnchor(files, game2) {
  const dlls = files.filter((file) => isUserModDll(file, game2));
  if (!dlls.length) return void 0;
  const byName = /* @__PURE__ */ new Map();
  for (const dll of dlls) {
    const key = fileBasename(dll.path).toLowerCase();
    const set = byName.get(key) || /* @__PURE__ */ new Set();
    set.add(parentPrefix(dll.path).toLowerCase());
    byName.set(key, set);
  }
  for (const dirs of byName.values()) {
    if (dirs.size > 1) throw new Error("Multiple DLL mod variants: select one variant before installing");
  }
  const dirPrefixes = [...new Set(dlls.map((dll) => parentPrefix(dll.path)))];
  const prefix = commonDirectoryPrefix(dirPrefixes);
  const depths = dlls.map((dll) => dll.path.slice(prefix.length).split("/").length);
  const minDepth = Math.min(...depths);
  const entryDlls = dlls.filter((dll) => dll.path.slice(prefix.length).split("/").length === minDepth);
  return { prefix, entryDlls };
}
function sanitizeModSlug(input, fallback) {
  const cleaned = String(input || "").replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^[._-]+|[._-]+$/g, "").slice(0, 48);
  return cleaned || fallback;
}
function deriveDllModSlug(fallbackName, options) {
  const mod = options?.mod;
  const fallback = sanitizeModSlug(fallbackName, "dllmod");
  if (!mod?.modKey) return fallback;
  const crypto = require("crypto");
  const suffix = crypto.createHash("sha256").update(String(mod.modKey)).digest("hex").slice(0, 8);
  return `${sanitizeModSlug(String(mod.name || fallback), fallback)}-${suffix}`;
}
function copyTree(files, prefix, destination, transform) {
  const destinations = /* @__PURE__ */ new Set();
  return files.filter((file) => file.path.startsWith(prefix)).map((file) => {
    const target = destination + file.path.slice(prefix.length);
    const key = target.toLowerCase();
    if (destinations.has(key)) throw new Error(`Duplicate Windows destination: ${target}`);
    destinations.add(key);
    const extra = transform?.(target, file);
    return { type: "copy", source: file.source, destination: target, ...extra };
  });
}
function isResourceFile(file, prefix, game2) {
  if (!file.path.startsWith(prefix)) return false;
  const rel = file.path.slice(prefix.length);
  const parts = rel.split("/");
  if (parts.length > 1) return game2.resourceDirectories.includes(parts[0].toLowerCase());
  return game2.resourceFiles.includes(parts[0].toLowerCase());
}
function createInstallers(game2) {
  const seamlessType = `${game2.appid}-seamless-coop`;
  const rootType = `${game2.appid}-game-root`;
  const dinput8ChainType = `${game2.appid}-dinput8-chain`;
  const hybridType = `${game2.appid}-hybrid`;
  const dllType = `${game2.appid}-dll`;
  const resourceType = `${game2.appid}-resource`;
  function classify(input, gameId) {
    if (Number(gameId) !== game2.appid) return "none";
    try {
      const files = archiveFiles(input);
      if (seamlessCoopAnchor(files, game2) !== void 0) return "seamless";
      if (rootAnchor(files, game2) !== void 0) return "root";
      const chain = chainableDinput8Anchor(files, game2);
      const res = resourceAnchor(files, game2);
      const dll = userDllAnchor(files, game2);
      if (res !== void 0 && (chain !== void 0 || dll !== void 0)) return "hybrid";
      if (chain !== void 0) return "dinput8-chain";
      if (dll !== void 0) {
        const hasExe = files.some((file) => fileBasename(file.path).toLowerCase().endsWith(".exe"));
        return hasExe ? "none" : "dll";
      }
      if (res !== void 0) return "resource";
      return "none";
    } catch {
      return "none";
    }
  }
  const testSeamless2 = (files, gameId) => ({ supported: classify(files, gameId) === "seamless" });
  const testRoot2 = (files, gameId) => ({ supported: classify(files, gameId) === "root" });
  const testDinput8Chain = (files, gameId) => ({ supported: classify(files, gameId) === "dinput8-chain" });
  const testHybrid2 = (files, gameId) => ({ supported: classify(files, gameId) === "hybrid" });
  const testDll2 = (files, gameId) => ({ supported: classify(files, gameId) === "dll" });
  const testResources2 = (files, gameId) => ({ supported: classify(files, gameId) === "resource" });
  const installSeamless2 = (input) => {
    const seamless = resolveSeamlessCoopConfig(game2);
    const files = archiveFiles(input);
    const prefix = seamlessCoopAnchor(files, game2);
    if (!seamless || prefix === void 0) throw new Error("No Seamless Co-op launcher found");
    const instructions = copyTree(files, prefix, "", (target) => {
      if (/\.(?:ini|json|cfg|log)$/i.test(target)) return { verification: "exists" };
      return void 0;
    });
    const dllName = seamless.dll.toLowerCase();
    const coopDll = instructions.find((item) => item.type === "copy" && fileBasename(item.destination).toLowerCase() === dllName);
    if (coopDll) {
      instructions.push({
        type: "generatefile",
        source: "__heybox_me2_external_dlls__",
        destination: "modengine.toml",
        data: serializeExternalDllFragment([coopDll.destination]),
        conflictPolicy: "overwrite",
        verification: "exists"
      });
    }
    return { instructions, modType: seamlessType };
  };
  const installRoot2 = (input) => {
    const files = archiveFiles(input);
    const prefix = rootAnchor(files, game2);
    if (prefix === void 0) throw new Error("No game-root loader or proxy found");
    const instructions = copyTree(files, prefix, "", (target) => {
      const lower = target.toLowerCase();
      if (lower === "modengine.toml" || lower === DINPUT8_CHAIN_RELPATH) {
        return { conflictPolicy: "overwrite", verification: "exists" };
      }
      return void 0;
    });
    return { instructions, modType: rootType };
  };
  const installDinput8Chain = (input, _staging, options) => {
    const files = archiveFiles(input);
    const chain = chainableDinput8Anchor(files, game2);
    if (!chain) throw new Error("No chainable third-party dinput8.dll plugin found");
    const folderHint = chain.prefix.replace(/\/$/, "").split("/").at(-1) || "dinput8-plugin";
    const slug = deriveDllModSlug(folderHint, options);
    const baseDir = `${DLL_MODS_DIRECTORY}/${slug}/`;
    const instructions = copyTree(files, chain.prefix, baseDir, (target) => {
      if (/\.(?:ini|toml|json|cfg|txt|log)$/i.test(target)) return { verification: "exists" };
      return void 0;
    });
    const chainedDllRel = baseDir + chain.dllFile.path.slice(chain.prefix.length);
    instructions.push({
      type: "generatefile",
      source: "__heybox_dinput8_chain__",
      destination: DINPUT8_CHAIN_RELPATH,
      data: serializeDinput8ChainFragment([chainedDllRel]),
      conflictPolicy: "overwrite",
      verification: "exists"
    });
    return { instructions, modType: dinput8ChainType };
  };
  const installDll2 = (input, _staging, options) => {
    const files = archiveFiles(input);
    if (rootAnchor(files, game2) !== void 0) throw new Error("Install loader bundles with the game-root installer");
    const dllInfo = userDllAnchor(files, game2);
    if (!dllInfo) throw new Error("No supported DLL mod layout found");
    const stem = fileBasename(dllInfo.entryDlls[0]?.path || "dllmod").replace(/\.dll$/i, "");
    const slug = deriveDllModSlug(stem, options);
    const baseDir = `${DLL_MODS_DIRECTORY}/${slug}/`;
    const instructions = copyTree(files, dllInfo.prefix, baseDir, (target) => {
      if (/\.(?:ini|toml|json|cfg)$/i.test(target)) return { verification: "exists" };
      return void 0;
    });
    const externalDllPaths = dllInfo.entryDlls.map((dll) => baseDir + dll.path.slice(dllInfo.prefix.length));
    instructions.push({
      type: "generatefile",
      source: "__heybox_me2_external_dlls__",
      destination: "modengine.toml",
      data: serializeExternalDllFragment(externalDllPaths),
      conflictPolicy: "overwrite",
      verification: "exists"
    });
    return { instructions, modType: dllType };
  };
  const installHybrid2 = (input, _staging, options) => {
    const files = archiveFiles(input);
    if (rootAnchor(files, game2) !== void 0) throw new Error("Install loader bundles with the game-root installer");
    const resPrefix = resourceAnchor(files, game2);
    const chain = chainableDinput8Anchor(files, game2);
    const dllInfo = userDllAnchor(files, game2);
    if (resPrefix === void 0 || !chain && !dllInfo) {
      throw new Error("No supported hybrid Souls resource + DLL layout found");
    }
    const fallbackStem = chain ? chain.prefix.replace(/\/$/, "").split("/").at(-1) || "dinput8-hybrid" : fileBasename(dllInfo.entryDlls[0]?.path || "dllmod").replace(/\.dll$/i, "");
    const slug = deriveDllModSlug(fallbackStem, options);
    const dllBaseDir = `${DLL_MODS_DIRECTORY}/${slug}/`;
    const resourceFiles = files.filter((file) => isResourceFile(file, resPrefix, game2));
    const resourceSourceSet = new Set(resourceFiles.map((file) => file.source));
    const nonResourcePrefix = chain && dllInfo ? commonDirectoryPrefix([chain.prefix, dllInfo.prefix]) : chain ? chain.prefix : dllInfo.prefix;
    const dllFiles = files.filter((file) => !resourceSourceSet.has(file.source) && file.path.startsWith(nonResourcePrefix));
    const instructions = [
      ...copyTree(resourceFiles, resPrefix, `${OVERRIDE_DIRECTORY}/`),
      ...copyTree(dllFiles, nonResourcePrefix, dllBaseDir, (target) => {
        if (/\.(?:ini|toml|json|cfg|txt|log)$/i.test(target)) return { verification: "exists" };
        return void 0;
      })
    ];
    if (chain) {
      const chainedDllRel = dllBaseDir + chain.dllFile.path.slice(nonResourcePrefix.length);
      instructions.push({
        type: "generatefile",
        source: "__heybox_dinput8_chain__",
        destination: DINPUT8_CHAIN_RELPATH,
        data: serializeDinput8ChainFragment([chainedDllRel]),
        conflictPolicy: "overwrite",
        verification: "exists"
      });
    }
    if (dllInfo) {
      const externalDllPaths = dllInfo.entryDlls.map((dll) => dllBaseDir + dll.path.slice(nonResourcePrefix.length));
      instructions.push({
        type: "generatefile",
        source: "__heybox_me2_external_dlls__",
        destination: "modengine.toml",
        data: serializeExternalDllFragment(externalDllPaths),
        conflictPolicy: "overwrite",
        verification: "exists"
      });
    }
    return { instructions, modType: hybridType };
  };
  const installResources2 = (input) => {
    const files = archiveFiles(input);
    if (rootAnchor(files, game2) !== void 0) throw new Error("Install loader bundles with the game-root installer");
    const prefix = resourceAnchor(files, game2);
    if (prefix === void 0) throw new Error("No supported Souls resource layout found");
    return { instructions: copyTree(files, prefix, ""), modType: resourceType };
  };
  return {
    seamlessType,
    rootType,
    dinput8ChainType,
    hybridType,
    dllType,
    resourceType,
    testSeamless: testSeamless2,
    testRoot: testRoot2,
    testDinput8Chain,
    testHybrid: testHybrid2,
    testDll: testDll2,
    testResources: testResources2,
    installSeamless: installSeamless2,
    installRoot: installRoot2,
    installDinput8Chain,
    installHybrid: installHybrid2,
    installDll: installDll2,
    installResources: installResources2
  };
}
function requiredLoaderFiles(game2) {
  if (game2.loader !== "me2") return ["dinput8.dll", LOADER_MARKER, "modengine.ini"];
  if (game2.launchMode === "launcher") {
    return [
      LOADER_MARKER,
      "modengine.toml",
      ".heybox-souls-loader/modengine2.dll",
      ".heybox-souls-loader/lua.dll",
      ME2_LAUNCHER_RELPATH
    ];
  }
  return [
    "dinput8.dll",
    LOADER_MARKER,
    "modengine.toml",
    ".heybox-souls-loader/modengine2.dll",
    ".heybox-souls-loader/lua.dll"
  ];
}
var FOREIGN_ME_PROBE_FILES = [
  "modengine.ini",
  "modengine2.dll",
  "modengine2_launcher.exe",
  "config_eldenring.toml",
  "config_darksouls3.toml",
  "config_darksouls2.toml",
  "config_darksoulsremastered.toml",
  "launchmod_eldenring.bat",
  "launchmod_darksouls3.bat",
  "launchmod_darksouls2.bat",
  "launchmod_darksoulsremastered.bat"
];
async function isFilePresent(context, filePath) {
  try {
    return Boolean((await context.api.util.fs.stat(filePath)).isFile);
  } catch {
    return false;
  }
}
async function detectExistingLoaderNotice(context, game2, directory, state) {
  if (!directory) return { existingLoaderFiles: [] };
  const join = context.api.util.path.join;
  const expectedLaunchMode = game2.launchMode || "dinput8";
  const isLauncherMode = expectedLaunchMode === "launcher";
  const configFile = game2.loader === "me2" ? "modengine.toml" : "modengine.ini";
  const [hasConfigFile, hasDinput8, ...foreignMeFlags] = await Promise.all([
    isFilePresent(context, join(directory, configFile)),
    isFilePresent(context, join(directory, "dinput8.dll")),
    ...FOREIGN_ME_PROBE_FILES.map((file) => isFilePresent(context, join(directory, file)))
  ]);
  const foreignMeFiles = FOREIGN_ME_PROBE_FILES.filter((_, index) => foreignMeFlags[index]);
  const hasUnmanagedConfig = hasConfigFile && (!state.hasManagedMarker || !state.managedConfigValid);
  const hasUnmanagedDinput8 = hasDinput8 && (isLauncherMode || !state.hasManagedDinput8);
  const existingLoaderFiles = [];
  if (hasUnmanagedConfig && !existingLoaderFiles.includes(configFile)) existingLoaderFiles.push(configFile);
  for (const file of foreignMeFiles) {
    if (!existingLoaderFiles.includes(file)) existingLoaderFiles.push(file);
  }
  if (hasUnmanagedDinput8) existingLoaderFiles.push("dinput8.dll");
  if (existingLoaderFiles.length === 0) return { existingLoaderFiles };
  const targetLabel = game2.directory ? `\u6E38\u620F ${game2.directory}/ \u76EE\u5F55` : "\u6E38\u620F\u6839\u76EE\u5F55";
  if (state.hasManagedMarker && hasUnmanagedConfig && foreignMeFiles.length === 0 && !hasUnmanagedDinput8) {
    return {
      existingLoaderFiles,
      notice: {
        title: `\u68C0\u6D4B\u5230 ${configFile} \u5DF2\u88AB\u4FEE\u6539`,
        content: [
          `\u68C0\u6D4B\u5230${targetLabel}\u4E2D\u7684 ${configFile} \u4E0D\u7B26\u5408\u5C0F\u9ED1\u76D2\u53D7\u7BA1\u683C\u5F0F\uFF08\u53EF\u80FD\u7ECF\u8FC7\u624B\u52A8\u4FEE\u6539\uFF09\u3002`,
          "",
          `\u5C0F\u9ED1\u76D2\u4F1A\u81EA\u52A8\u7EF4\u62A4 ${configFile} \u5E76\u5408\u5E76\u5916\u90E8 DLL \u5217\u8868\uFF0C\u8BF7\u52FF\u624B\u52A8\u7F16\u8F91\u8BE5\u6587\u4EF6\u3002\u7EE7\u7EED\u5B89\u88C5\u6216\u4FEE\u590D\u524D\u7F6E\u5C06\u6062\u590D\u53D7\u7BA1\u914D\u7F6E\uFF08\u539F\u6587\u4EF6\u4F1A\u7531 VFS \u5907\u4EFD\uFF0C\u5378\u8F7D\u524D\u7F6E\u65F6\u53EF\u8FD8\u539F\uFF09\u3002`
        ].join("\n"),
        confirmText: "\u77E5\u9053\u4E86\uFF0C\u7EE7\u7EED"
      }
    };
  }
  if (hasUnmanagedConfig || foreignMeFiles.length > 0) {
    const fileList = existingLoaderFiles.join("\u3001");
    const lines = [
      `\u68C0\u6D4B\u5230${targetLabel}\u4E2D\u5DF2\u5B58\u5728\u975E\u5C0F\u9ED1\u76D2\u53D7\u7BA1\u7684 Mod Engine \u6587\u4EF6\uFF1A${fileList}\u3002`,
      "",
      "\u2022 \u7EE7\u7EED\u5B89\u88C5\u5C0F\u9ED1\u76D2\u524D\u7F6E\u4F1A\u7531 VFS \u5907\u4EFD\u5E76\u63A5\u7BA1\u540C\u540D\u6587\u4EF6\uFF08\u5378\u8F7D\u524D\u7F6E\u65F6\u81EA\u52A8\u8FD8\u539F\uFF09\uFF0C\u4F46\u65E7\u914D\u7F6E\u4E2D\u624B\u5199\u7684 Mod \u8DEF\u5F84\u4E0D\u4F1A\u88AB\u81EA\u52A8\u5408\u5E76\u3002"
    ];
    if (isLauncherMode) {
      lines.push("\u2022 \u827E\u5C14\u767B\u6CD5\u73AF\u5C06\u901A\u8FC7\u5C0F\u9ED1\u76D2\u300CModEngine 2 \u79BB\u7EBF\u542F\u52A8\u300D\u8FD0\u884C\uFF0C\u8BF7\u52FF\u624B\u52A8\u4FEE\u6539\u53D7\u7BA1 modengine.toml\uFF0C\u4E5F\u4E0D\u8981\u628A\u65E7\u7248 ME2 \u4E0E\u5C0F\u9ED1\u76D2\u524D\u7F6E\u6DF7\u5728\u540C\u76EE\u5F55\u8FD0\u884C\u3002");
      if (hasUnmanagedDinput8) {
        lines.push("\u2022 \u53E6\u5916\u68C0\u6D4B\u5230\u76EE\u5F55\u4E2D\u5B58\u5728 dinput8.dll\uFF0C\u901A\u8FC7 Steam \u539F\u7248\u8054\u7F51\u542F\u52A8\u65F6\u53EF\u80FD\u89E6\u53D1 EAC \u62E6\u622A\uFF0C\u5EFA\u8BAE\u79FB\u9664\u6216\u901A\u8FC7\u5C0F\u9ED1\u76D2\u91CD\u65B0\u7BA1\u7406\u3002");
      }
    } else {
      lines.push("\u2022 \u542F\u7528\u672C\u524D\u7F6E\u540E\u8BF7\u52FF\u518D\u901A\u8FC7\u65E7\u7248\u5916\u90E8 .bat \u542F\u52A8\u5668\u542F\u52A8\u6E38\u620F\uFF0C\u4E5F\u4E0D\u8981\u624B\u52A8\u4FEE\u6539 modengine.toml\uFF0C\u907F\u514D\u53CC\u5F15\u64CE\u91CD\u590D\u6CE8\u5165\u51B2\u7A81\u3002");
      lines.push("\u2022 \u5EFA\u8BAE\u505C\u7528\u65E7\u7248 ME2\uFF0C\u5E76\u5C06\u539F\u6709 Mod \u6587\u4EF6\u5939\u5BFC\u5165\u5C0F\u9ED1\u76D2\u7EDF\u4E00\u7BA1\u7406\u3002");
    }
    return {
      existingLoaderFiles,
      notice: {
        title: "\u68C0\u6D4B\u5230\u6E38\u620F\u76EE\u5F55\u5DF2\u6709\u5176\u5B83 Mod Engine \u6587\u4EF6",
        content: lines.join("\n"),
        confirmText: "\u77E5\u9053\u4E86\uFF0C\u7EE7\u7EED\u5B89\u88C5\u524D\u7F6E"
      }
    };
  }
  return {
    existingLoaderFiles,
    notice: {
      title: "\u68C0\u6D4B\u5230\u6E38\u620F\u76EE\u5F55\u5DF2\u6709\u624B\u52A8\u5B89\u88C5\u7684 dinput8.dll",
      content: isLauncherMode ? [
        `\u68C0\u6D4B\u5230${targetLabel}\u4E2D\u5DF2\u5B58\u5728 dinput8.dll\u3002`,
        "",
        "\u2022 \u5C0F\u9ED1\u76D2\u7684\u827E\u5C14\u767B\u6CD5\u73AF\u524D\u7F6E\u91C7\u7528\u65E0 dinput8.dll \u7684\u79BB\u7EBF\u542F\u52A8\u5668\u65B9\u6848\u4EE5\u4FDD\u62A4\u539F\u7248 Steam EAC \u8054\u673A\u73AF\u5883\u3002",
        "\u2022 \u5982\u8BE5 dinput8.dll \u4E3A\u5176\u5B83 Mod \u52A0\u8F7D\u5668\uFF0C\u901A\u8FC7 Steam \u8054\u7F51\u542F\u52A8\u65F6\u53EF\u80FD\u89E6\u53D1 EAC \u62E6\u622A\uFF0C\u5EFA\u8BAE\u5148\u79FB\u9664\u5E76\u901A\u8FC7\u5C0F\u9ED1\u76D2\u7EDF\u4E00\u7BA1\u7406 Mod\u3002"
      ].join("\n") : [
        `\u68C0\u6D4B\u5230${targetLabel}\u4E2D\u5DF2\u5B58\u5728\u975E\u5C0F\u9ED1\u76D2\u53D7\u7BA1\u7684 dinput8.dll\uFF08\u53EF\u80FD\u662F\u624B\u52A8\u5B89\u88C5\u7684 Mod \u6216\u5176\u5B83\u52A0\u8F7D\u5668\uFF09\u3002`,
        "",
        "\u2022 \u7EE7\u7EED\u5B89\u88C5\u5C0F\u9ED1\u76D2\u524D\u7F6E\u4F1A\u7531 VFS \u5907\u4EFD\u5E76\u63A5\u7BA1\u8BE5\u6587\u4EF6\uFF08\u5378\u8F7D\u524D\u7F6E\u65F6\u81EA\u52A8\u8FD8\u539F\uFF09\uFF0C\u539F\u6709\u624B\u5DE5\u6587\u4EF6\u4E0D\u4F1A\u81EA\u52A8\u52A0\u5165\u94FE\u5F0F\u52A0\u8F7D\u3002",
        "\u2022 \u5982\u9700\u4FDD\u7559\u8BE5 dinput8.dll Mod \u5E76\u4E0E\u5176\u5B83 Mod \u5171\u5B58\uFF0C\u8BF7\u901A\u8FC7\u5C0F\u9ED1\u76D2 Mod \u7BA1\u7406\u5668\u91CD\u65B0\u5BFC\u5165\u5B89\u88C5\uFF0C\u5C0F\u9ED1\u76D2\u4F1A\u81EA\u52A8\u5C06\u5176\u9694\u79BB\u5E76\u52A0\u5165\u94FE\u5F0F\u52A0\u8F7D\u3002"
      ].join("\n"),
      confirmText: "\u77E5\u9053\u4E86\uFF0C\u7EE7\u7EED\u5B89\u88C5\u524D\u7F6E"
    }
  };
}
async function getLoaderStatus(context, game2, gamePath) {
  const resolved = String(gamePath || await resolveMultiPlatformGamePath(context, { steamAppIds: [game2.appid] }) || "");
  const join = context.api.util.path.join;
  const directory = resolved ? join(resolved, game2.directory) : "";
  const files = requiredLoaderFiles(game2);
  const expectedLaunchMode = game2.launchMode || "dinput8";
  const configFile = game2.loader === "me2" ? "modengine.toml" : "modengine.ini";
  const checks = await Promise.all(files.map((file) => directory ? isFilePresent(context, join(directory, file)) : Promise.resolve(false)));
  let profileMatches = false;
  let hasManagedMarker = false;
  let managedConfigValid = false;
  let hasManagedDinput8 = false;
  let externalDlls = [];
  let profile = null;
  if (directory) {
    const markerIndex = files.indexOf(LOADER_MARKER);
    const configIndex = files.indexOf(configFile);
    const dinput8Index = files.indexOf("dinput8.dll");
    if (markerIndex >= 0 && checks[markerIndex]) {
      try {
        const rawProfile = await context.api.util.fs.readFile(join(directory, LOADER_MARKER), "utf8");
        const parsed = JSON.parse(String(rawProfile));
        const launchModeMatches = expectedLaunchMode === "launcher" ? parsed?.launchMode === "launcher" : !parsed?.launchMode || parsed?.launchMode === "dinput8";
        if (parsed?.schemaVersion === 1 && parsed?.appid === game2.appid && parsed?.loader === game2.loader && launchModeMatches && parsed?.overrideDirectory === OVERRIDE_DIRECTORY) {
          profile = parsed;
          hasManagedMarker = true;
        }
      } catch {
      }
    }
    if (configIndex >= 0 && checks[configIndex]) {
      try {
        const rawConfig = await context.api.util.fs.readFile(join(directory, configFile), "utf8");
        const configCheck = game2.loader === "me2" ? parseManagedMe2Config(String(rawConfig)) : { valid: String(rawConfig).replace(/\r/g, "").trim() === SOTFS_CONFIG.trim(), externalDlls: [] };
        managedConfigValid = configCheck.valid;
        if (configCheck.valid) externalDlls = configCheck.externalDlls;
      } catch {
      }
    }
    if (hasManagedMarker && profile) {
      const crypto = require("crypto");
      if (expectedLaunchMode !== "launcher" && dinput8Index >= 0 && checks[dinput8Index]) {
        try {
          const expectedDinput8 = profile.payloadHashes?.["dinput8.dll"];
          if (typeof expectedDinput8 === "string" && /^[a-f0-9]{64}$/.test(expectedDinput8)) {
            const bytes = await context.api.util.fs.readFile(join(directory, "dinput8.dll"));
            hasManagedDinput8 = crypto.createHash("sha256").update(bytes).digest("hex") === expectedDinput8;
          }
        } catch {
        }
      }
      if (checks.every(Boolean) && managedConfigValid) {
        try {
          const binaries = files.filter((file) => /\.(?:dll|exe)$/i.test(file));
          const hashes = await Promise.all(binaries.map(async (file) => {
            const expected = profile.payloadHashes?.[file];
            if (typeof expected !== "string" || !/^[a-f0-9]{64}$/.test(expected)) return false;
            const bytes = await context.api.util.fs.readFile(join(directory, file));
            return crypto.createHash("sha256").update(bytes).digest("hex") === expected;
          }));
          profileMatches = hashes.every(Boolean);
        } catch {
        }
      }
    }
  }
  const requirements = profileMatches ? [] : [{
    key: `souls-resource-loader-${game2.appid}`,
    name: `${game2.name} \u8D44\u6E90\u52A0\u8F7D\u524D\u7F6E\uFF08\u5C0F\u9ED1\u76D2\u914D\u7F6E\uFF09`,
    requirement: "enabled",
    modType: `${game2.appid}-game-root`,
    ...game2.requiredModId ? { modId: game2.requiredModId } : {},
    url: game2.loader === "me2" ? "https://github.com/Cloudef/ModEngine2" : "https://github.com/rainergeis/ModEngine-DS2-Compatible"
  }];
  const detection = profileMatches ? { existingLoaderFiles: [] } : await detectExistingLoaderNotice(context, game2, directory, { hasManagedMarker, managedConfigValid, hasManagedDinput8 });
  return {
    installed: profileMatches,
    gamePath: resolved,
    externalDlls,
    requirements,
    existingLoaderFiles: detection.existingLoaderFiles,
    ...detection.notice ? { notice: detection.notice } : {}
  };
}
async function getRequiredMods(context, game2, gamePath) {
  const status = await getLoaderStatus(context, game2, gamePath);
  return status.installed ? status : {
    ...status,
    code: "EXTENSION_REQUIRED_MODS_MISSING",
    requirement: {
      code: "EXTENSION_REQUIRED_MODS_MISSING",
      requirements: status.requirements,
      ...status.notice ? { notice: status.notice } : {}
    }
  };
}
function normalizePathForCompare(value) {
  return String(value || "").replace(/\\/g, "/").replace(/\/+/g, "/").replace(/^\.\//, "").toLowerCase();
}
function isTargetRelativeFile(targetPath, gamePath, game2, relFile, join) {
  const normalizedTarget = normalizePathForCompare(targetPath);
  const expectedRel = normalizePathForCompare(game2.directory ? `${game2.directory}/${relFile}` : relFile);
  const expectedAbs = normalizePathForCompare(join(gamePath, game2.directory, relFile));
  return normalizedTarget === expectedAbs || normalizedTarget === expectedRel;
}
function registerSoulsGame(context, game2) {
  const installers = createInstallers(game2);
  const target = `{gamePath}${game2.directory ? `/${game2.directory}` : ""}`;
  const join = context.api.util.path.join;
  const isLauncherMode = game2.launchMode === "launcher";
  context.registerGame({
    id: game2.appid,
    name: game2.name,
    executable: game2.executable,
    requiredFiles: [game2.executable],
    queryPath: (queryCtx) => resolveMultiPlatformGamePath(context, { steamAppIds: [game2.appid] }, queryCtx),
    environment: { SteamAPPId: String(game2.appid) },
    details: { steamAppId: game2.appid, nexusGameDomainName: game2.nexusDomain },
    setup: (discovery) => getRequiredMods(context, game2, discovery?.path)
  });
  const register = (id, modTypePriority, installerPriority, destPath, test, install, name) => {
    context.registerModType(
      id,
      modTypePriority,
      (idArg) => Number(idArg) === game2.appid,
      () => destPath,
      (input) => Array.isArray(input) && test(input.map(String), game2.appid).supported,
      { name }
    );
    context.registerInstaller(id, installerPriority, test, install);
  };
  const guardWithPrerequisite = (install) => async (files, staging, options) => {
    const status = await getRequiredMods(context, game2);
    if (!status.installed) throw Object.assign(new Error("Souls resource loader prerequisite missing"), { result: status });
    return install(files, staging, options);
  };
  if (game2.seamlessCoop) {
    register(installers.seamlessType, 40, 10, target, installers.testSeamless, installers.installSeamless, `${game2.name} Seamless Co-op`);
  }
  register(installers.rootType, 30, 15, target, installers.testRoot, installers.installRoot, `${game2.name} Loader / Root`);
  if (!isLauncherMode) {
    register(installers.dinput8ChainType, 28, 17, target, installers.testDinput8Chain, guardWithPrerequisite(installers.installDinput8Chain), `${game2.name} Chained dinput8 Plugin`);
  }
  register(installers.hybridType, 25, 18, target, installers.testHybrid, guardWithPrerequisite(installers.installHybrid), `${game2.name} Resources & DLL`);
  register(installers.dllType, 22, 19, target, installers.testDll, guardWithPrerequisite(installers.installDll), `${game2.name} External DLL`);
  register(installers.resourceType, 20, 20, `${target}/${OVERRIDE_DIRECTORY}`, installers.testResources, guardWithPrerequisite(installers.installResources), `${game2.name} Resources`);
  const registerFileMerge = context.registerFileMerge;
  if (game2.loader === "me2" && typeof registerFileMerge === "function") {
    registerFileMerge({
      id: `souls-me2-config-${game2.appid}`,
      test: (targetPath, gamePath) => isTargetRelativeFile(targetPath, gamePath, game2, "modengine.toml", join),
      merge: async (mergeContext) => {
        const externalDlls = [];
        for (const item of mergeContext.files) {
          const text = String(await context.api.util.fs.readFile(item.path, "utf8"));
          const fragment = parseExternalDllFragment(text);
          if (fragment) externalDlls.push(...fragment);
        }
        return { data: renderMe2Config(externalDlls) };
      }
    });
    if (!isLauncherMode) {
      registerFileMerge({
        id: `souls-dinput8-chain-${game2.appid}`,
        test: (targetPath, gamePath) => isTargetRelativeFile(targetPath, gamePath, game2, DINPUT8_CHAIN_RELPATH, join),
        merge: async (mergeContext) => {
          const chainedDlls = [];
          for (const item of mergeContext.files) {
            const text = String(await context.api.util.fs.readFile(item.path, "utf8"));
            const fragment = parseDinput8ChainFragment(text);
            if (fragment) chainedDlls.push(...fragment);
          }
          return { data: renderDinput8Chain(chainedDlls) };
        }
      });
    }
  }
  const registerModTool = context.registerModTool;
  if (typeof registerModTool === "function" && isLauncherMode) {
    registerModTool({
      id: `me2-offline-launch-${game2.appid}`,
      title: "ModEngine 2 \u79BB\u7EBF\u542F\u52A8",
      status: async (input) => {
        const status = await getLoaderStatus(context, game2, input.gamePath);
        const gameDir = input.gamePath ? join(input.gamePath, game2.directory) : "";
        let hasUnexpectedDinput8 = false;
        if (gameDir) {
          try {
            hasUnexpectedDinput8 = Boolean((await context.api.util.fs.stat(join(gameDir, "dinput8.dll"))).isFile);
          } catch {
          }
        }
        const dllSummary = status.externalDlls.length ? `\u5DF2\u6302\u8F7D ${status.externalDlls.length} \u4E2A\u5916\u90E8 DLL` : "\u4EC5\u542F\u7528\u7ED3\u6784\u5316\u8D44\u6E90\u8986\u76D6";
        const parts = status.installed ? [`\u79BB\u7EBF\u6A21\u5F0F\u542F\u52A8\uFF08${dllSummary}\uFF09`] : [`\u8BF7\u5148\u5B89\u88C5\u5E76\u542F\u7528 ${game2.name} \u8D44\u6E90\u52A0\u8F7D\u524D\u7F6E`];
        if (hasUnexpectedDinput8) {
          parts.push("\u8B66\u544A\uFF1A\u6E38\u620F\u76EE\u5F55\u5B58\u5728 dinput8.dll\uFF0C\u901A\u8FC7 Steam \u6B63\u5E38\u8054\u7F51\u542F\u52A8\u65F6\u53EF\u80FD\u89E6\u53D1 EAC \u62E6\u622A");
        }
        return {
          installed: status.installed,
          attention: !status.installed || hasUnexpectedDinput8,
          message: parts.join("\uFF1B"),
          outputs: status.externalDlls.map((name) => ({ name, missing: false }))
        };
      },
      executable: async (input) => {
        const status = await getLoaderStatus(context, game2, input.gamePath);
        if (!status.installed || !status.gamePath) {
          throw new Error(`\u8BF7\u5148\u5B89\u88C5\u5E76\u542F\u7528 ${game2.name} \u8D44\u6E90\u52A0\u8F7D\u524D\u7F6E\u540E\u518D\u79BB\u7EBF\u542F\u52A8\u3002`);
        }
        const gameDir = join(status.gamePath, game2.directory);
        return {
          path: join(gameDir, ME2_LAUNCHER_RELPATH),
          cwd: gameDir,
          args: [
            "-t",
            "er",
            "-p",
            join(status.gamePath, game2.executable),
            "-c",
            join(gameDir, "modengine.toml"),
            "--modengine-dll",
            join(gameDir, ".heybox-souls-loader/modengine2.dll")
          ]
        };
      }
    });
  }
  const seamlessConfig = resolveSeamlessCoopConfig(game2);
  if (typeof registerModTool === "function" && seamlessConfig) {
    registerModTool({
      id: `seamless-coop-${game2.appid}`,
      title: "Seamless Co-op \u542F\u52A8\u5668",
      status: async (input) => {
        const gameDir = input.gamePath ? join(input.gamePath, game2.directory) : "";
        let installed = false;
        if (gameDir) {
          try {
            installed = Boolean((await context.api.util.fs.stat(join(gameDir, seamlessConfig.launcher))).isFile);
          } catch {
          }
        }
        const readyMessage = isLauncherMode ? "\u53EF\u76F4\u63A5\u542F\u52A8\u65E0\u7F1D\u8054\u673A\uFF08\u72EC\u7ACB\u5B58\u6863\uFF09\uFF1B\u5982\u9700\u540C\u65F6\u52A0\u8F7D\u5176\u4ED6\u8D44\u6E90 Mod\uFF0C\u8BF7\u6539\u7528\u300CModEngine 2 \u79BB\u7EBF\u542F\u52A8\u300D" : "\u53EF\u76F4\u63A5\u542F\u52A8\u65E0\u7F1D\u8054\u673A\uFF08\u72EC\u7ACB\u5B58\u6863\uFF09\uFF1B\u542F\u7528\u5C0F\u9ED1\u76D2\u524D\u7F6E\u540E\uFF0C\u4ECE Steam \u76F4\u63A5\u542F\u52A8\u5373\u53EF\u81EA\u52A8\u4E0E\u5176\u5B83 Mod \u540C\u65F6\u751F\u6548";
        return {
          installed,
          attention: false,
          message: installed ? readyMessage : "\u5C1A\u672A\u5B89\u88C5 Seamless Co-op Mod"
        };
      },
      executable: async (input) => {
        const gameDir = join(input.gamePath, game2.directory);
        const launcherPath = join(gameDir, seamlessConfig.launcher);
        try {
          if (!(await context.api.util.fs.stat(launcherPath)).isFile) throw new Error("missing");
        } catch {
          throw new Error("\u5C1A\u672A\u5B89\u88C5 Seamless Co-op\uFF0C\u8BF7\u5148\u5B89\u88C5\u5E76\u542F\u7528\u65E0\u7F1D\u8054\u673A Mod\u3002");
        }
        return { path: launcherPath, cwd: gameDir, args: [] };
      }
    });
  }
  context.registerExtensionAction(game2.appid, "getExtensionRequiredMods", () => getRequiredMods(context, game2));
  return true;
}

// extensions/EldenRing/index.ts
var game = {
  appid: 1245620,
  name: "ELDEN RING",
  executable: "Game/eldenring.exe",
  directory: "Game",
  nexusDomain: "eldenring",
  loader: "me2",
  launchMode: "launcher",
  requiredModId: 136749,
  seamlessCoop: true,
  resourceDirectories: [
    "action",
    "asset",
    "chr",
    "cutscene",
    "event",
    "expression",
    "facegen",
    "font",
    "map",
    "material",
    "menu",
    "movie",
    "movie_dlc",
    "msg",
    "mtd",
    "other",
    "param",
    "parts",
    "script",
    "sd",
    "sfx",
    "shader",
    "sound"
  ],
  resourceFiles: ["regulation.bin"],
  gameNativeDlls: [
    "amd_ags_x64.dll",
    "bink2w64.dll",
    "eossdk-win64-shipping.dll",
    "oo2core_6_win64.dll",
    "steam_api64.dll"
  ]
};
var {
  testSeamless,
  installSeamless,
  testRoot,
  installRoot,
  testHybrid,
  installHybrid,
  testDll,
  installDll,
  testResources,
  installResources
} = createInstallers(game);
var getExtensionRequiredMods = (context, gamePath) => getRequiredMods(context, game, gamePath);
var index_default = (context) => registerSoulsGame(context, game);
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  ME2_CONFIG,
  SOTFS_CONFIG,
  game,
  getExtensionRequiredMods,
  installDll,
  installHybrid,
  installResources,
  installRoot,
  installSeamless,
  parseDinput8ChainFragment,
  parseExternalDllFragment,
  parseManagedMe2Config,
  renderDinput8Chain,
  renderMe2Config,
  serializeDinput8ChainFragment,
  serializeExternalDllFragment,
  testDll,
  testHybrid,
  testResources,
  testRoot,
  testSeamless
});
