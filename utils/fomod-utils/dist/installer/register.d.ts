import type { IExtensionContext } from 'heybox-mod-api';
import type { FomodStoredState } from '../protocol/types.js';
import type { CopyInstruction } from './files.js';
import { type ResolvedFomodDependencies } from './run.js';
export type FomodOutputInstruction = CopyInstruction | {
    type: 'attribute';
    key: 'fomod';
    value: FomodStoredState;
};
export interface RegisterFomodInstallerOptions {
    gameId: number | string;
    typeId: string;
    priority?: number;
    modTypePriority?: number;
    name?: string;
    targetPath?: string | ((game: {
        gamePath?: string;
    }) => string);
    allowExtendedDependencies?: boolean;
    resolveDependencies?: (input: {
        filePaths: string[];
        stagingPath: string;
    }) => Promise<ResolvedFomodDependencies>;
    transformInstructions?: (instructions: FomodOutputInstruction[], context: {
        archiveFiles: string[];
        stagingPath: string;
        packageRoot: string;
    }) => Promise<Array<Record<string, unknown>>> | Array<Record<string, unknown>>;
}
export declare function isFomodPackage(files: string[]): boolean;
export declare function registerFomodInstaller(contextValue: IExtensionContext, options: RegisterFomodInstallerOptions): void;
