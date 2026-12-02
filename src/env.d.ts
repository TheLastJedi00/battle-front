/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_BATTLE_ENGINE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
