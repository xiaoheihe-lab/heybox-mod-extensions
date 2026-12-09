import type { Dependency, TypeDescriptor } from '../model/types.js'
import type { FomodFileState, FomodOptionType } from '../protocol/types.js'

export interface EvaluationState {
  flags: Record<string, string>
  files: Record<string, FomodFileState>
  allowInactiveFileState?: boolean
  gameVersion?: string
  fommVersion?: string
  extenderVersions?: Record<string, string>
}

export function compareVersionAtLeast(actual: string | undefined, required: string | undefined): boolean {
  const req = String(required || '').trim()
  if (!req) return true
  const cur = String(actual || '').trim()
  if (!cur) return true
  const parse = (value: string) => value.split(/[^0-9]+/).filter(Boolean).map(Number)
  const left = parse(cur)
  const right = parse(req)
  if (right.length === 0) return true
  if (left.length === 0) return true
  const len = Math.max(left.length, right.length)
  for (let i = 0; i < len; i += 1) {
    const a = left[i] ?? 0
    const b = right[i] ?? 0
    if (a !== b) return a > b
  }
  return true
}

function lookupFileState(files: Record<string, FomodFileState>, targetPath: string): FomodFileState {
  if (Object.prototype.hasOwnProperty.call(files, targetPath)) return files[targetPath]
  const lowered = targetPath.toLowerCase()
  for (const [key, value] of Object.entries(files)) {
    if (key.toLowerCase() === lowered) return value
  }
  return 'Missing'
}

export function evaluateDependency(dependency: Dependency | undefined, state: EvaluationState): boolean {
  if (!dependency) return true
  switch (dependency.kind) {
    case 'all': return (dependency.children || []).every((child) => evaluateDependency(child, state))
    case 'any': return (dependency.children || []).some((child) => evaluateDependency(child, state))
    case 'flag': return state.flags[dependency.flag || ''] === String(dependency.value ?? '')
    case 'file': {
      const expected = dependency.state || 'Active'
      if (expected === 'Inactive' && !state.allowInactiveFileState) {
        const error = new Error('Unsupported FOMOD feature: fileDependency Inactive state') as Error & { code?: string }
        error.code = 'FOMOD_UNSUPPORTED_FEATURE'
        throw error
      }
      return lookupFileState(state.files, dependency.path || '') === expected
    }
    case 'gameVersion':
      return compareVersionAtLeast(state.gameVersion, dependency.version)
    case 'fommVersion':
      return compareVersionAtLeast(state.fommVersion, dependency.version)
    case 'extenderVersion': {
      if (state.extenderVersions === undefined) return true
      const kind = String(dependency.extender || '').toLowerCase()
      const actual = state.extenderVersions[kind]
      if (!actual) return false
      return compareVersionAtLeast(actual, dependency.version)
    }
    case 'unsupported': {
      const error = new Error(`Unsupported FOMOD feature: ${dependency.feature || 'unknown dependency'}`) as Error & { code?: string }
      error.code = 'FOMOD_UNSUPPORTED_FEATURE'
      throw error
    }
  }
}

export function resolveOptionType(descriptor: TypeDescriptor, state: EvaluationState): FomodOptionType {
  for (const pattern of descriptor.patterns) {
    if (evaluateDependency(pattern.dependency, state)) return pattern.type
  }
  return descriptor.defaultType
}
