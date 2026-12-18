import type { LoadOrderModSnapshot } from 'heybox-mod-api'
import { backdateVanillaArchives, ensureBethesdaArchiveInvalidation } from './ini.js'
import { BETHESDA_LOAD_ORDER_PROVIDER_ID, type BethesdaLoadOrderController } from './loadOrder.js'
import type { BethesdaGameProfile, BethesdaRuntime } from './types.js'

export interface BethesdaLaunchHookContext {
  readonly appid: number
  readonly platform: string
  readonly instanceKey: string
  readonly gamePath: string
  readonly mods: LoadOrderModSnapshot[]
  readonly stage: 'before-launch' | 'after-exit'
  readonly outcome?: {
    readonly reason: 'exited' | 'stopped' | 'terminated' | 'failed'
    readonly endedAt?: string
    readonly durationMs?: number
  }
}

export const BETHESDA_LAUNCH_HOOK_IDS = {
  archiveInvalidation: 'bethesda-archive-invalidation',
  loadOrderDeploy: 'bethesda-load-order-deploy',
  loadOrderSyncAfterExit: 'bethesda-load-order-sync-after-exit',
} as const

/**
 * 向 Mod 管理器 SDK 注册 Bethesda 游戏的启动前 / 退出后钩子：
 * 1. 启动前校验 INI 宽松文件加载并校准原版归档时间戳；
 * 2. 启动前同步部署 `plugins.txt` 插件加载顺序；
 * 3. 退出后从磁盘回读 `plugins.txt` 变更（如游戏内菜单调整过排序）。
 */
export function registerBethesdaLaunchHooks(
  runtime: BethesdaRuntime,
  profile: BethesdaGameProfile,
  resolveGamePath: () => Promise<string | undefined>,
  loadOrderController?: BethesdaLoadOrderController,
): void {
  if (typeof runtime.registerGameLaunchHook !== 'function') return

  runtime.registerGameLaunchHook({
    id: BETHESDA_LAUNCH_HOOK_IDS.archiveInvalidation,
    title: '校验 INI 宽松文件加载与原版归档时间',
    description: `游戏启动前自动检查并补齐 ${profile.archiveInvalidationIni} 的宽松文件加载配置，同时校准原版 ${profile.archiveExtension} 归档时间戳，避免贴图与脚本模组不生效。`,
    stage: 'before-launch',
    defaultEnabled: true,
    order: 10,
    run: async (ctx: BethesdaLaunchHookContext) => {
      const gamePath = ctx.gamePath || (await resolveGamePath())
      if (!gamePath) return
      await ensureBethesdaArchiveInvalidation(profile, gamePath)
      await backdateVanillaArchives(profile, gamePath)
    },
  })

  runtime.registerGameLaunchHook({
    id: BETHESDA_LAUNCH_HOOK_IDS.loadOrderDeploy,
    title: '同步插件加载顺序（plugins.txt）',
    description: '游戏启动前自动将当前已启用的 ESP/ESM/ESL 模组排序写入 plugins.txt，防止游戏启动器或外部工具改动导致排序失效。',
    stage: 'before-launch',
    defaultEnabled: true,
    order: 20,
    run: async () => {
      await runtime.api.loadOrder.deploy(BETHESDA_LOAD_ORDER_PROVIDER_ID)
    },
  })

  runtime.registerGameLaunchHook({
    id: BETHESDA_LAUNCH_HOOK_IDS.loadOrderSyncAfterExit,
    title: '退出后回读插件加载顺序',
    description: '游戏退出后自动从本地 plugins.txt 同步回读顺序变化（例如在游戏内模组菜单调整过排序），保持管理器状态一致。',
    stage: 'after-exit',
    defaultEnabled: true,
    order: 10,
    run: async () => {
      if (loadOrderController) {
        await loadOrderController.syncFromDisk()
      } else {
        await runtime.api.loadOrder.deploy(BETHESDA_LOAD_ORDER_PROVIDER_ID)
      }
    },
  })
}
