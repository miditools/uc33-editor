/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_STORAGE_MODE?: 'local' | 'web';
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
