import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const REPO_URL = 'https://github.com/rh-hideout/pokeemerald-expansion.git'
const DEFAULT_VENDOR_DIR = resolve('vendor/pokeemerald-expansion')

/**
 * Upstream commit the generated assets are built from. Pinned so CI/Vercel builds are
 * reproducible: upstream map/tileset edits never change the deploy silently.
 * Override with POKEEMERALD_REF (commit SHA, branch or tag).
 */
export const POKEEMERALD_DEFAULT_REF = '01abcebe1054d2846f0d2af2d1b18cd1697ab964'

export function resolvePokeemeraldRef(env: Record<string, string | undefined>): string {
  return env.POKEEMERALD_REF?.trim() || POKEEMERALD_DEFAULT_REF
}

/** Shallow clone of a single ref (works for commit SHAs, unlike `git clone --branch`). */
export function pinnedCloneCommands(
  url: string,
  dir: string,
  ref: string,
): [string, string[]][] {
  return [
    ['git', ['init', '-q', dir]],
    ['git', ['-C', dir, 'remote', 'add', 'origin', url]],
    ['git', ['-C', dir, 'fetch', '-q', '--depth', '1', 'origin', ref]],
    ['git', ['-C', dir, 'checkout', '-q', 'FETCH_HEAD']],
  ]
}

function validateRepo(repoDir: string): void {
  const layoutsPath = resolve(repoDir, 'data/layouts/layouts.json')
  const westMapPath = resolve(repoDir, 'data/maps/BattleFrontier_OutsideWest/map.json')
  const eastMapPath = resolve(repoDir, 'data/maps/BattleFrontier_OutsideEast/map.json')

  if (!existsSync(layoutsPath) || !existsSync(westMapPath) || !existsSync(eastMapPath)) {
    throw new Error(
      `Invalid pokeemerald-expansion directory at "${repoDir}". Expected data/layouts/layouts.json and BattleFrontier_Outside{West,East}/map.json.`,
    )
  }
}

export function ensurePokeemeraldRepo(): string {
  const envDir = process.env.POKEEMERALD_DIR?.trim()
  if (envDir) {
    const resolved = resolve(envDir)
    validateRepo(resolved)
    return resolved
  }

  if (!existsSync(DEFAULT_VENDOR_DIR)) {
    mkdirSync(dirname(DEFAULT_VENDOR_DIR), { recursive: true })
    const ref = resolvePokeemeraldRef(process.env)
    console.log(`Cloning ${REPO_URL}@${ref} into ${DEFAULT_VENDOR_DIR} (shallow --depth 1)...`)
    for (const [cmd, args] of pinnedCloneCommands(REPO_URL, DEFAULT_VENDOR_DIR, ref)) {
      execFileSync(cmd, args, { stdio: 'inherit' })
    }
  }

  validateRepo(DEFAULT_VENDOR_DIR)
  return DEFAULT_VENDOR_DIR
}
