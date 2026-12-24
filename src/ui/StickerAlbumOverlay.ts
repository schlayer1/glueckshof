import { getIconUrl } from '../art/cozyAssetLoader';
import { audioManager } from '../core/audioManager';
import type { GameState } from '../core/gameState';
import {
  STICKER_CATALOG,
  STICKER_CATEGORIES,
  getStickerProgress,
  type StickerCategory,
} from '../core/stickers';

export class StickerAlbumOverlay {
  private root: HTMLElement;
  private el: HTMLElement | null = null;
  private activeCat: 'all' | StickerCategory = 'all';

  constructor(root: HTMLElement) {
    this.root = root;
  }

  public isOpen(): boolean {
    return this.el !== null;
  }

  public show(state: GameState, onClose: () => void): void {
    this.render(state, onClose);
  }

  private render(state: GameState, onClose: () => void): void {
    this.close();
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());

    const prog = getStickerProgress(state);
    const items =
      this.activeCat === 'all'
        ? STICKER_CATALOG
        : STICKER_CATALOG.filter((s) => s.category === this.activeCat);
    const unlockedSet = new Set(state.unlockedStickers ?? []);

    const tabs = STICKER_CATEGORIES.map(
      (cat) => `
        <button
          class="wood-btn ${this.activeCat === cat.id ? 'green' : ''}"
          data-cat="${cat.id}"
          style="font-size:13px; padding:6px 10px;"
        >${cat.label}</button>
      `,
    ).join('');

    const cards = items
      .map((s) => {
        const has = unlockedSet.has(s.id);
        return `
          <div style="
            display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px;
            padding:10px 6px; border-radius:12px; text-align:center;
            border:3px solid ${has ? '#d9981e' : 'rgba(94,54,48,0.28)'};
            background:${has ? '#fff4cc' : 'rgba(240,226,198,0.55)'};
          ">
            ${
              has
                ? `<img class="px-icon" src="${getIconUrl(s.icon)}" width="40" height="40" alt="${s.name}" />`
                : `<div style="width:40px; height:40px; display:flex; align-items:center; justify-content:center; font-size:26px; font-weight:900; color:rgba(94,54,48,0.45);">?</div>`
            }
            <div style="font-size:12px; font-weight:900; color:${has ? '#5e3630' : 'rgba(94,54,48,0.5)'}; line-height:1.15;">
              ${has ? s.name : '???'}
            </div>
          </div>
        `;
      })
      .join('');

    backdrop.innerHTML = `
      <div class="modal-card wood-panel" style="max-width:740px;">
        <div class="modal-header">
          <div style="display:flex; align-items:center; gap:10px;">
            <img class="px-icon" src="${getIconUrl('sticker_album')}" width="40" height="40" alt="Sticker-Album" />
            <div>
              <h2 class="modal-title" style="margin:0;">Mein Sticker-Album</h2>
              <div style="font-size:14px; font-weight:900; color:#8a5a00;">
                ⭐ ${prog.unlocked} / ${prog.total} Sticker gesammelt
              </div>
            </div>
          </div>
          <button class="wood-btn" data-close="1" aria-label="Schließen">✖</button>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:12px;">
          ${tabs}
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(100px, 1fr)); gap:8px; max-height:330px; overflow-y:auto; padding:2px;">
          ${cards}
        </div>
      </div>
    `;

    backdrop.querySelector('[data-close="1"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      audioManager.playSfx('menu_close');
      this.close();
      onClose();
    });

    backdrop.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.activeCat = (btn as HTMLElement).dataset.cat as 'all' | StickerCategory;
        audioManager.playSfx('ui_click');
        this.render(state, onClose);
      });
    });

    this.root.appendChild(backdrop);
    this.el = backdrop;
  }

  public close(): void {
    if (!this.el) return;
    this.el.remove();
    this.el = null;
  }
}
