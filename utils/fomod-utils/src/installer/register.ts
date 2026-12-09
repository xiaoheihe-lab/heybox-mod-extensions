import type { IExtensionContext } from 'heybox-mod-api'
import type { FomodApi, FomodDeploymentOptions, FomodStoredState } from '../protocol/types.js'
import { findFomodRoot } from '../security/paths.js'
import { assertSafeXml, assertSupportedXmlFeatures, decodeXmlContent } from '../security/xml.js'
import { parseModuleConfig } from '../parser/module-config.js'
import { parseInfoXml, type FomodInfoMetadata } from '../parser/info.js'
import { asFomodError, FomodError } from './errors.js'
import type { CopyInstruction } from './files.js'
import { runFomod, type ResolvedFomodDependencies } from './run.js'

interface FomodCapableContext extends IExtensionContext {
  api: IExtensionContext['api'] & { util: IExtensionContext['api']['util'] & { fomod: FomodApi } }
}

export type FomodOutputInstruction = CopyInstruction | { type: 'attribute'; key: 'fomod'; value: FomodStoredState }

export interface RegisterFomodInstallerOptions {
  gameId: number | string
  typeId: string
  priority?: number
  modTypePriority?: number
  name?: string
  targetPath?: string | ((game: { gamePath?: string }) => string)
  allowExtendedDependencies?: boolean
  resolveDependencies?: (input: { filePaths: string[]; stagingPath: string }) => Promise<ResolvedFomodDependencies>
  transformInstructions?: (
    instructions: FomodOutputInstruction[],
    context: { archiveFiles: string[]; stagingPath: string; packageRoot: string },
  ) => Promise<Array<Record<string, unknown>>> | Array<Record<string, unknown>>
}

async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value)
  const cryptoApi = (globalThis as any).crypto?.subtle
  if (cryptoApi) {
    const digest = await cryptoApi.digest('SHA-256', bytes)
    return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  }
  throw new FomodError('FOMOD_UNSUPPORTED_FEATURE', 'SHA-256 is unavailable in the extension runtime')
}

export function isFomodPackage(files: string[]): boolean {
  return findFomodRoot(files) !== null
}

export function registerFomodInstaller(contextValue: IExtensionContext, options: RegisterFomodInstallerOptions): void {
  const context = contextValue as FomodCapableContext
  const isTargetGame = (gameId: number | string) => String(gameId) === String(options.gameId)
  const targetPathOption = options.targetPath
  const getTargetPath: (game: { gamePath?: string }) => string = typeof targetPathOption === 'function'
    ? targetPathOption
    : () => targetPathOption || '{gamePath}'
  context.registerModType(options.typeId, options.modTypePriority ?? 1000, isTargetGame, getTargetPath, () => false, {
    name: options.name || 'FOMOD Installer',
  })
  context.registerInstaller(options.typeId, options.priority ?? 100, (files, gameId) => ({
    supported: isTargetGame(gameId) && isFomodPackage(files),
  }), async (files, stagingPath = '', deploymentOptions: any = {}) => {
    const located = findFomodRoot(files)
    if (!located) throw new FomodError('FOMOD_INVALID_CONFIG', 'FOMOD ModuleConfig.xml was not found')
    if (files.some((file) => /(?:^|\/)fomod\/.*\.cs$/i.test(file.replace(/\\/g, '/')))) {
      throw new FomodError('FOMOD_UNSUPPORTED_FEATURE', 'C# scripted FOMOD installers are not supported')
    }
    try {
      const configPhysicalPath = context.api.util.path.join(stagingPath, located.configPath)
      const raw = await context.api.util.fs.readFileAsync(configPhysicalPath)
      const xml = decodeXmlContent(raw as string | Buffer)
      assertSafeXml(xml)
      assertSupportedXmlFeatures(xml, { allowExtendedDependencies: options.allowExtendedDependencies })
      const parsed = await context.api.util.fileParseApi.parseXmlToObject(xml)
      const model = parseModuleConfig(parsed, { allowExtendedDependencies: options.allowExtendedDependencies })
      let info: FomodInfoMetadata | undefined
      const expectedInfoPath = `${located.root ? `${located.root}/` : ''}fomod/info.xml`.toLowerCase()
      const infoPath = files.find((file) => file.replace(/\\/g, '/').toLowerCase() === expectedInfoPath)
      if (infoPath) {
        try {
          const infoRaw = await context.api.util.fs.readFileAsync(context.api.util.path.join(stagingPath, infoPath))
          const infoXml = decodeXmlContent(infoRaw as string | Buffer)
          assertSafeXml(infoXml)
          info = parseInfoXml(await context.api.util.fileParseApi.parseXmlToObject(infoXml))
        } catch (error) {
          console.warn('[FOMOD] Failed to read optional info.xml metadata', error)
        }
      }
      const fomodOptions = (deploymentOptions?.fomod || {}) as FomodDeploymentOptions
      const result = await runFomod({
        model,
        configHash: await sha256(xml),
        archiveFiles: files,
        packageRoot: located.root,
        stagingPath,
        storedState: fomodOptions.storedState,
        forceInteractive: fomodOptions.mode === 'reconfigure',
        reuseOnly: fomodOptions.mode === 'reuse',
        info,
        allowInactiveFileState: options.allowExtendedDependencies === true,
        ...(options.resolveDependencies
          ? { resolveDependencies: (filePaths) => options.resolveDependencies!({ filePaths, stagingPath }) }
          : null),
        api: context.api.util.fomod,
        pathApi: context.api.util.path,
        fsApi: context.api.util.fs,
      })
      const instructions = options.transformInstructions
        ? await options.transformInstructions(result.instructions, { archiveFiles: files, stagingPath, packageRoot: located.root })
        : result.instructions
      return { instructions, modTypeId: options.typeId }
    } catch (error) {
      if (
        (error as { code?: unknown; result?: { code?: unknown } })?.code === 'EXTENSION_REQUIRED_MODS_MISSING'
        || (error as { result?: { code?: unknown } })?.result?.code === 'EXTENSION_REQUIRED_MODS_MISSING'
      ) {
        throw error
      }
      throw asFomodError(error)
    }
  })
}
