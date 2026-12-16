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

// extensions/WitchsApocalypticJourney/index.ts
var index_exports = {};
__export(index_exports, {
  default: () => index_default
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

// utils/shared-utils/dist/json.js
function stripJsonComments(input) {
  let output = "";
  let inString = false;
  let escaped = false;
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    const next = input[i + 1];
    if (inString) {
      output += char;
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }
    if (char === '"') {
      inString = true;
      output += char;
      continue;
    }
    if (char === "/" && next === "/") {
      i += 2;
      while (i < input.length && input[i] !== "\n" && input[i] !== "\r")
        i += 1;
      i -= 1;
      continue;
    }
    if (char === "/" && next === "*") {
      i += 2;
      while (i < input.length && !(input[i] === "*" && input[i + 1] === "/"))
        i += 1;
      if (i >= input.length)
        throw new Error("Unterminated block comment");
      i += 1;
      continue;
    }
    output += char;
  }
  return output;
}
function stripJsonTrailingCommas(input) {
  let output = "";
  let inString = false;
  let escaped = false;
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (inString) {
      output += char;
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }
    if (char === '"') {
      inString = true;
      output += char;
      continue;
    }
    if (char === ",") {
      let nextIndex = i + 1;
      while (nextIndex < input.length && /\s/.test(input[nextIndex]))
        nextIndex += 1;
      if (input[nextIndex] === "}" || input[nextIndex] === "]")
        continue;
    }
    output += char;
  }
  return output;
}
function formatJSONPlainText(input) {
  const text = String(input ?? "").replace(/^\uFEFF/, "");
  return stripJsonTrailingCommas(stripJsonComments(text));
}

// extensions/WitchsApocalypticJourney/index.ts
var fs = require("fs");
var path = require("path");
var GAME_ID = 3709430;
var GAME_NAME = "Witch's Apocalyptic Journey";
var EXECUTABLE = "Witch's Apocalyptic Journey.exe";
var MOD_ID = `${GAME_ID}-mod`;
var MOD_NAME = "Mod";
var MOD_PATH = path.join("Witch's Apocalyptic Journey_Data", "Mods");
var MOD_TYPE_PRIORITY = 100;
var INSTALLER_PRIORITY = 100;
var MOD_CONFIG_FILE = "modconfig.json";
function normalizeArchivePath(file) {
  const normalized = String(file || "").replace(/\\/g, "/").replace(/^\.\/+/, "").replace(/\/+/g, "/").trim();
  if (!normalized || normalized.endsWith("/")) return null;
  if (normalized.startsWith("/") || /^[A-Za-z]:\//.test(normalized)) return null;
  const segments = normalized.split("/");
  if (segments.some((segment) => !segment || segment === "." || segment === "..")) return null;
  return segments.join("/");
}
function normalizeFiles(files) {
  return files.map((file) => {
    const normalized = normalizeArchivePath(file);
    if (!normalized) return null;
    return {
      source: normalized,
      normalized,
      segments: normalized.split("/")
    };
  }).filter(Boolean);
}
function isModConfig(entry) {
  return entry.segments[entry.segments.length - 1]?.toLowerCase() === MOD_CONFIG_FILE;
}
function findModRoot(files) {
  const config = normalizeFiles(files).find(isModConfig);
  if (!config) return null;
  return {
    config,
    rootSegments: config.segments.slice(0, -1)
  };
}
function readModName(stagingPath, configPath) {
  if (!stagingPath || typeof stagingPath !== "string") {
    throw new Error("WitchsApocalypticJourney installer requires stagingPath to read ModConfig.json");
  }
  const configFullPath = path.join(stagingPath, configPath);
  const configText = fs.readFileSync(configFullPath, "utf8");
  const normalizedConfigText = formatJSONPlainText(configText);
  const config = JSON.parse(normalizedConfigText);
  if (typeof config?.ModName !== "string" || !config.ModName.trim()) {
    throw new Error("ModConfig.json must contain a non-empty ModName field");
  }
  const modName = config.ModName.trim();
  if (/[<>:"/\\|?*\x00-\x1F]/.test(modName) || /[. ]$/.test(modName) || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(modName)) {
    throw new Error(`ModConfig.json ModName is not a valid Windows folder name: ${modName}`);
  }
  return modName;
}
function getRelativeToModRoot(entry, rootSegments) {
  if (entry.segments.length <= rootSegments.length) return null;
  for (let i = 0; i < rootSegments.length; i++) {
    if (entry.segments[i] !== rootSegments[i]) return null;
  }
  return entry.segments.slice(rootSegments.length);
}
async function findGame(context, queryCtx) {
  return resolveMultiPlatformGamePath(context, { steamAppIds: [GAME_ID] }, queryCtx);
}
function testMod(files, gameId) {
  return {
    supported: Number(gameId) === GAME_ID && !!findModRoot(files)
  };
}
function installMod(files, stagingPath) {
  const modRoot = findModRoot(files);
  if (!modRoot) {
    return { modTypeId: MOD_ID, instructions: [] };
  }
  const modName = readModName(stagingPath, modRoot.config.source);
  const instructions = normalizeFiles(files).map((entry) => {
    const relativeSegments = getRelativeToModRoot(entry, modRoot.rootSegments);
    if (!relativeSegments) return null;
    return {
      type: "copy",
      source: entry.source,
      destination: path.join(modName, ...relativeSegments)
    };
  }).filter(Boolean);
  return {
    modTypeId: MOD_ID,
    instructions
  };
}
async function main(context) {
  context.registerGame({
    id: GAME_ID,
    name: GAME_NAME,
    shortName: GAME_NAME,
    executable: () => EXECUTABLE,
    queryPath: (queryCtx) => findGame(context, queryCtx),
    modPath: MOD_PATH,
    modPathIsRelative: true,
    requiredFiles: []
  });
  context.registerModType(
    MOD_ID,
    MOD_TYPE_PRIORITY,
    (gameId) => Number(gameId) === GAME_ID,
    () => `{gamePath}/${MOD_PATH}`,
    () => Promise.resolve(false),
    { name: MOD_NAME }
  );
  context.registerInstaller(MOD_ID, INSTALLER_PRIORITY, testMod, installMod);
}
var index_default = main;
