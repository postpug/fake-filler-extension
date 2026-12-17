/**
 * Cross-browser adapter for opening the Live Inbox panel:
 * - Chromium (Chrome, Brave, Edge): `chrome.sidePanel.open({ windowId })`
 * - Firefox: `browser.sidebarAction.open()`
 * - Fallback: opens `sidepanel.html` in a new tab if panel APIs are unavailable.
 */
export async function openLiveInboxPanel(): Promise<void> {
  try {
    const g = globalThis as unknown as {
      chrome?: {
        sidePanel?: {
          open?: (opts: { windowId?: number }) => Promise<void>;
        };
      };
      browser?: {
        sidebarAction?: {
          open?: () => Promise<void>;
        };
      };
    };

    if (g.chrome?.sidePanel?.open) {
      const currentWindow = await browser.windows.getCurrent();
      if (typeof currentWindow.id === 'number') {
        await g.chrome.sidePanel.open({ windowId: currentWindow.id });
        return;
      }
    }

    if (g.browser?.sidebarAction?.open) {
      await g.browser.sidebarAction.open();
      return;
    }
  } catch {
    // Fall back to opening the sidepanel page in a regular browser tab
  }

  const url = browser.runtime.getURL('/sidepanel.html');
  await browser.tabs.create({ url });
}
