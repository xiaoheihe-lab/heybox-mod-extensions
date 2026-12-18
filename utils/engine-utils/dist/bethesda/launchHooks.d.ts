import type { LoadOrderModSnapshot } from 'heybox-mod-api';
import { type BethesdaLoadOrderController } from './loadOrder.js';
import type { BethesdaGameProfile, BethesdaRuntime } from './types.js';
export interface BethesdaLaunchHookContext {
    readonly appid: number;
    readonly platform: string;
    readonly instanceKey: string;
    readonly gamePath: string;
    readonly mods: LoadOrderModSnapshot[];
    readonly stage: 'before-launch' | 'after-exit';
    readonly outcome?: {
        readonly reason: 'exited' | 'stopped' | 'terminated' | 'failed';
        readonly endedAt?: string;
        readonly durationMs?: number;
    };
}
export declare const BETHESDA_LAUNCH_HOOK_IDS: {
    readonly archiveInvalidation: "bethesda-archive-invalidation";
    readonly loadOrderDeploy: "bethesda-load-order-deploy";
    readonly loadOrderSyncAfterExit: "bethesda-load-order-sync-after-exit";
};
/**
 * 向 Mod 管理器 SDK 注册 Bethesda 游戏的启动前 / 退出后钩子：
 * 1. 启动前校验 INI 宽松文件加载并校准原版归档时间戳；
 * 2. 启动前同步部署 `plugins.txt` 插件加载顺序；
 * 3. 退出后从磁盘回读 `plugins.txt` 变更（如游戏内菜单调整过排序）。
 */
export declare function registerBethesdaLaunchHooks(runtime: BethesdaRuntime, profile: BethesdaGameProfile, resolveGamePath: () => Promise<string | undefined>, loadOrderController?: BethesdaLoadOrderController): void;
