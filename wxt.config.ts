import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  vite: () => ({
    plugins: [tailwindcss() as unknown as never],
  }),
  manifest: ({ browser }) => {
    const baseManifest: Record<string, unknown> = {
      name: 'PostPug Fake Filler',
      short_name: 'PostPug Filler',
      description:
        'Fill test forms with realistic personas and receive triggered emails directly in your PostPug Sandbox Inbox.',
      permissions: ['activeTab', 'scripting', 'storage', 'contextMenus', 'notifications'],
      host_permissions: ['https://api.postpug.io/*'],
      commands: {
        'fill-form': {
          suggested_key: {
            default: 'Alt+Shift+F',
            mac: 'Alt+Shift+F',
          },
          description: 'Fill all form fields on the active page with a PostPug test persona',
        },
      },
      icons: {
        16: 'icon/16.png',
        32: 'icon/32.png',
        48: 'icon/48.png',
        96: 'icon/96.png',
        128: 'icon/128.png',
      },
    };

    if (browser === 'firefox') {
      baseManifest.browser_specific_settings = {
        gecko: {
          id: 'fake-filler@postpug.io',
          strict_min_version: '128.0',
          data_collection_permissions: {
            required: ['none'],
          },
        },
      };
    }

    return baseManifest;
  },
});
