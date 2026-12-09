import type { Dependency, TypeDescriptor } from '../model/types.js';
import type { FomodFileState, FomodOptionType } from '../protocol/types.js';
export interface EvaluationState {
    flags: Record<string, string>;
    files: Record<string, FomodFileState>;
    allowInactiveFileState?: boolean;
    gameVersion?: string;
    fommVersion?: string;
    extenderVersions?: Record<string, string>;
}
export declare function compareVersionAtLeast(actual: string | undefined, required: string | undefined): boolean;
export declare function evaluateDependency(dependency: Dependency | undefined, state: EvaluationState): boolean;
export declare function resolveOptionType(descriptor: TypeDescriptor, state: EvaluationState): FomodOptionType;
