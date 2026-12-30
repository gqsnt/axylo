/**
 * The projects tests/consumers/run.mjs installs: every example as it is, and the framework examples again at the
 * oldest versions the peer ranges accept (and at the other supported major).
 *
 * `packages` is what the documentation tells a reader to install. `versions` replaces dependency versions, and
 * `sources` rewrites files where a framework's entry points moved between majors.
 */
export const consumers = [
  { example: 'vanilla', packages: ['axylo'] },
  { example: 'react', packages: ['axylo', '@axylo/react'] },
  { example: 'vue', packages: ['axylo', '@axylo/vue'] },
  { example: 'svelte', packages: ['axylo', '@axylo/svelte'] },
  { example: 'solid', packages: ['axylo', '@axylo/solid'] },
  { example: 'preact', packages: ['axylo', '@axylo/preact'] },
  { example: 'web-component', packages: ['axylo', '@axylo/web-components'] },
  { example: 'ssr', packages: ['axylo', '@axylo/ssr'] },
  {
    example: 'react', name: 'react 18', packages: ['axylo', '@axylo/react'],
    versions: { react: '18.0.0', 'react-dom': '18.0.0', '@types/react': '18.0.0', '@types/react-dom': '18.0.0' },
  },
  { example: 'vue', name: 'vue 3.3', packages: ['axylo', '@axylo/vue'], versions: { vue: '3.3.0' } },
  {
    example: 'svelte', name: 'svelte 5.0', packages: ['axylo', '@axylo/svelte'],
    versions: { svelte: '5.0.0', '@sveltejs/vite-plugin-svelte': '^5.0.0', vite: '^6.0.0' },
  },
  { example: 'solid', name: 'solid 1.8', packages: ['axylo', '@axylo/solid'], versions: { 'solid-js': '1.8.0' } },
  {
    example: 'solid', name: 'solid 2', packages: ['axylo', '@axylo/solid'],
    versions: { 'solid-js': '^2.0.0', '@solidjs/web': '^2.0.0', 'vite-plugin-solid': '3.0.0-next.27' },
    sources: [
      ['src/main.tsx', 'solid-js/web', '@solidjs/web'],
      ['tsconfig.json', '"jsxImportSource": "solid-js"', '"jsxImportSource": "@solidjs/web"'],
    ],
  },
  { example: 'preact', name: 'preact 10', packages: ['axylo', '@axylo/preact'], versions: { preact: '10.19.0' } },
];
