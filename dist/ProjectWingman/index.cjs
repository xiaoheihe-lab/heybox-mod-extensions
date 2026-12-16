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

// extensions/ProjectWingman/index.ts
var index_exports = {};
__export(index_exports, {
  default: () => main,
  installPak: () => installPak,
  installRoot: () => installRoot,
  installSkin: () => installSkin,
  testPak: () => testPak,
  testRoot: () => testRoot,
  testSkin: () => testSkin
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

// extensions/ProjectWingman/pak-installer.ts
function archivePath(source) {
  const file = source.replace(/\\/g, "/").replace(/^(\.\/)+/, "");
  if (!file || file.endsWith("/") || file.startsWith("/") || /[:\0]/.test(file)) return void 0;
  if (file.split("/").some((part) => !part || part === "." || part === ".." || /[. ]$/.test(part))) return void 0;
  return file;
}
function entriesFor(files) {
  return files.flatMap((source) => {
    const file = archivePath(source);
    return file ? [{ source, file }] : [];
  });
}
function selectPaks(files) {
  const entries2 = entriesFor(files);
  if (entries2.some(({ file }) => /(^|\/)fomod\/moduleconfig\.xml$/i.test(file) || /(^|\/)logicmods\//i.test(file) || /\.(dll|asi|lua)$/i.test(file))) return [];
  const first = entries2.find(({ file }) => /\.pak$/i.test(file));
  if (!first) return [];
  const root = first.file.slice(0, first.file.lastIndexOf("/") + 1);
  return entries2.filter(({ file }) => file.toLowerCase().startsWith(root.toLowerCase()) && /\.pak$/i.test(file)).map((entry) => ({ ...entry, destination: entry.file.slice(root.length) }));
}
function testPakArchive(files, gameId, options) {
  return { supported: String(gameId) === String(options.gameId) && selectPaks(files).length > 0, requiredFiles: [] };
}
function installPakArchive(files, options) {
  const paks = selectPaks(files);
  if (!paks.length) throw new Error(`${options.gameName}: no supported Pak layout (FOMOD, LogicMods and loader/script bundles are not supported)`);
  const entries2 = entriesFor(files);
  const instructions = [];
  const destinations = /* @__PURE__ */ new Map();
  const copy = (source, destination) => {
    const key = destination.toLowerCase();
    const previous = destinations.get(key);
    if (previous === source) return;
    if (previous !== void 0) throw new Error(`${options.gameName}: multiple archive files target ${destination}`);
    destinations.set(key, source);
    instructions.push({ type: "copy", source, destination });
  };
  for (const pak of paks) {
    const stem = pak.file.slice(0, -4).toLowerCase();
    let targetStem = pak.destination.slice(0, -4);
    if (options.requirePatchSuffix) targetStem = targetStem.replace(/_p$/i, "") + "_P";
    const companions = entries2.filter(({ file }) => /\.(sig|ucas|utoc)$/i.test(file) && file.slice(0, file.lastIndexOf(".")).toLowerCase() === stem);
    const has = (extension) => companions.some(({ file }) => file.toLowerCase().endsWith(extension));
    if (has(".ucas") !== has(".utoc")) throw new Error(`${options.gameName}: incomplete IO Store pair for ${pak.file}`);
    copy(pak.source, `${targetStem}.pak`);
    for (const companion of companions) copy(companion.source, targetStem + companion.file.slice(companion.file.lastIndexOf(".")).toLowerCase());
  }
  return { instructions, modType: options.modType };
}

// extensions/ProjectWingman/root-installer.ts
var GAME_ID = 895870;
var ROOT_MOD_TYPE = `${GAME_ID}-root`;
function rootFiles(files) {
  return files.flatMap((source) => {
    const file = archivePath(source);
    if (!file) return [];
    const parts = file.split("/");
    const anchor = parts.findIndex((part) => part.toLowerCase() === "projectwingman");
    if (anchor < 0 || parts.length < anchor + 3) return [];
    if (!["content", "binaries", "config"].includes(parts[anchor + 1].toLowerCase())) return [];
    return [{ source, prefix: parts.slice(0, anchor).join("/"), destination: ["ProjectWingman", ...parts.slice(anchor + 1)].join("/") }];
  });
}
function hasRootLayout(files) {
  return rootFiles(files).length > 0;
}
function testRoot(files, gameId) {
  const fomod = files.some((source) => {
    const file = archivePath(source);
    return file !== void 0 && /(^|\/)fomod\/moduleconfig\.xml$/i.test(file);
  });
  return { supported: String(gameId) === String(GAME_ID) && !fomod && hasRootLayout(files), requiredFiles: [] };
}
function installRoot(files) {
  if (!testRoot(files, GAME_ID).supported) throw new Error("Project Wingman: no supported root layout (FOMOD requires a separate installer)");
  const entries2 = rootFiles(files);
  if (new Set(entries2.map((entry) => entry.prefix.toLowerCase())).size !== 1) {
    throw new Error("Project Wingman: multiple game roots; select one mod variant before installing");
  }
  const destinations = /* @__PURE__ */ new Map();
  const instructions = [];
  for (const { source, destination } of entries2) {
    const key = destination.toLowerCase();
    const previous = destinations.get(key);
    if (previous === source) continue;
    if (previous !== void 0) throw new Error(`Project Wingman: multiple archive files target ${destination}`);
    destinations.set(key, source);
    instructions.push({ type: "copy", source, destination });
  }
  return { instructions, modType: ROOT_MOD_TYPE };
}

// extensions/ProjectWingman/skin-installer.ts
var GAME_ID2 = 895870;
var SKIN_MOD_TYPE = `${GAME_ID2}-skin`;
function entries(files) {
  return files.flatMap((source) => {
    const file = archivePath(source);
    return file ? [{ source, file, parts: file.split("/") }] : [];
  });
}
function isSkinArchive(files) {
  const list = entries(files);
  if (!list.length) return false;
  const allPng = list.every((entry) => /\.png$/i.test(entry.file));
  const allUnderSkins = list.every((entry) => entry.parts.some((part) => part.toLowerCase() === "skins"));
  return allPng || allUnderSkins;
}
function testSkin(files, gameId) {
  return { supported: String(gameId) === String(GAME_ID2) && isSkinArchive(files), requiredFiles: [] };
}
function destinationParts(list) {
  const skinsAnchors = list.map((entry) => entry.parts.findIndex((part) => part.toLowerCase() === "skins"));
  if (skinsAnchors.every((anchor) => anchor >= 0)) {
    return list.map((entry, index) => entry.parts.slice(skinsAnchors[index] + 1));
  }
  const common = list[0].parts.slice(0, -1);
  while (common.length && !list.every((entry) => common.every((part, index) => entry.parts[index]?.toLowerCase() === part.toLowerCase()))) common.pop();
  return list.map((entry) => entry.parts.slice(common.length));
}
function installSkin(files) {
  if (!testSkin(files, GAME_ID2).supported) throw new Error("Project Wingman: no supported skin archive");
  const list = entries(files);
  const relative = destinationParts(list);
  const destinations = /* @__PURE__ */ new Map();
  const instructions = [];
  for (const [index, entry] of list.entries()) {
    const tail = relative[index];
    if (!tail.length || tail.some((part) => part.toLowerCase() === "skins")) throw new Error("Project Wingman: invalid skin path");
    const destination = tail.join("/");
    const key = destination.toLowerCase();
    const previous = destinations.get(key);
    if (previous === entry.source) continue;
    if (previous !== void 0) throw new Error(`Project Wingman: multiple archive files target ${destination}`);
    destinations.set(key, entry.source);
    instructions.push({ type: "copy", source: entry.source, destination });
  }
  return { instructions, modType: SKIN_MOD_TYPE };
}

// extensions/ProjectWingman/index.ts
var GAME_ID3 = 895870;
var MOD_TYPE = `${GAME_ID3}-pak`;
var MOD_PATH = "ProjectWingman/Content/Paks/~mods";
var PRIORITY = 25;
var OPTIONS = { gameId: GAME_ID3, gameName: "Project Wingman", modType: MOD_TYPE, requirePatchSuffix: false };
function testPak(files, gameId) {
  if (hasRootLayout(files)) return { supported: false, requiredFiles: [] };
  return testPakArchive(files, gameId, OPTIONS);
}
function installPak(files) {
  return installPakArchive(files, OPTIONS);
}
function main(context) {
  context.registerGame({
    id: GAME_ID3,
    name: "Project Wingman",
    executable: "ProjectWingman.exe",
    queryPath: (queryCtx) => resolveMultiPlatformGamePath(context, { steamAppIds: [String(GAME_ID3)] }, queryCtx),
    requiredFiles: ["ProjectWingman.exe"],
    environment: { SteamAPPId: String(GAME_ID3) },
    details: { steamAppId: GAME_ID3, nexusGameDomainName: "projectwingman", customOpenModsPath: MOD_PATH }
  });
  context.registerModType(
    MOD_TYPE,
    PRIORITY,
    (gameId) => String(gameId) === String(GAME_ID3),
    () => "{gamePath}/" + MOD_PATH,
    (input) => {
      const files = Array.isArray(input) ? input : input?.files;
      return Array.isArray(files) && testPak(files.map(String), GAME_ID3).supported;
    },
    { name: "Project Wingman Pak Mod" }
  );
  context.registerInstaller(MOD_TYPE, PRIORITY, testPak, installPak);
  context.registerModType(
    ROOT_MOD_TYPE,
    30,
    (gameId) => String(gameId) === String(GAME_ID3),
    () => "{gamePath}",
    (input) => {
      const files = Array.isArray(input) ? input : input?.files;
      return Array.isArray(files) && testRoot(files.map(String), GAME_ID3).supported;
    },
    { name: "Project Wingman Root Mod" }
  );
  context.registerInstaller(ROOT_MOD_TYPE, 30, testRoot, installRoot);
  context.registerModType(
    SKIN_MOD_TYPE,
    28,
    (gameId) => String(gameId) === String(GAME_ID3),
    () => "{gamePath}/ProjectWingman/Mods/Skins",
    (input) => {
      const files = Array.isArray(input) ? input : input?.files;
      return Array.isArray(files) && testSkin(files.map(String), GAME_ID3).supported;
    },
    { name: "Project Wingman Skin Mod" }
  );
  context.registerInstaller(SKIN_MOD_TYPE, 28, testSkin, installSkin);
  return true;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  installPak,
  installRoot,
  installSkin,
  testPak,
  testRoot,
  testSkin
});
