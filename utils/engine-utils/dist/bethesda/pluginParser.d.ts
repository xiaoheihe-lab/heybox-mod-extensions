import type { BethesdaPluginHeader } from './types.js';
/**
 * Pure-JS TES4 binary header parser for Skyrim LE, Skyrim SE/AE, and Fallout 4
 * `.esm` / `.esp` / `.esl` plugins (zero native dependencies).
 */
export declare function parseBethesdaPluginBuffer(buf: Buffer, fileName: string, supportsEsl: boolean): BethesdaPluginHeader;
export declare function parseBethesdaPluginHeader(filePath: string, supportsEsl: boolean): Promise<BethesdaPluginHeader>;
