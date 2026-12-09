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

// extensions/HollowKnightSilksong/index.ts
var index_exports = {};
__export(index_exports, {
  default: () => main
});
module.exports = __toCommonJS(index_exports);

// extensions/HollowKnightSilksong/src/installer.ts
var GAME_ID = 1030300;
var PLUGIN_TYPE = `${GAME_ID}-bepinex-plugin`;
var metadata = /^(?:manifest\.json|icon\.png|(?:readme|changes|changelog|licen[cs]e|copying|third.party.notices?|使用说明|安装说明|说明)(?:[._ -].*)?|(?:preview|screenshot)\.(?:png|jpe?g|webp))$/i;
var deviceName = /^(?:con|prn|aux|nul|conin\$|conout\$|(?:com|lpt)[1-9¹²³]) *(?:\.|$)/i;
var invalidCharacter = /[<>:"|?*\x00-\x1f]/;
var foreignFolder = /^(?:core|monomod|managed|monobleedingedge|doorstop_libs|melonloader|mlloader|mods|userdata|userlibs|.+_data)$/i;
var runtimeFile = /^(?:winhttp\.dll|version\.dll|dxgi\.dll|doorstop_config\.ini|\.doorstop_version|bepinex\.dll|0harmony\.dll|unityplayer\.dll|assembly-csharp\.dll)$/i;
var systemFile = /^(?:\.ds_store|thumbs\.db|desktop\.ini|\._.*)$/i;
var saveFile = /^user\d+\.dat(?:\.bak\d*)?$/i;
function readEntries(files) {
  const entries = [];
  const paths = /* @__PURE__ */ new Set();
  for (const source of files) {
    const path = source.replaceAll("\\", "/").replace(/^(?:\.\/)+/, "");
    if (!path) continue;
    const directory = path.endsWith("/");
    const parts = (directory ? path.slice(0, -1) : path).split("/");
    if (parts.some((part) => !part || part === "." || part === ".." || /[. ]$/.test(part) || invalidCharacter.test(part) || deviceName.test(part))) {
      throw new Error("\u538B\u7F29\u5305\u8DEF\u5F84\u65E0\u6548\uFF1A" + source);
    }
    const name = parts.at(-1);
    if (directory || parts.some((part) => part.toLowerCase() === "__macosx") || systemFile.test(name)) continue;
    const key = path.toLowerCase();
    if (paths.has(key)) throw new Error("\u538B\u7F29\u5305\u6587\u4EF6\u91CD\u590D\uFF1A" + source);
    paths.add(key);
    if (runtimeFile.test(name) || /\.(?:bat|cmd|exe|ps1|sh|msi|mm\.dll)$/i.test(name)) {
      throw new Error("\u6B64\u538B\u7F29\u5305\u5305\u542B\u52A0\u8F7D\u5668\u6216\u5176\u4ED6\u5B89\u88C5\u7A0B\u5E8F\uFF1A" + source);
    }
    entries.push({ source, parts });
  }
  return entries;
}
function routeOf(parts) {
  const offset = parts[0].toLowerCase() === "bepinex" ? 1 : 0;
  const route = parts[offset]?.toLowerCase();
  if (parts.length > offset + 1 && (route === "plugins" || route === "patchers" || route === "config")) {
    return { route, offset: offset + 1 };
  }
}
function isAttachment(parts, outsidePayload) {
  if (/^(?:docs?|screenshots?|artwork)$/i.test(parts[0]) && outsidePayload) return true;
  if (parts.length !== 1) return false;
  const name = parts[0];
  return metadata.test(name) || /\.md$/i.test(name) || saveFile.test(name) || outsidePayload && /\.(?:txt|png|jpe?g|webp|dat)$/i.test(name);
}
function findPackageRoot(entries) {
  let folder;
  let scoped = entries;
  while (true) {
    const dlls = scoped.filter((entry) => /\.dll$/i.test(entry.parts.at(-1)));
    if (!dlls.length) throw new Error("\u6CA1\u6709\u627E\u5230 BepInEx \u63D2\u4EF6 DLL");
    if (scoped.some((entry) => routeOf(entry.parts)) || dlls.some((entry) => entry.parts.length === 1)) break;
    const pluginDirectories = new Set(dlls.filter(({ parts }) => parts.length === 2 && !foreignFolder.test(parts[0]) && parts[1].toLowerCase() === parts[0].toLowerCase() + ".dll").map(({ parts }) => parts[0].toLowerCase()));
    if (pluginDirectories.size > 1) {
      const inPlugin = ({ parts }) => parts.length > 1 && pluginDirectories.has(parts[0].toLowerCase());
      if (scoped.every((entry) => inPlugin(entry) || isAttachment(entry.parts, true))) {
        return { scoped: scoped.filter(inPlugin), siblings: true, folder: void 0 };
      }
    }
    const next = dlls[0].parts[0];
    const sameFolder = (entry) => entry.parts.length > 1 && entry.parts[0].toLowerCase() === next.toLowerCase();
    if (/^bepinex$/i.test(next) || foreignFolder.test(next) || scoped.some((entry) => !sameFolder(entry) && !isAttachment(entry.parts, true))) {
      throw new Error("\u65E0\u6CD5\u786E\u5B9A\u538B\u7F29\u5305\u7684\u63D2\u4EF6\u6839\u76EE\u5F55");
    }
    scoped = scoped.filter(sameFolder).map((entry) => ({ source: entry.source, parts: entry.parts.slice(1) }));
    folder = next;
  }
  return { scoped, folder, siblings: false };
}
function privatePluginFolder(payload) {
  const plugins = payload.filter((file) => file.route === "plugins");
  const names = new Set(plugins.map((file) => file.relative.toLowerCase()));
  const dlls = plugins.map((file) => file.relative).filter((name) => !name.includes("/") && /\.dll$/i.test(name)).sort();
  if (!dlls.length) return;
  const stems = dlls.map((name) => name.slice(0, -4));
  const stem = stems.find((name) => names.has(name.toLowerCase() + ".deps.json")) ?? stems.find((name) => names.has(name.toLowerCase() + ".pdb")) ?? stems[0];
  const symbols = [stem + ".dll", stem + ".pdb", stem + ".xml"].map((name) => name.toLowerCase());
  if (plugins.every((file) => symbols.includes(file.relative.toLowerCase()))) return;
  if (!stem || /[. ]$/.test(stem) || deviceName.test(stem)) throw new Error("\u63D2\u4EF6\u540D\u79F0\u4E0D\u80FD\u7528\u4F5C\u76EE\u5F55\uFF1A" + stem);
  return stem;
}
function planCopies(files) {
  const { scoped, folder, siblings } = findPackageRoot(readEntries(files));
  const looseDll = scoped.some((entry) => entry.parts.length === 1 && /\.dll$/i.test(entry.parts[0]));
  const packageRoute = (parts) => looseDll && folder && parts[0].toLowerCase() === "config" ? void 0 : routeOf(parts);
  const hasExplicit = scoped.some((entry) => packageRoute(entry.parts));
  const mirroredResources = /* @__PURE__ */ new Set();
  for (const { parts } of scoped) {
    const explicit = routeOf(parts);
    if (explicit?.route !== "plugins") continue;
    const relative = parts.slice(explicit.offset).join("/");
    if (/^(?:languages\/[^/]+\.json|audio\/[^/]+\.wav)$/i.test(relative)) mirroredResources.add(relative);
  }
  const payload = [];
  for (const { source, parts } of scoped) {
    const explicit = packageRoute(parts);
    if (!explicit && mirroredResources.has(parts.join("/"))) continue;
    if (!explicit && parts.length === 1 && saveFile.test(parts[0])) continue;
    if (!explicit && !(folder && !hasExplicit) && isAttachment(parts, !looseDll)) continue;
    if (!explicit && (!looseDll && !siblings || foreignFolder.test(parts[0]) || /^bepinex$/i.test(parts[0]))) {
      throw new Error("\u65E0\u6CD5\u786E\u5B9A\u6587\u4EF6\u7684\u5B89\u88C5\u76EE\u5F55\uFF1A" + source);
    }
    const relative = parts.slice(explicit?.offset ?? 0);
    if (relative.slice(0, -1).some((part) => /^(?:bepinex|monobleedingedge|melonloader|.+_data)$/i.test(part))) {
      throw new Error("\u63D2\u4EF6\u76EE\u5F55\u4E2D\u5305\u542B\u53E6\u4E00\u5957\u5B89\u88C5\u5E03\u5C40\uFF1A" + source);
    }
    const route = explicit?.route ?? "plugins";
    if (route === "config" && (/\.dll$/i.test(relative.at(-1)) || relative.join("/").toLowerCase() === "bepinex.cfg")) {
      throw new Error("\u4E0D\u652F\u6301\u6B64 BepInEx \u914D\u7F6E\u6587\u4EF6\uFF1A" + source);
    }
    payload.push({ source, route, relative: relative.join("/") });
  }
  if (!payload.some((file) => file.route !== "config" && /\.dll$/i.test(file.relative))) throw new Error("\u6CA1\u6709\u627E\u5230 BepInEx \u63D2\u4EF6 DLL");
  const pluginFolder = !hasExplicit && folder ? folder : privatePluginFolder(payload);
  const copies = [];
  const destinations = /* @__PURE__ */ new Set();
  const directories = /* @__PURE__ */ new Set();
  for (const { source, route, relative } of payload) {
    const destination = ["BepInEx", route, ...route === "plugins" && pluginFolder ? [pluginFolder] : [], relative].join("/");
    const key = destination.toLowerCase();
    if (destinations.has(key) || directories.has(key)) throw new Error("\u76EE\u6807\u8DEF\u5F84\u91CD\u590D\uFF1A" + destination);
    const pieces = key.split("/");
    pieces.pop();
    while (pieces.length) {
      const parent = pieces.join("/");
      if (destinations.has(parent)) throw new Error("\u6587\u4EF6\u963B\u6321\u4E86\u76EE\u6807\u76EE\u5F55\uFF1A" + destination);
      directories.add(parent);
      pieces.pop();
    }
    destinations.add(key);
    copies.push({ type: "copy", source, destination });
  }
  return copies;
}
function testPlugin(files, gameId) {
  let supported = false;
  if (String(gameId) === String(GAME_ID)) {
    try {
      supported = planCopies(files).length > 0;
    } catch {
      supported = false;
    }
  }
  return { supported, requiredFiles: [] };
}
function installPlugin(files) {
  return { instructions: planCopies(files), modType: PLUGIN_TYPE };
}

// extensions/HollowKnightSilksong/index.ts
var executable = "Hollow Knight Silksong.exe";
var configPreset = /^BepInEx\/config\/.+\.(?:cfg|conf|ini|json5?|toml|xml|ya?ml)$/i;
var loaderFiles = ["winhttp.dll", "doorstop_config.ini", "BepInEx/core/BepInEx.dll"];
var loaderRequirement = {
  key: "silksong-bepinex-5-x64",
  name: "BepInEx 5\uFF08Windows x64\uFF09",
  url: "https://github.com/BepInEx/BepInEx/releases/tag/v5.4.23.4"
};
function main(context) {
  const { fs, path, GameStoreHelper } = context.api.util;
  let selectedPath;
  async function hasFile(root, relative) {
    try {
      return (await fs.stat(path.join(root, relative))).isFile;
    } catch {
      return false;
    }
  }
  async function queryPath() {
    if (selectedPath && await hasFile(selectedPath, executable)) return selectedPath;
    const game = await GameStoreHelper.findByAppId(GAME_ID);
    return game && await hasFile(game.gamePath, executable) ? game.gamePath : void 0;
  }
  async function loaderStatus(gamePath) {
    const installed = !!gamePath && (await Promise.all(loaderFiles.map((file) => hasFile(gamePath, file)))).every(Boolean);
    if (installed) return { installed, gamePath, requirements: [] };
    const code = "EXTENSION_REQUIRED_MODS_MISSING";
    const requirements = [loaderRequirement];
    return { installed, gamePath, code, requirements, requirement: { code, requirements } };
  }
  async function configIsMissing(gamePath, destination) {
    const parts = destination.split("/");
    let current = gamePath;
    for (const [index, part] of parts.entries()) {
      current = path.join(current, part);
      let stat;
      try {
        stat = await fs.stat(current);
      } catch (error) {
        const code = error && typeof error === "object" && "code" in error ? error.code : void 0;
        const message = error && typeof error === "object" && "message" in error ? String(error.message) : String(error);
        if (code === "ENOENT" || code === void 0 && /^ENOENT\b/.test(message)) return true;
        throw new Error(`\u65E0\u6CD5\u68C0\u67E5\u914D\u7F6E\u8DEF\u5F84 ${current}\uFF1A${message}`);
      }
      const leaf = index === parts.length - 1;
      if (stat.isSymbolicLink || !(leaf ? stat.isFile : stat.isDirectory)) {
        throw new Error(`\u914D\u7F6E\u8DEF\u5F84\u4E0D\u662F${leaf ? "\u666E\u901A\u6587\u4EF6" : "\u76EE\u5F55"}\uFF1A${current}`);
      }
    }
    return false;
  }
  async function install(files) {
    const result = installPlugin(files);
    if (!result.instructions.some((instruction) => configPreset.test(instruction.destination))) return result;
    const gamePath = selectedPath ?? await queryPath();
    if (!gamePath || selectedPath && !await hasFile(gamePath, executable)) {
      throw new Error("\u65E0\u6CD5\u786E\u5B9A\u6E38\u620F\u76EE\u5F55\uFF0C\u4E0D\u80FD\u5B89\u5168\u5B89\u88C5\u914D\u7F6E\u9884\u8BBE");
    }
    const instructions = [];
    for (const instruction of result.instructions) {
      if (!configPreset.test(instruction.destination)) {
        instructions.push(instruction);
      } else if (await configIsMissing(gamePath, instruction.destination)) {
        instructions.push({ ...instruction, verification: "exists", conflictPolicy: "prompt" });
      }
    }
    return { ...result, instructions };
  }
  context.registerGame({
    id: GAME_ID,
    name: "\u7A7A\u6D1E\u9A91\u58EB\uFF1A\u4E1D\u4E4B\u6B4C",
    executable,
    requiredFiles: [executable],
    queryPath,
    modPath: ".",
    modPathIsRelative: true,
    queryModPath: () => ".",
    mergeMods: true,
    requiresCleanup: true,
    details: { steamAppId: GAME_ID, customOpenModsPath: "BepInEx/plugins" },
    environment: { SteamAPPId: String(GAME_ID) },
    setup: async (discovery) => {
      const candidate = discovery?.path || discovery?.gamePath || await queryPath();
      if (!candidate || !await hasFile(candidate, executable)) {
        throw new Error(`\u8BF7\u9009\u62E9\u5305\u542B ${executable} \u7684\u6E38\u620F\u5B89\u88C5\u76EE\u5F55\u3002`);
      }
      selectedPath = candidate;
      return loaderStatus(candidate);
    }
  });
  context.registerModType(
    PLUGIN_TYPE,
    30,
    (id) => Number(id) === GAME_ID,
    () => "{gamePath}",
    (input) => {
      const files = Array.isArray(input) ? input : input && typeof input === "object" && "files" in input ? input.files : void 0;
      return Array.isArray(files) && testPlugin(files, GAME_ID).supported;
    },
    { name: "BepInEx \u63D2\u4EF6" }
  );
  context.registerInstaller(PLUGIN_TYPE, 30, testPlugin, install);
  context.registerExtensionAction(GAME_ID, "getExtensionRequiredMods", async () => loaderStatus(await queryPath()));
  return true;
}
