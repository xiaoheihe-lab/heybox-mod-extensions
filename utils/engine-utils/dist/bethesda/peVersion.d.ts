/**
 * Pure-JS PE32/PE32+ VS_FIXEDFILEINFO FileVersion extractor (zero native dependencies).
 */
export declare function parsePeFileVersionBuffer(buf: Buffer): string | undefined;
export declare function readPeFileVersion(filePath: string): Promise<string | undefined>;
export interface DetectedScriptExtenderDll {
    dllName: string;
    targetGameVersion: string;
}
/**
 * Finds installed xSE runtime DLLs (e.g. `skse64_1_6_1170.dll`, `f4se_1_10_984.dll`)
 * and extracts the game runtime version they were compiled for.
 */
export declare function detectInstalledScriptExtenderDlls(gamePath: string, dllPrefix: string): Promise<DetectedScriptExtenderDll[]>;
export declare function gameVersionsMatch(exeVersion: string, dllTargetVersion: string): boolean;
export declare function readInstalledScriptExtenderVersion(gamePath: string, loaderExe: string): Promise<string | undefined>;
