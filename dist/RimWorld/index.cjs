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

// extensions/RimWorld/index.ts
var index_exports = {};
__export(index_exports, {
  default: () => index_default
});
module.exports = __toCommonJS(index_exports);
var import_fs = __toESM(require("fs"));
var import_path = __toESM(require("path"));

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

// extensions/RimWorld/index.ts
var GAME_ID = 294100;
var MOD_TYPE_ID = "rimworld-steam-mod";
var ABOUT_XML_FILE = "about.xml";
var GIT_FILES = /* @__PURE__ */ new Set([".gitignore", ".gitattributes"]);
var ROOT_FOLDER_FILES = /* @__PURE__ */ new Set(["readme.md", "license", "contributing.md"]);
function getArchiveSegments(filePath) {
  if (filePath.includes("\0")) {
    throw new Error("Archive path contains invalid null byte");
  }
  const segments = filePath.replace(/\\/g, "/").replace(/^\/+/, "").split("/").filter(Boolean);
  if (segments.some((segment) => segment === "..")) {
    throw new Error(`Archive path is not safe: ${filePath}`);
  }
  return segments;
}
function archiveBaseName(filePath) {
  const segments = getArchiveSegments(filePath);
  return segments[segments.length - 1] || "";
}
function hasFileExtension(filePath) {
  return import_path.default.extname(archiveBaseName(filePath)) !== "";
}
function sanitizeFileName(context, name) {
  return context.api.util.sanitizeFilename(name, "rimworld_mod").replace(/\./g, "_");
}
function toDestinationPath(context, segments) {
  const safeSegments = segments.map((segment) => context.api.util.sanitizeFilename(segment, "_"));
  if (safeSegments.length === 0) {
    throw new Error("Archive destination path is empty");
  }
  return import_path.default.join(...safeSegments);
}
var EPIC_CATALOG_NAMESPACES = ["7051eadbb8c2435caf32a9bc0dc17936"];
async function findGame(context, queryCtx) {
  return resolveMultiPlatformGamePath(
    context,
    { steamAppIds: [GAME_ID], epicCatalogNamespaces: EPIC_CATALOG_NAMESPACES },
    queryCtx
  );
}
function isAboutFile(filePath) {
  return archiveBaseName(filePath).toLowerCase() === ABOUT_XML_FILE;
}
function getRootSegment(files, aboutFile) {
  const rootCandidate = files.find((file) => ROOT_FOLDER_FILES.has(archiveBaseName(file).toLowerCase()));
  return getArchiveSegments(rootCandidate || aboutFile)[0] || "";
}
function isLooseRootArchive(files) {
  const topSegments = /* @__PURE__ */ new Set();
  for (const file of files) {
    const first = getArchiveSegments(file)[0];
    if (first) topSegments.add(first);
    if (topSegments.size > 1) return true;
  }
  return false;
}
function readPackageId(parsedXml) {
  const metadata = parsedXml?.ModMetaData;
  const packageId = metadata?.packageId;
  if (Array.isArray(packageId)) return typeof packageId[0] === "string" ? packageId[0] : void 0;
  return typeof packageId === "string" ? packageId : void 0;
}
async function getModNameFromAboutXml(context, aboutFile, stagingPath, options) {
  const sourcePath = options?.sourcePathByFile?.[aboutFile] || (stagingPath ? import_path.default.join(stagingPath, ...getArchiveSegments(aboutFile)) : void 0);
  if (!sourcePath) return void 0;
  try {
    const fileData = await import_fs.default.promises.readFile(sourcePath, { encoding: "utf8" });
    const parsed = await context.api.util.fileParseApi.parseXmlToObject(fileData);
    return readPackageId(parsed);
  } catch {
    return void 0;
  }
}
async function testSupportedSteamMod(_context, files, gameId) {
  if (Number(gameId) !== GAME_ID) {
    return { supported: false, requiredFiles: [] };
  }
  const aboutFiles = files.filter(isAboutFile);
  if (aboutFiles.length === 0) {
    return { supported: false, requiredFiles: [] };
  }
  if (aboutFiles.length > 1) {
    console.warn("RimWorld installer skipped archive with multiple About.xml files.");
    return { supported: false, requiredFiles: [] };
  }
  return { supported: true, requiredFiles: [] };
}
async function installSteamMod(context, files, stagingPath, options) {
  const aboutFile = files.find(isAboutFile);
  if (!aboutFile) {
    return { instructions: [] };
  }
  const rootSegment = getRootSegment(files, aboutFile);
  const looseRootArchive = isLooseRootArchive(files);
  const modNameFromAbout = await getModNameFromAboutXml(context, aboutFile, stagingPath, options);
  const modName = sanitizeFileName(context, modNameFromAbout || rootSegment || "rimworld_mod");
  const filtered = files.filter((filePath) => {
    const baseName = archiveBaseName(filePath).toLowerCase();
    return !/[\\/]$/.test(filePath) && hasFileExtension(filePath) && !GIT_FILES.has(baseName);
  });
  const instructions = filtered.map((file) => {
    const fileSegments = getArchiveSegments(file);
    if (looseRootArchive) {
      return {
        type: "copy",
        source: file,
        destination: toDestinationPath(context, [modName, ...fileSegments])
      };
    }
    if (rootSegment && fileSegments.length > 1 && fileSegments[0] === rootSegment) {
      return {
        type: "copy",
        source: file,
        destination: toDestinationPath(context, [modName, ...fileSegments.slice(1)])
      };
    }
    return {
      type: "copy",
      source: file,
      destination: toDestinationPath(context, [modName, ...fileSegments])
    };
  });
  return { instructions };
}
async function main(context) {
  context.registerGame({
    id: GAME_ID,
    name: "RimWorld",
    mergeMods: true,
    queryPath: (queryCtx) => findGame(context, queryCtx),
    logo: "gameart.jpg",
    executable: "RimWorldWin64.exe",
    requiredFiles: ["RimWorldWin64.exe"],
    environment: {
      SteamAPPId: String(GAME_ID)
    },
    details: {
      steamAppId: GAME_ID
    }
  });
  context.registerModType(
    MOD_TYPE_ID,
    25,
    () => true,
    () => "{gamePath}/Mods",
    () => Promise.resolve(false),
    { name: "RimWorld Steam Mod" }
  );
  context.registerInstaller(
    MOD_TYPE_ID,
    25,
    (files, gameId) => testSupportedSteamMod(context, files, gameId),
    (files, stagingPathOrOptions, maybeOptions) => {
      const stagingPath = typeof stagingPathOrOptions === "string" ? stagingPathOrOptions : void 0;
      const options = typeof stagingPathOrOptions === "string" ? maybeOptions : stagingPathOrOptions;
      return installSteamMod(context, files, stagingPath, options);
    }
  );
  return true;
}
var index_default = main;
