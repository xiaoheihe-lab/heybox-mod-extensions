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

// extensions/MonsterHunterRise/index.ts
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

// utils/engine-utils/dist/re-engine/index.js
function isUnsafeSegment(segment) {
  return segment === "." || segment === ".." || segment.includes("\0");
}
function normalizeArchivePath(filePath) {
  const raw = String(filePath || "");
  if (raw.includes("\0") || raw.includes("://"))
    return null;
  const normalized = raw.replace(/\\/g, "/").replace(/^\/+/, "").replace(/^(\.\/)+/g, "").replace(/\/+/g, "/").trim();
  if (!normalized || normalized.endsWith("/"))
    return null;
  if (normalized.startsWith("/") || /^[A-Za-z]:\//.test(normalized))
    return null;
  const segments = normalized.split("/").filter(Boolean);
  if (segments.some(isUnsafeSegment))
    return null;
  return segments.join("/");
}
function normalizeEntries(files) {
  return files.map((file) => {
    const source = normalizeArchivePath(file);
    if (!source)
      return null;
    return {
      source,
      segments: source.split("/")
    };
  }).filter(Boolean);
}
function archiveBaseName(filePath) {
  const normalized = normalizeArchivePath(filePath);
  if (!normalized)
    return "";
  const parts = normalized.split("/");
  return parts[parts.length - 1] || "";
}
function archiveExtName(filePath) {
  const base = archiveBaseName(filePath);
  const dot = base.lastIndexOf(".");
  return dot >= 0 ? base.slice(dot).toLowerCase() : "";
}
function hasSegment(entry, marker) {
  const expected = marker.toLowerCase();
  return entry.segments.some((segment) => segment.toLowerCase() === expected);
}
function findSegmentIndex(entry, marker) {
  const expected = marker.toLowerCase();
  return entry.segments.findIndex((segment) => segment.toLowerCase() === expected);
}
function joinPath(pathApi, ...segments) {
  return pathApi.join(...segments.filter(Boolean));
}
function getFileFlags(files) {
  const flags = {
    hasDinput: false,
    hasReframework: false,
    hasAutorun: false,
    hasPlugins: false,
    hasNatives: false,
    hasPak: false
  };
  for (const entry of normalizeEntries(files)) {
    const base = entry.segments[entry.segments.length - 1]?.toLowerCase() || "";
    if (base === "dinput8.dll")
      flags.hasDinput = true;
    if (hasSegment(entry, "reframework"))
      flags.hasReframework = true;
    if (hasSegment(entry, "autorun"))
      flags.hasAutorun = true;
    if (hasSegment(entry, "plugins"))
      flags.hasPlugins = true;
    if (hasSegment(entry, "natives"))
      flags.hasNatives = true;
    if (archiveExtName(entry.source) === ".pak")
      flags.hasPak = true;
  }
  return flags;
}
function toTesterResult(gameId, expectedGameId, supported) {
  return {
    supported: Number(gameId) === expectedGameId && supported,
    requiredFiles: []
  };
}
function testReEngineReframeworkLoader(files, gameId, expectedGameId) {
  return toTesterResult(gameId, expectedGameId, getFileFlags(files).hasDinput);
}
function testReEngineReframework(files, gameId, expectedGameId) {
  const flags = getFileFlags(files);
  return toTesterResult(gameId, expectedGameId, !flags.hasDinput && flags.hasReframework);
}
function testReEngineAutorun(files, gameId, expectedGameId) {
  const flags = getFileFlags(files);
  return toTesterResult(gameId, expectedGameId, !flags.hasDinput && !flags.hasReframework && flags.hasAutorun);
}
function testReEnginePlugins(files, gameId, expectedGameId) {
  const flags = getFileFlags(files);
  return toTesterResult(gameId, expectedGameId, !flags.hasDinput && !flags.hasReframework && !flags.hasAutorun && flags.hasPlugins);
}
function testReEngineNatives(files, gameId, expectedGameId) {
  const flags = getFileFlags(files);
  return toTesterResult(gameId, expectedGameId, !flags.hasDinput && !flags.hasReframework && !flags.hasAutorun && !flags.hasPlugins && flags.hasNatives);
}
function testReEnginePak(files, gameId, expectedGameId) {
  const flags = getFileFlags(files);
  return toTesterResult(gameId, expectedGameId, !flags.hasDinput && !flags.hasReframework && !flags.hasAutorun && !flags.hasPlugins && !flags.hasNatives && flags.hasPak);
}
function buildMarkerFolderInstructions(pathApi, files, markerFolder, targetPrefix) {
  const instructions = [];
  for (const entry of normalizeEntries(files)) {
    const markerIndex = findSegmentIndex(entry, markerFolder);
    if (markerIndex < 0)
      continue;
    const suffix = entry.segments.slice(markerIndex + 1);
    if (suffix.length === 0)
      continue;
    instructions.push({
      type: "copy",
      source: entry.source,
      destination: joinPath(pathApi, ...targetPrefix, ...suffix)
    });
  }
  return instructions;
}
function buildReframeworkSiblingInstructions(pathApi, files) {
  const entries = normalizeEntries(files);
  const roots = /* @__PURE__ */ new Set();
  for (const entry of entries) {
    const base = entry.segments[entry.segments.length - 1]?.toLowerCase() || "";
    if (base === "dinput8.dll") {
      roots.add(entry.segments.slice(0, -1).join("/"));
    }
  }
  const instructions = [];
  const seen = /* @__PURE__ */ new Set();
  for (const root of roots) {
    const rootSegments = root ? root.split("/") : [];
    for (const entry of entries) {
      if (entry.segments.length <= rootSegments.length)
        continue;
      const underRoot = rootSegments.every((segment, index) => entry.segments[index] === segment);
      if (!underRoot)
        continue;
      const relativeSegments = entry.segments.slice(rootSegments.length);
      const key = `${entry.source}\0${relativeSegments.join("/")}`;
      if (seen.has(key))
        continue;
      seen.add(key);
      instructions.push({
        type: "copy",
        source: entry.source,
        destination: joinPath(pathApi, ...relativeSegments)
      });
    }
  }
  return instructions;
}
function extractPatchNumber(fileName) {
  const match = /patch_(\d+)\.pak$/iu.exec(fileName);
  return match ? Number(match[1]) || 0 : 0;
}
async function isFile(fsApi, filePath) {
  try {
    const stat = await fsApi.stat(filePath);
    return !!stat.isFile;
  } catch {
    return false;
  }
}
async function getNextReEnginePakIndex(pathApi, fsApi, gameRoot) {
  let entries = [];
  try {
    entries = await fsApi.readdir(gameRoot);
  } catch {
    return 1;
  }
  let maxPatch = 0;
  for (const entry of entries) {
    const fullPath = pathApi.join(gameRoot, entry);
    if (!await isFile(fsApi, fullPath))
      continue;
    if (!entry.toLowerCase().endsWith(".pak"))
      continue;
    maxPatch = Math.max(maxPatch, extractPatchNumber(entry));
  }
  return maxPatch + 1;
}
function createReEnginePakName(index) {
  return `re_chunk_000.pak.patch_${String(index).padStart(3, "0")}.pak`;
}
function getReEnginePakDeployments(metaInfo) {
  const raw = metaInfo?.reEnginePakDeployments;
  if (!Array.isArray(raw))
    return [];
  return raw.map((item) => {
    if (!item || typeof item !== "object")
      return null;
    const value = item;
    const originalArchivePath = String(value.originalArchivePath || "");
    const deployedFilename = String(value.deployedFilename || "");
    const patchNumber = Number(value.patchNumber || extractPatchNumber(deployedFilename));
    if (!originalArchivePath || !deployedFilename || !Number.isFinite(patchNumber) || patchNumber <= 0)
      return null;
    return {
      engineFamily: "re-engine",
      normalizeGroup: String(value.normalizeGroup || "re_chunk_000.pak"),
      originalArchivePath,
      deployedFilename,
      patchNumber
    };
  }).filter(Boolean);
}
function updateReEnginePakDeployment(deployments, deploymentToUpdate, toFilename, patchNumber) {
  return deployments.map((item) => {
    if (item.normalizeGroup !== deploymentToUpdate.normalizeGroup || item.originalArchivePath !== deploymentToUpdate.originalArchivePath)
      return item;
    return {
      ...item,
      deployedFilename: toFilename,
      patchNumber
    };
  });
}
async function buildPakInstructions(pathApi, fsApi, files, gameRoot) {
  let nextIndex = await getNextReEnginePakIndex(pathApi, fsApi, gameRoot);
  const instructions = [];
  const deployments = [];
  for (const entry of normalizeEntries(files)) {
    if (archiveExtName(entry.source) !== ".pak")
      continue;
    const deployedFilename = createReEnginePakName(nextIndex);
    instructions.push({
      type: "copy",
      source: entry.source,
      destination: deployedFilename
    });
    deployments.push({
      engineFamily: "re-engine",
      normalizeGroup: "re_chunk_000.pak",
      originalArchivePath: entry.source,
      deployedFilename,
      patchNumber: nextIndex
    });
    nextIndex += 1;
  }
  return { instructions, deployments };
}
function installReEngineReframeworkLoader(pathApi, files) {
  return { instructions: buildReframeworkSiblingInstructions(pathApi, files) };
}
function installReEngineReframework(pathApi, files) {
  return { instructions: buildMarkerFolderInstructions(pathApi, files, "reframework", ["reframework"]) };
}
function installReEngineAutorun(pathApi, files) {
  return { instructions: buildMarkerFolderInstructions(pathApi, files, "autorun", ["reframework", "autorun"]) };
}
function installReEnginePlugins(pathApi, files) {
  return { instructions: buildMarkerFolderInstructions(pathApi, files, "plugins", ["reframework", "plugins"]) };
}
function installReEngineNatives(pathApi, files) {
  return { instructions: buildMarkerFolderInstructions(pathApi, files, "natives", ["natives"]) };
}
async function installReEnginePak(pathApi, fsApi, files, gameRoot) {
  const { instructions, deployments } = await buildPakInstructions(pathApi, fsApi, files, gameRoot);
  return {
    instructions: [
      ...instructions,
      {
        type: "attribute",
        key: "reEnginePakDeployments",
        value: deployments
      }
    ]
  };
}
function normalizeFsComparablePath(input) {
  return String(input || "").replace(/\\/g, "/").toLowerCase();
}
function fsPathBaseName(filePath) {
  const normalized = String(filePath || "").replace(/\\/g, "/").replace(/\/+$/g, "");
  if (!normalized || normalized.includes("\0"))
    return "";
  const parts = normalized.split("/");
  return parts[parts.length - 1] || "";
}
function fsPathExtName(filePath) {
  const base = fsPathBaseName(filePath);
  const dot = base.lastIndexOf(".");
  return dot >= 0 ? base.slice(dot).toLowerCase() : "";
}
function isManagedGameFile(targetPath, entries) {
  const normalized = normalizeFsComparablePath(targetPath);
  return entries.some((entry) => normalizeFsComparablePath(entry.targetPath) === normalized);
}
function getUnmanagedOccupiedFilenames(mutation, selectedEntries) {
  const occupied = /* @__PURE__ */ new Set();
  for (const file of mutation.gameFiles || []) {
    if (fsPathExtName(file.targetPath) !== ".pak")
      continue;
    if (file.managed || isManagedGameFile(file.targetPath, selectedEntries))
      continue;
    const name = fsPathBaseName(file.targetPath).toLowerCase();
    if (name)
      occupied.add(name);
  }
  return occupied;
}
function hasMatchingReEnginePakMetadata(entry, normalizeGroup) {
  if (fsPathExtName(entry.targetPath) !== ".pak")
    return false;
  const currentName = fsPathBaseName(entry.targetPath);
  return getReEnginePakDeployments(entry.metaInfo).some((item) => item.normalizeGroup === normalizeGroup && item.deployedFilename.toLowerCase() === currentName.toLowerCase());
}
function hasMissingReEnginePakDeployments(mutation, options = {}) {
  const normalizeGroup = options.normalizeGroup || "re_chunk_000.pak";
  return mutation.entries.some((entry) => (!options.modType || entry.modType === options.modType) && entry.exists === false && hasMatchingReEnginePakMetadata(entry, normalizeGroup));
}
function normalizeReEnginePakFiles(pathApi, mutation, options = {}) {
  const normalizeGroup = options.normalizeGroup || "re_chunk_000.pak";
  const records = [];
  const logPrefix = "[REEnginePakNormalize]";
  for (const entry of mutation.entries) {
    if (options.modType && entry.modType !== options.modType)
      continue;
    if (fsPathExtName(entry.targetPath) !== ".pak")
      continue;
    const deployments = getReEnginePakDeployments(entry.metaInfo);
    let currentTargetPath = entry.targetPath;
    let currentName = fsPathBaseName(currentTargetPath);
    const originalName = currentName;
    const deployment = deployments.find((item) => item.normalizeGroup === normalizeGroup && item.deployedFilename.toLowerCase() === currentName.toLowerCase()) || deployments.find((item) => item.normalizeGroup === normalizeGroup && item.deployedFilename.toLowerCase() === originalName.toLowerCase());
    if (!deployment) {
      continue;
    }
    if (entry.exists === false && mutation.adoptDeployment) {
      const candidates = (mutation.gameFiles || []).filter((file) => fsPathExtName(file.targetPath) === ".pak" && file.hash === entry.expectedHash && !file.managed);
      if (candidates.length === 1) {
        currentTargetPath = candidates[0].targetPath;
        currentName = fsPathBaseName(currentTargetPath);
        console.log(`${logPrefix} adopt ${entry.modKey}: ${entry.targetPath} -> ${currentTargetPath}`);
        mutation.adoptDeployment({
          modKey: entry.modKey,
          from: entry.targetPath,
          to: currentTargetPath,
          expectedHash: entry.expectedHash
        });
      } else {
        console.warn(`${logPrefix} skip missing ${entry.modKey}: ${entry.targetPath} candidates=${candidates.length}`);
        mutation.warn?.("RE Engine pak normalize skipped a missing managed pak because no unique same-hash candidate was found.", {
          target: entry.targetPath,
          candidates: candidates.length
        });
        continue;
      }
    }
    const patchNumber = extractPatchNumber(currentName);
    const normalizedEntry = currentTargetPath === entry.targetPath ? entry : { ...entry, targetPath: currentTargetPath, absolutePath: currentTargetPath, exists: true };
    records.push({
      entry: normalizedEntry,
      deployment,
      patchNumber,
      targetFilename: currentName,
      finalFilename: currentName,
      finalPatchNumber: patchNumber
    });
  }
  if (records.length === 0) {
    return;
  }
  records.sort((a, b) => a.patchNumber - b.patchNumber || String(a.entry.modKey).localeCompare(String(b.entry.modKey)) || a.targetFilename.localeCompare(b.targetFilename));
  const selectedEntries = records.map((record) => record.entry);
  const occupiedUnmanagedFilenames = getUnmanagedOccupiedFilenames(mutation, selectedEntries);
  let nextPatchNumber = 1;
  for (let index = 0; index < records.length; index += 1) {
    let patchNumber = nextPatchNumber;
    let finalFilename = createReEnginePakName(patchNumber);
    while (occupiedUnmanagedFilenames.has(finalFilename.toLowerCase())) {
      patchNumber += 1;
      finalFilename = createReEnginePakName(patchNumber);
    }
    records[index].finalFilename = finalFilename;
    records[index].finalPatchNumber = patchNumber;
    nextPatchNumber = patchNumber + 1;
  }
  const moving = records.filter((record) => record.targetFilename !== record.finalFilename);
  if (moving.length === 0) {
    return;
  }
  for (let index = 0; index < moving.length; index += 1) {
    const record = moving[index];
    const finalTarget = pathApi.join(mutation.gamePath, record.finalFilename);
    console.log(`${logPrefix} move ${record.entry.modKey}: ${record.entry.targetPath} -> ${finalTarget}`);
    mutation.moveDeployment({
      modKey: record.entry.modKey,
      from: record.entry.targetPath,
      to: finalTarget,
      expectedHash: record.entry.expectedHash
    });
    const deployments = getReEnginePakDeployments(record.entry.metaInfo);
    mutation.setModMetadata({
      modKey: record.entry.modKey,
      patch: {
        reEnginePakDeployments: updateReEnginePakDeployment(deployments, record.deployment, record.finalFilename, record.finalPatchNumber)
      }
    });
  }
}
function registerReEnginePakNormalizeHook(context, modType) {
  if (typeof context.registerManagedDeploymentHook !== "function")
    return;
  const phases = ["afterEnable", "afterDisable", "afterUninstall"];
  const buildMutationOptions = (includeGameFileHashes) => ({
    modType,
    includeManagedCurrentHashes: false,
    includeGameFileHashes,
    includeGameFiles: {
      directories: ["{gamePath}"],
      extensions: [".pak"]
    }
  });
  for (const phase of phases) {
    context.registerManagedDeploymentHook(phase, { modType }, async () => {
      const api = context.api;
      if (typeof api?.vfs?.runManagedDeploymentMutation !== "function")
        return;
      let needsHashedAdoptPass = false;
      await api.vfs.runManagedDeploymentMutation(buildMutationOptions(false), (mutation) => {
        if (hasMissingReEnginePakDeployments(mutation, { modType })) {
          needsHashedAdoptPass = true;
          console.log(`[REEnginePakNormalize] missing managed pak detected; retry with hashes phase=${phase} modType=${modType}`);
          return;
        }
        normalizeReEnginePakFiles(context.api.util.path, mutation, { modType });
      });
      if (!needsHashedAdoptPass)
        return;
      await api.vfs.runManagedDeploymentMutation(buildMutationOptions(true), (mutation) => {
        normalizeReEnginePakFiles(context.api.util.path, mutation, { modType });
      });
    });
  }
}

// extensions/MonsterHunterRise/index.ts
var GAME_ID = 1446780;
var GAME_NAME = "Monster Hunter Rise";
var EXECUTABLE = "MonsterHunterRise.exe";
var REFRAMEWORK_DLL = "dinput8.dll";
var REFRAMEWORK_MOD_ID = 1560;
var MOD_TYPE_PRIORITY = 25;
var MOD_TYPE_REFRAMEWORK_LOADER = `${GAME_ID}-reframework-loader`;
var MOD_TYPE_REFRAMEWORK = `${GAME_ID}-reframework`;
var MOD_TYPE_AUTORUN = `${GAME_ID}-autorun`;
var MOD_TYPE_PLUGINS = `${GAME_ID}-plugins`;
var MOD_TYPE_NATIVES = `${GAME_ID}-natives`;
var MOD_TYPE_PAK = `${GAME_ID}-pak`;
var ROOT_METADATA_IMAGE_EXTENSIONS = /* @__PURE__ */ new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".tif", ".tiff"]);
function getRootArchiveFileName(filePath) {
  const normalized = normalizeArchivePath(filePath);
  if (!normalized || normalized.includes("/")) return "";
  return normalized.toLowerCase();
}
function isRootMetadataImage(filePath) {
  return !!getRootArchiveFileName(filePath) && ROOT_METADATA_IMAGE_EXTENSIONS.has(archiveExtName(filePath));
}
function filterMonsterHunterArchiveFiles(files) {
  const hasRootModInfo = files.some((file) => getRootArchiveFileName(file) === "modinfo.ini");
  if (!hasRootModInfo) return files;
  return files.filter((file) => {
    const rootFileName = getRootArchiveFileName(file);
    return rootFileName !== "modinfo.ini" && !isRootMetadataImage(file);
  });
}
async function findGame(context, queryCtx) {
  return resolveMultiPlatformGamePath(context, { steamAppIds: [GAME_ID] }, queryCtx);
}
async function fileExists(context, filePath) {
  try {
    const stat = await context.api.util.fs.stat(filePath);
    return !!stat.isFile;
  } catch {
    return false;
  }
}
async function getGameRoot(context) {
  const gamePath = await findGame(context);
  if (!gamePath) {
    throw new Error(`${GAME_NAME} game path is unavailable: appid=${GAME_ID}`);
  }
  return gamePath;
}
function getReframeworkRequirements() {
  return [
    {
      key: "monster-hunter-rise-reframework",
      name: "REFramework",
      modId: REFRAMEWORK_MOD_ID,
      mod_id: REFRAMEWORK_MOD_ID,
      openModDetailDialog: false,
      requirement: "enabled"
    }
  ];
}
async function getReframeworkStatus(context, gamePath) {
  const resolvedGamePath = String(gamePath || await findGame(context) || "");
  const dllPath = resolvedGamePath ? context.api.util.path.join(resolvedGamePath, REFRAMEWORK_DLL) : "";
  return {
    installed: !!dllPath && await fileExists(context, dllPath),
    gamePath: resolvedGamePath,
    executable: REFRAMEWORK_DLL,
    requirements: getReframeworkRequirements()
  };
}
function registerReframeworkLoader(context) {
  context.registerModType(MOD_TYPE_REFRAMEWORK_LOADER, MOD_TYPE_PRIORITY, (gameId) => Number(gameId) === GAME_ID, () => "{gamePath}", () => Promise.resolve(false), { name: "REFramework" });
  context.registerInstaller(
    MOD_TYPE_REFRAMEWORK_LOADER,
    10,
    (files, gameId) => testReEngineReframeworkLoader(filterMonsterHunterArchiveFiles(files), gameId, GAME_ID),
    (files) => ({ ...installReEngineReframeworkLoader(context.api.util.path, filterMonsterHunterArchiveFiles(files)), modType: MOD_TYPE_REFRAMEWORK_LOADER })
  );
}
function registerReframework(context) {
  context.registerModType(MOD_TYPE_REFRAMEWORK, MOD_TYPE_PRIORITY, (gameId) => Number(gameId) === GAME_ID, () => "{gamePath}", () => Promise.resolve(false), { name: "REFramework Folder" });
  context.registerInstaller(
    MOD_TYPE_REFRAMEWORK,
    11,
    (files, gameId) => testReEngineReframework(filterMonsterHunterArchiveFiles(files), gameId, GAME_ID),
    (files) => ({ ...installReEngineReframework(context.api.util.path, filterMonsterHunterArchiveFiles(files)), modType: MOD_TYPE_REFRAMEWORK })
  );
}
function registerAutorun(context) {
  context.registerModType(MOD_TYPE_AUTORUN, MOD_TYPE_PRIORITY, (gameId) => Number(gameId) === GAME_ID, () => "{gamePath}", () => Promise.resolve(false), { name: "REFramework Autorun" });
  context.registerInstaller(
    MOD_TYPE_AUTORUN,
    12,
    (files, gameId) => testReEngineAutorun(filterMonsterHunterArchiveFiles(files), gameId, GAME_ID),
    (files) => ({ ...installReEngineAutorun(context.api.util.path, filterMonsterHunterArchiveFiles(files)), modType: MOD_TYPE_AUTORUN })
  );
}
function registerPlugins(context) {
  context.registerModType(MOD_TYPE_PLUGINS, MOD_TYPE_PRIORITY, (gameId) => Number(gameId) === GAME_ID, () => "{gamePath}", () => Promise.resolve(false), { name: "REFramework Plugins" });
  context.registerInstaller(
    MOD_TYPE_PLUGINS,
    13,
    (files, gameId) => testReEnginePlugins(filterMonsterHunterArchiveFiles(files), gameId, GAME_ID),
    (files) => ({ ...installReEnginePlugins(context.api.util.path, filterMonsterHunterArchiveFiles(files)), modType: MOD_TYPE_PLUGINS })
  );
}
function registerNatives(context) {
  context.registerModType(MOD_TYPE_NATIVES, MOD_TYPE_PRIORITY, (gameId) => Number(gameId) === GAME_ID, () => "{gamePath}", () => Promise.resolve(false), { name: "RE Engine Natives" });
  context.registerInstaller(
    MOD_TYPE_NATIVES,
    14,
    (files, gameId) => testReEngineNatives(filterMonsterHunterArchiveFiles(files), gameId, GAME_ID),
    (files) => ({ ...installReEngineNatives(context.api.util.path, filterMonsterHunterArchiveFiles(files)), modType: MOD_TYPE_NATIVES })
  );
}
function registerPak(context) {
  context.registerModType(MOD_TYPE_PAK, MOD_TYPE_PRIORITY, (gameId) => Number(gameId) === GAME_ID, () => "{gamePath}", () => Promise.resolve(false), { name: "RE Engine Pak" });
  context.registerInstaller(
    MOD_TYPE_PAK,
    15,
    (files, gameId) => testReEnginePak(filterMonsterHunterArchiveFiles(files), gameId, GAME_ID),
    async (files) => {
      const gameRoot = await getGameRoot(context);
      return { ...await installReEnginePak(context.api.util.path, context.api.util.fs, filterMonsterHunterArchiveFiles(files), gameRoot), modType: MOD_TYPE_PAK };
    }
  );
  registerReEnginePakNormalizeHook(context, MOD_TYPE_PAK);
}
async function main(context) {
  context.registerGame({
    id: GAME_ID,
    name: GAME_NAME,
    executable: EXECUTABLE,
    queryPath: (queryCtx) => findGame(context, queryCtx),
    requiredFiles: [EXECUTABLE],
    setup: async (discovery) => getReframeworkStatus(context, String(discovery?.path || "")),
    environment: { SteamAPPId: String(GAME_ID) },
    details: { steamAppId: GAME_ID }
  });
  registerReframeworkLoader(context);
  registerReframework(context);
  registerAutorun(context);
  registerPlugins(context);
  registerNatives(context);
  registerPak(context);
  context.registerExtensionAction(GAME_ID, "getReframeworkStatus", () => getReframeworkStatus(context));
  context.registerExtensionAction(GAME_ID, "getExtensionRequiredMods", () => getReframeworkStatus(context));
  return true;
}
var index_default = main;
