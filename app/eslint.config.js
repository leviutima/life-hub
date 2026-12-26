const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const boundaries = require('eslint-plugin-boundaries');

const LAYERS = ['app', 'pages', 'widgets', 'features', 'entities', 'shared'];

function allowedTargets(layer) {
  return LAYERS.slice(LAYERS.indexOf(layer));
}

module.exports = defineConfig([
  { ignores: ['dist/**', 'android/**', '.expo/**'] },
  ...expoConfig,
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'import/resolver': {
        typescript: { project: './tsconfig.json' },
        node: true,
      },
      'boundaries/elements': [
        { type: 'app', pattern: 'src/app/**', partialMatch: false },
        ...LAYERS.filter((type) => type !== 'app').map((type) => ({
          type,
          pattern: `src/${type}/*`,
        })),
      ],
    },
    rules: {
      'boundaries/dependencies': [
        2,
        {
          default: 'disallow',
          policies: LAYERS.map((layer) => ({
            from: { element: { types: layer } },
            allow: {
              to: { element: { types: { anyOf: allowedTargets(layer) } } },
            },
          })),
        },
      ],
    },
  },
]);
