import { getIconUrl } from '../art/cozyAssetLoader';
import { audioManager } from '../core/audioManager';
import { story } from '../core/storyLoader';

export interface DialoguePayload {
  speaker: string;
  text: string;
  audio?: string;
  onClose?: () => void;
}

export class DialogueOverlay {
  private root: HTMLElement;
  private el: HTMLElement | null = null;
  private currentAudio: string | undefined;
  private onCloseCb: (() => void) | undefined;

  constructor(root: HTMLElement) {
    this.root = root;
  }

  public isOpen(): boolean {
    return this.el !== null;
  }

  public show(payload: DialoguePayload): void {
    this.close(false);
    this.currentAudio = payload.audio;
    this.onCloseCb = payload.onClose;

    const charInfo = story.characters[payload.speaker];
    const speakerName = charInfo?.name ?? 'Bibo';
    const portraitKey = `portrait_${payload.speaker}`;
    const portraitUrl = getIconUrl(portraitKey) || getIconUrl('portrait_bibo');

    const backdrop = document.createElement('div');
    backdrop.className = 'dialogue-backdrop';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());

    backdrop.innerHTML = `
      <div class="dialogue-box wood-panel">
        <div class="dialogue-portrait">
          <img class="px-icon" src="${portraitUrl}" width="72" height="72" alt="${speakerName}" />
        </div>
        <div class="dialogue-content">
          <div class="dialogue-speaker">${speakerName}</div>
          <div class="dialogue-text">${payload.text}</div>
        </div>
        <div class="dialogue-actions">
          <button class="wood-btn" data-action="repeat" title="Nochmal hören">
            <img class="px-icon" src="${getIconUrl('speaker')}" width="36" height="36" alt="Nochmal" />
          </button>
          <button class="wood-btn green pulse" data-action="ok" title="Weiter">
            <img class="px-icon" src="${getIconUrl('check')}" width="38" height="38" alt="Weiter" />
          </button>
        </div>
      </div>
    `;

    backdrop.querySelector('[data-action="repeat"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      audioManager.playVoice(this.currentAudio, 'high');
    });

    backdrop.querySelector('[data-action="ok"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      audioManager.playSfx('plopp');
      this.close(true);
    });

    this.root.appendChild(backdrop);
    this.el = backdrop;

    if (payload.audio) {
      audioManager.playVoice(payload.audio, 'normal');
    }
  }

  public close(invokeCallback = true): void {
    if (!this.el) return;
    this.el.remove();
    this.el = null;
    const cb = this.onCloseCb;
    this.onCloseCb = undefined;
    if (invokeCallback && cb) cb();
  }
}
