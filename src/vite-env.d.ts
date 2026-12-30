/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ENVIRONMENT?: string;
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** Literal boolean injected by vite.config.ts `define` (see lib/environment.ts). */
declare const __PG_NON_PRODUCTION_BUILD__: boolean;
