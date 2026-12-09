import type { IExtensionContext } from 'heybox-mod-api'
import {
  registerBethesdaGame,
  type BethesdaGameProfile,
} from '@heybox-mod-extensions/engine-utils/bethesda'

export const FALLOUT4_PROFILE: BethesdaGameProfile = {
  steamAppId: 377160,
  name: 'Fallout 4',
  shortName: 'Fallout 4',
  nexusGameDomainName: 'fallout4',
  executable: 'Fallout4.exe',
  launcherExecutable: 'Fallout4Launcher.exe',
  registrySubKey: 'Software\\Wow6432Node\\Bethesda Softworks\\Fallout4',
  registryValueName: 'Installed Path',
  myGamesFolder: 'Fallout4',
  localAppDataFolder: 'Fallout4',
  storeFolderOverrides: {
    epic: { myGamesFolder: 'Fallout4 EPIC', localAppDataFolder: 'Fallout4 EPIC' },
    xbox: { myGamesFolder: 'Fallout4 MS', localAppDataFolder: 'Fallout4 MS' },
  },
  envDocumentsKey: 'FALLOUT4_DOCUMENTS_ROOT',
  envLocalAppDataKey: 'FALLOUT4_LOCALAPPDATA_ROOT',
  archiveInvalidationIni: 'Fallout4Custom.ini',
  prefsIni: 'Fallout4Prefs.ini',
  mergeableIniNames: ['Fallout4Custom.ini', 'Fallout4.ini', 'Fallout4Prefs.ini'],
  pluginTxtFormat: 'fallout4',
  cccFile: 'Fallout4.ccc',
  nativePlugins: [
    'fallout4.esm',
    'dlcrobot.esm',
    'dlcworkshop01.esm',
    'dlccoast.esm',
    'dlcworkshop02.esm',
    'dlcworkshop03.esm',
    'dlcnukaworld.esm',
    'dlcultrahighresolution.esm',
  ],
  nativePluginPatterns: [/^cc[a-z0-9_]+(?:-[^\\/]+)?\.es[lm]$/i],
  supportsEsl: true,
  maxFullPlugins: 254,
  maxLightPlugins: 4096,
  archiveExtension: '.ba2',
  vanillaArchivePrefixes: [
    'fallout4 - ',
    'dlcrobot - ',
    'dlcworkshop01 - ',
    'dlccoast - ',
    'dlcworkshop02 - ',
    'dlcworkshop03 - ',
    'dlcnukaworld - ',
    'dlcultrahighresolution - ',
  ],
  scriptExtender: {
    id: 'f4se',
    name: 'Fallout 4 Script Extender (F4SE)',
    shortName: 'F4SE',
    loaderExe: 'f4se_loader.exe',
    dllPrefix: 'f4se_',
    dataFolder: 'F4SE',
    fomodTag: 'f4se',
    website: 'https://f4se.silverlock.org/',
  },
  extraStopFolders: ['vis', 'previs', 'lodsettings', 'materials', 'f4se', 'mcm'],
  ignoreConflictFilenames: ['PersistantSubgraphInfoAndOffsetData.txt'],
  tools: [
    {
      id: 'fallout4-bodyslide',
      title: 'BodySlide and Outfit Studio',
      description: '身形与服装网格生成工具',
      candidatePaths: [
        'Data/Tools/BodySlide/BodySlide x64.exe',
        'Data/Tools/BodySlide/BodySlide.exe',
      ],
      relevantFilePattern: /(?:^|\/)data\/tools\/bodyslide\/(?:shapedata|slidersets)\//i,
    },
    {
      id: 'fallout4-loot',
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
      id: 'fallout4-fo4edit',
      title: 'FO4Edit',
      description: '插件冲突排查、清理与补丁制作工具',
      candidatePaths: [
        'FO4Edit64.exe',
        'FO4Edit.exe',
        'Tools/FO4Edit/FO4Edit64.exe',
        'Tools/FO4Edit/FO4Edit.exe',
        'xEdit/FO4Edit.exe',
      ],
      refreshLoadOrderAfterRun: true,
    },
    {
      id: 'fallout4-wrye-bash',
      title: 'Wrye Bash',
      description: '构建 Bashed Patch 合并等级列表与冲突',
      candidatePaths: [
        'Mopy/Wrye Bash.exe',
        'Wrye Bash.exe',
      ],
      refreshLoadOrderAfterRun: true,
    },
    {
      id: 'fallout4-creation-kit',
      title: 'Creation Kit',
      description: 'Bethesda 官方 Mod 开发编辑器',
      candidatePaths: ['CreationKit.exe'],
      refreshLoadOrderAfterRun: true,
    },
  ],
}

export default function main(context: IExtensionContext): boolean {
  return registerBethesdaGame(context, FALLOUT4_PROFILE)
}
