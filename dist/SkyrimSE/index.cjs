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

// extensions/SkyrimSE/index.ts
var index_exports = {};
__export(index_exports, {
  SKYRIM_SE_PROFILE: () => SKYRIM_SE_PROFILE,
  default: () => main
});
module.exports = __toCommonJS(index_exports);

// utils/engine-utils/dist/bethesda/ini.js
var import_node_fs3 = __toESM(require("node:fs"), 1);
var import_node_path3 = __toESM(require("node:path"), 1);

// utils/engine-utils/dist/bethesda/files.js
var import_node_fs = __toESM(require("node:fs"), 1);
var import_node_path = __toESM(require("node:path"), 1);
var import_node_crypto = require("node:crypto");
async function readText(filePath, encoding = "utf8") {
  if (!filePath)
    return void 0;
  try {
    return await import_node_fs.default.promises.readFile(filePath, encoding);
  } catch (error) {
    if (error?.code === "ENOENT")
      return void 0;
    throw error;
  }
}
async function atomicWrite(filePath, content, encoding = "utf8") {
  const dir = import_node_path.default.dirname(filePath);
  await import_node_fs.default.promises.mkdir(dir, { recursive: true });
  const tmpPath = import_node_path.default.join(dir, `.${import_node_path.default.basename(filePath)}.${process.pid}.${(0, import_node_crypto.randomUUID)()}.tmp`);
  try {
    if (Buffer.isBuffer(content)) {
      await import_node_fs.default.promises.writeFile(tmpPath, content);
    } else {
      await import_node_fs.default.promises.writeFile(tmpPath, content, encoding);
    }
    await import_node_fs.default.promises.rename(tmpPath, filePath);
  } catch (error) {
    await import_node_fs.default.promises.rm(tmpPath, { force: true }).catch(() => void 0);
    throw error;
  }
}
async function isRegularFile(filePath) {
  if (!filePath)
    return false;
  try {
    return (await import_node_fs.default.promises.stat(filePath)).isFile();
  } catch {
    return false;
  }
}
async function isDirectory(dirPath) {
  if (!dirPath)
    return false;
  try {
    return (await import_node_fs.default.promises.stat(dirPath)).isDirectory();
  } catch {
    return false;
  }
}
function normalizeSlash(value) {
  return String(value || "").replace(/\\/g, "/");
}
function normalizeArchiveEntryPath(raw) {
  const text2 = String(raw || "").replace(/\\/g, "/").trim();
  if (!text2 || text2.includes("\0") || text2.includes("://"))
    return null;
  if (text2.endsWith("/"))
    return null;
  if (text2.startsWith("/") || /^[a-zA-Z]:/.test(text2))
    return null;
  const segments = text2.replace(/^(\.\/)+/, "").split("/").filter(Boolean);
  if (segments.length === 0)
    return null;
  if (segments.some((segment) => segment === "." || segment === ".." || /[\u0000-\u001f]/.test(segment))) {
    return null;
  }
  return segments.join("/");
}
function isJunkArchiveEntry(relativePath) {
  const segments = relativePath.split("/");
  const base = (segments[segments.length - 1] || "").toLowerCase();
  if (segments.some((segment) => segment.toLowerCase() === "__macosx"))
    return true;
  return base === ".ds_store" || base === "thumbs.db" || base === "desktop.ini";
}

// utils/engine-utils/dist/bethesda/paths.js
var import_node_child_process = require("node:child_process");
var import_node_fs2 = __toESM(require("node:fs"), 1);
var import_node_os = __toESM(require("node:os"), 1);
var import_node_path2 = __toESM(require("node:path"), 1);
function normalizeBethesdaStore(platform) {
  const clean = String(platform || "").trim().toLowerCase();
  if (clean === "steam" || clean === "gog" || clean === "epic" || clean === "xbox")
    return clean;
  return void 0;
}
async function detectBethesdaStore(gamePath, activePlatform) {
  const explicit = normalizeBethesdaStore(activePlatform);
  if (explicit)
    return explicit;
  if (!gamePath)
    return "steam";
  if (await isDirectory(import_node_path2.default.join(gamePath, ".egstore")))
    return "epic";
  if (await isRegularFile(import_node_path2.default.join(gamePath, "appxmanifest.xml")))
    return "xbox";
  try {
    const entries = await import_node_fs2.default.promises.readdir(gamePath);
    if (entries.some((name) => /^goggame-\d+\.info$/i.test(name)))
      return "gog";
  } catch {
  }
  return "steam";
}
var USER_SHELL_FOLDERS_KEY = "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\User Shell Folders";
var cachedWindowsShellFolders = null;
var pendingWindowsShellFolders = null;
function expandWindowsEnvVars(raw, env = process.env, homeDir = import_node_os.default.homedir()) {
  return String(raw || "").replace(/%([^%]+)%/g, (match, varName) => {
    const key = String(varName || "").trim();
    if (!key)
      return match;
    if (key.toUpperCase() === "USERPROFILE") {
      const profile = env.USERPROFILE || homeDir;
      if (profile)
        return profile;
    }
    const exact = env[key];
    if (exact)
      return exact;
    const ci = Object.keys(env).find((name) => name.toLowerCase() === key.toLowerCase());
    return ci && env[ci] ? String(env[ci]) : match;
  });
}
function resolveRegistryFolderPath(raw) {
  if (!raw)
    return void 0;
  const expanded = expandWindowsEnvVars(raw.trim());
  if (!expanded || expanded.includes("%"))
    return void 0;
  if (!import_node_path2.default.win32.isAbsolute(expanded) && !import_node_path2.default.posix.isAbsolute(expanded))
    return void 0;
  return import_node_path2.default.normalize(expanded);
}
async function readWindowsUserShellFolders() {
  if (process.platform !== "win32")
    return {};
  if (cachedWindowsShellFolders)
    return cachedWindowsShellFolders;
  if (pendingWindowsShellFolders)
    return await pendingWindowsShellFolders;
  pendingWindowsShellFolders = (async () => {
    const [regDocs, regLocal] = await Promise.all([
      readWindowsRegistryValue(USER_SHELL_FOLDERS_KEY, "Personal").catch(() => void 0),
      readWindowsRegistryValue(USER_SHELL_FOLDERS_KEY, "Local AppData").catch(() => void 0)
    ]);
    const resolved = {
      ...resolveRegistryFolderPath(regDocs) ? { documents: resolveRegistryFolderPath(regDocs) } : null,
      ...resolveRegistryFolderPath(regLocal) ? { localAppData: resolveRegistryFolderPath(regLocal) } : null
    };
    cachedWindowsShellFolders = resolved;
    return resolved;
  })();
  try {
    return await pendingWindowsShellFolders;
  } finally {
    pendingWindowsShellFolders = null;
  }
}
async function getDocumentsRoots(envKey) {
  const specific = envKey ? String(process.env[envKey] || "").trim() : "";
  const shared = String(process.env.BETHESDA_DOCUMENTS_ROOT || "").trim();
  if (specific)
    return [import_node_path2.default.resolve(specific)];
  if (shared)
    return [import_node_path2.default.resolve(shared)];
  const shellFolders = await readWindowsUserShellFolders();
  if (shellFolders.documents)
    return [import_node_path2.default.resolve(shellFolders.documents)];
  const candidates = [
    process.env.OneDrive ? import_node_path2.default.join(process.env.OneDrive, "Documents") : "",
    process.env.OneDriveCommercial ? import_node_path2.default.join(process.env.OneDriveCommercial, "Documents") : "",
    process.env.USERPROFILE ? import_node_path2.default.join(process.env.USERPROFILE, "Documents") : "",
    import_node_path2.default.join(import_node_os.default.homedir(), "Documents")
  ];
  return Array.from(new Set(candidates.filter(Boolean).map((root) => import_node_path2.default.resolve(root))));
}
async function getLocalAppDataRoots(envKey) {
  const specific = envKey ? String(process.env[envKey] || "").trim() : "";
  const shared = String(process.env.BETHESDA_LOCALAPPDATA_ROOT || "").trim();
  if (specific)
    return [import_node_path2.default.resolve(specific)];
  if (shared)
    return [import_node_path2.default.resolve(shared)];
  const shellFolders = await readWindowsUserShellFolders();
  if (shellFolders.localAppData)
    return [import_node_path2.default.resolve(shellFolders.localAppData)];
  const candidates = [
    process.env.LOCALAPPDATA || "",
    process.env.USERPROFILE ? import_node_path2.default.join(process.env.USERPROFILE, "AppData", "Local") : "",
    import_node_path2.default.join(import_node_os.default.homedir(), "AppData", "Local")
  ];
  return Array.from(new Set(candidates.filter(Boolean).map((root) => import_node_path2.default.resolve(root))));
}
async function resolveMyGamesDir(profile, gamePath) {
  const store = await detectBethesdaStore(gamePath, profile.activeStoreOverride);
  const folder = profile.storeFolderOverrides?.[store]?.myGamesFolder || profile.myGamesFolder;
  const roots = await getDocumentsRoots(profile.envDocumentsKey);
  if (roots.length === 1)
    return import_node_path2.default.join(roots[0], "My Games", folder);
  for (const root of roots) {
    const candidate = import_node_path2.default.join(root, "My Games", folder);
    if (await isDirectory(candidate))
      return candidate;
  }
  return import_node_path2.default.join(roots[0], "My Games", folder);
}
async function resolveLocalAppDataDir(profile, gamePath) {
  const store = await detectBethesdaStore(gamePath, profile.activeStoreOverride);
  const folder = profile.storeFolderOverrides?.[store]?.localAppDataFolder || profile.localAppDataFolder;
  const roots = await getLocalAppDataRoots(profile.envLocalAppDataKey);
  if (roots.length === 1)
    return import_node_path2.default.join(roots[0], folder);
  for (const root of roots) {
    const candidate = import_node_path2.default.join(root, folder);
    if (await isDirectory(candidate))
      return candidate;
  }
  return import_node_path2.default.join(roots[0], folder);
}
async function resolveArchiveInvalidationIniPath(profile, gamePath) {
  return import_node_path2.default.join(await resolveMyGamesDir(profile, gamePath), profile.archiveInvalidationIni);
}
async function resolvePrefsIniPath(profile, gamePath) {
  if (!profile.prefsIni)
    return void 0;
  return import_node_path2.default.join(await resolveMyGamesDir(profile, gamePath), profile.prefsIni);
}
async function resolvePluginsTxtPath(profile, gamePath) {
  return import_node_path2.default.join(await resolveLocalAppDataDir(profile, gamePath), "plugins.txt");
}
async function resolveLoadOrderTxtPath(profile, gamePath) {
  return import_node_path2.default.join(await resolveLocalAppDataDir(profile, gamePath), "loadorder.txt");
}
function decodeRegOutput(buffer) {
  const utf8 = buffer.toString("utf8");
  if (!utf8.includes("\uFFFD"))
    return utf8;
  try {
    return new TextDecoder("gb18030").decode(buffer);
  } catch {
    return utf8;
  }
}
async function readWindowsRegistryValue(subKey, valueName) {
  if (process.platform !== "win32" || !subKey || !valueName)
    return void 0;
  const systemRoot = process.env.SystemRoot || process.env.windir || "C:\\Windows";
  const regExe = import_node_path2.default.win32.join(systemRoot, "System32", "reg.exe");
  const fullKey = subKey.startsWith("HKLM\\") || subKey.startsWith("HKCU\\") ? subKey : `HKLM\\${subKey.replace(/^\\+/, "")}`;
  return await new Promise((resolve) => {
    (0, import_node_child_process.execFile)(regExe, ["query", fullKey, "/v", valueName], { windowsHide: true, timeout: 5e3, maxBuffer: 128 * 1024, encoding: "buffer" }, (error, stdout) => {
      if (error || !stdout) {
        resolve(void 0);
        return;
      }
      const text2 = decodeRegOutput(Buffer.isBuffer(stdout) ? stdout : Buffer.from(stdout));
      const escaped = valueName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const pattern = new RegExp(`^\\s*${escaped}\\s+REG_(?:SZ|EXPAND_SZ)\\s+(.*?)\\s*$`, "im");
      const match = pattern.exec(text2);
      const value = match?.[1]?.trim().replace(/^"(.*)"$/, "$1");
      resolve(value || void 0);
    });
  });
}
async function discoverBethesdaGamePath(context, profile, queryContext) {
  const injectedQueryPath = typeof queryContext?.gamePath === "string" ? queryContext.gamePath.trim() : "";
  if (injectedQueryPath && await isDirectory(injectedQueryPath)) {
    return injectedQueryPath;
  }
  const activePlatformCtx = context.platform;
  const injectedCtxPath = typeof activePlatformCtx?.gamePath === "string" ? activePlatformCtx.gamePath.trim() : "";
  if (injectedCtxPath && await isDirectory(injectedCtxPath)) {
    return injectedCtxPath;
  }
  const preferredPlatform = normalizeBethesdaStore(queryContext?.platform || activePlatformCtx?.platform || profile.activeStoreOverride);
  const storeHelper = context.api?.util?.GameStoreHelper;
  if (typeof storeHelper?.findByStore === "function") {
    const steamQueries = [{ store: "steam", appId: profile.steamAppId }];
    const epicQueries = [
      ...(profile.epicCatalogNamespaces ?? []).map((catalogNamespace) => ({
        store: "epic",
        catalogNamespace
      })),
      ...(profile.epicAppNames ?? []).map((appName) => ({
        store: "epic",
        appName
      }))
    ];
    const orderedQueries = preferredPlatform === "epic" ? [...epicQueries, ...steamQueries] : [...steamQueries, ...epicQueries];
    try {
      const found = await storeHelper.findByStore(orderedQueries);
      if (found?.gamePath && await isDirectory(found.gamePath)) {
        return found.gamePath;
      }
    } catch {
    }
  }
  if (preferredPlatform !== "epic") {
    try {
      const found = await context.api.util.GameStoreHelper.findByAppId(profile.steamAppId);
      if (found?.gamePath && await isDirectory(found.gamePath)) {
        return found.gamePath;
      }
    } catch {
    }
  }
  if (profile.registrySubKey && preferredPlatform !== "epic") {
    const regPath = await readWindowsRegistryValue(profile.registrySubKey, profile.registryValueName || "Installed Path");
    if (regPath && await isRegularFile(import_node_path2.default.join(regPath, profile.executable))) {
      return regPath;
    }
  }
  return void 0;
}
function expandPathTemplate(template, gamePath) {
  const expanded = template.replace(/%LOCALAPPDATA%/gi, process.env.LOCALAPPDATA || import_node_path2.default.join(import_node_os.default.homedir(), "AppData", "Local")).replace(/%APPDATA%/gi, process.env.APPDATA || import_node_path2.default.join(import_node_os.default.homedir(), "AppData", "Roaming")).replace(/%PROGRAMFILES%/gi, process.env.ProgramFiles || "C:\\Program Files").replace(/%PROGRAMFILES\(X86\)%/gi, process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)");
  if (import_node_path2.default.win32.isAbsolute(expanded) || import_node_path2.default.posix.isAbsolute(expanded)) {
    return import_node_path2.default.normalize(expanded);
  }
  return import_node_path2.default.join(gamePath, expanded);
}

// utils/engine-utils/dist/bethesda/ini.js
function iniKey(section, key) {
  return `${section.trim().toLowerCase()}\0${key.trim().toLowerCase()}`;
}
function parseIniValues(text2) {
  const values = /* @__PURE__ */ new Map();
  let section = "";
  for (const rawLine of String(text2 || "").replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const header = /^\s*\[([^\]]+)\]/.exec(rawLine);
    if (header) {
      section = header[1].trim();
      continue;
    }
    const pair = /^\s*([^;#=\s][^=]*)=(.*)$/.exec(rawLine);
    if (!pair)
      continue;
    const key = pair[1].trim();
    const value = pair[2].trim();
    values.set(iniKey(section, key), { section, key, value });
  }
  return values;
}
function patchIni(text2, changes) {
  const pending = /* @__PURE__ */ new Map();
  for (const change of changes) {
    pending.set(iniKey(change.section, change.key), {
      section: change.section.trim(),
      key: change.key.trim(),
      value: change.value
    });
  }
  const output = [];
  const written = /* @__PURE__ */ new Set();
  let currentSection = "";
  let lastEmittedSection = "";
  const flushSection = () => {
    if (!currentSection)
      return;
    const targetSection = currentSection.toLowerCase();
    for (const [id, change] of pending) {
      if (change.section.toLowerCase() !== targetSection)
        continue;
      if (change.value !== null && !written.has(id)) {
        output.push(`${change.key}=${change.value}`);
      }
      pending.delete(id);
    }
  };
  for (const line of String(text2 || "").replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const header = /^\s*\[([^\]]+)\]/.exec(line);
    if (header) {
      flushSection();
      currentSection = header[1].trim();
      lastEmittedSection = currentSection;
      output.push(line);
      continue;
    }
    const pair = /^\s*([^;#=\s][^=]*)=(.*)$/.exec(line);
    if (pair) {
      const id = iniKey(currentSection, pair[1].trim());
      const change = pending.get(id);
      if (change) {
        if (!written.has(id)) {
          if (change.value !== null)
            output.push(`${pair[1].trim()}=${change.value}`);
          written.add(id);
        }
        pending.delete(id);
        continue;
      }
    }
    output.push(line);
  }
  flushSection();
  for (const change of pending.values()) {
    if (change.value === null)
      continue;
    if (lastEmittedSection.toLowerCase() !== change.section.toLowerCase()) {
      if (output.length > 0 && output[output.length - 1] !== "")
        output.push("");
      output.push(`[${change.section}]`);
      lastEmittedSection = change.section;
    }
    output.push(`${change.key}=${change.value}`);
  }
  const trimmed = output.join("\r\n").replace(/^(?:\r\n)+/, "").replace(/(?:\r\n)+$/, "");
  return trimmed ? `${trimmed}\r
` : "";
}
async function getArchiveInvalidationStatus(profile, gamePath) {
  const iniPath = await resolveArchiveInvalidationIniPath(profile, gamePath);
  const raw = await readText(iniPath) || "";
  const values = parseIniValues(raw);
  const missingKeys = [];
  const invalidate = values.get(iniKey("Archive", "bInvalidateOlderFiles"));
  if (invalidate?.value !== "1") {
    missingKeys.push(`${profile.archiveInvalidationIni}: [Archive] bInvalidateOlderFiles=1`);
  }
  const dataDirs = values.get(iniKey("Archive", "sResourceDataDirsFinal"));
  if (!dataDirs || dataDirs.value !== "") {
    missingKeys.push(`${profile.archiveInvalidationIni}: [Archive] sResourceDataDirsFinal=`);
  }
  let prefsPath;
  if (profile.requireEnableFileSelection && profile.prefsIni) {
    prefsPath = await resolvePrefsIniPath(profile, gamePath);
    const prefsRaw = await readText(prefsPath) || "";
    const prefsValues = parseIniValues(prefsRaw);
    const selection = prefsValues.get(iniKey("Launcher", "bEnableFileSelection"));
    if (selection?.value !== "1") {
      missingKeys.push(`${profile.prefsIni}: [Launcher] bEnableFileSelection=1`);
    }
  }
  return {
    enabled: missingKeys.length === 0,
    iniPath,
    prefsPath,
    missingKeys
  };
}
async function ensureBethesdaArchiveInvalidation(profile, gamePath) {
  const iniPath = await resolveArchiveInvalidationIniPath(profile, gamePath);
  const before = await readText(iniPath) || "";
  const after = patchIni(before, [
    { section: "Archive", key: "bInvalidateOlderFiles", value: "1" },
    { section: "Archive", key: "sResourceDataDirsFinal", value: "" }
  ]);
  let updated = false;
  if (after !== before) {
    await atomicWrite(iniPath, after, "utf8");
    updated = true;
  }
  let prefsPath;
  if (profile.requireEnableFileSelection && profile.prefsIni) {
    prefsPath = await resolvePrefsIniPath(profile, gamePath);
    if (prefsPath) {
      const prefsBefore = await readText(prefsPath) || "";
      const prefsAfter = patchIni(prefsBefore, [
        { section: "Launcher", key: "bEnableFileSelection", value: "1" }
      ]);
      if (prefsAfter !== prefsBefore) {
        await atomicWrite(prefsPath, prefsAfter, "utf8");
        updated = true;
      }
    }
  }
  return { updated, iniPath, prefsPath };
}
var ARCHIVE_TARGET_AGE = new Date(2008, 10, 1);
function isVanillaBethesdaArchive(profile, fileName) {
  const lower = fileName.toLowerCase();
  if (!lower.endsWith(profile.archiveExtension))
    return false;
  return profile.vanillaArchivePrefixes.some((prefix) => lower.startsWith(prefix.toLowerCase()));
}
async function backdateVanillaArchives(profile, gamePath) {
  if (!gamePath || profile.vanillaArchivePrefixes.length === 0)
    return 0;
  const dataDir = import_node_path3.default.join(gamePath, "Data");
  let names = [];
  try {
    names = await import_node_fs3.default.promises.readdir(dataDir);
  } catch {
    return 0;
  }
  const targetSec = ARCHIVE_TARGET_AGE.getTime() / 1e3;
  let updated = 0;
  for (const name of names) {
    if (!isVanillaBethesdaArchive(profile, name))
      continue;
    const fullPath = import_node_path3.default.join(dataDir, name);
    try {
      const stat = await import_node_fs3.default.promises.stat(fullPath);
      if (!stat.isFile() || stat.mtimeMs <= ARCHIVE_TARGET_AGE.getTime())
        continue;
      await import_node_fs3.default.promises.utimes(fullPath, targetSec, targetSec);
      updated += 1;
    } catch {
    }
  }
  return updated;
}
function hydrateOverrides(raw) {
  const map = /* @__PURE__ */ new Map();
  if (!Array.isArray(raw))
    return map;
  for (const item of raw) {
    if (!item || typeof item.section !== "string" || typeof item.key !== "string")
      continue;
    map.set(iniKey(item.section, item.key), {
      section: item.section,
      key: item.key,
      value: item.value === null ? null : String(item.value)
    });
  }
  return map;
}
async function mergeBethesdaIni(context, profile) {
  const base = await readText(context.baseFile) || "";
  const baseValues = parseIniValues(base);
  const previous = await readText(context.previousFile);
  const live = await readText(context.liveFile);
  const baseOverrides = hydrateOverrides(context.state?.baseOverrides);
  const modOverrides = hydrateOverrides(context.state?.modOverrides);
  if (previous !== void 0 && live !== void 0) {
    const oldValues = parseIniValues(previous);
    const newValues = parseIniValues(live);
    for (const id of /* @__PURE__ */ new Set([...oldValues.keys(), ...newValues.keys()])) {
      const before = oldValues.get(id);
      const after = newValues.get(id);
      if (before?.value === after?.value)
        continue;
      const next = after || { section: before.section, key: before.key, value: null };
      if (baseValues.has(id) || baseOverrides.has(id) || !before)
        baseOverrides.set(id, next);
      else
        modOverrides.set(id, next);
    }
  }
  const contributedIds = /* @__PURE__ */ new Set();
  const parsedSources = await Promise.all(context.files.map(async (source) => {
    const values = parseIniValues(await readText(source.path) || "");
    for (const id of values.keys())
      contributedIds.add(id);
    return values;
  }));
  const baseData = patchIni(base, baseOverrides.values());
  let data = baseData;
  for (const values of parsedSources)
    data = patchIni(data, values.values());
  data = patchIni(data, baseOverrides.values());
  const activeModOverrides = [...modOverrides.entries()].filter(([id]) => contributedIds.has(id)).map(([, value]) => value);
  data = patchIni(data, activeModOverrides);
  if (import_node_path3.default.basename(context.targetPath).toLowerCase() === profile.archiveInvalidationIni.toLowerCase()) {
    data = patchIni(data, [
      { section: "Archive", key: "bInvalidateOlderFiles", value: "1" },
      { section: "Archive", key: "sResourceDataDirsFinal", value: "" }
    ]);
  }
  return {
    data,
    baseData,
    state: {
      baseOverrides: [...baseOverrides.values()],
      modOverrides: [...modOverrides.values()]
    }
  };
}
function registerBethesdaIniMergers(runtime, profile, resolveGamePath) {
  if (typeof runtime.registerFileMerge !== "function")
    return;
  const allowedNames = new Set((profile.mergeableIniNames || [profile.archiveInvalidationIni, profile.prefsIni].filter(Boolean)).map((name) => name.toLowerCase()));
  if (allowedNames.size === 0)
    return;
  runtime.registerFileMerge({
    id: `bethesda-ini-${profile.steamAppId}`,
    test: async (targetPath, gamePath) => {
      const baseName = import_node_path3.default.basename(targetPath).toLowerCase();
      if (!allowedNames.has(baseName))
        return false;
      const myGamesDir = await resolveMyGamesDir(profile, gamePath || await resolveGamePath());
      return import_node_path3.default.dirname(import_node_path3.default.resolve(targetPath)).toLowerCase() === import_node_path3.default.resolve(myGamesDir).toLowerCase();
    },
    merge: (mergeContext) => mergeBethesdaIni(mergeContext, profile)
  });
}

// utils/engine-utils/dist/bethesda/installers.js
var import_node_crypto2 = __toESM(require("node:crypto"), 1);
var import_node_fs8 = __toESM(require("node:fs"), 1);
var import_node_path8 = __toESM(require("node:path"), 1);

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

// utils/engine-utils/dist/bethesda/peVersion.js
var import_node_fs4 = __toESM(require("node:fs"), 1);
var import_node_path4 = __toESM(require("node:path"), 1);
function readResourceDirectoryEntries(buf, dirOffset) {
  if (dirOffset < 0 || dirOffset + 16 > buf.length)
    return [];
  const namedCount = buf.readUInt16LE(dirOffset + 12);
  const idCount = buf.readUInt16LE(dirOffset + 14);
  const total = namedCount + idCount;
  const entries = [];
  let pos = dirOffset + 16;
  for (let i = 0; i < total && pos + 8 <= buf.length; i += 1, pos += 8) {
    const nameOrId = buf.readUInt32LE(pos);
    const offsetToData = buf.readUInt32LE(pos + 4);
    entries.push({
      id: nameOrId,
      isDir: (offsetToData & 2147483648) !== 0,
      offset: offsetToData & 2147483647
    });
  }
  return entries;
}
function parseVersionFromResourceData(buf, offset, size) {
  const end = Math.min(buf.length, offset + size);
  for (let pos = offset; pos + 20 <= end; pos += 4) {
    if (buf[pos] === 189 && buf[pos + 1] === 4 && buf[pos + 2] === 239 && buf[pos + 3] === 254) {
      const ms = buf.readUInt32LE(pos + 8);
      const ls = buf.readUInt32LE(pos + 12);
      const major = ms >>> 16 & 65535;
      const minor = ms & 65535;
      const build = ls >>> 16 & 65535;
      const revision = ls & 65535;
      return `${major}.${minor}.${build}.${revision}`;
    }
  }
  return void 0;
}
async function readPeFileVersion(filePath) {
  try {
    const stat = await import_node_fs4.default.promises.stat(filePath);
    if (!stat.isFile())
      return void 0;
    const handle = await import_node_fs4.default.promises.open(filePath, "r");
    try {
      const headerBuf = Buffer.alloc(Math.min(stat.size, 8192));
      const { bytesRead } = await handle.read(headerBuf, 0, headerBuf.length, 0);
      if (bytesRead < 64 || headerBuf[0] !== 77 || headerBuf[1] !== 90)
        return void 0;
      const peOffset = headerBuf.readUInt32LE(60);
      if (peOffset + 24 > bytesRead || headerBuf.toString("ascii", peOffset, peOffset + 4) !== "PE\0\0") {
        return void 0;
      }
      const numberOfSections = headerBuf.readUInt16LE(peOffset + 6);
      const sizeOfOptionalHeader = headerBuf.readUInt16LE(peOffset + 20);
      const optOffset = peOffset + 24;
      const sectionTableEnd = optOffset + sizeOfOptionalHeader + numberOfSections * 40;
      if (sectionTableEnd > bytesRead)
        return void 0;
      const magic = headerBuf.readUInt16LE(optOffset);
      const dataDirOffset = magic === 267 ? optOffset + 96 : magic === 523 ? optOffset + 112 : -1;
      if (dataDirOffset < 0 || dataDirOffset + 24 > optOffset + sizeOfOptionalHeader)
        return void 0;
      const resourceRva = headerBuf.readUInt32LE(dataDirOffset + 16);
      const resourceSize = headerBuf.readUInt32LE(dataDirOffset + 20);
      if (!resourceRva || !resourceSize)
        return void 0;
      const sections = [];
      for (let i = 0; i < numberOfSections; i += 1) {
        const off = optOffset + sizeOfOptionalHeader + i * 40;
        sections.push({
          virtualSize: headerBuf.readUInt32LE(off + 8),
          virtualAddress: headerBuf.readUInt32LE(off + 12),
          rawSize: headerBuf.readUInt32LE(off + 16),
          rawPointer: headerBuf.readUInt32LE(off + 20)
        });
      }
      const resSection = sections.find((section) => {
        const span = Math.max(section.virtualSize, section.rawSize);
        return resourceRva >= section.virtualAddress && resourceRva < section.virtualAddress + span;
      });
      if (!resSection || resSection.rawSize === 0)
        return void 0;
      const readLen = Math.min(resSection.rawSize, stat.size - resSection.rawPointer, 4 * 1024 * 1024);
      if (readLen <= 0)
        return void 0;
      const resBuf = Buffer.alloc(readLen);
      await handle.read(resBuf, 0, readLen, resSection.rawPointer);
      const resBaseInSlice = resourceRva - resSection.virtualAddress;
      if (resBaseInSlice < 0 || resBaseInSlice >= readLen)
        return void 0;
      const rtVersion = readResourceDirectoryEntries(resBuf, resBaseInSlice).find((entry) => entry.id === 16 && entry.isDir);
      if (!rtVersion)
        return void 0;
      for (const nameEntry of readResourceDirectoryEntries(resBuf, resBaseInSlice + rtVersion.offset)) {
        if (!nameEntry.isDir)
          continue;
        for (const langEntry of readResourceDirectoryEntries(resBuf, resBaseInSlice + nameEntry.offset)) {
          if (langEntry.isDir)
            continue;
          const dataEntryOffset = resBaseInSlice + langEntry.offset;
          if (dataEntryOffset + 16 > resBuf.length)
            continue;
          const dataRva = resBuf.readUInt32LE(dataEntryOffset);
          const dataSize = resBuf.readUInt32LE(dataEntryOffset + 4);
          const dataInSlice = dataRva - resSection.virtualAddress;
          if (dataInSlice < 0 || dataInSlice + 20 > resBuf.length)
            continue;
          const version = parseVersionFromResourceData(resBuf, dataInSlice, dataSize);
          if (version)
            return version;
        }
      }
      return void 0;
    } finally {
      await handle.close();
    }
  } catch {
    return void 0;
  }
}
async function detectInstalledScriptExtenderDlls(gamePath, dllPrefix) {
  try {
    const entries = await import_node_fs4.default.promises.readdir(gamePath);
    const escaped = dllPrefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(`^${escaped}(\\d+)_(\\d+)_(\\d+)(?:_(\\d+))?\\.dll$`, "i");
    const results = [];
    for (const name of entries) {
      const match = pattern.exec(name);
      if (!match)
        continue;
      const parts = [match[1], match[2], match[3], ...match[4] ? [match[4]] : []];
      results.push({
        dllName: name,
        targetGameVersion: parts.join(".")
      });
    }
    return results;
  } catch {
    return [];
  }
}
function gameVersionsMatch(exeVersion, dllTargetVersion) {
  const left = exeVersion.split(".").map(Number);
  const right = dllTargetVersion.split(".").map(Number);
  const len = Math.min(left.length, right.length, 3);
  if (len === 0)
    return true;
  for (let i = 0; i < len; i += 1) {
    if (left[i] !== right[i])
      return false;
  }
  return true;
}
async function readInstalledScriptExtenderVersion(gamePath, loaderExe) {
  return readPeFileVersion(import_node_path4.default.join(gamePath, loaderExe));
}

// utils/engine-utils/dist/bethesda/plugins.js
var import_node_fs7 = __toESM(require("node:fs"), 1);
var import_node_path7 = __toESM(require("node:path"), 1);

// utils/engine-utils/dist/bethesda/archiveParser.js
var import_node_fs5 = __toESM(require("node:fs"), 1);
var import_node_path5 = __toESM(require("node:path"), 1);
var ARCHIVE_HEADER_BYTES = 8;
var ARCHIVE_SCAN_CONCURRENCY = 16;
function parseBethesdaArchiveHeaderBuffer(buf, fileName) {
  if (!Buffer.isBuffer(buf) || buf.length < ARCHIVE_HEADER_BYTES) {
    return {
      fileName,
      format: "unknown",
      version: 0,
      parseFailed: true
    };
  }
  let format = "unknown";
  if (buf[0] === 66 && buf[1] === 83 && buf[2] === 65 && buf[3] === 0) {
    format = "bsa";
  } else if (buf.toString("ascii", 0, 4) === "BTDX") {
    format = "ba2";
  }
  if (format === "unknown") {
    return {
      fileName,
      format: "unknown",
      version: 0,
      parseFailed: true
    };
  }
  const version = buf.readUInt32LE(4);
  return {
    fileName,
    format,
    version
  };
}
async function parseBethesdaArchiveHeader(filePath) {
  const fileName = import_node_path5.default.basename(filePath);
  try {
    const handle = await import_node_fs5.default.promises.open(filePath, "r");
    try {
      const buf = Buffer.alloc(ARCHIVE_HEADER_BYTES);
      const { bytesRead } = await handle.read(buf, 0, ARCHIVE_HEADER_BYTES, 0);
      return parseBethesdaArchiveHeaderBuffer(buf.subarray(0, bytesRead), fileName);
    } finally {
      await handle.close();
    }
  } catch {
    return {
      fileName,
      format: "unknown",
      version: 0,
      parseFailed: true
    };
  }
}
function describeBethesdaArchiveOrigin(header) {
  if (header.format === "bsa") {
    if (header.version === 103)
      return "\u4E0A\u53E4\u5377\u8F74 4 (Oblivion)";
    if (header.version === 104)
      return "\u4E0A\u53E4\u5377\u8F74 5 \u539F\u7248 (Skyrim LE) / \u8F90\u5C04 3 / \u65B0\u7EF4\u52A0\u65AF";
    if (header.version === 105)
      return "\u4E0A\u53E4\u5377\u8F74 5 \u7279\u522B\u7248 / \u5468\u5E74\u7248 (Skyrim SE/AE)";
  } else if (header.format === "ba2") {
    if (header.version === 1)
      return "\u8F90\u5C04 4 / \u661F\u7A7A (BA2 v1)";
    if (header.version === 2 || header.version === 3)
      return "\u661F\u7A7A (Starfield)";
    if (header.version === 7 || header.version === 8)
      return "\u8F90\u5C04 4 \u6B21\u4E16\u4EE3\u7248 (Fallout 4 Next-Gen)";
  }
  return "\u5176\u4ED6\u6216\u672A\u77E5\u6E38\u620F";
}
function isBethesdaArchiveCompatible(header, profile) {
  const supportedVersions = profile.supportedArchiveVersions;
  if (!Array.isArray(supportedVersions) || supportedVersions.length === 0) {
    return { compatible: true };
  }
  const expectedFormat = profile.archiveExtension === ".bsa" ? "bsa" : "ba2";
  const expectedUpper = expectedFormat.toUpperCase();
  const expectedVersionsText = supportedVersions.join("/");
  if (header.parseFailed || header.format === "unknown") {
    return {
      compatible: false,
      badgeLabel: `${expectedUpper} \u5934\u5F02\u5E38`,
      reason: `${header.fileName} \u5F52\u6863\u5934\u65E0\u6548\u6216\u5DF2\u635F\u574F\uFF08${profile.shortName} \u9700\u8981 ${expectedUpper} v${expectedVersionsText}\uFF09\uFF0C\u52A0\u8F7D\u53EF\u80FD\u5BFC\u81F4\u6E38\u620F\u95EA\u9000`
    };
  }
  const actualUpper = header.format.toUpperCase();
  if (header.format !== expectedFormat) {
    return {
      compatible: false,
      badgeLabel: `${actualUpper} \u683C\u5F0F\u4E0D\u517C\u5BB9`,
      reason: `${header.fileName} \u4E3A ${actualUpper} v${header.version}\uFF08\u9002\u7528\u4E8E${describeBethesdaArchiveOrigin(header)}\uFF09\uFF0C\u800C ${profile.shortName} \u4EC5\u652F\u6301 ${expectedUpper} v${expectedVersionsText}\uFF0C\u52A0\u8F7D\u4F1A\u5BFC\u81F4\u6E38\u620F\u95EA\u9000`
    };
  }
  if (!supportedVersions.includes(header.version)) {
    return {
      compatible: false,
      badgeLabel: `${expectedUpper} v${header.version} \u4E0D\u517C\u5BB9`,
      reason: `${header.fileName} \u4E3A ${expectedUpper} v${header.version}\uFF08\u9002\u7528\u4E8E${describeBethesdaArchiveOrigin(header)}\uFF09\uFF0C\u4E0E ${profile.shortName} \u4E0D\u517C\u5BB9\uFF08\u9700\u8981 ${expectedUpper} v${expectedVersionsText}\uFF09\uFF0C\u52A0\u8F7D\u4F1A\u5BFC\u81F4\u6E38\u620F\u95EA\u9000`
    };
  }
  return { compatible: true };
}
async function scanDataArchives(gamePath) {
  const result = /* @__PURE__ */ new Map();
  if (!gamePath)
    return result;
  const dataDir = import_node_path5.default.join(gamePath, "Data");
  let entries;
  try {
    entries = await import_node_fs5.default.promises.readdir(dataDir, { withFileTypes: true });
  } catch {
    return result;
  }
  const archiveNames = entries.filter((entry) => {
    if (!entry.isFile())
      return false;
    const ext = import_node_path5.default.extname(entry.name).toLowerCase();
    return ext === ".bsa" || ext === ".ba2";
  }).map((entry) => entry.name).sort((a, b) => a.localeCompare(b, "en"));
  for (let start = 0; start < archiveNames.length; start += ARCHIVE_SCAN_CONCURRENCY) {
    const batch = archiveNames.slice(start, start + ARCHIVE_SCAN_CONCURRENCY);
    const headers = await Promise.all(batch.map((name) => parseBethesdaArchiveHeader(import_node_path5.default.join(dataDir, name))));
    for (let i = 0; i < batch.length; i += 1) {
      result.set(batch[i].toLowerCase(), headers[i]);
    }
  }
  return result;
}
function findPluginAssociatedArchives(pluginFileName, archives) {
  const pluginStem = import_node_path5.default.basename(pluginFileName, import_node_path5.default.extname(pluginFileName)).toLowerCase().normalize("NFC");
  if (!pluginStem)
    return [];
  const matched = [];
  for (const header of archives.values()) {
    const archiveStem = import_node_path5.default.basename(header.fileName, import_node_path5.default.extname(header.fileName)).toLowerCase().normalize("NFC");
    if (archiveStem === pluginStem || archiveStem.startsWith(`${pluginStem} - `)) {
      matched.push(header);
    }
  }
  return matched;
}
async function findIncompatibleDataArchives(profile, gamePath) {
  if (!profile.supportedArchiveVersions?.length || !gamePath)
    return [];
  const archives = await scanDataArchives(gamePath);
  const issues = [];
  for (const header of archives.values()) {
    if (isVanillaBethesdaArchive(profile, header.fileName))
      continue;
    const check = isBethesdaArchiveCompatible(header, profile);
    if (!check.compatible) {
      issues.push({
        header,
        badgeLabel: check.badgeLabel || "\u5F52\u6863\u4E0D\u517C\u5BB9",
        reason: check.reason || `${header.fileName} \u5F52\u6863\u7248\u672C\u4E0D\u517C\u5BB9`
      });
    }
  }
  return issues;
}

// utils/engine-utils/dist/bethesda/pluginParser.js
var import_node_fs6 = __toESM(require("node:fs"), 1);
var import_node_path6 = __toESM(require("node:path"), 1);
var TES4_HEADER_SIZE = 24;
var FLAG_MASTER = 1;
var FLAG_LOCALIZED = 128;
var FLAG_LIGHT = 512;
var MAX_HEADER_READ_BYTES = 1024 * 1024;
function readNullTerminatedString(buf, offset, length) {
  const end = Math.min(buf.length, offset + length);
  let zero = offset;
  while (zero < end && buf[zero] !== 0)
    zero += 1;
  return buf.toString("utf8", offset, zero).trim();
}
function parseBethesdaPluginBuffer(buf, fileName, supportsEsl) {
  const ext = import_node_path6.default.extname(fileName).toLowerCase();
  const fallbackMaster = ext === ".esm" || supportsEsl && ext === ".esl";
  const fallbackLight = supportsEsl && ext === ".esl";
  if (buf.length < TES4_HEADER_SIZE || buf.toString("ascii", 0, 4) !== "TES4") {
    return {
      fileName,
      isMaster: fallbackMaster,
      isLight: fallbackLight,
      isLocalized: false,
      isDummy: false,
      hasMasterFlag: false,
      hasLightFlag: false,
      formVersion: 0,
      author: "",
      description: "",
      masterList: [],
      parseFailed: true
    };
  }
  const dataSize = buf.readUInt32LE(4);
  const flags = buf.readUInt32LE(8);
  const formVersion = buf.readUInt16LE(20);
  const hasMasterFlag = (flags & FLAG_MASTER) !== 0;
  const hasLightFlag = (flags & FLAG_LIGHT) !== 0;
  const isLocalized = (flags & FLAG_LOCALIZED) !== 0;
  const isMaster = hasMasterFlag || ext === ".esm" || supportsEsl && ext === ".esl";
  const isLight = supportsEsl && (hasLightFlag || ext === ".esl");
  let author = "";
  let description = "";
  let isDummy = false;
  const masterList = [];
  const seenMasters = /* @__PURE__ */ new Set();
  const limit = Math.min(buf.length, TES4_HEADER_SIZE + dataSize);
  let offset = TES4_HEADER_SIZE;
  let extendedSize = null;
  while (offset + 6 <= limit) {
    const subType = buf.toString("ascii", offset, offset + 4);
    const rawLen = buf.readUInt16LE(offset + 4);
    offset += 6;
    const subLen = extendedSize !== null ? extendedSize : rawLen;
    extendedSize = null;
    if (subType === "XXXX" && subLen === 4 && offset + 4 <= limit) {
      extendedSize = buf.readUInt32LE(offset);
      offset += 4;
      continue;
    }
    if (offset + subLen > limit)
      break;
    if (subType === "HEDR" && subLen >= 8) {
      const numRecords = buf.readUInt32LE(offset + 4);
      isDummy = numRecords === 0;
    } else if (subType === "CNAM") {
      author = readNullTerminatedString(buf, offset, subLen);
    } else if (subType === "SNAM") {
      description = readNullTerminatedString(buf, offset, subLen);
    } else if (subType === "MAST") {
      const master = readNullTerminatedString(buf, offset, subLen);
      if (master) {
        const key = master.toLowerCase();
        if (!seenMasters.has(key)) {
          seenMasters.add(key);
          masterList.push(master);
        }
      }
    }
    offset += subLen;
  }
  return {
    fileName,
    isMaster,
    isLight,
    isLocalized,
    isDummy,
    hasMasterFlag,
    hasLightFlag,
    formVersion,
    author,
    description,
    masterList
  };
}
async function parseBethesdaPluginHeader(filePath, supportsEsl) {
  const fileName = import_node_path6.default.basename(filePath);
  const ext = import_node_path6.default.extname(fileName).toLowerCase();
  const fallback = () => ({
    fileName,
    isMaster: ext === ".esm" || supportsEsl && ext === ".esl",
    isLight: supportsEsl && ext === ".esl",
    isLocalized: false,
    isDummy: false,
    hasMasterFlag: false,
    hasLightFlag: false,
    formVersion: 0,
    author: "",
    description: "",
    masterList: [],
    parseFailed: true
  });
  try {
    const handle = await import_node_fs6.default.promises.open(filePath, "r");
    try {
      const probe = Buffer.alloc(TES4_HEADER_SIZE);
      const { bytesRead } = await handle.read(probe, 0, TES4_HEADER_SIZE, 0);
      if (bytesRead < TES4_HEADER_SIZE || probe.toString("ascii", 0, 4) !== "TES4") {
        return fallback();
      }
      const dataSize = probe.readUInt32LE(4);
      const totalRead = Math.min(TES4_HEADER_SIZE + dataSize, MAX_HEADER_READ_BYTES);
      const fullBuf = Buffer.alloc(totalRead);
      probe.copy(fullBuf, 0, 0, TES4_HEADER_SIZE);
      if (totalRead > TES4_HEADER_SIZE) {
        const extra = await handle.read(fullBuf, TES4_HEADER_SIZE, totalRead - TES4_HEADER_SIZE, TES4_HEADER_SIZE);
        return parseBethesdaPluginBuffer(fullBuf.subarray(0, TES4_HEADER_SIZE + extra.bytesRead), fileName, supportsEsl);
      }
      return parseBethesdaPluginBuffer(fullBuf, fileName, supportsEsl);
    } finally {
      await handle.close();
    }
  } catch {
    return fallback();
  }
}

// utils/engine-utils/dist/bethesda/plugins.js
var HEADER_COMMENT = "# Automatically generated by Heybox Mod Manager";
var PLUGIN_EXTENSIONS_ESL = /* @__PURE__ */ new Set([".esm", ".esp", ".esl"]);
var PLUGIN_EXTENSIONS_BASE = /* @__PURE__ */ new Set([".esm", ".esp"]);
function isPluginFilename(fileName, supportsEsl) {
  const ext = import_node_path7.default.extname(String(fileName || "")).toLowerCase();
  return supportsEsl ? PLUGIN_EXTENSIONS_ESL.has(ext) : PLUGIN_EXTENSIONS_BASE.has(ext);
}
async function readNativePlugins(profile, gamePath) {
  const ordered2 = [];
  const seen = /* @__PURE__ */ new Set();
  const add = (name) => {
    const clean = name.trim();
    if (!clean)
      return;
    const key = clean.toLowerCase();
    if (seen.has(key))
      return;
    seen.add(key);
    ordered2.push(key);
  };
  for (const name of profile.nativePlugins)
    add(name);
  if (gamePath && profile.cccFile) {
    const cccText = await readText(import_node_path7.default.join(gamePath, profile.cccFile));
    if (cccText) {
      for (const rawLine of cccText.replace(/^\uFEFF/, "").split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith("#"))
          continue;
        add(line);
      }
    }
  }
  if (gamePath && profile.nativePluginPatterns && profile.nativePluginPatterns.length > 0) {
    try {
      const files = await import_node_fs7.default.promises.readdir(import_node_path7.default.join(gamePath, "Data"));
      for (const file of files.sort((a, b) => a.localeCompare(b, "en"))) {
        if (!isPluginFilename(file, profile.supportsEsl))
          continue;
        if (profile.nativePluginPatterns.some((pattern) => pattern.test(file))) {
          add(file);
        }
      }
    } catch {
    }
  }
  return ordered2;
}
function parsePluginsTxt(text2, format) {
  const entries = [];
  const seen = /* @__PURE__ */ new Set();
  for (const rawLine of String(text2 || "").replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith("#"))
      continue;
    const enabled = format === "original" ? true : trimmed.startsWith("*");
    const fileName = format === "fallout4" && trimmed.startsWith("*") ? trimmed.slice(1).trim() : trimmed;
    if (!fileName)
      continue;
    const key = fileName.toLowerCase();
    if (seen.has(key))
      continue;
    seen.add(key);
    entries.push({ fileName, key, enabled });
  }
  return entries;
}
function parseLoadOrderTxt(text2) {
  const result = [];
  const seen = /* @__PURE__ */ new Set();
  for (const rawLine of String(text2 || "").replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith("#"))
      continue;
    const fileName = trimmed.startsWith("*") ? trimmed.slice(1).trim() : trimmed;
    if (!fileName)
      continue;
    const key = fileName.toLowerCase();
    if (seen.has(key))
      continue;
    seen.add(key);
    result.push(fileName);
  }
  return result;
}
function serializePluginsTxt(plugins, format, nativeSet) {
  const lines = [HEADER_COMMENT];
  if (format === "original") {
    for (const plugin of plugins) {
      if (nativeSet.has(plugin.fileName.toLowerCase()) || plugin.enabled) {
        lines.push(plugin.fileName);
      }
    }
  } else {
    for (const plugin of plugins) {
      if (nativeSet.has(plugin.fileName.toLowerCase()))
        continue;
      lines.push(plugin.enabled ? `*${plugin.fileName}` : plugin.fileName);
    }
  }
  return `${lines.join("\r\n")}\r
`;
}
function serializeLoadOrderTxt(plugins) {
  const lines = [HEADER_COMMENT, ...plugins.map((plugin) => plugin.fileName)];
  return `${lines.join("\r\n")}\r
`;
}
async function writeBethesdaPluginLists(profile, gamePath, plugins, nativeSet) {
  const pluginsPath = await resolvePluginsTxtPath(profile, gamePath);
  const loadOrderPath = await resolveLoadOrderTxtPath(profile, gamePath);
  const loadOrderContent = serializeLoadOrderTxt(plugins);
  const pluginsContent = serializePluginsTxt(plugins, profile.pluginTxtFormat, nativeSet);
  await atomicWrite(loadOrderPath, loadOrderContent, "utf8");
  await atomicWrite(pluginsPath, pluginsContent, "latin1");
  if (profile.pluginTxtFormat === "original") {
    const dataDir = import_node_path7.default.join(gamePath, "Data");
    const baseEpoch = 946684800;
    const oneDay = 24 * 60 * 60;
    for (let index = 0; index < plugins.length; index += 1) {
      const mtime = baseEpoch + oneDay * index;
      await import_node_fs7.default.promises.utimes(import_node_path7.default.join(dataDir, plugins[index].fileName), mtime, mtime).catch(() => void 0);
    }
  }
}
async function readDiskPluginOrder(profile, gamePath) {
  const pluginsPath = await resolvePluginsTxtPath(profile, gamePath);
  const loadOrderPath = await resolveLoadOrderTxtPath(profile, gamePath);
  const orderedKeys = [];
  const seen = /* @__PURE__ */ new Set();
  const enabledByKey = /* @__PURE__ */ new Map();
  const pushOrder = (key) => {
    if (!seen.has(key)) {
      seen.add(key);
      orderedKeys.push(key);
    }
  };
  if (profile.pluginTxtFormat === "original") {
    const loText = await readText(loadOrderPath, "utf8");
    if (loText) {
      for (const fileName of parseLoadOrderTxt(loText)) {
        const key = fileName.toLowerCase();
        pushOrder(key);
        enabledByKey.set(key, false);
      }
    }
    const pluginsText = await readText(pluginsPath, "latin1");
    if (pluginsText) {
      for (const entry of parsePluginsTxt(pluginsText, "original")) {
        pushOrder(entry.key);
        enabledByKey.set(entry.key, true);
      }
    }
  } else {
    const pluginsText = await readText(pluginsPath, "latin1");
    if (pluginsText) {
      for (const entry of parsePluginsTxt(pluginsText, "fallout4")) {
        pushOrder(entry.key);
        enabledByKey.set(entry.key, entry.enabled);
      }
    }
    const loText = await readText(loadOrderPath, "utf8");
    if (loText) {
      for (const fileName of parseLoadOrderTxt(loText)) {
        pushOrder(fileName.toLowerCase());
      }
    }
  }
  return { orderedKeys, enabledByKey };
}
async function scanDataPlugins(profile, gamePath) {
  const result = /* @__PURE__ */ new Map();
  const dataDir = import_node_path7.default.join(gamePath, "Data");
  let entries;
  try {
    entries = await import_node_fs7.default.promises.readdir(dataDir, { withFileTypes: true });
  } catch {
    return result;
  }
  const pluginNames = entries.filter((entry) => entry.isFile() && isPluginFilename(entry.name, profile.supportsEsl)).map((entry) => entry.name).sort((a, b) => a.localeCompare(b, "en"));
  const headers = await Promise.all(pluginNames.map((name) => parseBethesdaPluginHeader(import_node_path7.default.join(dataDir, name), profile.supportsEsl)));
  for (let i = 0; i < pluginNames.length; i += 1) {
    result.set(pluginNames[i].toLowerCase(), { fileName: pluginNames[i], header: headers[i] });
  }
  return result;
}
var KNOWN_DLC_LABELS = {
  "dlcrobot.esm": "\u673A\u68B0\u519B\u56E2 DLC",
  "dlcworkshop01.esm": "\u5E9F\u571F\u5DE5\u574A DLC",
  "dlccoast.esm": "\u6E2F\u6E7E\u60CA\u9B42 DLC",
  "dlcworkshop02.esm": "\u53D1\u660E\u5DE5\u574A DLC",
  "dlcworkshop03.esm": "\u907F\u96BE\u6240\u79D1\u6280\u5DE5\u574A DLC",
  "dlcnukaworld.esm": "\u6838\u5B50\u4E16\u754C DLC",
  "dlcultrahighresolution.esm": "\u5B98\u65B9\u9AD8\u6E05\u6750\u8D28\u5305 DLC",
  "dawnguard.esm": "\u9ECE\u660E\u5B88\u536B DLC",
  "hearthfires.esm": "\u7089\u706B DLC",
  "dragonborn.esm": "\u9F99\u88D4 DLC"
};
function formatMasterDisplayName(masterName) {
  const alias = KNOWN_DLC_LABELS[masterName.toLowerCase()];
  return alias ? `${masterName}\uFF08${alias}\uFF09` : masterName;
}
function analyzePluginLoadOrder(plugins, profile) {
  const result = /* @__PURE__ */ new Map();
  const positionByKey = /* @__PURE__ */ new Map();
  const activeSet = /* @__PURE__ */ new Set();
  const existingSet = /* @__PURE__ */ new Set();
  plugins.forEach((plugin, index) => {
    const key = plugin.fileName.toLowerCase();
    positionByKey.set(key, index);
    if (plugin.existsOnDisk)
      existingSet.add(key);
    if (plugin.enabled)
      activeSet.add(key);
  });
  let fullSlot = 0;
  let lightSlot = 0;
  for (let i = 0; i < plugins.length; i += 1) {
    const plugin = plugins[i];
    const ext = import_node_path7.default.extname(plugin.fileName).toLowerCase();
    const isMaster = plugin.header?.isMaster ?? (ext === ".esm" || profile.supportsEsl && ext === ".esl");
    const isLight = plugin.header?.isLight ?? (profile.supportsEsl && ext === ".esl");
    const warnings = [];
    const badges = [];
    if (plugin.native) {
      badges.push({ label: "\u5B98\u65B9", tone: "info", title: "\u6E38\u620F\u5185\u7F6E\u4E3B\u6587\u4EF6/\u5B98\u65B9\u6269\u5C55\uFF0C\u987A\u5E8F\u9501\u5B9A\u5728\u9876\u90E8" });
    } else if (plugin.external) {
      badges.push({ label: "\u5916\u90E8", tone: "neutral", title: "\u975E\u7BA1\u7406\u5668\u6258\u7BA1\uFF0C\u76F4\u63A5\u6765\u81EA\u6E38\u620F Data \u76EE\u5F55" });
    }
    if (isMaster) {
      badges.push({ label: "ESM", tone: "info", title: "\u4E3B\u6587\u4EF6\uFF08\u5FC5\u987B\u4F4D\u4E8E\u666E\u901A ESP \u4E4B\u524D\uFF09" });
    }
    if (isLight) {
      badges.push({ label: "ESL", tone: "success", title: "\u8F7B\u91CF\u63D2\u4EF6\uFF08FE \u69FD\u4F4D\uFF0C\u4E0D\u5360\u7528 254 \u4E3B\u69FD\u4F4D\uFF09" });
    }
    let indexLabel = "--";
    let fullIndex;
    let lightIndex;
    if (plugin.enabled) {
      if (isLight && profile.supportsEsl) {
        lightIndex = lightSlot++;
        indexLabel = `FE ${lightIndex.toString(16).toUpperCase().padStart(3, "0")}`;
        if (lightIndex >= profile.maxLightPlugins) {
          badges.push({ label: "ESL \u8D85\u9650", tone: "danger", title: `\u8F7B\u91CF\u63D2\u4EF6\u6570\u91CF\u8D85\u8FC7\u4E0A\u9650 ${profile.maxLightPlugins}` });
          warnings.push(`\u8F7B\u91CF\u63D2\u4EF6\u8D85\u51FA\u4E0A\u9650 (${profile.maxLightPlugins})`);
        }
      } else {
        fullIndex = fullSlot++;
        indexLabel = fullIndex.toString(16).toUpperCase().padStart(2, "0");
        if (fullIndex >= profile.maxFullPlugins) {
          badges.push({ label: "\u69FD\u4F4D\u8D85\u9650", tone: "danger", title: `\u5E38\u89C4\u63D2\u4EF6\u6570\u91CF\u8D85\u8FC7\u4E0A\u9650 ${profile.maxFullPlugins}` });
          warnings.push(`\u5E38\u89C4\u63D2\u4EF6\u8D85\u51FA\u4E0A\u9650 (${profile.maxFullPlugins})`);
        }
      }
    }
    const masters = plugin.header?.masterList || [];
    if (masters.length > 0 && (plugin.enabled || plugin.existsOnDisk && plugin.ownerEnabled)) {
      const missingOnDisk = [];
      const inactiveMasters = [];
      const outOfOrder = [];
      for (const masterName of masters) {
        const masterKey = masterName.toLowerCase();
        if (!existingSet.has(masterKey)) {
          missingOnDisk.push(masterName);
        } else if (plugin.enabled) {
          if (!activeSet.has(masterKey)) {
            inactiveMasters.push(masterName);
          } else {
            const masterPos = positionByKey.get(masterKey);
            if (masterPos !== void 0 && masterPos > i) {
              outOfOrder.push(masterName);
            }
          }
        }
      }
      if (!plugin.enabled) {
        if (missingOnDisk.length > 0) {
          const formatted = missingOnDisk.map(formatMasterDisplayName).join(", ");
          badges.push({
            label: "\u7F3A\u5C11\u524D\u7F6E",
            tone: "danger",
            title: `\u7F3A\u5C11\u524D\u7F6E\u4E3B\u6587\u4EF6\uFF1A${formatted}\uFF08\u6E38\u620F\u542F\u52A8\u65F6\u4F1A\u81EA\u52A8\u7981\u7528\uFF09`
          });
          warnings.push(`\u7F3A\u5C11\u524D\u7F6E\uFF1A${formatted}\uFF08\u7F3A\u5C11\u4E3B\u6587\u4EF6\uFF0C\u6E38\u620F\u542F\u52A8\u65F6\u4F1A\u81EA\u52A8\u7981\u7528\uFF09`);
        }
      } else {
        const missing = [...missingOnDisk, ...inactiveMasters];
        if (missing.length > 0) {
          const formatted = missing.map(formatMasterDisplayName).join(", ");
          badges.push({ label: "\u7F3A\u5C11\u524D\u7F6E", tone: "danger", title: `\u7F3A\u5C11\u6216\u672A\u542F\u7528\u524D\u7F6E\u4E3B\u6587\u4EF6\uFF1A${formatted}` });
          warnings.push(`\u7F3A\u5C11\u524D\u7F6E\uFF1A${formatted}`);
        }
        if (outOfOrder.length > 0) {
          badges.push({ label: "\u987A\u5E8F\u5F02\u5E38", tone: "warning", title: `\u4F9D\u8D56\u9879\u4F4D\u4E8E\u672C\u63D2\u4EF6\u4E4B\u540E\uFF1A${outOfOrder.join(", ")}` });
          warnings.push(`\u5FC5\u987B\u6392\u5728 ${outOfOrder.join(", ")} \u4E4B\u540E`);
        }
      }
    }
    if (profile.minPluginRevision && plugin.header && !plugin.header.parseFailed && plugin.header.formVersion > 0 && plugin.header.formVersion < profile.minPluginRevision) {
      badges.push({
        label: `Form ${plugin.header.formVersion}`,
        tone: "warning",
        title: `\u8BE5\u63D2\u4EF6\u683C\u5F0F\u7248\u672C\u4E3A Form ${plugin.header.formVersion}\uFF08\u4F4E\u4E8E ${profile.shortName} \u8981\u6C42\u7684 Form ${profile.minPluginRevision}\uFF09\uFF0C\u53EF\u80FD\u6765\u81EA\u65E7\u7248\u6E38\u620F`
      });
      warnings.push(`\u65E7\u7248\u63D2\u4EF6\u683C\u5F0F (Form ${plugin.header.formVersion})\uFF0C\u5EFA\u8BAE\u5728 Creation Kit \u91CD\u65B0\u4FDD\u5B58`);
    }
    if (plugin.header?.parseFailed && plugin.existsOnDisk) {
      badges.push({ label: "\u5934\u89E3\u6790\u5931\u8D25", tone: "warning", title: "\u65E0\u6CD5\u89E3\u6790 TES4 \u63D2\u4EF6\u5934" });
    }
    if (!plugin.native && Array.isArray(plugin.archives) && plugin.archives.length > 0 && profile.supportedArchiveVersions?.length) {
      const seenBadgeLabels = /* @__PURE__ */ new Set();
      for (const archive of plugin.archives) {
        const compat = isBethesdaArchiveCompatible(archive, profile);
        if (compat.compatible)
          continue;
        const label = compat.badgeLabel || "\u5F52\u6863\u4E0D\u517C\u5BB9";
        const reason = compat.reason || `${archive.fileName} \u5F52\u6863\u7248\u672C\u4E0D\u517C\u5BB9`;
        if (!seenBadgeLabels.has(label)) {
          seenBadgeLabels.add(label);
          badges.push({ label, tone: "danger", title: reason });
        }
        warnings.push(`\u5173\u8054\u5F52\u6863 ${reason}`);
      }
    }
    result.set(plugin.id, {
      indexLabel,
      badges,
      ...warnings.length > 0 ? { warning: warnings.join("\uFF1B") } : null,
      fullIndex,
      lightIndex
    });
  }
  return result;
}
function validatePluginOrder(plugins) {
  const seenNames = /* @__PURE__ */ new Set();
  let seenNonNative = false;
  let seenNonMaster = false;
  const positionByKey = /* @__PURE__ */ new Map();
  for (let i = 0; i < plugins.length; i += 1) {
    const plugin = plugins[i];
    const key = plugin.fileName.toLowerCase();
    if (seenNames.has(key)) {
      throw new Error(`\u63D2\u4EF6\u5217\u8868\u4E2D\u5B58\u5728\u91CD\u590D\u9879\uFF1A${plugin.fileName}`);
    }
    seenNames.add(key);
    positionByKey.set(key, i);
    if (plugin.native) {
      if (seenNonNative) {
        throw new Error(`\u5B98\u65B9\u4E3B\u6587\u4EF6 ${plugin.fileName} \u5FC5\u987B\u56FA\u5B9A\u5728\u52A0\u8F7D\u987A\u5E8F\u9876\u90E8`);
      }
    } else {
      seenNonNative = true;
    }
    if (plugin.isMaster) {
      if (seenNonMaster) {
        throw new Error(`\u4E3B\u6587\u4EF6\uFF08ESM/ESL\uFF09${plugin.fileName} \u4E0D\u80FD\u6392\u5728\u666E\u901A ESP \u63D2\u4EF6\u4E4B\u540E`);
      }
    } else {
      seenNonMaster = true;
    }
  }
  const activeKeys = new Set(plugins.filter((p) => p.enabled).map((p) => p.fileName.toLowerCase()));
  for (let i = 0; i < plugins.length; i += 1) {
    const plugin = plugins[i];
    if (!plugin.enabled)
      continue;
    for (const masterName of plugin.masterList) {
      const masterKey = masterName.toLowerCase();
      if (!activeKeys.has(masterKey))
        continue;
      const masterPos = positionByKey.get(masterKey);
      if (masterPos !== void 0 && masterPos > i) {
        throw new Error(`\u63D2\u4EF6 ${plugin.fileName} \u4F9D\u8D56 ${masterName}\uFF0C\u5FC5\u987B\u6392\u5728 ${masterName} \u4E4B\u540E`);
      }
    }
  }
}
function topologicalSortBucket(items, precedingKeys) {
  if (items.length <= 1)
    return [...items];
  const indexByKey = new Map(items.map((item, idx) => [item.fileName.toLowerCase(), idx]));
  const inDegree = new Array(items.length).fill(0);
  const dependents = Array.from({ length: items.length }, () => []);
  for (let i = 0; i < items.length; i += 1) {
    const seenDeps = /* @__PURE__ */ new Set();
    for (const master of items[i].masterList) {
      const mKey = master.toLowerCase();
      if (precedingKeys.has(mKey))
        continue;
      const mIdx = indexByKey.get(mKey);
      if (mIdx === void 0 || mIdx === i || seenDeps.has(mIdx))
        continue;
      seenDeps.add(mIdx);
      dependents[mIdx].push(i);
      inDegree[i] += 1;
    }
  }
  const ready = [];
  for (let i = 0; i < items.length; i += 1) {
    if (inDegree[i] === 0)
      ready.push(i);
  }
  const ordered2 = [];
  const visited = /* @__PURE__ */ new Set();
  while (ordered2.length < items.length) {
    if (ready.length === 0) {
      let fallback = -1;
      for (let i = 0; i < items.length; i += 1) {
        if (!visited.has(i)) {
          fallback = i;
          break;
        }
      }
      if (fallback < 0)
        break;
      ready.push(fallback);
    }
    ready.sort((a, b) => a - b);
    const nextIdx = ready.shift();
    if (visited.has(nextIdx))
      continue;
    visited.add(nextIdx);
    ordered2.push(items[nextIdx]);
    for (const dep of dependents[nextIdx]) {
      if (visited.has(dep))
        continue;
      inDegree[dep] -= 1;
      if (inDegree[dep] <= 0)
        ready.push(dep);
    }
  }
  return ordered2;
}
function autoSortPlugins(plugins, nativeOrder) {
  const nativeRank = new Map(nativeOrder.map((key, idx) => [key.toLowerCase(), idx]));
  const natives = plugins.filter((item) => item.native).sort((a, b) => (nativeRank.get(a.fileName.toLowerCase()) ?? Number.MAX_SAFE_INTEGER) - (nativeRank.get(b.fileName.toLowerCase()) ?? Number.MAX_SAFE_INTEGER) || a.fileName.localeCompare(b.fileName, "en"));
  const masters = plugins.filter((item) => !item.native && item.isMaster);
  const regulars = plugins.filter((item) => !item.native && !item.isMaster);
  const nativeKeys = new Set(natives.map((item) => item.fileName.toLowerCase()));
  const sortedMasters = topologicalSortBucket(masters, nativeKeys);
  const masterAndNativeKeys = /* @__PURE__ */ new Set([
    ...nativeKeys,
    ...sortedMasters.map((item) => item.fileName.toLowerCase())
  ]);
  const sortedRegulars = topologicalSortBucket(regulars, masterAndNativeKeys);
  return [...natives, ...sortedMasters, ...sortedRegulars];
}

// utils/engine-utils/dist/bethesda/installers.js
var DEFAULT_FOMM_VERSION = "0.65.21";
var INSTALL_CANCELLED = "\u7528\u6237\u53D6\u6D88\u5B89\u88C5";
var ARCHIVE_ROOT_CANCELLED_CODE = "ARCHIVE_ROOT_CANCELLED";
function createInstallCancelledError() {
  return Object.assign(new Error(INSTALL_CANCELLED), { code: ARCHIVE_ROOT_CANCELLED_CODE });
}
var BETHESDA_STOP_FOLDERS = /* @__PURE__ */ new Set([
  "meshes",
  "textures",
  "scripts",
  "interface",
  "sound",
  "music",
  "strings",
  "materials",
  "shaders",
  "shadersfx",
  "video",
  "fonts",
  "menus",
  "facegen",
  "distantlod",
  "lodsettings",
  "lsdata",
  "trees",
  "grass",
  "seq",
  "vis",
  "dialogueviews",
  "source",
  "tools",
  "calientetools",
  "skse",
  "f4se",
  "fose",
  "mcm",
  "netscriptframework",
  "nemesis_engine",
  "pandora_behaviour_engine",
  "skypatcher",
  "baseobjectswapper",
  "kid",
  "spid",
  "obody",
  "asi",
  "prisma",
  "lightplacer",
  "edit scripts",
  "f4se_plugins"
]);
var DATA_ROOT_FILE_EXTENSIONS = /* @__PURE__ */ new Set([
  ".esp",
  ".esm",
  ".esl",
  ".bsa",
  ".ba2",
  ".pex",
  ".psc",
  ".swf",
  ".nif",
  ".dds",
  ".hkx",
  ".bgsm",
  ".bgem",
  ".fuz",
  ".xwm",
  ".tri",
  ".egm",
  ".lod",
  ".bto",
  ".btr",
  ".seq"
]);
var ENB_EXACT_FILENAMES = /* @__PURE__ */ new Set([
  "enbseries.ini",
  "enblocal.ini",
  "d3dcompiler_46e.dll",
  "reshade.ini",
  "enbinjector.exe",
  "enbinjector.ini"
]);
var ENB_FOLDERS = /* @__PURE__ */ new Set([
  "enbseries",
  "enbcache",
  "reshade-shaders"
]);
var ROOT_INJECTOR_FILENAMES = /* @__PURE__ */ new Set([
  "d3dx9_42.dll",
  "tbb.dll",
  "tbbmalloc.dll",
  "tbb12.dll",
  "iphlpapi.dll",
  "xse pluginpreloader.xml",
  "bink2w64.dll",
  "binkw64.dll",
  "binkw32.dll",
  "dinput8.dll",
  "winhttp.dll",
  "version.dll",
  "dxgi.dll",
  "d3d11.dll",
  "d3d9.dll",
  "xinput1_3.dll",
  "steam_api64.dll",
  "steam_api.dll"
]);
var XSE_COMPANION_EXTENSIONS = /* @__PURE__ */ new Set([
  ".dll",
  ".ini",
  ".toml",
  ".json",
  ".yaml",
  ".yml",
  ".pdb",
  ".cfg",
  ".txt",
  ".bin",
  ".xml",
  ".log"
]);
var STRIP_DOC_EXTENSIONS = /* @__PURE__ */ new Set([
  ".txt",
  ".md",
  ".rtf",
  ".pdf",
  ".url",
  ".html",
  ".htm",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif"
]);
var SPECIAL_DATA_INI_PATTERN = /(?:_distr|_kid|_swap|_flm|_spid|_bos|_obody|_skypatcher)\.ini$/i;
function parseArchiveEntries(files) {
  const entries = [];
  const seen = /* @__PURE__ */ new Set();
  for (const raw of files) {
    const relative = normalizeArchiveEntryPath(raw);
    if (!relative || isJunkArchiveEntry(relative))
      continue;
    const key = relative.toLowerCase();
    if (seen.has(key))
      continue;
    seen.add(key);
    const segments = relative.split("/");
    const lowerSegments = segments.map((segment) => segment.toLowerCase());
    const baseLower = lowerSegments[lowerSegments.length - 1] || "";
    const dot = baseLower.lastIndexOf(".");
    const extLower = dot >= 0 ? baseLower.slice(dot) : "";
    entries.push({ source: raw, relative, segments, lowerSegments, baseLower, extLower });
  }
  return entries;
}
function getStopFolders(profile) {
  const set = new Set(BETHESDA_STOP_FOLDERS);
  set.add(profile.scriptExtender.dataFolder.toLowerCase());
  for (const extra of profile.extraStopFolders || []) {
    set.add(extra.toLowerCase());
  }
  return set;
}
function getIgnoreConflictSet(profile) {
  return new Set((profile.ignoreConflictFilenames || []).map((name) => name.toLowerCase()));
}
function getMergeableIniSet(profile) {
  const names = profile.mergeableIniNames || [profile.archiveInvalidationIni, profile.prefsIni].filter(Boolean);
  return new Set(names.map((name) => name.toLowerCase()));
}
function makeCopy(source, destination, ignoreConflictSet, options) {
  const baseLower = import_node_path8.default.posix.basename(normalizeSlash(destination)).toLowerCase();
  const overwrite = options?.overwrite || ignoreConflictSet.has(baseLower);
  return {
    type: "copy",
    source,
    destination,
    ...options?.mutable ? { verification: "exists" } : null,
    ...overwrite ? { conflictPolicy: "overwrite" } : null
  };
}
function isKnownRootFilePath(relPath, profile) {
  const normalized = normalizeSlash(relPath).replace(/^\/+/, "");
  const segments = normalized.split("/").filter(Boolean);
  if (segments.length === 0)
    return false;
  const firstLower = segments[0].toLowerCase();
  const baseLower = segments[segments.length - 1].toLowerCase();
  if (ENB_FOLDERS.has(firstLower))
    return true;
  if (segments.length === 1) {
    if (baseLower === profile.scriptExtender.loaderExe.toLowerCase())
      return true;
    if (baseLower.startsWith(profile.scriptExtender.dllPrefix.toLowerCase()) && baseLower.endsWith(".dll"))
      return true;
    if (ENB_EXACT_FILENAMES.has(baseLower))
      return true;
    if (ROOT_INJECTOR_FILENAMES.has(baseLower))
      return true;
  }
  return false;
}
function normalizeDataRelativePath(relPath) {
  const clean = normalizeSlash(relPath).replace(/^(\.\/|\/)+/, "");
  if (/^data\//i.test(clean)) {
    return `Data/${clean.slice(5)}`;
  }
  return `Data/${clean}`;
}
function normalizeExtenderVersionForFomod(rawVersion, profile) {
  if (!rawVersion)
    return void 0;
  if (profile.scriptExtender.fomodTag === "skse" && rawVersion.startsWith("0.")) {
    return rawVersion.slice(2);
  }
  return rawVersion;
}
async function fileExistsCaseInsensitive(targetPath) {
  try {
    return (await import_node_fs8.default.promises.stat(targetPath)).isFile();
  } catch {
    try {
      const dir = import_node_path8.default.dirname(targetPath);
      const expected = import_node_path8.default.basename(targetPath).toLowerCase();
      const entries = await import_node_fs8.default.promises.readdir(dir);
      return entries.some((name) => name.toLowerCase() === expected);
    } catch {
      return false;
    }
  }
}
async function resolveBethesdaFomodDependencies(profile, gamePath, filePaths) {
  const files = {};
  if (!gamePath) {
    for (const filePath of filePaths)
      files[filePath] = "Missing";
    return { files, fommVersion: DEFAULT_FOMM_VERSION };
  }
  const [nativePlugins, diskOrder, gameVersion, rawExtenderVersion, extenderDlls] = await Promise.all([
    readNativePlugins(profile, gamePath),
    readDiskPluginOrder(profile, gamePath),
    readPeFileVersion(import_node_path8.default.join(gamePath, profile.executable)),
    readInstalledScriptExtenderVersion(gamePath, profile.scriptExtender.loaderExe),
    detectInstalledScriptExtenderDlls(gamePath, profile.scriptExtender.dllPrefix)
  ]);
  const nativeSet = new Set(nativePlugins);
  const dataDir = import_node_path8.default.join(gamePath, "Data");
  let dataEntriesLower;
  try {
    const names = await import_node_fs8.default.promises.readdir(dataDir);
    dataEntriesLower = new Set(names.map((name) => name.toLowerCase()));
  } catch {
    dataEntriesLower = /* @__PURE__ */ new Set();
  }
  for (const requested of filePaths) {
    const clean = normalizeSlash(requested).replace(/^(\.\/|\/)+/, "");
    if (!clean) {
      files[requested] = "Missing";
      continue;
    }
    const strippedData = /^data\//i.test(clean) ? clean.slice(5) : clean;
    const isTopLevelDataFile = !strippedData.includes("/");
    const lowerName = strippedData.toLowerCase();
    let existsInData = false;
    if (isTopLevelDataFile) {
      existsInData = dataEntriesLower.has(lowerName);
    } else {
      existsInData = await fileExistsCaseInsensitive(import_node_path8.default.join(dataDir, ...strippedData.split("/")));
    }
    if (existsInData) {
      if (isTopLevelDataFile && isPluginFilename(strippedData, profile.supportsEsl)) {
        if (nativeSet.has(lowerName)) {
          files[requested] = "Active";
        } else if (diskOrder.enabledByKey.get(lowerName) === true) {
          files[requested] = "Active";
        } else {
          files[requested] = "Inactive";
        }
      } else {
        files[requested] = "Active";
      }
      continue;
    }
    const existsInRoot = await fileExistsCaseInsensitive(import_node_path8.default.join(gamePath, ...clean.split("/")));
    files[requested] = existsInRoot ? "Active" : "Missing";
  }
  let extenderVersion = normalizeExtenderVersionForFomod(rawExtenderVersion, profile);
  if (!extenderVersion) {
    const loaderExists = await fileExistsCaseInsensitive(import_node_path8.default.join(gamePath, profile.scriptExtender.loaderExe));
    if (loaderExists || extenderDlls.length > 0) {
      extenderVersion = profile.scriptExtender.fomodTag === "skse" ? "2.0.0" : "0.6.0";
    }
  }
  const extenderVersions = extenderVersion ? { [profile.scriptExtender.fomodTag]: extenderVersion, fose: extenderVersion } : {};
  return {
    files,
    ...gameVersion ? { gameVersion } : null,
    fommVersion: DEFAULT_FOMM_VERSION,
    extenderVersions
  };
}
function transformBethesdaFomodInstructions(instructions, profile, myGamesDir) {
  const ignoreConflictSet = getIgnoreConflictSet(profile);
  const mergeableInis = getMergeableIniSet(profile);
  const output = [];
  for (const instruction of instructions) {
    if (instruction.type !== "copy") {
      output.push(instruction);
      continue;
    }
    const rawDest = normalizeSlash(instruction.destination).replace(/^(\.\/|\/)+/, "");
    if (!rawDest)
      continue;
    if (/^root\//i.test(rawDest)) {
      const rootDest = rawDest.slice(5);
      if (rootDest)
        output.push(makeCopy(instruction.source, rootDest, ignoreConflictSet));
      continue;
    }
    if (isKnownRootFilePath(rawDest, profile)) {
      const mutable = /\.(?:ini|toml|xml)$/i.test(rawDest);
      output.push(makeCopy(instruction.source, rawDest, ignoreConflictSet, { mutable }));
      continue;
    }
    if (myGamesDir && !rawDest.includes("/") && mergeableInis.has(rawDest.toLowerCase())) {
      output.push(makeCopy(instruction.source, import_node_path8.default.join(myGamesDir, rawDest), ignoreConflictSet, { mutable: true, overwrite: true }));
      continue;
    }
    output.push(makeCopy(instruction.source, normalizeDataRelativePath(rawDest), ignoreConflictSet));
  }
  return output;
}
function isScriptExtenderArchive(files, profile) {
  const loaderLower = profile.scriptExtender.loaderExe.toLowerCase();
  return parseArchiveEntries(files).some((entry) => entry.baseLower === loaderLower);
}
function buildScriptExtenderInstructions(files, profile) {
  const entries = parseArchiveEntries(files);
  const loaderLower = profile.scriptExtender.loaderExe.toLowerCase();
  const loaders = entries.filter((entry) => entry.baseLower === loaderLower).sort((a, b) => a.segments.length - b.segments.length);
  if (loaders.length === 0)
    return [];
  const rootSegments = loaders[0].lowerSegments.slice(0, -1);
  const ignoreConflictSet = getIgnoreConflictSet(profile);
  const instructions = [];
  for (const entry of entries) {
    if (entry.lowerSegments.length <= rootSegments.length)
      continue;
    if (!rootSegments.every((seg, idx) => entry.lowerSegments[idx] === seg))
      continue;
    const relSegments = entry.segments.slice(rootSegments.length);
    const firstLower = relSegments[0].toLowerCase();
    if (firstLower === "src")
      continue;
    if (firstLower === "data") {
      const dest = `Data/${relSegments.slice(1).join("/")}`;
      if (relSegments.length > 1) {
        instructions.push(makeCopy(entry.source, dest, ignoreConflictSet));
      }
      continue;
    }
    if (relSegments.length === 1 && /\.(?:exe|dll|ini|toml|xml)$/i.test(entry.baseLower)) {
      instructions.push(makeCopy(entry.source, relSegments[0], ignoreConflictSet));
    }
  }
  return instructions;
}
function isEnbArchive(files) {
  const entries = parseArchiveEntries(files);
  return entries.some((entry) => ENB_EXACT_FILENAMES.has(entry.baseLower) || entry.lowerSegments.slice(0, -1).some((seg) => ENB_FOLDERS.has(seg)));
}
function buildEnbInstructions(files, profile) {
  const entries = parseArchiveEntries(files);
  const ignoreConflictSet = getIgnoreConflictSet(profile);
  const wrapperMarker = entries.find((entry) => entry.lowerSegments.includes("wrapperversion"));
  let selectedEntries = entries;
  let stripPrefixLen = 0;
  if (wrapperMarker) {
    const idx = wrapperMarker.lowerSegments.indexOf("wrapperversion");
    const wrapperPrefix = wrapperMarker.lowerSegments.slice(0, idx + 1);
    selectedEntries = entries.filter((entry) => entry.lowerSegments.length > wrapperPrefix.length && wrapperPrefix.every((seg, i) => entry.lowerSegments[i] === seg));
    stripPrefixLen = wrapperPrefix.length;
  } else {
    const markerRoots = [];
    for (const entry of entries) {
      if (ENB_EXACT_FILENAMES.has(entry.baseLower)) {
        markerRoots.push(entry.lowerSegments.slice(0, -1));
      } else {
        const folderIdx = entry.lowerSegments.findIndex((seg) => ENB_FOLDERS.has(seg));
        if (folderIdx >= 0) {
          markerRoots.push(entry.lowerSegments.slice(0, folderIdx));
        }
      }
    }
    markerRoots.sort((a, b) => a.length - b.length);
    const rootPrefix = markerRoots[0] || [];
    stripPrefixLen = rootPrefix.length;
    if (rootPrefix.length > 0) {
      selectedEntries = entries.filter((entry) => entry.lowerSegments.length > rootPrefix.length && rootPrefix.every((seg, i) => entry.lowerSegments[i] === seg));
    }
  }
  const instructions = [];
  const seenDest = /* @__PURE__ */ new Set();
  for (const entry of selectedEntries) {
    const relSegments = entry.segments.slice(stripPrefixLen);
    if (relSegments.length === 0)
      continue;
    if (relSegments.length === 1 && STRIP_DOC_EXTENSIONS.has(entry.extLower))
      continue;
    let dest = relSegments.join("/");
    if (relSegments[0].toLowerCase() === "data" && relSegments.length > 1) {
      dest = `Data/${relSegments.slice(1).join("/")}`;
    }
    const key = dest.toLowerCase();
    if (seenDest.has(key))
      continue;
    seenDest.add(key);
    const mutable = entry.extLower === ".ini" && !dest.toLowerCase().startsWith("data/");
    instructions.push(makeCopy(entry.source, dest, ignoreConflictSet, { mutable }));
  }
  return instructions;
}
function isInsideDataOrXseDir(entry, profile) {
  const xseDir = profile.scriptExtender.dataFolder.toLowerCase();
  return entry.lowerSegments.slice(0, -1).some((seg) => seg === "data" || seg === xseDir || seg === "plugins");
}
function findExplicitRootEntry(entries, profile) {
  const stopFolders = getStopFolders(profile);
  let best = null;
  for (const entry of entries) {
    const maxIdx = Math.min(1, entry.lowerSegments.length - 2);
    for (let idx = 0; idx <= maxIdx; idx += 1) {
      if (entry.lowerSegments[idx] !== "root")
        continue;
      if (idx === 1) {
        const parent = entry.lowerSegments[0];
        if (parent === "data" || stopFolders.has(parent))
          continue;
      }
      if (!best || idx < best.rootIdx) {
        best = { entry, rootIdx: idx };
      }
      break;
    }
  }
  return best;
}
function isRootInjectorArchive(files, profile) {
  const entries = parseArchiveEntries(files);
  if (findExplicitRootEntry(entries, profile))
    return true;
  return entries.some((entry) => !isInsideDataOrXseDir(entry, profile) && ROOT_INJECTOR_FILENAMES.has(entry.baseLower));
}
function buildRootInjectorInstructions(files, profile) {
  const entries = parseArchiveEntries(files);
  const ignoreConflictSet = getIgnoreConflictSet(profile);
  const instructions = [];
  const seenDest = /* @__PURE__ */ new Set();
  const pushUnique = (source, dest, mutable = false) => {
    const key = dest.toLowerCase();
    if (seenDest.has(key))
      return;
    seenDest.add(key);
    instructions.push(makeCopy(source, dest, ignoreConflictSet, { mutable }));
  };
  const explicitRootMatch = findExplicitRootEntry(entries, profile);
  if (explicitRootMatch) {
    const { entry: explicitRootEntry, rootIdx } = explicitRootMatch;
    const wrapperPrefix = explicitRootEntry.lowerSegments.slice(0, rootIdx);
    for (const entry of entries) {
      if (wrapperPrefix.length > 0 && !wrapperPrefix.every((seg, i) => entry.lowerSegments[i] === seg))
        continue;
      const rel = entry.segments.slice(wrapperPrefix.length);
      if (rel.length === 0)
        continue;
      const firstLower = rel[0].toLowerCase();
      if (firstLower === "root" && rel.length > 1) {
        const dest = rel.slice(1).join("/");
        pushUnique(entry.source, dest, /\.(?:ini|toml|xml)$/i.test(entry.baseLower));
      } else if (firstLower === "data" && rel.length > 1) {
        pushUnique(entry.source, `Data/${rel.slice(1).join("/")}`);
      } else if (rel.length > 1 && getStopFolders(profile).has(firstLower)) {
        pushUnique(entry.source, `Data/${rel.join("/")}`);
      } else if (rel.length === 1 && isPluginFilename(rel[0], profile.supportsEsl)) {
        pushUnique(entry.source, `Data/${rel[0]}`);
      }
    }
    return instructions;
  }
  const rootMarkers = entries.filter((entry) => !isInsideDataOrXseDir(entry, profile) && ROOT_INJECTOR_FILENAMES.has(entry.baseLower)).sort((a, b) => a.segments.length - b.segments.length);
  const rootPrefix = rootMarkers[0]?.lowerSegments.slice(0, -1) || [];
  for (const entry of entries) {
    if (rootPrefix.length > 0 && !rootPrefix.every((seg, i) => entry.lowerSegments[i] === seg))
      continue;
    const rel = entry.segments.slice(rootPrefix.length);
    if (rel.length === 0)
      continue;
    const firstLower = rel[0].toLowerCase();
    if (rel.length === 1 && STRIP_DOC_EXTENSIONS.has(entry.extLower))
      continue;
    if (firstLower === "data" && rel.length > 1) {
      pushUnique(entry.source, `Data/${rel.slice(1).join("/")}`);
    } else if (rel.length > 1 && getStopFolders(profile).has(firstLower)) {
      pushUnique(entry.source, `Data/${rel.join("/")}`);
    } else if (rel.length === 1 && isPluginFilename(rel[0], profile.supportsEsl)) {
      pushUnique(entry.source, `Data/${rel[0]}`);
    } else {
      pushUnique(entry.source, rel.join("/"), /\.(?:ini|toml|xml)$/i.test(entry.baseLower));
    }
  }
  return instructions;
}
function isBareXsePluginArchive(files, profile) {
  const entries = parseArchiveEntries(files);
  if (entries.length === 0)
    return false;
  const stopFolders = getStopFolders(profile);
  for (const entry of entries) {
    if (entry.lowerSegments.some((seg) => seg === "data" || stopFolders.has(seg)))
      return false;
    if (isPluginFilename(entry.baseLower, profile.supportsEsl))
      return false;
    if (entry.extLower === ".bsa" || entry.extLower === ".ba2")
      return false;
    if (ROOT_INJECTOR_FILENAMES.has(entry.baseLower))
      return false;
    if (entry.baseLower === profile.scriptExtender.loaderExe.toLowerCase())
      return false;
  }
  const dlls = entries.filter((entry) => entry.extLower === ".dll");
  if (dlls.length === 0)
    return false;
  const hasPluginsDirDll = dlls.some((entry) => {
    const idx = entry.lowerSegments.indexOf("plugins");
    return idx >= 0 && idx < entry.lowerSegments.length - 1;
  });
  if (hasPluginsDirDll)
    return true;
  const nonDocEntries = entries.filter((entry) => !STRIP_DOC_EXTENSIONS.has(entry.extLower) || entry.extLower === ".txt");
  const allCompanionTypes = nonDocEntries.every((entry) => XSE_COMPANION_EXTENSIONS.has(entry.extLower));
  if (!allCompanionTypes)
    return false;
  const dllDepths = new Set(dlls.map((entry) => entry.lowerSegments.slice(0, -1).join("/")));
  return dllDepths.size === 1;
}
function buildBareXsePluginInstructions(files, profile) {
  const entries = parseArchiveEntries(files);
  const ignoreConflictSet = getIgnoreConflictSet(profile);
  const targetBase = `Data/${profile.scriptExtender.dataFolder}/Plugins`;
  const pluginsDirEntry = entries.find((entry) => {
    const idx = entry.lowerSegments.indexOf("plugins");
    return idx >= 0 && idx < entry.lowerSegments.length - 1;
  });
  if (pluginsDirEntry) {
    const idx = pluginsDirEntry.lowerSegments.indexOf("plugins");
    const prefix2 = pluginsDirEntry.lowerSegments.slice(0, idx + 1);
    return entries.filter((entry) => entry.lowerSegments.length > prefix2.length && prefix2.every((seg, i) => entry.lowerSegments[i] === seg)).map((entry) => makeCopy(entry.source, `${targetBase}/${entry.segments.slice(prefix2.length).join("/")}`, ignoreConflictSet));
  }
  const dlls = entries.filter((entry) => entry.extLower === ".dll").sort((a, b) => a.segments.length - b.segments.length);
  const prefix = dlls[0]?.lowerSegments.slice(0, -1) || [];
  return entries.filter((entry) => entry.lowerSegments.length > prefix.length && prefix.every((seg, i) => entry.lowerSegments[i] === seg) && !(entry.segments.length - prefix.length === 1 && STRIP_DOC_EXTENSIONS.has(entry.extLower) && entry.extLower !== ".txt")).map((entry) => makeCopy(entry.source, `${targetBase}/${entry.segments.slice(prefix.length).join("/")}`, ignoreConflictSet));
}
function isDataRootFile(entry, profile) {
  if (isPluginFilename(entry.baseLower, profile.supportsEsl))
    return true;
  if (entry.extLower === ".bsa" || entry.extLower === ".ba2")
    return true;
  if (SPECIAL_DATA_INI_PATTERN.test(entry.baseLower))
    return true;
  if (DATA_ROOT_FILE_EXTENSIONS.has(entry.extLower) && entry.segments.length <= 2)
    return true;
  return false;
}
function findBethesdaDataRoots(files, profile) {
  const entries = parseArchiveEntries(files);
  const stopFolders = getStopFolders(profile);
  const explicitDataRoots = /* @__PURE__ */ new Map();
  for (const entry of entries) {
    const dataIdx = entry.lowerSegments.indexOf("data");
    if (dataIdx >= 0 && dataIdx < entry.lowerSegments.length - 1) {
      const prefix = entry.segments.slice(0, dataIdx + 1);
      const key = prefix.map((s) => s.toLowerCase()).join("/");
      if (!explicitDataRoots.has(key))
        explicitDataRoots.set(key, prefix);
    }
  }
  if (explicitDataRoots.size > 0) {
    const candidates = [];
    for (const [key, prefix] of explicitDataRoots) {
      const lowerPrefix = prefix.map((s) => s.toLowerCase());
      const hasAncestor = Array.from(explicitDataRoots.keys()).some((other) => other !== key && key.startsWith(`${other}/`));
      if (hasAncestor)
        continue;
      const fileCount = entries.filter((entry) => entry.lowerSegments.length > lowerPrefix.length && lowerPrefix.every((seg, idx) => entry.lowerSegments[idx] === seg)).length;
      const labelSegments = prefix.slice(0, -1);
      candidates.push({
        prefixSegments: lowerPrefix,
        label: labelSegments.length > 0 ? labelSegments.join("/") : "Data",
        explicitData: true,
        fileCount
      });
    }
    return candidates.sort((a, b) => a.prefixSegments.length - b.prefixSegments.length || a.label.localeCompare(b.label, "en"));
  }
  const inferredRoots = /* @__PURE__ */ new Map();
  for (const entry of entries) {
    const stopIdx = entry.lowerSegments.slice(0, -1).findIndex((seg) => stopFolders.has(seg));
    if (stopIdx >= 0) {
      const prefix = entry.segments.slice(0, stopIdx);
      const key = prefix.map((s) => s.toLowerCase()).join("/");
      if (!inferredRoots.has(key))
        inferredRoots.set(key, prefix);
      continue;
    }
    if (isDataRootFile(entry, profile)) {
      const prefix = entry.segments.slice(0, -1);
      const key = prefix.map((s) => s.toLowerCase()).join("/");
      if (!inferredRoots.has(key))
        inferredRoots.set(key, prefix);
    }
  }
  if (inferredRoots.size === 0)
    return [];
  const keys = Array.from(inferredRoots.keys());
  const filtered = [];
  for (const key of keys) {
    const hasAncestor = keys.some((other) => other !== key && (other === "" || key.startsWith(`${other}/`)));
    if (hasAncestor)
      continue;
    const prefix = inferredRoots.get(key);
    const lowerPrefix = prefix.map((s) => s.toLowerCase());
    const fileCount = entries.filter((entry) => entry.lowerSegments.length > lowerPrefix.length && lowerPrefix.every((seg, idx) => entry.lowerSegments[idx] === seg)).length;
    filtered.push({
      prefixSegments: lowerPrefix,
      label: prefix.length > 0 ? prefix.join("/") : "\u6839\u76EE\u5F55 (Data)",
      explicitData: false,
      fileCount
    });
  }
  return filtered.sort((a, b) => a.prefixSegments.length - b.prefixSegments.length || a.label.localeCompare(b.label, "en"));
}
function isBethesdaDataArchive(files, profile) {
  return findBethesdaDataRoots(files, profile).length > 0;
}
function buildBethesdaDataInstructions(files, profile, options) {
  const entries = parseArchiveEntries(files);
  const roots = findBethesdaDataRoots(files, profile);
  if (roots.length === 0)
    return [];
  const chosen = options?.selectedPrefix ? roots.find((r) => r.prefixSegments.join("/") === options.selectedPrefix.map((s) => s.toLowerCase()).join("/")) || roots[0] : roots[0];
  const prefix = chosen.prefixSegments;
  const ignoreConflictSet = getIgnoreConflictSet(profile);
  const mergeableInis = getMergeableIniSet(profile);
  const instructions = [];
  const seenDest = /* @__PURE__ */ new Set();
  const pushUnique = (inst) => {
    const key = inst.destination.toLowerCase();
    if (seenDest.has(key))
      return;
    seenDest.add(key);
    instructions.push(inst);
  };
  if (options?.myGamesDir) {
    const wrapperPrefix = chosen.explicitData ? prefix.slice(0, -1) : prefix;
    for (const entry of entries) {
      if (entry.segments.length === wrapperPrefix.length + 1 && wrapperPrefix.every((seg, idx) => entry.lowerSegments[idx] === seg) && mergeableInis.has(entry.baseLower)) {
        pushUnique(makeCopy(entry.source, import_node_path8.default.join(options.myGamesDir, entry.segments[entry.segments.length - 1]), ignoreConflictSet, { mutable: true, overwrite: true }));
      }
    }
  }
  for (const entry of entries) {
    if (entry.lowerSegments.length <= prefix.length)
      continue;
    if (!prefix.every((seg, idx) => entry.lowerSegments[idx] === seg))
      continue;
    const relSegments = entry.segments.slice(prefix.length);
    if (relSegments.length === 0)
      continue;
    if (!chosen.explicitData && relSegments.length === 1 && STRIP_DOC_EXTENSIONS.has(entry.extLower)) {
      continue;
    }
    if (options?.myGamesDir && relSegments.length === 1 && mergeableInis.has(entry.baseLower) && !chosen.explicitData) {
      continue;
    }
    pushUnique(makeCopy(entry.source, `Data/${relSegments.join("/")}`, ignoreConflictSet));
  }
  return instructions;
}
function isBethesdaFallbackArchive(files, _profile) {
  return parseArchiveEntries(files).length > 0;
}
function buildBethesdaFallbackInstructions(files, profile, myGamesDir) {
  const entries = parseArchiveEntries(files);
  const ignoreConflictSet = getIgnoreConflictSet(profile);
  const mergeableInis = getMergeableIniSet(profile);
  const instructions = [];
  let stripLen = 0;
  if (entries.length > 0 && entries.every((entry) => entry.segments.length > 1)) {
    const first2 = entries[0].lowerSegments[0];
    if (entries.every((entry) => entry.lowerSegments[0] === first2)) {
      stripLen = 1;
    }
  }
  for (const entry of entries) {
    const rel = entry.segments.slice(stripLen);
    if (rel.length === 0)
      continue;
    if (myGamesDir && rel.length === 1 && mergeableInis.has(entry.baseLower)) {
      instructions.push(makeCopy(entry.source, import_node_path8.default.join(myGamesDir, rel[0]), ignoreConflictSet, { mutable: true, overwrite: true }));
      continue;
    }
    const dest = isKnownRootFilePath(rel.join("/"), profile) ? rel.join("/") : `Data/${rel.join("/")}`;
    instructions.push(makeCopy(entry.source, dest, ignoreConflictSet));
  }
  return instructions;
}
function computeArchiveFilesFingerprint(files) {
  const normalized = parseArchiveEntries(files).map((entry) => entry.relative.toLowerCase()).sort();
  return import_node_crypto2.default.createHash("sha1").update(normalized.join("\n")).digest("hex");
}
function detectSingleWrapperPrefix(entries) {
  if (entries.length === 0 || !entries.every((entry) => entry.segments.length > 1))
    return "";
  const firstLower = entries[0].lowerSegments[0];
  if (entries.every((entry) => entry.lowerSegments[0] === firstLower)) {
    return entries[0].segments[0];
  }
  return "";
}
function shouldPromptBethesdaArchiveRoot(files, profile, myGamesDir) {
  const entries = parseArchiveEntries(files);
  if (entries.length === 0)
    return false;
  const mergeableInis = getMergeableIniSet(profile);
  const stripLen = detectSingleWrapperPrefix(entries) ? 1 : 0;
  for (const entry of entries) {
    const rel = entry.segments.slice(stripLen);
    if (rel.length === 0)
      continue;
    if (myGamesDir && rel.length === 1 && mergeableInis.has(entry.baseLower))
      continue;
    if (isKnownRootFilePath(rel.join("/"), profile))
      continue;
    return true;
  }
  return false;
}
function normalizeSelectedArchiveFiles(raw) {
  if (!Array.isArray(raw))
    return void 0;
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  for (const item of raw) {
    if (typeof item !== "string")
      continue;
    const normalized = normalizeArchiveEntryPath(item);
    if (!normalized)
      continue;
    const key = normalized.toLowerCase();
    if (seen.has(key))
      continue;
    seen.add(key);
    out.push(normalized);
  }
  return out;
}
function buildBethesdaCustomRootInstructions(files, profile, selection, myGamesDir) {
  const entries = parseArchiveEntries(files);
  const ignoreConflictSet = getIgnoreConflictSet(profile);
  const mergeableInis = getMergeableIniSet(profile);
  const normalizedPrefix = normalizeArchiveEntryPath(selection.prefix || "") || "";
  const prefixLower = normalizedPrefix ? `${normalizedPrefix.toLowerCase()}/` : "";
  const targetId = selection.targetId === "gameRoot" ? "gameRoot" : "data";
  const normalizedSelected = normalizeSelectedArchiveFiles(selection.selectedFiles);
  const selectedLowerSet = normalizedSelected ? new Set(normalizedSelected.map((file) => file.toLowerCase())) : null;
  const instructions = [];
  let prefixCandidateCount = 0;
  const matchedSelectedFiles = [];
  for (const entry of entries) {
    let relPath = entry.relative;
    if (normalizedPrefix) {
      if (!entry.relative.toLowerCase().startsWith(prefixLower))
        continue;
      relPath = entry.relative.slice(normalizedPrefix.length + 1);
    }
    const relSegments = relPath.split("/").filter(Boolean);
    if (relSegments.length === 0)
      continue;
    prefixCandidateCount += 1;
    if (selectedLowerSet && !selectedLowerSet.has(entry.relative.toLowerCase())) {
      continue;
    }
    matchedSelectedFiles.push(entry.relative);
    if (targetId === "data" && myGamesDir && relSegments.length === 1 && mergeableInis.has(entry.baseLower)) {
      instructions.push(makeCopy(entry.source, import_node_path8.default.join(myGamesDir, relSegments[0]), ignoreConflictSet, { mutable: true, overwrite: true }));
      continue;
    }
    const destination = targetId === "gameRoot" ? relSegments.join("/") : `Data/${relSegments.join("/")}`;
    instructions.push(makeCopy(entry.source, destination, ignoreConflictSet));
  }
  if (instructions.length > 0) {
    const isStrictSubset = Boolean(selectedLowerSet) && matchedSelectedFiles.length < prefixCandidateCount;
    const stored = {
      schemaVersion: 1,
      filesFingerprint: computeArchiveFilesFingerprint(files),
      prefix: normalizedPrefix,
      targetId,
      ...isStrictSubset ? { selectedFiles: matchedSelectedFiles } : null
    };
    instructions.push({
      type: "attribute",
      key: "archiveRoot",
      value: stored
    });
  }
  return instructions;
}
function parseStoredArchiveRoot(raw, expectedFingerprint) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw))
    return null;
  const obj = raw;
  if (obj.schemaVersion !== 1)
    return null;
  if (String(obj.filesFingerprint || "") !== expectedFingerprint)
    return null;
  const targetId = obj.targetId === "gameRoot" ? "gameRoot" : obj.targetId === "data" ? "data" : null;
  if (!targetId)
    return null;
  let selectedFiles;
  if (obj.selectedFiles !== void 0) {
    const parsed = normalizeSelectedArchiveFiles(obj.selectedFiles);
    if (!parsed || parsed.length === 0)
      return null;
    selectedFiles = parsed;
  }
  return {
    prefix: normalizeArchiveEntryPath(String(obj.prefix || "")) || "",
    targetId,
    ...selectedFiles ? { selectedFiles } : null
  };
}
async function chooseBethesdaArchiveRoot(runtime, profile, files, installOptions) {
  const entries = parseArchiveEntries(files);
  if (entries.length === 0)
    return null;
  const fingerprint = computeArchiveFilesFingerprint(files);
  const stored = parseStoredArchiveRoot(installOptions?.storedArchiveRoot, fingerprint);
  if (stored) {
    const testPrefixLower = stored.prefix ? `${stored.prefix.toLowerCase()}/` : "";
    const selectedSet = stored.selectedFiles ? new Set(stored.selectedFiles.map((file) => file.toLowerCase())) : null;
    const hasMatch = entries.some((entry) => {
      const underPrefix = !stored.prefix || entry.relative.toLowerCase().startsWith(testPrefixLower);
      if (!underPrefix)
        return false;
      return !selectedSet || selectedSet.has(entry.relative.toLowerCase());
    });
    if (hasMatch)
      return stored;
  }
  const uiRequest = runtime.api?.util?.ui?.request;
  if (typeof uiRequest !== "function")
    return null;
  const suggestedPrefix = detectSingleWrapperPrefix(entries);
  const stopFolders = Array.from(/* @__PURE__ */ new Set([...BETHESDA_STOP_FOLDERS, ...profile.extraStopFolders || [], "data"]));
  const rootFilenames = [
    profile.executable,
    ...profile.cccFile ? [profile.cccFile] : [],
    ...ROOT_INJECTOR_FILENAMES
  ].filter(Boolean);
  try {
    const response = await uiRequest({
      type: "archive_root_select",
      appid: profile.steamAppId,
      title: `\u6307\u5B9A ${profile.shortName} \u6A21\u7EC4\u5B89\u88C5\u6839\u76EE\u5F55`,
      description: "\u8BE5\u538B\u7F29\u5305\u672A\u6309\u6807\u51C6 Data \u76EE\u5F55\u7ED3\u6784\u6253\u5305\u3002\u8BF7\u5728\u5DE6\u4FA7\u52FE\u9009\u8981\u5B89\u88C5\u7684\u6587\u4EF6\u6216\u6587\u4EF6\u5939\uFF08\u70B9\u51FB\u6587\u4EF6\u5939\u53EF\u8BBE\u4E3A\u5B89\u88C5\u8D77\u70B9\uFF09\uFF0C\u5E76\u5728\u53F3\u4FA7\u786E\u8BA4\u5B89\u88C5\u76EE\u6807\u76EE\u5F55\u3002",
      modName: String(installOptions?.mod?.name || ""),
      files: entries.map((entry) => entry.relative),
      suggestedPrefix,
      // 游戏根目录由弹窗内置默认提供，适配器仅需注册额外目录（Bethesda 注册 Data 目录并设为默认）
      targets: [
        {
          id: "data",
          label: "Data \u76EE\u5F55\uFF08\u63A8\u8350\uFF09",
          description: "\u7EDD\u5927\u591A\u6570\u6A21\u7EC4\u8D44\u6E90\u3001\u63D2\u4EF6\uFF08ESP/ESM/ESL\uFF09\u3001\u8D34\u56FE\u4E0E\u811A\u672C\u5E94\u5B89\u88C5\u5230\u6B64\u76EE\u5F55",
          destPrefix: "Data"
        }
      ],
      defaultTargetId: "data",
      knownMarkers: {
        folders: stopFolders,
        extensions: Array.from(DATA_ROOT_FILE_EXTENSIONS),
        rootFilenames
      }
    }, { timeoutMs: 10 * 60 * 1e3 });
    if (!response || response.action === "unavailable")
      return null;
    if (!response.confirmed)
      throw createInstallCancelledError();
    const payload = response.payload && typeof response.payload === "object" ? response.payload : {};
    const selectedFiles = normalizeSelectedArchiveFiles(payload.selectedFiles);
    return {
      prefix: normalizeArchiveEntryPath(String(payload.prefix ?? suggestedPrefix)) || "",
      targetId: payload.targetId === "gameRoot" ? "gameRoot" : "data",
      ...selectedFiles && selectedFiles.length > 0 ? { selectedFiles } : null
    };
  } catch (error) {
    if (error?.code === ARCHIVE_ROOT_CANCELLED_CODE || error?.code === "MOD_CONFIGURATION_REQUIRED" || error?.message === INSTALL_CANCELLED) {
      throw error;
    }
    return null;
  }
}
async function chooseDataRootVariant(runtime, profile, candidates) {
  if (candidates.length <= 1)
    return candidates[0];
  const uiRequest = runtime.api?.util?.ui?.request;
  if (typeof uiRequest !== "function")
    return candidates[0];
  const choices = candidates.map((candidate, index) => ({
    id: `variant-${index}`,
    text: candidate.label,
    description: `\u5305\u542B ${candidate.fileCount} \u4E2A\u6587\u4EF6`,
    value: index === 0,
    payload: { index }
  }));
  try {
    const response = await uiRequest({
      type: `bethesda_${profile.steamAppId}_variant_selection`,
      title: `\u9009\u62E9\u8981\u5B89\u88C5\u7684 ${profile.shortName} Mod \u7248\u672C`,
      content: `\u8BE5\u538B\u7F29\u5305\u5305\u542B ${candidates.length} \u4E2A\u72EC\u7ACB\u76EE\u5F55\u7248\u672C\uFF0C\u8BF7\u9009\u62E9\u8981\u5B89\u88C5\u7684\u4E00\u9879\uFF1A`,
      choiceMode: "single",
      defaultChoiceId: choices[0].id,
      selectedChoiceIds: [choices[0].id],
      choices,
      confirm: { text: "\u5B89\u88C5\u6240\u9009\u7248\u672C", type: "primary", visible: true },
      cancel: { text: "\u53D6\u6D88", type: "cancel", visible: true }
    }, { timeoutMs: 10 * 60 * 1e3 });
    if (!response)
      return candidates[0];
    if (response.action === "unavailable")
      return candidates[0];
    if (!response.confirmed)
      throw createInstallCancelledError();
    const payload = response.payload && typeof response.payload === "object" ? response.payload : {};
    const selectedIds = Array.isArray(payload.choiceIds) ? payload.choiceIds.map(String) : Array.isArray(payload.selectedChoiceIds) ? payload.selectedChoiceIds.map(String) : payload.choiceId ? [String(payload.choiceId)] : payload.selected ? [String(payload.selected)] : [];
    const matchedIdx = choices.findIndex((choice) => selectedIds.includes(choice.id));
    return matchedIdx >= 0 ? candidates[matchedIdx] : candidates[0];
  } catch (error) {
    if (error?.code === ARCHIVE_ROOT_CANCELLED_CODE || error?.message === INSTALL_CANCELLED)
      throw error;
    return candidates[0];
  }
}
function registerBethesdaInstallers(runtime, profile, modTypes, resolveGamePath, options) {
  const isTargetGame = (gameId) => Number(gameId) === profile.steamAppId;
  const guardInstructions = options?.guardInstructions;
  registerFomodInstaller(runtime, {
    gameId: profile.steamAppId,
    typeId: modTypes.fomod,
    priority: 10,
    modTypePriority: 1e3,
    name: `${profile.shortName} FOMOD Installer`,
    targetPath: "{gamePath}",
    allowExtendedDependencies: true,
    resolveDependencies: async ({ filePaths }) => resolveBethesdaFomodDependencies(profile, await resolveGamePath(), filePaths),
    transformInstructions: async (instructions) => {
      const gamePath = await resolveGamePath();
      const myGamesDir = await resolveMyGamesDir(profile, gamePath);
      const transformed = transformBethesdaFomodInstructions(instructions, profile, myGamesDir);
      if (guardInstructions) {
        await guardInstructions(transformed);
      }
      return transformed;
    }
  });
  const registerTypedInstaller = (typeId, modTypePriority, installerPriority, name, predicate, install, installerOptions) => {
    runtime.registerModType(typeId, modTypePriority, isTargetGame, () => "{gamePath}", () => false, { name });
    runtime.registerInstaller(typeId, installerPriority, (files, gameId) => ({
      supported: isTargetGame(gameId) && predicate(files),
      requiredFiles: []
    }), async (files, _destinationPath, installOptions) => {
      const result = await install(files, installOptions);
      if (!installerOptions?.skipGuard && guardInstructions) {
        await guardInstructions(result.instructions);
      }
      return result;
    });
  };
  registerTypedInstaller(modTypes.scriptExtender, 900, 20, `${profile.scriptExtender.shortName} Script Extender`, (files) => isScriptExtenderArchive(files, profile), (files) => ({
    instructions: buildScriptExtenderInstructions(files, profile),
    modTypeId: modTypes.scriptExtender
  }), { skipGuard: true });
  registerTypedInstaller(modTypes.enb, 850, 30, `${profile.shortName} ENB / ReShade`, (files) => isEnbArchive(files), (files) => ({
    instructions: buildEnbInstructions(files, profile),
    modTypeId: modTypes.enb
  }));
  registerTypedInstaller(modTypes.rootInjector, 800, 40, `${profile.shortName} Root Injector`, (files) => isRootInjectorArchive(files, profile), (files) => ({
    instructions: buildRootInjectorInstructions(files, profile),
    modTypeId: modTypes.rootInjector
  }));
  registerTypedInstaller(modTypes.xsePlugin, 750, 50, `${profile.scriptExtender.shortName} Plugin`, (files) => isBareXsePluginArchive(files, profile), (files) => ({
    instructions: buildBareXsePluginInstructions(files, profile),
    modTypeId: modTypes.xsePlugin
  }));
  registerTypedInstaller(modTypes.data, 700, 60, `${profile.shortName} Data Mod`, (files) => isBethesdaDataArchive(files, profile), async (files) => {
    const candidates = findBethesdaDataRoots(files, profile);
    const chosen = await chooseDataRootVariant(runtime, profile, candidates);
    const gamePath = await resolveGamePath();
    const myGamesDir = await resolveMyGamesDir(profile, gamePath);
    return {
      instructions: buildBethesdaDataInstructions(files, profile, {
        selectedPrefix: chosen.prefixSegments,
        myGamesDir
      }),
      modTypeId: modTypes.data
    };
  });
  registerTypedInstaller(modTypes.root, 100, 90, `${profile.shortName} Loose / INI Mod`, (files) => isBethesdaFallbackArchive(files, profile), async (files, installOptions) => {
    const gamePath = await resolveGamePath();
    const myGamesDir = await resolveMyGamesDir(profile, gamePath);
    if (shouldPromptBethesdaArchiveRoot(files, profile, myGamesDir)) {
      const chosen = await chooseBethesdaArchiveRoot(runtime, profile, files, installOptions);
      if (chosen) {
        const customInstructions = buildBethesdaCustomRootInstructions(files, profile, chosen, myGamesDir);
        if (customInstructions.length > 0) {
          return {
            instructions: customInstructions,
            modTypeId: modTypes.root
          };
        }
      }
    }
    return {
      instructions: buildBethesdaFallbackInstructions(files, profile, myGamesDir),
      modTypeId: modTypes.root
    };
  });
}

// utils/engine-utils/dist/bethesda/loadOrder.js
var import_node_path9 = __toESM(require("node:path"), 1);
var BETHESDA_LOAD_ORDER_PROVIDER_ID = "bethesda-plugins";
var BETHESDA_PLUGINS_ATTRIBUTE = "bethesdaPluginFiles";
var BETHESDA_SORT_ACTION_NAME = "sortBethesdaLoadOrder";
var BETHESDA_DEPLOY_ACTION_NAME = "deployBethesdaLoadOrder";
function extractTopLevelDataPlugin(rawDestination, gamePath, supportsEsl = true) {
  let dest = String(rawDestination || "").replace(/\\/g, "/");
  if (import_node_path9.default.win32.isAbsolute(dest) || import_node_path9.default.posix.isAbsolute(dest)) {
    if (!gamePath)
      return null;
    const pathImpl = /^[a-z]:[\\/]|^[/\\]{2}/i.test(gamePath) ? import_node_path9.default.win32 : import_node_path9.default.posix;
    dest = pathImpl.relative(gamePath, dest).replace(/\\/g, "/");
    if (import_node_path9.default.win32.isAbsolute(dest) || import_node_path9.default.posix.isAbsolute(dest))
      return null;
  }
  const parts = dest.replace(/^\.\/+/, "").split("/").filter(Boolean);
  if (parts.some((segment) => segment === "." || segment === ".."))
    return null;
  if (parts.length !== 2)
    return null;
  if (parts[0].toLowerCase() !== "data")
    return null;
  const fileName = parts[1];
  return isPluginFilename(fileName, supportsEsl) ? fileName : null;
}
function getModPluginNames(mod, supportsEsl) {
  const result = /* @__PURE__ */ new Map();
  const fromAttr = mod.metaInfo?.[BETHESDA_PLUGINS_ATTRIBUTE];
  if (Array.isArray(fromAttr)) {
    for (const raw of fromAttr) {
      const name = import_node_path9.default.basename(String(raw || "").trim());
      if (name && isPluginFilename(name, supportsEsl)) {
        result.set(name.toLowerCase(), name);
      }
    }
  }
  const deployed = mod.deployedPaths;
  if (Array.isArray(deployed)) {
    for (const rel of deployed) {
      const name = extractTopLevelDataPlugin(rel, void 0, supportsEsl);
      if (name)
        result.set(name.toLowerCase(), name);
    }
  }
  return Array.from(result.values());
}
function formatPluginDisplayName(fileName, ownerModName) {
  const source = String(ownerModName || "").trim();
  if (!source)
    return fileName;
  const stem = import_node_path9.default.basename(fileName, import_node_path9.default.extname(fileName)).toLowerCase();
  if (source.toLowerCase() === fileName.toLowerCase() || source.toLowerCase() === stem)
    return fileName;
  return `${fileName}\uFF08\u6765\u81EA ${source}\uFF09`;
}
async function deserializeBethesdaLoadOrder(context, profile, options) {
  const nativeOrder = await readNativePlugins(profile, context.gamePath);
  const nativeSet = new Set(nativeOrder);
  const [diskPlugins, diskOrder, dataArchives] = await Promise.all([
    scanDataPlugins(profile, context.gamePath),
    readDiskPluginOrder(profile, context.gamePath),
    profile.supportedArchiveVersions?.length ? scanDataArchives(context.gamePath) : Promise.resolve(/* @__PURE__ */ new Map())
  ]);
  const preferDisk = options?.preferDiskOrder === true;
  const ownerByPluginKey = /* @__PURE__ */ new Map();
  const sortedMods = [...context.mods].sort((a, b) => Number(b.enabled) - Number(a.enabled));
  for (const mod of sortedMods) {
    for (const pluginName of getModPluginNames(mod, profile.supportsEsl)) {
      const key = pluginName.toLowerCase();
      if (!ownerByPluginKey.has(key)) {
        ownerByPluginKey.set(key, mod);
      }
    }
  }
  const recordsByKey = /* @__PURE__ */ new Map();
  for (const [key, disk] of diskPlugins) {
    const isNative = nativeSet.has(key);
    const owner = isNative ? void 0 : ownerByPluginKey.get(key);
    const id = isNative ? `native:${key}` : owner ? `${owner.modKey}:${key}` : `external:${key}`;
    const savedToggle = context.savedEnabled?.[id];
    const diskEnabled = diskOrder.enabledByKey.get(key);
    let enabled;
    if (isNative) {
      enabled = true;
    } else if (owner) {
      if (!owner.enabled) {
        enabled = false;
      } else if (!preferDisk && context.deploymentStatus && context.deploymentStatus !== "clean" && savedToggle !== void 0) {
        enabled = savedToggle;
      } else if (diskEnabled !== void 0) {
        enabled = diskEnabled;
      } else if (savedToggle !== void 0) {
        enabled = savedToggle;
      } else {
        enabled = true;
      }
    } else {
      if (!preferDisk && context.deploymentStatus && context.deploymentStatus !== "clean" && savedToggle !== void 0) {
        enabled = savedToggle;
      } else if (diskEnabled !== void 0) {
        enabled = diskEnabled;
      } else {
        enabled = true;
      }
    }
    recordsByKey.set(key, {
      id,
      fileName: disk.fileName,
      ownerModKey: owner ? owner.modKey : "",
      ownerModName: owner ? String(owner.metaInfo?.name || owner.metaInfo?.title || "") : void 0,
      external: !owner,
      native: isNative,
      enabled,
      ownerEnabled: owner ? owner.enabled : true,
      header: disk.header,
      ...!isNative && dataArchives.size > 0 ? { archives: findPluginAssociatedArchives(disk.fileName, dataArchives) } : null,
      existsOnDisk: true
    });
  }
  for (const [key, mod] of ownerByPluginKey) {
    if (recordsByKey.has(key) || nativeSet.has(key))
      continue;
    const pluginName = getModPluginNames(mod, profile.supportsEsl).find((name) => name.toLowerCase() === key);
    if (!pluginName)
      continue;
    recordsByKey.set(key, {
      id: `${mod.modKey}:${key}`,
      fileName: pluginName,
      ownerModKey: mod.modKey,
      ownerModName: String(mod.metaInfo?.name || mod.metaInfo?.title || ""),
      external: false,
      native: false,
      enabled: false,
      ownerEnabled: mod.enabled,
      existsOnDisk: false
    });
  }
  const allRecords = Array.from(recordsByKey.values());
  const nativeRank = new Map(nativeOrder.map((key, idx) => [key, idx]));
  const diskRank = new Map(diskOrder.orderedKeys.map((key, idx) => [key, idx]));
  const savedRank = new Map(context.savedOrder.map((id, idx) => [id, idx]));
  const useSavedOrderFirst = Boolean(!preferDisk && context.savedOrder.length > 0 && (context.deploymentStatus && context.deploymentStatus !== "clean" || diskOrder.orderedKeys.length === 0));
  const getRank = (record) => {
    if (record.native)
      return nativeRank.get(record.fileName.toLowerCase()) ?? Number.MAX_SAFE_INTEGER;
    const key = record.fileName.toLowerCase();
    if (useSavedOrderFirst) {
      return savedRank.get(record.id) ?? (diskRank.get(key) !== void 0 ? 1e5 + diskRank.get(key) : 2e5);
    }
    if (diskRank.has(key))
      return diskRank.get(key);
    if (savedRank.has(record.id))
      return 1e5 + savedRank.get(record.id);
    return 2e5;
  };
  const isRecordMaster = (record) => {
    if (record.header)
      return record.header.isMaster;
    const ext = import_node_path9.default.extname(record.fileName).toLowerCase();
    return ext === ".esm" || profile.supportsEsl && ext === ".esl";
  };
  allRecords.sort((a, b) => {
    if (a.native !== b.native)
      return a.native ? -1 : 1;
    if (a.native && b.native) {
      return (nativeRank.get(a.fileName.toLowerCase()) ?? 0) - (nativeRank.get(b.fileName.toLowerCase()) ?? 0);
    }
    const aMaster = isRecordMaster(a);
    const bMaster = isRecordMaster(b);
    if (aMaster !== bMaster)
      return aMaster ? -1 : 1;
    const rankDiff = getRank(a) - getRank(b);
    if (rankDiff !== 0)
      return rankDiff;
    return a.fileName.localeCompare(b.fileName, "en");
  });
  const diagnostics = analyzePluginLoadOrder(allRecords, profile);
  return allRecords.map((record) => {
    const diag = diagnostics.get(record.id);
    const isMaster = isRecordMaster(record);
    const isLight = record.header?.isLight ?? (profile.supportsEsl && import_node_path9.default.extname(record.fileName).toLowerCase() === ".esl");
    const data = {
      fileName: record.fileName,
      native: record.native,
      external: record.external,
      isMaster,
      isLight,
      masterList: record.header?.masterList || []
    };
    return {
      id: record.id,
      ownerModKey: record.ownerModKey,
      name: formatPluginDisplayName(record.fileName, record.ownerModName),
      enabled: record.enabled,
      ...record.external ? { external: true } : null,
      ...record.native ? { locked: true, canToggle: false } : { canToggle: record.ownerEnabled && record.existsOnDisk },
      ...diag?.indexLabel ? { indexLabel: diag.indexLabel } : null,
      ...diag?.badges?.length ? { badges: diag.badges } : null,
      ...diag?.warning ? { warning: diag.warning } : null,
      data
    };
  });
}
function registerBethesdaLoadOrder(runtime, profile, modTypes, resolveGamePath) {
  let preferDiskCount = 0;
  const managedModTypes = [
    modTypes.fomod,
    modTypes.data,
    modTypes.rootInjector,
    modTypes.root,
    "*"
  ];
  const syncFromDisk = async () => {
    preferDiskCount += 1;
    try {
      return await runtime.api.loadOrder.deploy(BETHESDA_LOAD_ORDER_PROVIDER_ID);
    } finally {
      preferDiskCount = Math.max(0, preferDiskCount - 1);
    }
  };
  runtime.registerPostInstallerAttributeExtractor(100, (input) => {
    const { instructions, gamePath } = input;
    const found = /* @__PURE__ */ new Map();
    for (const instruction of instructions) {
      if (instruction.type !== "copy")
        continue;
      const pluginName = extractTopLevelDataPlugin(instruction.destination, gamePath, profile.supportsEsl);
      if (pluginName)
        found.set(pluginName.toLowerCase(), pluginName);
    }
    return found.size > 0 ? { [BETHESDA_PLUGINS_ATTRIBUTE]: Array.from(found.values()) } : {};
  });
  runtime.registerLoadOrder({
    id: BETHESDA_LOAD_ORDER_PROVIDER_ID,
    gameId: profile.steamAppId,
    title: `${profile.shortName} \u63D2\u4EF6\u52A0\u8F7D\u987A\u5E8F`,
    usageInstructions: [
      "\u8D8A\u9760\u540E\u7684\u63D2\u4EF6\u4F18\u5148\u7EA7\u8D8A\u9AD8\uFF08\u540E\u8005\u8986\u76D6\u524D\u8005\u540C\u8BB0\u5F55\uFF09\uFF1BESM/ESL \u4E3B\u6587\u4EF6\u5FC5\u987B\u4F4D\u4E8E\u666E\u901A ESP \u4E4B\u524D\u3002",
      profile.supportsEsl ? `\u5B98\u65B9\u4E3B\u6587\u4EF6\u4E0E .ccc \u6269\u5C55\u56FA\u5B9A\u5728\u9876\u90E8\uFF1B\u5E38\u89C4\u63D2\u4EF6\u4E0A\u9650 ${profile.maxFullPlugins}\uFF0800-FD\uFF09\uFF0C\u8F7B\u91CF ESL \u4E0A\u9650 ${profile.maxLightPlugins}\uFF08FE 000-FE FFF\uFF09\u3002` : `\u5B98\u65B9\u4E3B\u6587\u4EF6\u56FA\u5B9A\u5728\u9876\u90E8\uFF1B\u63D2\u4EF6\u4E0A\u9650 ${profile.maxFullPlugins}\uFF0800-FE\uFF09\u3002`,
      `\u4FDD\u5B58\u540E\u4F1A\u540C\u6B65\u5199\u5165 LocalAppData\\${profile.localAppDataFolder}\\plugins.txt \u4E0E loadorder.txt\u3002`
    ],
    modTypes: managedModTypes,
    allowExternalEntries: true,
    allowToggleEnabled: true,
    actions: [
      {
        id: "auto-sort-bethesda-plugins",
        label: "\u6309\u4E3B\u6587\u4EF6\u4F9D\u8D56\u6392\u5E8F",
        actionName: BETHESDA_SORT_ACTION_NAME
      }
    ],
    isModRelevant: (mod) => getModPluginNames(mod, profile.supportsEsl).length > 0,
    deserializeLoadOrder: (context) => deserializeBethesdaLoadOrder(context, profile, { preferDiskOrder: preferDiskCount > 0 }),
    validate: (_previous, current) => {
      const normalized = current.map((entry) => {
        const data = entry.data || {};
        return {
          fileName: String(data.fileName || entry.name),
          enabled: entry.enabled,
          native: Boolean(data.native || entry.locked),
          isMaster: Boolean(data.isMaster),
          masterList: Array.isArray(data.masterList) ? data.masterList : []
        };
      });
      validatePluginOrder(normalized);
    },
    serializeLoadOrder: async (entries, context) => {
      const nativeOrder = await readNativePlugins(profile, context.gamePath);
      const nativeSet = new Set(nativeOrder);
      const diskPlugins = await scanDataPlugins(profile, context.gamePath);
      const toWrite = entries.map((entry) => ({
        fileName: String(entry.data?.fileName || ""),
        enabled: entry.enabled
      })).filter((item) => item.fileName && diskPlugins.has(item.fileName.toLowerCase()));
      await writeBethesdaPluginLists(profile, context.gamePath, toWrite, nativeSet);
    }
  });
  runtime.registerExtensionAction(profile.steamAppId, BETHESDA_DEPLOY_ACTION_NAME, () => runtime.api.loadOrder.deploy(BETHESDA_LOAD_ORDER_PROVIDER_ID));
  runtime.registerExtensionAction(profile.steamAppId, BETHESDA_SORT_ACTION_NAME, async () => {
    const gamePath = await resolveGamePath();
    if (!gamePath)
      throw new Error(`\u672A\u627E\u5230 ${profile.name} \u6E38\u620F\u76EE\u5F55`);
    const nativeOrder = await readNativePlugins(profile, gamePath);
    const nativeSet = new Set(nativeOrder);
    const diskPlugins = await scanDataPlugins(profile, gamePath);
    const diskOrder = await readDiskPluginOrder(profile, gamePath);
    const diskRank = new Map(diskOrder.orderedKeys.map((key, idx) => [key, idx]));
    const items = Array.from(diskPlugins.entries()).map(([key, info]) => ({
      fileName: info.fileName,
      native: nativeSet.has(key),
      isMaster: info.header.isMaster,
      masterList: info.header.masterList,
      enabled: nativeSet.has(key) ? true : diskOrder.enabledByKey.get(key) ?? true,
      rank: diskRank.get(key) ?? Number.MAX_SAFE_INTEGER
    })).sort((a, b) => a.rank - b.rank || a.fileName.localeCompare(b.fileName, "en"));
    const sorted = autoSortPlugins(items, nativeOrder);
    await writeBethesdaPluginLists(profile, gamePath, sorted, nativeSet);
    return await syncFromDisk();
  });
  return { syncFromDisk };
}

// utils/engine-utils/dist/bethesda/requirements.js
var import_node_path10 = __toESM(require("node:path"), 1);
var BETHESDA_REQUIRED_MODS_CODE = "EXTENSION_REQUIRED_MODS_MISSING";
var BETHESDA_PLATFORM_UNSUPPORTED_CODE = "EXTENSION_PLATFORM_UNSUPPORTED";
var DEFAULT_UNSUPPORTED_SCRIPT_EXTENDER_STORES = ["epic", "xbox"];
function escapeRegExp(text2) {
  return text2.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function parsePositiveIdString(value) {
  const clean = String(value ?? "").trim();
  return /^[1-9]\d*$/.test(clean) && Number.isSafeInteger(Number(clean)) ? clean : void 0;
}
function parsePositiveIdStringList(values) {
  if (!Array.isArray(values))
    return [];
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  for (const raw of values) {
    const id = parsePositiveIdString(raw);
    if (!id || seen.has(id))
      continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}
function needsScriptExtender(instructions, profile) {
  const xseDir = escapeRegExp(profile.scriptExtender.dataFolder);
  const dllPattern = new RegExp(`(?:^|/)data/${xseDir}/plugins/.+\\.dll$`, "i");
  return instructions.some((inst) => {
    if (inst?.type !== "copy" && inst?.type !== "generatefile")
      return false;
    const dest = normalizeSlash(String(inst.destination || ""));
    return dllPattern.test(dest);
  });
}
function buildOptionItem(opt, fallbackKey, profile, modTypes) {
  const modId = parsePositiveIdString(opt.modId);
  if (!modId)
    return null;
  const fileId = parsePositiveIdString(opt.fileId);
  const fileIds = parsePositiveIdStringList(opt.fileIds);
  return {
    ...opt.id ? { id: opt.id } : null,
    key: String(opt.key || opt.id || fallbackKey),
    name: String(opt.name || opt.label || profile.scriptExtender.name),
    ...opt.label ? { label: opt.label } : null,
    ...opt.description ? { description: opt.description } : null,
    ...opt.tag ? { tag: opt.tag } : null,
    modId,
    mod_id: modId,
    ...fileId ? { fileId } : null,
    ...fileIds.length > 0 ? { fileIds } : null,
    modType: modTypes.scriptExtender,
    openModDetailDialog: false,
    requirement: opt.requirement === "installed" ? "installed" : "enabled",
    ...opt.recommended === true ? { recommended: true } : null,
    ...opt.defaultSelected === true ? { defaultSelected: true } : null,
    ...opt.disabled === true ? { disabled: true } : null,
    ...opt.disabledReason ? { disabledReason: opt.disabledReason } : null,
    ...opt.kind ? { kind: opt.kind } : null,
    ...opt.externalTool === true ? { externalTool: true } : null,
    ...opt.requireFileSelection !== void 0 ? { requireFileSelection: opt.requireFileSelection } : null,
    ...opt.fileSelectionMode ? { fileSelectionMode: opt.fileSelectionMode } : null,
    ...opt.minFileSelect !== void 0 ? { minFileSelect: opt.minFileSelect } : null,
    ...opt.maxFileSelect !== void 0 ? { maxFileSelect: opt.maxFileSelect } : null,
    ...opt.url ? { url: opt.url } : null
  };
}
function normalizeComplexConfig(config, profile, modTypes) {
  if (!config) {
    return { configured: false, mode: "simple", requirements: [], groups: [], allModIds: [] };
  }
  const groups = [];
  const requirements = [];
  const modIds = /* @__PURE__ */ new Set();
  if (Array.isArray(config.groups)) {
    config.groups.forEach((rawGroup, groupIdx) => {
      const groupId = String(rawGroup.id || rawGroup.key || `${profile.scriptExtender.id}-group-${groupIdx}`);
      const options = (Array.isArray(rawGroup.options) ? rawGroup.options : []).map((opt, optIdx) => buildOptionItem(opt, `${groupId}-${optIdx}`, profile, modTypes)).filter((item) => Boolean(item));
      if (options.length === 0)
        return;
      for (const opt of options)
        modIds.add(Number(opt.modId));
      groups.push({
        id: groupId,
        ...rawGroup.title ? { title: rawGroup.title } : null,
        ...rawGroup.description ? { description: rawGroup.description } : null,
        selectionMode: rawGroup.selectionMode === "single" ? "single" : "multiple",
        ...rawGroup.minSelect !== void 0 ? { minSelect: rawGroup.minSelect } : null,
        ...rawGroup.maxSelect !== void 0 ? { maxSelect: rawGroup.maxSelect } : null,
        ...rawGroup.required !== void 0 ? { required: rawGroup.required } : null,
        options
      });
    });
  }
  if (Array.isArray(config.requirements)) {
    config.requirements.forEach((rawOpt, optIdx) => {
      const item = buildOptionItem(rawOpt, `${profile.scriptExtender.id}-${optIdx}`, profile, modTypes);
      if (!item)
        return;
      modIds.add(Number(item.modId));
      requirements.push(item);
    });
  }
  return {
    configured: groups.length > 0 || requirements.length > 0,
    mode: config.mode || "complex",
    ...config.title ? { title: config.title } : null,
    ...config.description ? { description: config.description } : null,
    ...config.selectionMode ? { selectionMode: config.selectionMode } : null,
    ...config.minSelect !== void 0 ? { minSelect: config.minSelect } : null,
    ...config.maxSelect !== void 0 ? { maxSelect: config.maxSelect } : null,
    ...config.required !== void 0 ? { required: config.required } : null,
    requirements,
    groups,
    allModIds: [...modIds]
  };
}
function createScriptExtenderRequirementSupport(profile, modTypes, resolveGamePath) {
  const complex = normalizeComplexConfig(profile.scriptExtender.requirementConfig, profile, modTypes);
  const validSimpleModId = parsePositiveIdString(profile.scriptExtender.requirementModId);
  const validSimpleFileId = parsePositiveIdString(profile.scriptExtender.requirementFileId);
  const requirementConfigured = complex.configured || Boolean(validSimpleModId);
  const getRequirementItems = () => {
    if (complex.configured)
      return complex.requirements;
    if (!validSimpleModId)
      return [];
    return [{
      key: profile.scriptExtender.id,
      name: profile.scriptExtender.name,
      modId: validSimpleModId,
      mod_id: validSimpleModId,
      ...validSimpleFileId ? { fileId: validSimpleFileId } : null,
      modType: modTypes.scriptExtender,
      openModDetailDialog: profile.scriptExtender.openModDetailDialog === true,
      requirement: "enabled"
    }];
  };
  const getRequirementGroups = () => complex.configured ? complex.groups : [];
  const buildPayload = (gamePath) => {
    const requirements = getRequirementItems();
    const groups = getRequirementGroups();
    return {
      code: BETHESDA_REQUIRED_MODS_CODE,
      ...complex.configured ? { mode: complex.mode } : null,
      ...complex.title ? { title: complex.title } : null,
      ...complex.description ? { description: complex.description } : null,
      ...complex.selectionMode ? { selectionMode: complex.selectionMode } : null,
      ...complex.minSelect !== void 0 ? { minSelect: complex.minSelect } : null,
      ...complex.maxSelect !== void 0 ? { maxSelect: complex.maxSelect } : null,
      ...complex.required !== void 0 ? { required: complex.required } : null,
      gameId: profile.steamAppId,
      gamePath,
      requirements,
      ...groups.length > 0 ? { groups } : null
    };
  };
  const unsupportedStores = profile.unsupportedScriptExtenderPlatforms ?? DEFAULT_UNSUPPORTED_SCRIPT_EXTENDER_STORES;
  const isStoreUnsupported = (store) => Boolean(store && unsupportedStores.includes(store));
  const formatStoreLabel = (store) => store === "epic" ? "Epic" : store === "xbox" ? "Xbox / Microsoft Store" : store.toUpperCase();
  const getStatus = async (gamePath) => {
    const resolvedGamePath = String(gamePath || await resolveGamePath() || "");
    const store = await detectBethesdaStore(resolvedGamePath || void 0, profile.activeStoreOverride);
    if (isStoreUnsupported(store)) {
      return {
        installed: false,
        gamePath: resolvedGamePath,
        loaderPath: "",
        requirementConfigured: false,
        requirements: [],
        unsupportedPlatform: store
      };
    }
    const loaderPath = resolvedGamePath ? import_node_path10.default.join(resolvedGamePath, profile.scriptExtender.loaderExe) : "";
    const installed = Boolean(loaderPath) && await isRegularFile(loaderPath);
    const groups = installed ? [] : getRequirementGroups();
    return {
      installed,
      gamePath: resolvedGamePath,
      loaderPath,
      requirementConfigured,
      requirements: installed ? [] : getRequirementItems(),
      ...groups.length > 0 ? { groups } : null
    };
  };
  const getRequiredMods = async (gamePath) => {
    const status = await getStatus(gamePath);
    if (status.unsupportedPlatform || status.installed || !requirementConfigured)
      return status;
    const payload = buildPayload(status.gamePath);
    return {
      ...status,
      ...payload.mode ? { mode: payload.mode } : null,
      code: BETHESDA_REQUIRED_MODS_CODE,
      requirement: payload
    };
  };
  const assertInstalledForInstructions = async (instructions) => {
    if (!needsScriptExtender(instructions, profile))
      return;
    const status = await getStatus();
    if (status.unsupportedPlatform) {
      throw Object.assign(new Error(`\u5F53\u524D ${formatStoreLabel(status.unsupportedPlatform)} \u7248\u672C\u6682\u4E0D\u652F\u6301 ${profile.scriptExtender.name}\uFF08${profile.scriptExtender.shortName}\uFF09\u811A\u672C\u6269\u5C55\u63D2\u4EF6\uFF0C\u8BF7\u4EC5\u5B89\u88C5\u6750\u8D28\u3001\u6A21\u578B\u6216\u5E38\u89C4 ESP/ESL \u6A21\u7EC4\u3002`), {
        code: BETHESDA_PLATFORM_UNSUPPORTED_CODE,
        platform: status.unsupportedPlatform
      });
    }
    if (!requirementConfigured || status.installed)
      return;
    throw Object.assign(new Error(`\u8BF7\u5148\u5B89\u88C5\u5E76\u542F\u7528 ${profile.scriptExtender.name}\uFF0C\u518D\u542F\u7528\u5305\u542B ${profile.scriptExtender.shortName} DLL \u63D2\u4EF6\u7684 Mod\u3002`), {
      code: BETHESDA_REQUIRED_MODS_CODE,
      result: buildPayload(status.gamePath)
    });
  };
  const getLocalModFeatures = () => {
    if (isStoreUnsupported(profile.activeStoreOverride))
      return [];
    const modIds = complex.configured ? complex.allModIds : validSimpleModId ? [Number(validSimpleModId)] : [];
    return modIds.map((modId) => ({
      modId,
      marked: true,
      mark: { type: "prerequisite", label: "\u524D\u7F6E\u6846\u67B6" }
    }));
  };
  return {
    requirementConfigured,
    getRequirementItems,
    getRequirementGroups,
    getStatus,
    getRequiredMods,
    assertInstalledForInstructions,
    getLocalModFeatures
  };
}

// utils/engine-utils/dist/bethesda/launchHooks.js
var BETHESDA_LAUNCH_HOOK_IDS = {
  archiveInvalidation: "bethesda-archive-invalidation",
  loadOrderDeploy: "bethesda-load-order-deploy",
  loadOrderSyncAfterExit: "bethesda-load-order-sync-after-exit"
};
function registerBethesdaLaunchHooks(runtime, profile, resolveGamePath, loadOrderController) {
  if (typeof runtime.registerGameLaunchHook !== "function")
    return;
  runtime.registerGameLaunchHook({
    id: BETHESDA_LAUNCH_HOOK_IDS.archiveInvalidation,
    title: "\u6821\u9A8C INI \u5BBD\u677E\u6587\u4EF6\u52A0\u8F7D\u4E0E\u539F\u7248\u5F52\u6863\u65F6\u95F4",
    description: `\u6E38\u620F\u542F\u52A8\u524D\u81EA\u52A8\u68C0\u67E5\u5E76\u8865\u9F50 ${profile.archiveInvalidationIni} \u7684\u5BBD\u677E\u6587\u4EF6\u52A0\u8F7D\u914D\u7F6E\uFF0C\u540C\u65F6\u6821\u51C6\u539F\u7248 ${profile.archiveExtension} \u5F52\u6863\u65F6\u95F4\u6233\uFF0C\u907F\u514D\u8D34\u56FE\u4E0E\u811A\u672C\u6A21\u7EC4\u4E0D\u751F\u6548\u3002`,
    stage: "before-launch",
    defaultEnabled: true,
    order: 10,
    run: async (ctx) => {
      const gamePath = ctx.gamePath || await resolveGamePath();
      if (!gamePath)
        return;
      await ensureBethesdaArchiveInvalidation(profile, gamePath);
      await backdateVanillaArchives(profile, gamePath);
    }
  });
  runtime.registerGameLaunchHook({
    id: BETHESDA_LAUNCH_HOOK_IDS.loadOrderDeploy,
    title: "\u540C\u6B65\u63D2\u4EF6\u52A0\u8F7D\u987A\u5E8F\uFF08plugins.txt\uFF09",
    description: "\u6E38\u620F\u542F\u52A8\u524D\u81EA\u52A8\u5C06\u5F53\u524D\u5DF2\u542F\u7528\u7684 ESP/ESM/ESL \u6A21\u7EC4\u6392\u5E8F\u5199\u5165 plugins.txt\uFF0C\u9632\u6B62\u6E38\u620F\u542F\u52A8\u5668\u6216\u5916\u90E8\u5DE5\u5177\u6539\u52A8\u5BFC\u81F4\u6392\u5E8F\u5931\u6548\u3002",
    stage: "before-launch",
    defaultEnabled: true,
    order: 20,
    run: async () => {
      await runtime.api.loadOrder.deploy(BETHESDA_LOAD_ORDER_PROVIDER_ID);
    }
  });
  runtime.registerGameLaunchHook({
    id: BETHESDA_LAUNCH_HOOK_IDS.loadOrderSyncAfterExit,
    title: "\u9000\u51FA\u540E\u56DE\u8BFB\u63D2\u4EF6\u52A0\u8F7D\u987A\u5E8F",
    description: "\u6E38\u620F\u9000\u51FA\u540E\u81EA\u52A8\u4ECE\u672C\u5730 plugins.txt \u540C\u6B65\u56DE\u8BFB\u987A\u5E8F\u53D8\u5316\uFF08\u4F8B\u5982\u5728\u6E38\u620F\u5185\u6A21\u7EC4\u83DC\u5355\u8C03\u6574\u8FC7\u6392\u5E8F\uFF09\uFF0C\u4FDD\u6301\u7BA1\u7406\u5668\u72B6\u6001\u4E00\u81F4\u3002",
    stage: "after-exit",
    defaultEnabled: true,
    order: 10,
    run: async () => {
      if (loadOrderController) {
        await loadOrderController.syncFromDisk();
      } else {
        await runtime.api.loadOrder.deploy(BETHESDA_LOAD_ORDER_PROVIDER_ID);
      }
    }
  });
}

// utils/engine-utils/dist/bethesda/tools.js
var import_node_path11 = __toESM(require("node:path"), 1);
var BETHESDA_ENABLE_ARCHIVE_INVALIDATION_ACTION = "enableBethesdaArchiveInvalidation";
function modHasPathMatching(mod, pattern) {
  const deployed = mod.deployedPaths;
  if (!Array.isArray(deployed))
    return false;
  return deployed.some((rel) => pattern.test(normalizeSlash(rel)));
}
async function resolveExternalToolExecutable(spec, gamePath, customExecutablePath) {
  const custom = String(customExecutablePath || "").trim();
  if (custom && await isRegularFile(custom))
    return custom;
  for (const template of spec.candidatePaths) {
    const candidate = expandPathTemplate(template, gamePath);
    if (await isRegularFile(candidate))
      return candidate;
  }
  return void 0;
}
function registerBethesdaTools(runtime, profile, resolveGamePath, loadOrderController) {
  runtime.registerExtensionAction(profile.steamAppId, BETHESDA_ENABLE_ARCHIVE_INVALIDATION_ACTION, async () => {
    const gamePath = await resolveGamePath();
    if (!gamePath)
      throw new Error(`\u672A\u627E\u5230 ${profile.name} \u6E38\u620F\u76EE\u5F55`);
    const iniResult = await ensureBethesdaArchiveInvalidation(profile, gamePath);
    const backdatedArchives = await backdateVanillaArchives(profile, gamePath);
    return {
      ...iniResult,
      backdatedArchives
    };
  });
  if (typeof runtime.registerModTool !== "function")
    return;
  const xse = profile.scriptExtender;
  const xsePluginPattern = new RegExp(`(?:^|/)data/${xse.dataFolder}/plugins/.*\\.dll$`, "i");
  const xseModId = String(xse.requirementModId || "").trim();
  const xseFileId = String(xse.requirementFileId || "").trim();
  runtime.registerModTool({
    id: xse.id,
    title: `${xse.shortName} \u542F\u52A8\u6E38\u620F`,
    tier: "core",
    downloadUrl: xse.website,
    .../^\d+$/.test(xseModId) ? {
      installMod: {
        source: "heybox",
        modId: xseModId,
        .../^\d+$/.test(xseFileId) ? { fileId: xseFileId } : null
      }
    } : null,
    executable: async (context) => {
      const customPath = String(context.customExecutablePath || "").trim();
      if (customPath && await isRegularFile(customPath)) {
        return {
          path: customPath,
          cwd: import_node_path11.default.dirname(customPath)
        };
      }
      const loaderPath = import_node_path11.default.join(context.gamePath, xse.loaderExe);
      if (!await isRegularFile(loaderPath)) {
        throw new Error(`\u672A\u68C0\u6D4B\u5230 ${xse.loaderExe}\uFF0C\u8BF7\u5148\u5B89\u88C5 ${xse.name}\uFF08${xse.website}\uFF09`);
      }
      return {
        path: loaderPath,
        cwd: context.gamePath
      };
    },
    status: async (context) => {
      const customPath = String(context.customExecutablePath || "").trim();
      const defaultLoaderPath = import_node_path11.default.join(context.gamePath, xse.loaderExe);
      const [customInstalled, defaultInstalled, gameVersion, extenderVersion, dlls, archiveStatus, incompatibleArchives] = await Promise.all([
        customPath ? isRegularFile(customPath) : Promise.resolve(false),
        isRegularFile(defaultLoaderPath),
        readPeFileVersion(import_node_path11.default.join(context.gamePath, profile.executable)),
        readInstalledScriptExtenderVersion(context.gamePath, xse.loaderExe),
        detectInstalledScriptExtenderDlls(context.gamePath, xse.dllPrefix),
        getArchiveInvalidationStatus(profile, context.gamePath),
        findIncompatibleDataArchives(profile, context.gamePath)
      ]);
      const resolvedLoaderPath = customInstalled ? customPath : defaultInstalled ? defaultLoaderPath : void 0;
      const installed = Boolean(resolvedLoaderPath);
      const enabledXsePluginMods = context.mods.filter((mod) => mod.enabled && modHasPathMatching(mod, xsePluginPattern));
      const warnings = [];
      const actions = [];
      if (!archiveStatus.enabled) {
        warnings.push(`\u5C1A\u672A\u5F00\u542F\u5BBD\u677E\u6587\u4EF6\u52A0\u8F7D\uFF08${archiveStatus.missingKeys.join("\uFF1B")}\uFF09`);
        actions.push({
          id: "enable-archive-invalidation",
          label: "\u4E00\u952E\u5F00\u542F\u5BBD\u677E\u6587\u4EF6\u52A0\u8F7D",
          actionName: BETHESDA_ENABLE_ARCHIVE_INVALIDATION_ACTION
        });
      }
      let versionMatched = true;
      if (installed && gameVersion && dlls.length > 0) {
        versionMatched = dlls.some((dll) => gameVersionsMatch(gameVersion, dll.targetGameVersion));
        if (!versionMatched) {
          const targets = dlls.map((dll) => dll.targetGameVersion).join(", ");
          warnings.push(`${xse.shortName} \u7248\u672C\u4E0E\u6E38\u620F\u4E3B\u7A0B\u5E8F\u4E0D\u5339\u914D\uFF1A\u5F53\u524D\u6E38\u620F ${gameVersion}\uFF0C\u5DF2\u5B89\u88C5\u7684 ${xse.shortName} \u9762\u5411 ${targets}\uFF0C\u8BF7\u66F4\u65B0 ${xse.shortName}`);
        }
      }
      if (!installed && enabledXsePluginMods.length > 0) {
        warnings.push(`\u5F53\u524D\u6709 ${enabledXsePluginMods.length} \u4E2A\u5DF2\u542F\u7528 Mod \u5305\u542B ${xse.shortName} DLL \u63D2\u4EF6\uFF0C\u5FC5\u987B\u5B89\u88C5\u5E76\u901A\u8FC7 ${xse.shortName} \u542F\u52A8\u624D\u4F1A\u751F\u6548`);
      }
      if (incompatibleArchives.length > 0) {
        const preview = incompatibleArchives.slice(0, 3).map((item) => item.reason).join("\uFF1B");
        const extraCount = incompatibleArchives.length - 3;
        warnings.push(extraCount > 0 ? `\u68C0\u6D4B\u5230 ${incompatibleArchives.length} \u4E2A\u4E0D\u517C\u5BB9\u7684\u5F52\u6863\u6587\u4EF6\uFF08\u53EF\u80FD\u5BFC\u81F4\u95EA\u9000\uFF09\uFF1A${preview} \u7B49` : `\u68C0\u6D4B\u5230\u4E0D\u517C\u5BB9\u7684\u5F52\u6863\u6587\u4EF6\uFF08\u53EF\u80FD\u5BFC\u81F4\u95EA\u9000\uFF09\uFF1A${preview}`);
      }
      let summary;
      if (installed) {
        const versionHint = gameVersion ? `\uFF08\u6E38\u620F v${gameVersion}\uFF09` : "";
        summary = versionMatched ? `\u901A\u8FC7 ${xse.shortName} \u542F\u52A8\u6E38\u620F${versionHint}\uFF0C\u542F\u52A8\u524D\u5C06\u81EA\u52A8\u540C\u6B65\u63D2\u4EF6\u52A0\u8F7D\u987A\u5E8F` : `${xse.shortName} \u7248\u672C\u4E0E\u6E38\u620F\u4E3B\u7A0B\u5E8F\u4E0D\u5339\u914D`;
      } else {
        summary = `\u672A\u5B89\u88C5 ${xse.name}\uFF0C\u5982\u9700\u4F7F\u7528\u811A\u672C\u6269\u5C55\u7C7B Mod \u8BF7\u5C06 ${xse.shortName} \u5B89\u88C5\u5230\u6E38\u620F\u6839\u76EE\u5F55\uFF08${xse.website}\uFF09`;
      }
      return {
        installed,
        attention: warnings.length > 0,
        message: summary,
        summary,
        ...resolvedLoaderPath ? { executablePath: resolvedLoaderPath } : null,
        ...warnings.length > 0 ? { warnings } : null,
        ...actions.length > 0 ? { actions } : null,
        ...gameVersion ? { gameVersion } : null,
        ...extenderVersion ? { extenderVersion } : null,
        archiveInvalidationEnabled: archiveStatus.enabled,
        versionMatched,
        enabledXsePluginModCount: enabledXsePluginMods.length
      };
    },
    beforeRun: async (context) => {
      await ensureBethesdaArchiveInvalidation(profile, context.gamePath).catch(() => void 0);
      await runtime.api.loadOrder.deploy(BETHESDA_LOAD_ORDER_PROVIDER_ID).catch(() => void 0);
    }
  });
  for (const spec of profile.tools) {
    runtime.registerModTool({
      id: spec.id,
      title: spec.title,
      tier: spec.tier ?? "optional",
      ...spec.downloadUrl ? { downloadUrl: spec.downloadUrl } : null,
      ...spec.installMod ? { installMod: spec.installMod } : null,
      executable: async (context) => {
        const found = await resolveExternalToolExecutable(spec, context.gamePath, context.customExecutablePath);
        if (!found) {
          throw new Error(`\u672A\u68C0\u6D4B\u5230 ${spec.title}\uFF0C\u8BF7\u5148\u5B89\u88C5\u5E76\u786E\u8BA4\u5176\u4F4D\u4E8E\u6E38\u620F\u76EE\u5F55\u6216\u9ED8\u8BA4\u5B89\u88C5\u8DEF\u5F84`);
        }
        return {
          path: found,
          cwd: import_node_path11.default.dirname(found)
        };
      },
      status: async (context) => {
        const found = await resolveExternalToolExecutable(spec, context.gamePath, context.customExecutablePath);
        const installed = Boolean(found);
        const relevantEnabled = spec.relevantFilePattern ? context.mods.some((mod) => mod.enabled && modHasPathMatching(mod, spec.relevantFilePattern)) : false;
        const warnings = [];
        if (!installed && relevantEnabled) {
          warnings.push(`\u68C0\u6D4B\u5230\u76F8\u5173 Mod \u5DF2\u542F\u7528\uFF0C\u5EFA\u8BAE\u5B89\u88C5\u5E76\u8FD0\u884C ${spec.title}`);
        }
        const summary = spec.description;
        return {
          installed,
          attention: warnings.length > 0,
          message: summary,
          ...found ? { executablePath: found } : null,
          summary,
          ...warnings.length > 0 ? { warnings } : null
        };
      },
      afterRun: async () => {
        if (!spec.refreshLoadOrderAfterRun)
          return;
        if (loadOrderController) {
          await loadOrderController.syncFromDisk();
        } else {
          await runtime.api.loadOrder.deploy(BETHESDA_LOAD_ORDER_PROVIDER_ID);
        }
      }
    });
  }
}

// utils/engine-utils/dist/bethesda/types.js
function createBethesdaModTypeIds(steamAppId) {
  const prefix = String(steamAppId);
  return {
    fomod: `${prefix}-fomod`,
    scriptExtender: `${prefix}-script-extender`,
    enb: `${prefix}-enb`,
    rootInjector: `${prefix}-root-injector`,
    xsePlugin: `${prefix}-xse-plugin`,
    data: `${prefix}-data`,
    root: `${prefix}-root`
  };
}

// utils/engine-utils/dist/bethesda/index.js
function buildBethesdaExternalRoots(profile, activeStore) {
  const roots = [];
  const seen = /* @__PURE__ */ new Set();
  const add = (id, label, root, subPath) => {
    const clean = String(subPath || "").trim();
    if (!clean)
      return;
    const key = `${root}:${clean.toLowerCase()}`;
    if (seen.has(key))
      return;
    seen.add(key);
    roots.push({ id, label, root, subPath: clean });
  };
  if (activeStore) {
    const override = profile.storeFolderOverrides?.[activeStore];
    const myGamesFolder = override?.myGamesFolder || profile.myGamesFolder;
    const localAppDataFolder = override?.localAppDataFolder || profile.localAppDataFolder;
    const suffix = activeStore === "steam" ? "" : `-${activeStore}`;
    add(`my-games${suffix}`, `\u6587\u6863 (My Games/${myGamesFolder})`, "myGames", myGamesFolder);
    add(`local-app-data${suffix}`, `\u914D\u7F6E\u76EE\u5F55 (LocalAppData/${localAppDataFolder})`, "localAppData", localAppDataFolder);
    return roots;
  }
  add("my-games", `\u6587\u6863 (My Games/${profile.myGamesFolder})`, "myGames", profile.myGamesFolder);
  add("local-app-data", `\u914D\u7F6E\u76EE\u5F55 (LocalAppData/${profile.localAppDataFolder})`, "localAppData", profile.localAppDataFolder);
  for (const [store, override] of Object.entries(profile.storeFolderOverrides || {})) {
    if (!override)
      continue;
    add(`my-games-${store}`, `\u6587\u6863 (My Games/${override.myGamesFolder})`, "myGames", override.myGamesFolder);
    add(`local-app-data-${store}`, `\u914D\u7F6E\u76EE\u5F55 (LocalAppData/${override.localAppDataFolder})`, "localAppData", override.localAppDataFolder);
  }
  return roots;
}
function registerBethesdaGame(context, profile) {
  const runtime = context;
  const activeStore = normalizeBethesdaStore(runtime.platform?.platform);
  const scopedProfile = activeStore ? { ...profile, activeStoreOverride: activeStore } : profile;
  const modTypes = createBethesdaModTypeIds(scopedProfile.steamAppId);
  let cachedGamePath = typeof runtime.platform?.gamePath === "string" && runtime.platform.gamePath.trim() ? runtime.platform.gamePath.trim() : void 0;
  const resolveGamePath = async () => {
    if (cachedGamePath)
      return cachedGamePath;
    cachedGamePath = await discoverBethesdaGamePath(context, scopedProfile);
    return cachedGamePath;
  };
  const scriptExtenderReq = createScriptExtenderRequirementSupport(scopedProfile, modTypes, resolveGamePath);
  const localModFeatures = scriptExtenderReq.getLocalModFeatures();
  context.registerGame({
    id: scopedProfile.steamAppId,
    name: scopedProfile.name,
    executable: () => scopedProfile.executable,
    queryPath: async (queryCtx) => {
      cachedGamePath = await discoverBethesdaGamePath(context, scopedProfile, queryCtx);
      return cachedGamePath;
    },
    setup: async (discovery) => {
      const gamePath = discovery?.path || discovery?.gamePath || await resolveGamePath();
      if (gamePath) {
        cachedGamePath = gamePath;
        await ensureBethesdaArchiveInvalidation(scopedProfile, gamePath).catch(() => void 0);
        await backdateVanillaArchives(scopedProfile, gamePath).catch(() => void 0);
      }
    },
    requiredFiles: [scopedProfile.executable],
    externalRoots: buildBethesdaExternalRoots(scopedProfile, activeStore),
    ...localModFeatures.length > 0 ? { localModFeatures } : null,
    environment: {
      SteamAPPId: String(scopedProfile.steamAppId)
    },
    details: {
      steamAppId: scopedProfile.steamAppId,
      nexusGameDomainName: scopedProfile.nexusGameDomainName,
      customOpenModsPath: "Data"
    }
  });
  if (scriptExtenderReq.requirementConfigured) {
    runtime.registerExtensionAction(scopedProfile.steamAppId, "getExtensionRequiredMods", () => scriptExtenderReq.getRequiredMods());
  }
  registerBethesdaIniMergers(runtime, scopedProfile, resolveGamePath);
  registerBethesdaInstallers(runtime, scopedProfile, modTypes, resolveGamePath, {
    guardInstructions: scriptExtenderReq.assertInstalledForInstructions
  });
  const loadOrderController = registerBethesdaLoadOrder(runtime, scopedProfile, modTypes, resolveGamePath);
  registerBethesdaTools(runtime, scopedProfile, resolveGamePath, loadOrderController);
  registerBethesdaLaunchHooks(runtime, scopedProfile, resolveGamePath, loadOrderController);
  return true;
}

// extensions/SkyrimSE/index.ts
var SKYRIM_SE_PROFILE = {
  steamAppId: 489830,
  epicCatalogNamespaces: ["c8738a4d1ead40368eab9688b3c7d737"],
  unsupportedScriptExtenderPlatforms: ["epic", "xbox"],
  name: "The Elder Scrolls V: Skyrim Special Edition",
  shortName: "Skyrim SE",
  nexusGameDomainName: "skyrimspecialedition",
  executable: "SkyrimSE.exe",
  launcherExecutable: "SkyrimSELauncher.exe",
  registrySubKey: "Software\\Wow6432Node\\Bethesda Softworks\\Skyrim Special Edition",
  registryValueName: "Installed Path",
  myGamesFolder: "Skyrim Special Edition",
  localAppDataFolder: "Skyrim Special Edition",
  storeFolderOverrides: {
    gog: { myGamesFolder: "Skyrim Special Edition GOG", localAppDataFolder: "Skyrim Special Edition GOG" },
    epic: { myGamesFolder: "Skyrim Special Edition EPIC", localAppDataFolder: "Skyrim Special Edition EPIC" },
    xbox: { myGamesFolder: "Skyrim Special Edition MS", localAppDataFolder: "Skyrim Special Edition MS" }
  },
  envDocumentsKey: "SKYRIMSE_DOCUMENTS_ROOT",
  envLocalAppDataKey: "SKYRIMSE_LOCALAPPDATA_ROOT",
  archiveInvalidationIni: "Skyrim.ini",
  prefsIni: "SkyrimPrefs.ini",
  mergeableIniNames: ["SkyrimCustom.ini", "Skyrim.ini", "SkyrimPrefs.ini"],
  pluginTxtFormat: "fallout4",
  cccFile: "Skyrim.ccc",
  nativePlugins: [
    "skyrim.esm",
    "update.esm",
    "dawnguard.esm",
    "hearthfires.esm",
    "dragonborn.esm"
  ],
  nativePluginPatterns: [/^cc[a-z0-9_]+(?:-[^\\/]+)?\.es[lm]$/i],
  supportsEsl: true,
  maxFullPlugins: 254,
  maxLightPlugins: 4096,
  minPluginRevision: 44,
  archiveExtension: ".bsa",
  supportedArchiveVersions: [105],
  vanillaArchivePrefixes: ["skyrim - "],
  scriptExtender: {
    id: "skse64",
    name: "Skyrim Script Extender 64 (SKSE64)",
    shortName: "SKSE64",
    loaderExe: "skse64_loader.exe",
    dllPrefix: "skse64_",
    dataFolder: "SKSE",
    fomodTag: "skse",
    website: "https://skse.silverlock.org/",
    requirementModId: "147464"
  },
  extraStopFolders: [
    "calientetools",
    "nemesis_engine",
    "pandora_behaviour_engine",
    "netscriptframework",
    "skypatcher",
    "baseobjectswapper",
    "kid",
    "spid",
    "obody",
    "lightplacer",
    "prisma"
  ],
  tools: [
    {
      id: "skyrimse-bodyslide",
      title: "BodySlide and Outfit Studio",
      description: "\u8EAB\u5F62\u4E0E\u670D\u88C5\u7F51\u683C\u751F\u6210\u5DE5\u5177",
      downloadUrl: "https://www.nexusmods.com/skyrimspecialedition/mods/201",
      installMod: {
        source: "heybox",
        modId: "147490"
      },
      candidatePaths: [
        "Data/CalienteTools/BodySlide/BodySlide x64.exe",
        "Data/CalienteTools/BodySlide/BodySlide.exe"
      ],
      relevantFilePattern: /(?:^|\/)data\/calientetools\/bodyslide\/(?:shapedata|slidersets)\//i
    },
    {
      id: "skyrimse-pandora",
      title: "Pandora Behaviour Engine+",
      description: "\u65B0\u4E00\u4EE3\u52A8\u753B\u884C\u4E3A\u8865\u4E01\u5F15\u64CE\uFF08\u517C\u5BB9 Nemesis/FNIS \u52A8\u4F5C\uFF09",
      downloadUrl: "https://github.com/Monitor221hz/Pandora-Behaviour-Engine-Plus/releases",
      candidatePaths: [
        "Data/Pandora Behaviour Engine+.exe",
        "Data/Pandora_Behaviour_Engine/Pandora Behaviour Engine+.exe",
        "Pandora Behaviour Engine+.exe"
      ],
      relevantFilePattern: /(?:^|\/)data\/(?:nemesis_engine|pandora_behaviour_engine|meshes\/actors\/character\/animations)\//i
    },
    {
      id: "skyrimse-nemesis",
      title: "Nemesis Unlimited Behavior Engine",
      description: "\u52A8\u4F5C\u4E0E\u884C\u4E3A\u8865\u4E01\u751F\u6210\u5DE5\u5177",
      downloadUrl: "https://github.com/ShikyoKira/Project-New-Reign---Nemesis-Main/releases",
      candidatePaths: [
        "Data/Nemesis_Engine/Nemesis Unlimited Behavior Engine.exe"
      ],
      relevantFilePattern: /(?:^|\/)data\/nemesis_engine\/mod\//i
    },
    {
      id: "skyrimse-fnis",
      title: "FNIS (GenerateFNISForUsers)",
      description: "\u7ECF\u5178\u52A8\u753B\u884C\u4E3A\u751F\u6210\u5DE5\u5177",
      downloadUrl: "https://www.nexusmods.com/skyrimspecialedition/mods/3038",
      candidatePaths: [
        "Data/tools/GenerateFNIS_for_Users/GenerateFNISForUsers.exe"
      ],
      relevantFilePattern: /(?:^|\/)data\/meshes\/actors\/character\/animations\/.*fnis/i
    },
    {
      id: "skyrimse-loot",
      title: "LOOT",
      description: "\u81EA\u52A8\u5206\u6790\u5E76\u6392\u5E8F\u63D2\u4EF6\u52A0\u8F7D\u987A\u5E8F",
      downloadUrl: "https://github.com/loot/loot/releases",
      candidatePaths: [
        "%LOCALAPPDATA%/LOOT/LOOT.exe",
        "%PROGRAMFILES%/LOOT/LOOT.exe",
        "%PROGRAMFILES(X86)%/LOOT/LOOT.exe",
        "LOOT/LOOT.exe"
      ],
      refreshLoadOrderAfterRun: true
    },
    {
      id: "skyrimse-sseedit",
      title: "SSEEdit",
      description: "\u63D2\u4EF6\u51B2\u7A81\u6392\u67E5\u3001\u6E05\u7406\u4E0E\u8865\u4E01\u5236\u4F5C\u5DE5\u5177",
      downloadUrl: "https://github.com/TES5Edit/TES5Edit/releases",
      candidatePaths: [
        "SSEEdit64.exe",
        "SSEEdit.exe",
        "Tools/SSEEdit/SSEEdit64.exe",
        "Tools/SSEEdit/SSEEdit.exe",
        "xEdit/SSEEdit.exe"
      ],
      refreshLoadOrderAfterRun: true
    },
    {
      id: "skyrimse-wrye-bash",
      title: "Wrye Bash",
      description: "\u6784\u5EFA Bashed Patch \u5408\u5E76\u7B49\u7EA7\u5217\u8868\u4E0E\u51B2\u7A81",
      downloadUrl: "https://github.com/wrye-bash/wrye-bash/releases",
      candidatePaths: [
        "Mopy/Wrye Bash.exe",
        "Wrye Bash.exe"
      ],
      refreshLoadOrderAfterRun: true
    },
    {
      id: "skyrimse-creation-kit",
      title: "Creation Kit",
      description: "Bethesda \u5B98\u65B9 Mod \u5F00\u53D1\u7F16\u8F91\u5668",
      downloadUrl: "https://store.steampowered.com/app/1946180/Skyrim_Special_Edition_Creation_Kit/",
      candidatePaths: ["CreationKit.exe"],
      refreshLoadOrderAfterRun: true
    }
  ]
};
function main(context) {
  return registerBethesdaGame(context, SKYRIM_SE_PROFILE);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  SKYRIM_SE_PROFILE
});
