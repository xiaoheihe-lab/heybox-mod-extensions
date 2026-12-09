import type { IExtensionContext } from 'heybox-mod-api'
import {
  registerBethesdaGame,
  type BethesdaGameProfile,
} from '@heybox-mod-extensions/engine-utils/bethesda'

export const SKYRIM_SE_PROFILE: BethesdaGameProfile = {
  steamAppId: 489830,
  name: 'The Elder Scrolls V: Skyrim Special Edition',
  shortName: 'Skyrim SE',
  nexusGameDomainName: 'skyrimspecialedition',
  executable: 'SkyrimSE.exe',
  launcherExecutable: 'SkyrimSELauncher.exe',
  registrySubKey: 'Software\\Wow6432Node\\Bethesda Softworks\\Skyrim Special Edition',
  registryValueName: 'Installed Path',
  myGamesFolder: 'Skyrim Special Edition',
  localAppDataFolder: 'Skyrim Special Edition',
  storeFolderOverrides: {
    gog: { myGamesFolder: 'Skyrim Special Edition GOG', localAppDataFolder: 'Skyrim Special Edition GOG' },
    epic: { myGamesFolder: 'Skyrim Special Edition EPIC', localAppDataFolder: 'Skyrim Special Edition EPIC' },
    xbox: { myGamesFolder: 'Skyrim Special Edition MS', localAppDataFolder: 'Skyrim Special Edition MS' },
  },
  envDocumentsKey: 'SKYRIMSE_DOCUMENTS_ROOT',
  envLocalAppDataKey: 'SKYRIMSE_LOCALAPPDATA_ROOT',
  archiveInvalidationIni: 'Skyrim.ini',
  prefsIni: 'SkyrimPrefs.ini',
  mergeableIniNames: ['SkyrimCustom.ini', 'Skyrim.ini', 'SkyrimPrefs.ini'],
  pluginTxtFormat: 'fallout4',
  cccFile: 'Skyrim.ccc',
  nativePlugins: [
    'skyrim.esm',
    'update.esm',
    'dawnguard.esm',
    'hearthfires.esm',
    'dragonborn.esm',
  ],
  nativePluginPatterns: [/^cc[a-z0-9_]+(?:-[^\\/]+)?\.es[lm]$/i],
  supportsEsl: true,
  maxFullPlugins: 254,
  maxLightPlugins: 4096,
  minPluginRevision: 44,
  archiveExtension: '.bsa',
  vanillaArchivePrefixes: ['skyrim - '],
  scriptExtender: {
    id: 'skse64',
    name: 'Skyrim Script Extender 64 (SKSE64)',
    shortName: 'SKSE64',
    loaderExe: 'skse64_loader.exe',
    dllPrefix: 'skse64_',
    dataFolder: 'SKSE',
    fomodTag: 'skse',
    website: 'https://skse.silverlock.org/',
  },
  extraStopFolders: [
    'calientetools',
    'nemesis_engine',
    'pandora_behaviour_engine',
    'netscriptframework',
    'skypatcher',
    'baseobjectswapper',
    'kid',
    'spid',
    'obody',
    'lightplacer',
    'prisma',
  ],
  tools: [
    {
      id: 'skyrimse-bodyslide',
      title: 'BodySlide and Outfit Studio',
      description: '身形与服装网格生成工具',
      candidatePaths: [
        'Data/CalienteTools/BodySlide/BodySlide x64.exe',
        'Data/CalienteTools/BodySlide/BodySlide.exe',
      ],
      relevantFilePattern: /(?:^|\/)data\/calientetools\/bodyslide\/(?:shapedata|slidersets)\//i,
    },
    {
      id: 'skyrimse-pandora',
      title: 'Pandora Behaviour Engine+',
      description: '新一代动画行为补丁引擎（兼容 Nemesis/FNIS 动作）',
      candidatePaths: [
        'Data/Pandora Behaviour Engine+.exe',
        'Data/Pandora_Behaviour_Engine/Pandora Behaviour Engine+.exe',
        'Pandora Behaviour Engine+.exe',
      ],
      relevantFilePattern: /(?:^|\/)data\/(?:nemesis_engine|pandora_behaviour_engine|meshes\/actors\/character\/animations)\//i,
    },
    {
      id: 'skyrimse-nemesis',
      title: 'Nemesis Unlimited Behavior Engine',
      description: '动作与行为补丁生成工具',
      candidatePaths: [
        'Data/Nemesis_Engine/Nemesis Unlimited Behavior Engine.exe',
      ],
      relevantFilePattern: /(?:^|\/)data\/nemesis_engine\/mod\//i,
    },
    {
      id: 'skyrimse-fnis',
      title: 'FNIS (GenerateFNISForUsers)',
      description: '经典动画行为生成工具',
      candidatePaths: [
        'Data/tools/GenerateFNIS_for_Users/GenerateFNISForUsers.exe',
      ],
      relevantFilePattern: /(?:^|\/)data\/meshes\/actors\/character\/animations\/.*fnis/i,
    },
    {
      id: 'skyrimse-loot',
      title: 'LOOT',
      description: '自动分析并排序插件加载顺序',
      candidatePaths: [
        '%LOCALAPPDATA%/LOOT/LOOT.exe',
        '%PROGRAMFILES%/LOOT/LOOT.exe',
        '%PROGRAMFILES(X86)%/LOOT/LOOT.exe',
        'LOOT/LOOT.exe',
      ],
      refreshLoadOrderAfterRun: true,
    },
    {
      id: 'skyrimse-sseedit',
      title: 'SSEEdit',
      description: '插件冲突排查、清理与补丁制作工具',
      candidatePaths: [
        'SSEEdit64.exe',
        'SSEEdit.exe',
        'Tools/SSEEdit/SSEEdit64.exe',
        'Tools/SSEEdit/SSEEdit.exe',
        'xEdit/SSEEdit.exe',
      ],
      refreshLoadOrderAfterRun: true,
    },
    {
      id: 'skyrimse-wrye-bash',
      title: 'Wrye Bash',
      description: '构建 Bashed Patch 合并等级列表与冲突',
      candidatePaths: [
        'Mopy/Wrye Bash.exe',
        'Wrye Bash.exe',
      ],
      refreshLoadOrderAfterRun: true,
    },
    {
      id: 'skyrimse-creation-kit',
      title: 'Creation Kit',
      description: 'Bethesda 官方 Mod 开发编辑器',
      candidatePaths: ['CreationKit.exe'],
      refreshLoadOrderAfterRun: true,
    },
  ],
}

export default function main(context: IExtensionContext): boolean {
  return registerBethesdaGame(context, SKYRIM_SE_PROFILE)
}
