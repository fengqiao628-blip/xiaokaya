import { createServer, build } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'node:path'
import { mkdir, copyFile, writeFile } from 'node:fs/promises'

export async function buildDuckCommerceFixture() {
  const root = resolve(import.meta.dirname, '..'),
    fixtureRoot = resolve(root, '.runtime/midautumn-duck-v2/main-fixture')
  await build({
    configFile: false,
    root,
    logLevel: 'warn',
    build: {
      ssr: resolve(root, 'tests/fixtures/midautumn-duck-main.ts'),
      outDir: resolve(fixtureRoot, 'out/main'),
      emptyOutDir: true,
      rollupOptions: {
        external: ['electron'],
        output: { format: 'cjs', entryFileNames: 'index.cjs' },
      },
    },
  })
  await mkdir(resolve(fixtureRoot, 'out/preload'), { recursive: true })
  await copyFile(
    resolve(root, 'out/preload/index.cjs'),
    resolve(fixtureRoot, 'out/preload/index.cjs'),
  )
  await writeFile(
    resolve(fixtureRoot, 'package.json'),
    JSON.stringify({
      name: 'xiaokaoya-duck-test-fixture',
      version: '0.10.2',
      main: 'out/main/index.cjs',
    }),
  )
  return fixtureRoot
}

/** Local test harness only. Neither this entry nor its commerce fixture is in normal builds. */
export async function startDuckTrialServer() {
  const root = resolve(import.meta.dirname, '..'),
    entry = resolve(root, 'tests/fixtures/midautumn-duck-entry.ts').replaceAll('\\', '/')
  const server = await createServer({
    configFile: false,
    root: resolve(root, 'src/renderer'),
    publicDir: resolve(root, 'public'),
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'isolated-midautumn-duck-fixture',
        transformIndexHtml: {
          order: 'pre',
          handler: (html) => html.replace('src="/src/main.tsx"', `src="/@fs/${entry}"`),
        },
      },
    ],
    server: { host: '127.0.0.1', port: 0, fs: { allow: [root] } },
  })
  await server.listen()
  return { server, url: server.resolvedUrls.local[0] }
}
