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

// extensions/DarkestDungeon/index.ts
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

// extensions/DarkestDungeon/index.ts
var GAME_ID = 262060;
var GAME_NAME = "Darkest Dungeon";
var EXECUTABLE = "_windows/win64/Darkest.exe";
var MODS_DIR = "mods";
var MOD_TYPE_ID = "darkest-dungeon-mod";
var MOD_TYPE_PRIORITY = 25;
var INSTALLER_PRIORITY = 50;
var NO_PROJECT_INSTALLER_PRIORITY = 25;
var PROJECT_XML = "project.xml";
var DEFAULT_MOD_NAME = "darkest_dungeon_mod";
var HERO_PORTRAIT_SUFFIX = "_portrait_roster.png";
var HEROES_ROOT = "heroes";
var PROJECT_TEMPLATE = `<?xml version="1.0" encoding="utf-8"?>
<project>
    <PreviewIconFile>preview_icon.png</PreviewIconFile>
    <ItemDescriptionShort/>
    <ModDataPath>{{modPath}}</ModDataPath>
    <Title>{{title}}</Title>
    <Language>english</Language>
    <UpdateDetails/>
    <Visibility>public</Visibility>
    <UploadMode>direct_upload</UploadMode>
    <VersionMajor>1</VersionMajor>
    <VersionMinor>0</VersionMinor>
    <TargetBuild>0</TargetBuild>
    <Tags>
    </Tags>
    <ItemDescription>File generated by Heybox</ItemDescription>
</project>`;
var DARKEST_DUNGEON_DIRECTORIES = /* @__PURE__ */ new Set([
  "activity_log",
  "audio",
  "campaign",
  "colours",
  "curios",
  "cursors",
  "dungeons",
  "effects",
  "fe_flow",
  "fonts",
  "fx",
  "game_over",
  "heroes",
  "inventory",
  "loading_screen",
  "localization",
  "loot",
  "maps",
  "modes",
  "monsters",
  "overlays",
  "panels",
  "props",
  "raid",
  "raid_results",
  "scripts",
  "scrolls",
  "shaders",
  "shared",
  "trinkets",
  "upgrades",
  "user_information"
]);
function normalizeArchivePath(filePath) {
  const normalized = String(filePath || "").replace(/\\/g, "/").replace(/^\/+/, "").replace(/^(\.\/)+/g, "").replace(/\/+/g, "/").trim();
  if (!normalized || normalized.endsWith("/")) return null;
  if (normalized.startsWith("/") || /^[A-Za-z]:\//.test(normalized)) return null;
  const segments = normalized.split("/").filter(Boolean);
  if (segments.some((segment) => segment === "." || segment === "..")) return null;
  return segments.join("/");
}
function normalizeFiles(files) {
  return files.map((file) => {
    const source = normalizeArchivePath(file);
    if (!source) return null;
    return {
      source,
      segments: source.split("/")
    };
  }).filter(Boolean);
}
function archiveBaseName(entry) {
  return entry.segments[entry.segments.length - 1] || "";
}
function isProjectXml(entry) {
  return archiveBaseName(entry).toLowerCase() === PROJECT_XML;
}
function hasFileExtension(entry) {
  return import_path.default.extname(archiveBaseName(entry)) !== "";
}
function findProjectFiles(entries) {
  return entries.filter(isProjectXml).map((entry) => ({
    entry,
    rootSegments: entry.segments.slice(0, -1)
  }));
}
function startsWithSegments(entry, rootSegments) {
  if (entry.segments.length <= rootSegments.length) return false;
  return rootSegments.every((segment, index) => entry.segments[index] === segment);
}
function getRelativeSegments(entry, rootSegments) {
  if (!startsWithSegments(entry, rootSegments)) return null;
  return entry.segments.slice(rootSegments.length);
}
function getSingleWrapperRoot(entries) {
  const roots = /* @__PURE__ */ new Set();
  for (const entry of entries) {
    const root = entry.segments[0];
    if (!root || entry.segments.length < 2) return null;
    roots.add(root);
    if (roots.size > 1) return null;
  }
  return [...roots][0] || null;
}
function isWrappedProject(entries, project) {
  return project.rootSegments.length > 0 && entries.some((entry) => entry !== project.entry && startsWithSegments(entry, project.rootSegments));
}
function allEntriesUnderProjectRoots(entries, projects) {
  return entries.every((entry) => projects.some((project) => startsWithSegments(entry, project.rootSegments)));
}
function sanitizeFolderName(context, name, fallback = DEFAULT_MOD_NAME) {
  return context.api.util.sanitizeFilename(name, fallback).replace(/\./g, "_");
}
function sanitizePathSegment(context, name) {
  return context.api.util.sanitizeFilename(name, "_");
}
function toDestinationPath(context, segments) {
  return import_path.default.join(...segments.map((segment) => sanitizePathSegment(context, segment)));
}
function readXmlValue(value) {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return readXmlValue(value[0]);
  return void 0;
}
function readProjectTitle(parsedXml) {
  return readXmlValue(parsedXml?.project?.Title)?.trim();
}
function getProjectSourcePath(projectFile, stagingPath, options) {
  return options?.sourcePathByFile?.[projectFile] || (stagingPath ? import_path.default.join(stagingPath, ...projectFile.split("/")) : void 0);
}
async function readProjectTitleFromFile(context, projectFile, stagingPath, options) {
  const sourcePath = getProjectSourcePath(projectFile, stagingPath, options);
  if (!sourcePath) {
    throw new Error("Darkest Dungeon installer requires stagingPath to read project.xml");
  }
  const fileData = await import_fs.default.promises.readFile(sourcePath, { encoding: "utf8" });
  const parsed = await context.api.util.fileParseApi.parseXmlToObject(fileData);
  const title = readProjectTitle(parsed);
  if (!title) {
    throw new Error("project.xml must contain a non-empty Title field when installing loose files");
  }
  return title;
}
var EPIC_CATALOG_NAMESPACES = ["21916c391ae4425d8f6cce2382aebd0c"];
async function findGame(context, queryCtx) {
  return resolveMultiPlatformGamePath(
    context,
    { steamAppIds: [GAME_ID], epicCatalogNamespaces: EPIC_CATALOG_NAMESPACES },
    queryCtx
  );
}
function testDarkestDungeonMod(files, gameId) {
  return {
    supported: Number(gameId) === GAME_ID && findProjectFiles(normalizeFiles(files)).length > 0,
    requiredFiles: []
  };
}
function isKnownGameDirectory(segment) {
  return DARKEST_DUNGEON_DIRECTORIES.has(segment.toLowerCase());
}
function findKnownGameDirectoryIndex(entry) {
  return entry.segments.findIndex(isKnownGameDirectory);
}
function isHeroPortrait(entry) {
  return archiveBaseName(entry).toLowerCase().endsWith(HERO_PORTRAIT_SUFFIX);
}
function testDarkestDungeonNoProjectMod(files, gameId) {
  const entries = normalizeFiles(files);
  const supported = Number(gameId) === GAME_ID && findProjectFiles(entries).length === 0 && entries.some((entry) => isHeroPortrait(entry) || findKnownGameDirectoryIndex(entry) >= 0);
  return {
    supported,
    requiredFiles: []
  };
}
function buildWrappedInstructions(entries) {
  return entries.map((entry) => ({
    type: "copy",
    source: entry.source,
    destination: import_path.default.join(...entry.segments)
  }));
}
async function buildLooseInstructions(context, entries, projects, stagingPath, options) {
  const instructions = [];
  const assigned = /* @__PURE__ */ new Set();
  const projectTargets = /* @__PURE__ */ new Map();
  for (const project of projects) {
    if (project.rootSegments.length === 0) continue;
    const wrappedEntries = entries.filter((entry) => startsWithSegments(entry, project.rootSegments));
    if (wrappedEntries.length <= 1) continue;
    const targetRoot = sanitizeFolderName(context, await readProjectTitleFromFile(context, project.entry.source, stagingPath, options));
    projectTargets.set(project, targetRoot);
    for (const entry of wrappedEntries) {
      const relativeSegments = getRelativeSegments(entry, project.rootSegments);
      if (!relativeSegments?.length) continue;
      instructions.push({
        type: "copy",
        source: entry.source,
        destination: import_path.default.join(targetRoot, toDestinationPath(context, relativeSegments))
      });
      assigned.add(entry.source);
    }
  }
  const looseProject = projects.find((project) => project.rootSegments.length === 0);
  if (looseProject) {
    const targetRoot = sanitizeFolderName(context, await readProjectTitleFromFile(context, looseProject.entry.source, stagingPath, options));
    for (const entry of entries) {
      if (assigned.has(entry.source)) continue;
      instructions.push({
        type: "copy",
        source: entry.source,
        destination: import_path.default.join(targetRoot, toDestinationPath(context, entry.segments))
      });
      assigned.add(entry.source);
    }
  } else if (projects.length === 1 && projectTargets.has(projects[0])) {
    const targetRoot = projectTargets.get(projects[0]);
    for (const entry of entries) {
      if (assigned.has(entry.source)) continue;
      instructions.push({
        type: "copy",
        source: entry.source,
        destination: import_path.default.join(targetRoot, toDestinationPath(context, entry.segments))
      });
      assigned.add(entry.source);
    }
  }
  const unassigned = entries.filter((entry) => !assigned.has(entry.source));
  if (unassigned.length > 0) {
    throw new Error("Darkest Dungeon installer cannot assign loose files when multiple project.xml files are present");
  }
  return instructions;
}
async function installDarkestDungeonMod(context, files, stagingPath, options) {
  const entries = normalizeFiles(files);
  const projects = findProjectFiles(entries);
  if (projects.length === 0) {
    return { instructions: [], modType: MOD_TYPE_ID };
  }
  const wrapperRoot = getSingleWrapperRoot(entries);
  if (wrapperRoot && projects.every((project) => project.rootSegments[0] === wrapperRoot)) {
    return { instructions: buildWrappedInstructions(entries), modType: MOD_TYPE_ID };
  }
  if (projects.length > 1 && projects.every((project) => isWrappedProject(entries, project)) && allEntriesUnderProjectRoots(entries, projects)) {
    return { instructions: buildWrappedInstructions(entries), modType: MOD_TYPE_ID };
  }
  return {
    instructions: await buildLooseInstructions(context, entries, projects, stagingPath, options),
    modType: MOD_TYPE_ID
  };
}
function firstWrapperRoot(entries) {
  return entries.find((entry) => entry.segments.length > 1)?.segments[0];
}
function inferHeroName(portrait) {
  const portraitDir = portrait.segments.slice(0, -1);
  const rawName = portraitDir[portraitDir.length - 1];
  return rawName?.replace(/_[A-Z]/g, "");
}
function inferNoProjectModName(context, entries, stagingPath) {
  const portrait = entries.find(isHeroPortrait);
  const candidate = firstWrapperRoot(entries) || (portrait ? inferHeroName(portrait) : void 0) || (stagingPath ? import_path.default.basename(stagingPath, ".installing") : void 0) || DEFAULT_MOD_NAME;
  return sanitizeFolderName(context, candidate);
}
function buildProjectXml(title) {
  return PROJECT_TEMPLATE.replace("{{title}}", title).replace("{{modPath}}", import_path.default.join(MODS_DIR, title));
}
function sameParentDirectory(lhs, rhs) {
  return lhs.segments.slice(0, -1).join("/") === rhs.segments.slice(0, -1).join("/");
}
function buildHeroNoProjectEntries(context, entries) {
  const onlyFiles = entries.filter(hasFileExtension);
  const portraits = onlyFiles.filter(isHeroPortrait);
  const instructions = [];
  const assigned = /* @__PURE__ */ new Set();
  for (const portrait of portraits) {
    const portraitDir = portrait.segments.slice(0, -1);
    const heroName = inferHeroName(portrait);
    if (!heroName) continue;
    const heroSuffix = (portraitDir[portraitDir.length - 1] || "").slice(-2);
    const heroPath = [HEROES_ROOT, heroName];
    const filesInPortraitDir = onlyFiles.filter((entry) => startsWithSegments(entry, portraitDir));
    for (const entry of filesInPortraitDir) {
      const relativeSegments = entry.segments.slice(portraitDir.length);
      if (relativeSegments.length === 0) continue;
      instructions.push({
        type: "copy",
        source: entry.source,
        destination: toDestinationPath(context, [...heroPath, `${heroName}${heroSuffix}`, ...relativeSegments])
      });
      assigned.add(entry.source);
    }
    for (const entry of onlyFiles) {
      if (assigned.has(entry.source) || !sameParentDirectory(entry, portrait)) continue;
      instructions.push({
        type: "copy",
        source: entry.source,
        destination: toDestinationPath(context, [...heroPath, ...entry.segments])
      });
      assigned.add(entry.source);
    }
  }
  return instructions;
}
function buildDirectoryNoProjectEntries(context, entries) {
  const onlyFiles = entries.filter(hasFileExtension);
  const instructions = [];
  const assigned = /* @__PURE__ */ new Set();
  for (const entry of onlyFiles) {
    const gameDirIndex = findKnownGameDirectoryIndex(entry);
    if (gameDirIndex < 0) continue;
    instructions.push({
      type: "copy",
      source: entry.source,
      destination: toDestinationPath(context, entry.segments.slice(gameDirIndex))
    });
    assigned.add(entry.source);
  }
  for (const entry of onlyFiles) {
    if (assigned.has(entry.source)) continue;
    const heroesIndex = entry.segments.findIndex((segment) => segment.toLowerCase() === HEROES_ROOT);
    if (heroesIndex < 0) continue;
    instructions.push({
      type: "copy",
      source: entry.source,
      destination: toDestinationPath(context, entry.segments.slice(heroesIndex))
    });
  }
  return instructions;
}
function installDarkestDungeonNoProjectMod(context, files, stagingPath) {
  const entries = normalizeFiles(files);
  if (findProjectFiles(entries).length > 0) {
    return { instructions: [], modType: MOD_TYPE_ID };
  }
  const modName = inferNoProjectModName(context, entries, stagingPath);
  const noProjectEntries = entries.some((entry) => findKnownGameDirectoryIndex(entry) >= 0) ? buildDirectoryNoProjectEntries(context, entries) : buildHeroNoProjectEntries(context, entries);
  const instructions = noProjectEntries.map((instruction) => ({
    ...instruction,
    destination: import_path.default.join(modName, instruction.destination)
  }));
  instructions.push({
    type: "generatefile",
    data: buildProjectXml(modName),
    destination: import_path.default.join(modName, PROJECT_XML)
  });
  return { instructions, modType: MOD_TYPE_ID };
}
async function main(context) {
  context.registerGame({
    id: GAME_ID,
    name: GAME_NAME,
    shortName: GAME_NAME,
    executable: EXECUTABLE,
    queryPath: (queryCtx) => findGame(context, queryCtx),
    modPath: MODS_DIR,
    modPathIsRelative: true,
    requiredFiles: [EXECUTABLE],
    environment: {
      SteamAPPId: String(GAME_ID)
    },
    details: {
      steamAppId: GAME_ID
    }
  });
  context.registerModType(
    MOD_TYPE_ID,
    MOD_TYPE_PRIORITY,
    (gameId) => Number(gameId) === GAME_ID,
    () => import_path.default.join("{gamePath}", MODS_DIR),
    () => Promise.resolve(false),
    { name: GAME_NAME }
  );
  context.registerInstaller(
    MOD_TYPE_ID,
    INSTALLER_PRIORITY,
    testDarkestDungeonMod,
    (files, stagingPathOrOptions, maybeOptions) => {
      const stagingPath = typeof stagingPathOrOptions === "string" ? stagingPathOrOptions : void 0;
      const options = typeof stagingPathOrOptions === "string" ? maybeOptions : stagingPathOrOptions;
      return installDarkestDungeonMod(context, files, stagingPath, options);
    }
  );
  context.registerInstaller(
    MOD_TYPE_ID,
    NO_PROJECT_INSTALLER_PRIORITY,
    testDarkestDungeonNoProjectMod,
    (files, stagingPathOrOptions) => {
      const stagingPath = typeof stagingPathOrOptions === "string" ? stagingPathOrOptions : void 0;
      return installDarkestDungeonNoProjectMod(context, files, stagingPath);
    }
  );
}
var index_default = main;
