import type { FomodModel } from '../model/types.js';
export interface ParseModuleConfigOptions {
    allowExtendedDependencies?: boolean;
}
export declare function parseModuleConfig(parsed: Record<string, unknown>, options?: ParseModuleConfigOptions): FomodModel;
