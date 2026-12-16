import {
  resolveMultiPlatformGamePath,
  type ExtensionQueryPathContext,
} from '@heybox-mod-extensions/shared-utils/platform';
import type { IExtensionContext } from 'heybox-mod-api';
import {
  BINARIES_PATH,
  DATA_ID,
  DATA_NAME,
  DATA_PATH,
  EXECUTABLE,
  GAME_ID,
  GAME_NAME,
  PATCH_FILES,
  PATCH_ID,
  PATCH_NAME,
  PATCH_PATH,
  RESHADE_ID,
  RESHADE_NAME,
  SOUND_PATCH_ID,
  SOUND_PATCH_NAME,
  STEAM_APP_ID,
  STREAM_ID,
  STREAM_NAME,
  STREAM_PATH,
} from './src/constants';
import type { InstallOptions } from './src/types';
import { registerModType } from './src/game';
import { installDlbin, installStream, testDlbin, testStream } from './src/basic-installers';
import { installReshade, testReshade } from './src/reshade';
import {
  installPatchMulti,
  installSoundPatchMulti,
  registerPatchNormalizeHooks,
  testPatch,
  testSoundPatch,
} from './src/patch';

async function main(context: IExtensionContext) {
  context.registerGame({
    id: GAME_ID,
    name: GAME_NAME,
    shortName: GAME_NAME,
    executable: EXECUTABLE,
    modPath: '.',
    modPathIsRelative: true,
    requiredFiles: [EXECUTABLE],
    queryPath: (queryCtx?: ExtensionQueryPathContext) => resolveMultiPlatformGamePath(
      context,
      { steamAppIds: [STEAM_APP_ID] },
      queryCtx,
    ),
    queryModPath: () => '.',
    requiresCleanup: true,
    environment: {
      SteamAPPId: String(STEAM_APP_ID),
    },
    details: {
      steamAppId: STEAM_APP_ID,
      ignoreConflicts: PATCH_FILES.map((file) => `**/${file}`),
    },
    setup: async () => {
      context.api.util.ui.notify({
        type: 'helldivers2_setup',
        display: 'toast',
        variant: 'warning',
        title: '地狱潜兵 2 安装提示',
        content: '图像和音效 patch 模组会由小黑盒自动分配并重排编号；如果多个模组修改同一游戏资源，仍可能按游戏加载顺序互相覆盖。',
      });
    },
  });

  registerModType(context, PATCH_ID, 100, PATCH_PATH, PATCH_NAME);
  registerModType(context, SOUND_PATCH_ID, 90, PATCH_PATH, SOUND_PATCH_NAME);
  registerModType(context, DATA_ID, 80, DATA_PATH, DATA_NAME);
  registerModType(context, STREAM_ID, 70, STREAM_PATH, STREAM_NAME);
  registerModType(context, RESHADE_ID, 60, BINARIES_PATH, RESHADE_NAME);

  context.registerInstaller(PATCH_ID, 27, testPatch, (files, stagingPath, options) => installPatchMulti(context, files, {
    ...(options as InstallOptions || {}),
    stagingPath: typeof stagingPath === 'string' ? stagingPath : '',
  }));
  context.registerInstaller(SOUND_PATCH_ID, 27, testSoundPatch, (files, stagingPath, options) => installSoundPatchMulti(context, files, {
    ...(options as InstallOptions || {}),
    stagingPath: typeof stagingPath === 'string' ? stagingPath : '',
  }));
  context.registerInstaller(DATA_ID, 25, testDlbin, installDlbin);
  context.registerInstaller(STREAM_ID, 31, testStream, installStream);
  context.registerInstaller(RESHADE_ID, 32, testReshade, installReshade);

  registerPatchNormalizeHooks(context);
  return true;
}

export default main;
