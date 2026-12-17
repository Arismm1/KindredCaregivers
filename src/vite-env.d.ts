/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_TIPS_CONTRACT?: string
  readonly VITE_TIPS_DEPLOY_BLOCK?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
