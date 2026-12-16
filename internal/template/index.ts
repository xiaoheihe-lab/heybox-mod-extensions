import type { IExtensionContext } from 'heybox-mod-api';
import {
  resolveMultiPlatformGamePath,
  type ExtensionQueryPathContext,
} from '@heybox-mod-extensions/shared-utils/platform';

const GAME_ID = Number('{{APPID}}');
const EPIC_CATALOG_NAMESPACES: readonly string[] = {{EPIC_NAMESPACES}};
const EXECUTABLE = '';
const MOD_ID = `${GAME_ID}-mod`;
const MOD_NAME = 'Mod';
const MOD_PATH = 'mods';
const MOD_TYPE_PRIORITY = 100;

async function findGame(
  context: IExtensionContext,
  queryCtx?: ExtensionQueryPathContext,
): Promise<string | undefined> {
  return resolveMultiPlatformGamePath(
    context,
    {
      steamAppIds: [GAME_ID],
      ...(EPIC_CATALOG_NAMESPACES.length > 0 ? { epicCatalogNamespaces: EPIC_CATALOG_NAMESPACES } : {}),
    },
    queryCtx,
  );
}

async function main(context: IExtensionContext) {
  context.registerGame({
    id: GAME_ID,
    name: '{{NAME}}',
    executable: () => EXECUTABLE,
    queryPath: (queryCtx?: ExtensionQueryPathContext) => findGame(context, queryCtx),
    requiredFiles: EXECUTABLE ? [EXECUTABLE] : [],
  } as Parameters<IExtensionContext['registerGame']>[0]);
  return true;
}

export default main;
