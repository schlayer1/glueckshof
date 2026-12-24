import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

export interface NativeLifecycleHandlers {
  onBeforeBackground: () => void;
  onResumeForeground: () => void;
  onBackButton: () => boolean;
}

let activeHandlers: NativeLifecycleHandlers | null = null;
let bridgeRegistered = false;

export function registerNativeHandlers(handlers: NativeLifecycleHandlers | null): void {
  activeHandlers = handlers;
}

export function initNativeBridge(): void {
  if (bridgeRegistered) return;
  bridgeRegistered = true;

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        activeHandlers?.onBeforeBackground();
      } else {
        activeHandlers?.onResumeForeground();
      }
    });
  }

  if (!Capacitor.isNativePlatform()) return;

  void App.addListener('appStateChange', ({ isActive }) => {
    if (!isActive) {
      activeHandlers?.onBeforeBackground();
    } else {
      activeHandlers?.onResumeForeground();
    }
  });

  void App.addListener('backButton', () => {
    const handled = activeHandlers?.onBackButton() ?? false;
    if (!handled) {
      activeHandlers?.onBeforeBackground();
      void App.minimizeApp();
    }
  });
}
