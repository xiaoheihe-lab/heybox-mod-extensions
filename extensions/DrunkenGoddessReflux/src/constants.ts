export const GAME_ID = 4150720
export const GAME_NAME = 'Drunken Goddess Reflux'
export const GAME_SHORT_NAME = 'DGR'
export const STEAM_APP_ID = '4150720'
export const NEXUS_GAME_DOMAIN = 'drunkengoddessreflux'

export const GAME_FOLDER = 'PUKEY_GODDESS_SHOT_TRICK'
export const EXECUTABLE = 'PUKEY_GODDESS_SHOT_TRICK.exe'
export const SHIPPING_EXECUTABLE = `${GAME_FOLDER}/Binaries/Win64/PUKEY_GODDESS_SHOT_TRICK-Win64-Shipping.exe`

export const BINARIES_PATH = `${GAME_FOLDER}/Binaries/Win64`
export const UE4SS_RUNTIME_PATH = `${BINARIES_PATH}/ue4ss`
export const UE4SS_MODS_PATH = `${UE4SS_RUNTIME_PATH}/Mods`
export const PAK_ROOT_PATH = `${GAME_FOLDER}/Content/Paks`
export const PAK_MODS_PATH = `${PAK_ROOT_PATH}/~mods`
export const LOGIC_MODS_PATH = `${PAK_ROOT_PATH}/LogicMods`

export const ROOT_DIRECTORIES = ['Engine', GAME_FOLDER] as const
export const CONTENT_ROOT_DIRECTORIES = ['Content', 'Config', 'Binaries'] as const

export const UE4SS_DWMAPI = 'dwmapi.dll'
export const UE4SS_DLL = 'UE4SS.dll'
export const UE4SS_SETTINGS = 'UE4SS-settings.ini'
export const UE4SS_PROXY_DLLS = [UE4SS_DWMAPI, 'xinput1_3.dll', 'xinput1_4.dll'] as const

// Third-party Win64 proxy DLL supported by the community Vortex extension.
export const VERSION_PROXY_DLL = 'version.dll'

// Heybox mod ID for the Drunken Goddess Reflux UE4SS prerequisite.
export const UE4SS_REQUIREMENT_MOD_ID = '149829'
export const UE4SS_SOURCE_URL = 'https://github.com/UE4SS-RE/RE-UE4SS/releases'

export const MODS_FILE = 'mods.txt'
export const MODS_JSON_FILE = 'mods.json'
export const ENABLED_FILE = 'enabled.txt'

export const PAK_EXTENSIONS = ['.pak', '.ucas', '.utoc', '.sig'] as const
export const LUA_EXTENSIONS = ['.lua'] as const
export const DLL_EXTENSIONS = ['.dll'] as const

// UE user-config files belong in %LOCALAPPDATA% and must not be mistaken for ReShade presets.
export const UE_CONFIG_INI_NAMES = [
  'engine.ini',
  'game.ini',
  'gameusersettings.ini',
  'input.ini',
  'scalability.ini',
] as const

export const MOD_TYPE_UE4SS = `${GAME_ID}-ue4ss`
export const MOD_TYPE_COMBO = `${GAME_ID}-combo`
export const MOD_TYPE_LOGIC = `${GAME_ID}-logic-mod`
export const MOD_TYPE_SCRIPT = `${GAME_ID}-ue4ss-script`
export const MOD_TYPE_DLL = `${GAME_ID}-ue4ss-dll`
export const MOD_TYPE_UE4SS_FOLDER = `${GAME_ID}-ue4ss-mod-folder`
export const MOD_TYPE_CONTENT = `${GAME_ID}-content`
export const MOD_TYPE_PAK_ALT = `${GAME_ID}-pak-alt`
export const MOD_TYPE_PAK = `${GAME_ID}-pak`
export const MOD_TYPE_BINARIES = `${GAME_ID}-binaries`
export const MOD_TYPE_ROOT = `${GAME_ID}-root`
export const MOD_TYPE_FOMOD = `${GAME_ID}-fomod`

export const MOD_TYPE_PRIORITY = {
  fomod: 1000,
  ue4ss: 200,
  combo: 190,
  logic: 185,
  script: 180,
  dll: 175,
  ue4ssFolder: 172,
  pak: 170,
  pakAlt: 168,
  content: 165,
  binaries: 160,
  root: 100,
} as const

// Lower installer priority is evaluated first.
export const INSTALLER_PRIORITY = {
  ue4ss: 1,
  combo: 10,
  logic: 11,
  script: 14,
  dll: 15,
  ue4ssFolder: 16,
  content: 17,
  pakAlt: 25,
  pak: 30,
  binaries: 35,
  root: 40,
  fomod: 100,
} as const
