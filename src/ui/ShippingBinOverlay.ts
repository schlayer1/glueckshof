import { getIconUrl } from '../art/cozyAssetLoader';
import { audioManager } from '../core/audioManager';
import { addToShippingBin, getSellPrice, getShippingBinValue, isSellable } from '../core/economy';
import { getItemCount, type GameState } from '../core/gameState';
import { getItemName } from '../core/storyLoader';

export class ShippingBinOverlay {
  private root: HTMLElement;
  private el: HTMLElement | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
  }

  public isOpen(): boolean {
    return this.el !== null;
  }

  public show(state: GameState, onChanged: () => void, onClose: () => void): void {
    this.render(state, onChanged, onClose);
  }

  private render(state: GameState, onChanged: () => void, onClose: () => void): void {
    this.close();
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());

    const sellable = Object.entries(state.inventory)
      .filter(([id, count]) => count > 0 && isSellable(id))
      .sort((a, b) => getSellPrice(b[0]) - getSellPrice(a[0]));

    const binTotal = getShippingBinValue(state);
    const binItems = Object.entries(state.shippingBin).filter(([, c]) => c > 0);

    const cards = sellable.length
      ? sellable
          .map(([id, count]) => {
            const price = getSellPrice(id);
            return `
              <div class="recipe-card" style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding:10px 12px;">
                <div style="display:flex; align-items:center; gap:10px;">
                  <img class="px-icon" src="${getIconUrl(id)}" width="40" height="40" alt="${getItemName(id)}" />
                  <div>
                    <div style="font-weight:900; font-size:16px;">${getItemName(id)} ×${count}</div>
                    <div style="display:flex; align-items:center; gap:4px; font-size:13px; font-weight:800; color:#8a5a00;">
                      <img class="px-icon" src="${getIconUrl('gold')}" width="16" height="16" alt="" />
                      <span>${price} Gold pro Stück</span>
                    </div>
                  </div>
                </div>
                <div style="display:flex; gap:6px;">
                  <button class="wood-btn green" data-ship="${id}" data-qty="1">+1</button>
                  ${count > 1 ? `<button class="wood-btn" data-ship="${id}" data-qty="${count}">Alle</button>` : ''}
                </div>
              </div>
            `;
          })
          .join('')
      : `<div style="text-align:center; padding:18px; background:var(--cream); border:3px solid var(--outline); border-radius:14px; font-weight:800; font-size:16px;">
           Dein Rucksack hat gerade nichts zum Verkaufen.<br/>Ernte Gemüse, angle Fische oder sammle Kristalle!
         </div>`;

    const binPreview = binItems.length
      ? binItems
          .map(
            ([id, count]) =>
              `<span class="task-chip done" style="gap:4px;">
                 <img class="px-icon" src="${getIconUrl(id)}" width="22" height="22" alt="" />×${count}
               </span>`,
          )
          .join('')
      : `<span style="font-size:14px; opacity:0.8; font-weight:700;">Noch leer</span>`;

    backdrop.innerHTML = `
      <div class="modal-card wood-panel" style="max-width:680px;">
        <div class="modal-header">
          <div style="display:flex; align-items:center; gap:10px;">
            <img class="px-icon" src="${getIconUrl('shipping_bin')}" width="40" height="40" alt="Verkaufsbox" />
            <div>
              <h2 class="modal-title" style="margin:0;">Verkaufsbox</h2>
              <div style="font-size:13px; font-weight:800; opacity:0.85;">Wird abends geleert und zahlt Gold aus!</div>
            </div>
          </div>
          <button class="wood-btn" data-close="1" aria-label="Schließen">✖</button>
        </div>
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; padding:10px 12px; margin-bottom:12px; background:#fff2c6; border:3px solid #d9981e; border-radius:12px;">
          <div style="display:flex; align-items:center; flex-wrap:wrap; gap:6px;">
            <strong style="font-size:14px;">Heute drin:</strong> ${binPreview}
          </div>
          <div style="font-weight:900; font-size:18px; color:#7a4a00; display:flex; align-items:center; gap:6px;">
            <img class="px-icon" src="${getIconUrl('gold')}" width="22" height="22" alt="" />
            +${binTotal} Gold
          </div>
        </div>
        <div class="recipe-list" style="max-height:310px; overflow-y:auto;">${cards}</div>
      </div>
    `;

    backdrop.querySelector('[data-close="1"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      audioManager.playSfx('menu_close');
      this.close();
      onClose();
    });

    backdrop.querySelectorAll('[data-ship]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = (btn as HTMLElement).dataset.ship!;
        const qty = Math.min(getItemCount(state, id), Number((btn as HTMLElement).dataset.qty || 1));
        if (addToShippingBin(state, id, qty)) {
          audioManager.playSfx('sell_coins');
          onChanged();
          this.render(state, onChanged, onClose);
        }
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
