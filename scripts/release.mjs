// Saca una versión: sube el número en los cuatro package.json, convierte la sección
// "Sin publicar" del CHANGELOG en la nueva versión, y hace el commit y la etiqueta.
// Uso: pnpm release [patch|minor|major]   (por defecto, patch)
// No hace push: después, `git push origin main --tags`.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const PACKAGES = [
  'package.json',
  'apps/web/package.json',
  'apps/admin/package.json',
  'packages/shared/package.json',
]
const kind = process.argv[2] ?? 'patch'

const fail = (message) => {
  console.error(`✖ ${message}`)
  process.exit(1)
}
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()

if (!['patch', 'minor', 'major'].includes(kind)) fail('Usa: pnpm release [patch|minor|major]')
if (git('status', '--porcelain')) {
  fail('Hay cambios sin commitear. Haz commit primero: el commit de release solo lleva la versión y el CHANGELOG.')
}

const current = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version
const [major, minor, patch] = current.split('.').map(Number)
const next =
  kind === 'major'
    ? `${major + 1}.0.0`
    : kind === 'minor'
      ? `${major}.${minor + 1}.0`
      : `${major}.${minor}.${patch + 1}`

// CHANGELOG: "Sin publicar" pasa a ser la nueva versión y queda una "Sin publicar" vacía arriba.
const changelogPath = join(root, 'CHANGELOG.md')
const changelog = readFileSync(changelogPath, 'utf8')
const match = /## Sin publicar(\r?\n)/.exec(changelog)
if (!match) fail('No encuentro la sección "## Sin publicar" en CHANGELOG.md')
const eol = match[1]
const heading = match[0]
const bodyStart = match.index + heading.length
const nextSection = changelog.slice(bodyStart).search(/\r?\n## /)
const body = changelog.slice(bodyStart, nextSection === -1 ? undefined : bodyStart + nextSection)
if (!/^\s*-\s+\S/m.test(body)) fail('"Sin publicar" está vacía: apunta antes qué cambia en esta versión.')

const today = new Date()
const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
writeFileSync(
  changelogPath,
  changelog.slice(0, match.index) + `${heading}${eol}## ${next} — ${date}${eol}` + changelog.slice(bodyStart),
)

for (const file of PACKAGES) {
  const path = join(root, file)
  const text = readFileSync(path, 'utf8')
  const updated = text.replace(/("version":\s*")[^"]+(")/, `$1${next}$2`)
  if (updated === text) fail(`No pude actualizar la versión en ${file}`)
  writeFileSync(path, updated)
}

git('add', 'CHANGELOG.md', ...PACKAGES)
git('commit', '-m', `release: v${next}`)
git('tag', '-a', `v${next}`, '-m', `v${next}`)
console.log(`✔ v${current} → v${next}. Para desplegar: git push origin main --tags`)
