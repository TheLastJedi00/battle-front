import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const REPO_URL = 'https://github.com/rh-hideout/pokeemerald-expansion.git'
const DEFAULT_VENDOR_DIR = resolve('vendor/pokeemerald-expansion')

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
    console.log(`Cloning ${REPO_URL} into ${DEFAULT_VENDOR_DIR} (shallow --depth 1)...`)
    execFileSync('git', ['clone', '--depth', '1', REPO_URL, DEFAULT_VENDOR_DIR], {
      stdio: 'inherit',
    })
  }

  validateRepo(DEFAULT_VENDOR_DIR)
  return DEFAULT_VENDOR_DIR
}
