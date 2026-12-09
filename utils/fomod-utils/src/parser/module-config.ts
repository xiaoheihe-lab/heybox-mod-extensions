import type { Dependency, FileItem, FomodModel, Group, Option, Order, Step, TypeDescriptor } from '../model/types.js'
import type { FomodGroupType, FomodOptionType } from '../protocol/types.js'
import { normalizeArchivePath } from '../security/paths.js'
import { MAX_OPTIONS } from '../security/xml.js'
import { attr, boolAttr, first, list, text } from './xml-helpers.js'

const OPTION_TYPES = new Set<FomodOptionType>(['Required', 'Recommended', 'Optional', 'NotUsable', 'CouldBeUsable'])
const GROUP_TYPES = new Set<FomodGroupType>(['SelectAny', 'SelectAll', 'SelectExactlyOne', 'SelectAtMostOne', 'SelectAtLeastOne'])
let fileOrder = 0

function parseOrder(value: unknown): Order {
  const order = String(value || 'Explicit') as Order
  return order === 'Ascending' || order === 'Descending' ? order : 'Explicit'
}

function ordered<T extends { name: string }>(items: T[], order: Order): T[] {
  if (order === 'Explicit') return items
  const direction = order === 'Ascending' ? 1 : -1
  return [...items].sort((a, b) => direction * a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
}

export interface ParseModuleConfigOptions {
  allowExtendedDependencies?: boolean
}

function parseDependency(node: any, allowExtendedDependencies: boolean): Dependency {
  if (!node) return { kind: 'all', children: [] }
  const children: Dependency[] = []
  for (const item of list(node.fileDependency)) {
    children.push({
      kind: 'file',
      path: normalizeArchivePath(attr(item, 'file')),
      state: attr(item, 'state', 'Active') as Dependency['state'],
    })
  }
  for (const item of list(node.flagDependency)) {
    children.push({ kind: 'flag', flag: attr(item, 'flag'), value: attr(item, 'value') })
  }
  for (const item of list(node.gameDependency)) {
    const version = attr(item, 'version')
    children.push(allowExtendedDependencies
      ? { kind: 'gameVersion', version }
      : { kind: 'unsupported', feature: `gameDependency ${version}` })
  }
  for (const item of list(node.fommDependency)) {
    const version = attr(item, 'version')
    children.push(allowExtendedDependencies
      ? { kind: 'fommVersion', version }
      : { kind: 'unsupported', feature: `fommDependency ${version}` })
  }
  for (const [tag, extender] of [
    ['foseDependency', 'fose'],
    ['f4seDependency', 'f4se'],
    ['skseDependency', 'skse'],
  ] as const) {
    for (const item of list(node[tag])) {
      const version = attr(item, 'version')
      if (allowExtendedDependencies) {
        children.push({ kind: 'extenderVersion', extender, version })
      }
    }
  }
  for (const item of list(node.dependencies)) children.push(parseDependency(item, allowExtendedDependencies))
  return { kind: attr(node, 'operator', 'And') === 'Or' ? 'any' : 'all', children }
}

function parseFiles(node: any): FileItem[] {
  const output: FileItem[] = []
  for (const kind of ['file', 'folder'] as const) {
    for (const item of list(node?.[kind])) {
      output.push({
        kind,
        source: normalizeArchivePath(attr(item, 'source'), kind === 'folder'),
        destination: normalizeArchivePath(attr(item, 'destination'), true),
        priority: Number(attr(item, 'priority', '0')) || 0,
        alwaysInstall: boolAttr(item, 'alwaysInstall'),
        installIfUsable: boolAttr(item, 'installIfUsable'),
        order: fileOrder++,
      })
    }
  }
  return output
}

function optionType(value: unknown, fallback: FomodOptionType = 'Optional'): FomodOptionType {
  const type = String(value || fallback) as FomodOptionType
  return OPTION_TYPES.has(type) ? type : fallback
}

function parseTypeDescriptor(node: any, allowExtendedDependencies: boolean): TypeDescriptor {
  const direct = first(node?.type)
  if (direct) return { defaultType: optionType(attr(direct, 'name')), patterns: [] }
  const dependencyType = first(node?.dependencyType)
  if (!dependencyType) return { defaultType: 'Optional', patterns: [] }
  const patterns = list(first(dependencyType.patterns)?.pattern).map((pattern: any) => ({
    dependency: parseDependency(first(pattern.dependencies), allowExtendedDependencies),
    type: optionType(attr(first(pattern.type), 'name')),
  }))
  return {
    defaultType: optionType(attr(first(dependencyType.defaultType), 'name')),
    patterns,
  }
}

function parseOption(node: any, stepIndex: number, groupIndex: number, optionIndex: number, allowExtendedDependencies: boolean): Option {
  const flags: Record<string, string> = {}
  for (const flag of list(first(node.conditionFlags)?.flag)) flags[attr(flag, 'name')] = text(flag)
  return {
    id: `s${stepIndex}:g${groupIndex}:o${optionIndex}`,
    name: attr(node, 'name', `Option ${optionIndex + 1}`),
    description: text(first(node.description)) || undefined,
    image: attr(first(node.image), 'path') || undefined,
    files: parseFiles(first(node.files)),
    flags,
    type: parseTypeDescriptor(first(node.typeDescriptor), allowExtendedDependencies),
  }
}

function parseGroup(node: any, stepIndex: number, groupIndex: number, allowExtendedDependencies: boolean): Group {
  const rawType = attr(node, 'type', 'SelectAny') as FomodGroupType
  const options = list(first(node.plugins)?.plugin)
    .map((plugin, optionIndex) => parseOption(plugin, stepIndex, groupIndex, optionIndex, allowExtendedDependencies))
  return {
    id: `s${stepIndex}:g${groupIndex}`,
    name: attr(node, 'name', `Group ${groupIndex + 1}`),
    type: GROUP_TYPES.has(rawType) ? rawType : 'SelectAny',
    options: ordered(options, parseOrder(attr(first(node.plugins), 'order'))),
  }
}

function parseStep(node: any, stepIndex: number, allowExtendedDependencies: boolean): Step {
  const groupsRoot = first(node.optionalFileGroups)
  const groups = list(groupsRoot?.group).map((group, groupIndex) => parseGroup(group, stepIndex, groupIndex, allowExtendedDependencies))
  return {
    id: `s${stepIndex}`,
    name: attr(node, 'name', `Step ${stepIndex + 1}`),
    visible: first(node.visible) ? parseDependency(first(node.visible), allowExtendedDependencies) : undefined,
    groups: ordered(groups, parseOrder(attr(groupsRoot, 'order'))),
  }
}

function collectDependencyPaths(dependency: Dependency | undefined, output: Set<string>): void {
  if (!dependency) return
  if (dependency.kind === 'file' && dependency.path) output.add(dependency.path)
  for (const child of dependency.children || []) collectDependencyPaths(child, output)
}

export function parseModuleConfig(parsed: Record<string, unknown>, options: ParseModuleConfigOptions = {}): FomodModel {
  fileOrder = 0
  const allowExtendedDependencies = options.allowExtendedDependencies === true
  const config = first((parsed as any).config)
  if (!config) throw new Error('FOMOD ModuleConfig.xml does not contain a config root')
  const stepsRoot = first(config.installSteps)
  const steps = list(stepsRoot?.installStep).map((step, index) => parseStep(step, index, allowExtendedDependencies))
  const optionCount = steps.reduce((sum, step) => sum + step.groups.reduce((n, group) => n + group.options.length, 0), 0)
  if (optionCount > MAX_OPTIONS) throw new Error(`FOMOD contains too many options: ${optionCount}`)
  const conditionalFiles = list(first(config.conditionalFileInstalls)?.patterns?.[0]?.pattern).map((pattern: any) => ({
    dependency: parseDependency(first(pattern.dependencies), allowExtendedDependencies),
    files: parseFiles(first(pattern.files)),
  }))
  const model: FomodModel = {
    moduleName: text(first(config.moduleName), 'FOMOD Installer'),
    moduleImage: attr(first(config.moduleImage), 'path') || undefined,
    moduleDependencies: first(config.moduleDependencies)
      ? parseDependency(first(config.moduleDependencies), allowExtendedDependencies)
      : undefined,
    requiredFiles: parseFiles(first(config.requiredInstallFiles)),
    steps: ordered(steps, parseOrder(attr(stepsRoot, 'order'))),
    conditionalFiles,
    allFileDependencyPaths: [],
  }
  const paths = new Set<string>()
  collectDependencyPaths(model.moduleDependencies, paths)
  for (const step of model.steps) {
    collectDependencyPaths(step.visible, paths)
    for (const group of step.groups) {
      for (const option of group.options) {
        for (const pattern of option.type.patterns) collectDependencyPaths(pattern.dependency, paths)
      }
    }
  }
  for (const pattern of model.conditionalFiles) collectDependencyPaths(pattern.dependency, paths)
  model.allFileDependencyPaths = [...paths]
  return model
}
