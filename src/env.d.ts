/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_BATTLE_ENGINE?: string
  readonly VITE_MAP_URL?: string
  readonly VITE_PLAYER_SPRITE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
