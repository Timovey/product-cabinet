import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const tsconfigFiles = ['tsconfig.app.json', 'tsconfig.node.json']
const scanRoots = ['src', 'scripts']
const extraFiles = ['vite.config.ts', 'vitest.config.ts']
const sourceExtensions = new Set(['.ts', '.vue', '.mts', '.cts'])

function runNode(scriptPath, args) {
  const result = spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: root,
    encoding: 'utf8',
  })

  if (result.status !== 0) {
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim()
    throw new Error(output || `${scriptPath} ${args.join(' ')} failed`)
  }

  return result.stdout ?? ''
}

function readResolvedConfig(configFile) {
  const output = runNode(join(root, 'node_modules/typescript/bin/tsc'), [
    '--showConfig',
    '-p',
    configFile,
  ])
  return JSON.parse(output)
}

function checkTsconfigs() {
  const errors = []

  for (const configFile of tsconfigFiles) {
    const resolved = readResolvedConfig(configFile)
    const options = resolved.compilerOptions ?? {}

    if (options.strict !== true) {
      errors.push(`${configFile}: нужен "strict": true`)
    }
    if (options.noImplicitAny !== true) {
      errors.push(`${configFile}: нужен "noImplicitAny": true`)
    }
    if (options.noUncheckedIndexedAccess !== true) {
      errors.push(`${configFile}: нужен "noUncheckedIndexedAccess": true`)
    }
    if (options.exactOptionalPropertyTypes !== true) {
      errors.push(`${configFile}: нужен "exactOptionalPropertyTypes": true`)
    }
    if (options.verbatimModuleSyntax === true || options.verbatimModuleSyntax === false) {
      if (options.verbatimModuleSyntax !== true) {
        errors.push(`${configFile}: нужен "verbatimModuleSyntax": true`)
      }
    }
    if (options.isolatedModules === true || options.isolatedModules === false) {
      if (options.isolatedModules !== true) {
        errors.push(`${configFile}: нужен "isolatedModules": true`)
      }
    }
  }

  return errors
}

function walk(dir) {
  const entries = readdirSync(dir, { withFileTypes: true })
  const files = []

  for (const entry of entries) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...walk(path))
      continue
    }

    const extension = entry.name.slice(entry.name.lastIndexOf('.'))
    if (sourceExtensions.has(extension) || entry.name.endsWith('.mjs')) {
      files.push(path)
    }
  }

  return files
}

function collectSourceFiles() {
  const files = extraFiles.map((file) => join(root, file))
  for (const dir of scanRoots) {
    files.push(...walk(join(root, dir)))
  }
  return files
}

function scriptKindFor(filePath) {
  if (filePath.endsWith('.tsx')) return ts.ScriptKind.TSX
  if (filePath.endsWith('.mjs') || filePath.endsWith('.js')) return ts.ScriptKind.JS
  return ts.ScriptKind.TS
}

function hasAllowAny(lines, lineIndex) {
  const current = lines[lineIndex] ?? ''
  const previous = lines[lineIndex - 1] ?? ''
  return current.includes('allow-any:') || previous.includes('allow-any:')
}

function collectAnyFromSource(input) {
  const findings = []
  const sourceFile = ts.createSourceFile(
    input.fileName,
    input.source,
    ts.ScriptTarget.Latest,
    true,
    input.scriptKind,
  )
  const lines = input.original.split(/\r?\n/)

  function visit(node) {
    if (node.kind === ts.SyntaxKind.AnyKeyword) {
      const position = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile))
      const lineIndex = position.line + input.lineOffset
      if (!hasAllowAny(lines, lineIndex)) {
        findings.push(
          `${input.relativePath}:${lineIndex + 1}: найден тип any. Используйте unknown или конкретный тип. Исключение только с комментарием allow-any: причина.`,
        )
      }
    }
    ts.forEachChild(node, visit)
  }

  visit(sourceFile)
  return findings
}

function vueScriptBlocks(source) {
  const blocks = []
  const scriptPattern = /<script\b[^>]*>([\s\S]*?)<\/script>/gi

  for (const match of source.matchAll(scriptPattern)) {
    const openTag = match[0].match(/^<script\b[^>]*>/i)?.[0] ?? ''
    const contentStart = (match.index ?? 0) + openTag.length
    const lineOffset = source.slice(0, contentStart).split(/\r?\n/).length - 1
    blocks.push({ source: match[1] ?? '', lineOffset })
  }

  return blocks
}

function findAnyUsages() {
  const findings = []

  for (const filePath of collectSourceFiles()) {
    const original = readFileSync(filePath, 'utf8')
    const relativePath = relative(root, filePath).replaceAll('\\', '/')

    if (filePath.endsWith('.vue')) {
      for (const block of vueScriptBlocks(original)) {
        findings.push(
          ...collectAnyFromSource({
            fileName: filePath,
            source: block.source,
            original,
            relativePath,
            lineOffset: block.lineOffset,
            scriptKind: ts.ScriptKind.TS,
          }),
        )
      }
      continue
    }

    findings.push(
      ...collectAnyFromSource({
        fileName: filePath,
        source: original,
        original,
        relativePath,
        lineOffset: 0,
        scriptKind: scriptKindFor(filePath),
      }),
    )
  }

  return findings
}

const errors = [...checkTsconfigs(), ...findAnyUsages()]

if (errors.length > 0) {
  console.error('Проверка типов не прошла:')
  for (const error of errors) console.error(`- ${error}`)
  process.exit(1)
}

runNode(join(root, 'node_modules/vue-tsc/bin/vue-tsc.js'), ['-b', '--pretty', 'false'])
console.log(
  'Проверка типов прошла: strict, noImplicitAny, noUncheckedIndexedAccess, exactOptionalPropertyTypes, verbatimModuleSyntax и isolatedModules (если заданы) включены, явного any нет.',
)
