/// <reference types="vite/client" />

// Fix: Manually define types for import.meta.env to resolve TypeScript errors.
// This is a common workaround when the build environment has trouble locating the
// default Vite client types, and it resolves errors like "Property 'env' does not
// exist on type 'ImportMeta'".
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
