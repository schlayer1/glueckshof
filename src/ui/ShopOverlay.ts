import { getIconUrl } from '../art/cozyAssetLoader';
import { audioManager } from '../core/audioManager';
import {
  FURNITURE_CATALOG,
  HOUSE_UPGRADES,
  canPurchaseFurniture,
  canPurchaseHouseUpgrade,
  purchaseFurniture,
  purchaseHouseUpgrade,
} from '../core/economy';
import { getItemCount, type GameState } from '../core/gameState';
import { getItemName } from '../core/storyLoader';

export class ShopOverlay {
  private root: HTMLElement;
  private el: HTMLElement | null = null;
  private tab: 'house' | 'deco' = 'house';

  constructor(root: HTMLElement) {
    this.root = root;
  }

  public isOpen(): boolean {
    return this.el !== null;
  }

  public show(
    state: GameState,
    onBought: (kind: 'house' | 'deco', id: string) => void,
    onClose: () => void,
  ): void {
    this.render(state, onBought, onClose);
  }

  private render(
    state: GameState,
    onBought: (kind: 'house' | 'deco', id: string) => void,
    onClose: () => void,
  ): void {
    this.close();
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());

    let bodyHtml = '';
    if (this.tab === 'house') {
      bodyHtml = HOUSE_UPGRADES.map((u) => {
        const owned = state.houseLevel >= u.level;
        const locked = state.houseLevel < u.level - 1;
        const canBuy = canPurchaseHouseUpgrade(state, u.level);
        const reqs = u.items
          .map((req) => {
            const have = getItemCount(state, req.item);
            return `<span class="task-chip ${have >= req.count ? 'done' : ''}">
              <img class="px-icon" src="${getIconUrl(req.item)}" width="22" height="22" alt="" />${have}/${req.count}
            </span>`;
          })
          .join('');
        return `
          <div class="recipe-card" style="background:${owned ? '#d7f5c4' : 'var(--cream)'}; padding:12px;">
            <div style="display:flex; align-items:center; gap:12px;">
              <img class="px-icon" src="${getIconUrl(u.icon)}" width="56" height="56" alt="${u.name}" />
              <div style="flex:1;">
                <div style="font-weight:900; font-size:18px;">${owned ? '✓ ' : ''}Stufe ${u.level}: ${u.name}</div>
                <div style="font-size:13px; font-weight:700; opacity:0.85; margin-bottom:6px;">${u.desc}</div>
                ${
                  owned
                    ? `<strong style="color:#2d6e1e;">Schon gebaut!</strong>`
                    : `<div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center;">
                         <span class="task-chip ${state.gold >= u.gold ? 'done' : ''}">
                           <img class="px-icon" src="${getIconUrl('gold')}" width="20" height="20" alt="" />${u.gold}
                         </span>
                         ${reqs}
                       </div>`
                }
              </div>
              ${
                owned
                  ? ''
                  : `<button class="wood-btn ${canBuy ? 'green pulse' : ''}" data-buy-house="${u.level}" ${locked || !canBuy ? 'style="opacity:0.55;"' : ''}>
                       ${locked ? 'Erst Stufe 2' : 'Ausbauen!'}
                     </button>`
              }
            </div>
          </div>
        `;
      }).join('');
    } else {
      bodyHtml = FURNITURE_CATALOG.map((f) => {
        const owned = state.ownedFurniture.includes(f.id);
        const canBuy = canPurchaseFurniture(state, f.id);
        return `
          <div class="recipe-card" style="background:${owned ? '#d7f5c4' : 'var(--cream)'}; padding:10px 12px;">
            <div style="display:flex; align-items:center; gap:12px;">
              <img class="px-icon" src="${getIconUrl(f.icon)}" width="48" height="48" alt="${f.name}" />
              <div style="flex:1;">
                <div style="font-weight:900; font-size:17px;">${owned ? '✓ ' : ''}${f.name}</div>
                <div style="font-size:13px; font-weight:700; opacity:0.85;">${f.desc}</div>
              </div>
              ${
                owned
                  ? `<strong style="color:#2d6e1e;">Im Haus!</strong>`
                  : `<button class="wood-btn ${canBuy ? 'green pulse' : ''}" data-buy-deco="${f.id}" style="display:inline-flex; align-items:center; gap:4px;${canBuy ? '' : ' opacity:0.55;'}">
                       <img class="px-icon" src="${getIconUrl('gold')}" width="18" height="18" alt="" /><span>${f.gold}</span>
                     </button>`
              }
            </div>
          </div>
        `;
      }).join('');
    }

    backdrop.innerHTML = `
      <div class="modal-card wood-panel" style="max-width:680px;">
        <div class="modal-header">
          <div style="display:flex; align-items:center; gap:10px;">
            <img class="px-icon" src="${getIconUrl('portrait_brumm')}" width="42" height="42" alt="Brumm" />
            <div>
              <h2 class="modal-title" style="margin:0;">Brumms Hausausbau & Deko</h2>
              <div style="display:flex; align-items:center; gap:4px; font-size:14px; font-weight:900; color:#7a4a00;">
                <img class="px-icon" src="${getIconUrl('gold')}" width="18" height="18" alt="" />
                <span>${state.gold} Gold</span>
              </div>
            </div>
          </div>
          <button class="wood-btn" data-close="1" aria-label="Schließen">✖</button>
        </div>
        <div style="display:flex; gap:10px; margin-bottom:12px;">
          <button class="wood-btn ${this.tab === 'house' ? 'green' : ''}" data-tab="house" style="flex:1;">🏠 Hausausbau</button>
          <button class="wood-btn ${this.tab === 'deco' ? 'green' : ''}" data-tab="deco" style="flex:1;">✨ Haus-Deko & Aquarium</button>
        </div>
        <div class="recipe-list" style="display:grid; grid-template-columns:1fr; gap:10px; max-height:330px; overflow-y:auto;">${bodyHtml}</div>
      </div>
    `;

    backdrop.querySelector('[data-close="1"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      audioManager.playSfx('menu_close');
      this.close();
      onClose();
    });

    backdrop.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.tab = (btn as HTMLElement).dataset.tab as 'house' | 'deco';
        audioManager.playSfx('ui_click');
        this.render(state, onBought, onClose);
      });
    });

    backdrop.querySelectorAll('[data-buy-house]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const lvl = Number((btn as HTMLElement).dataset.buyHouse) as 2 | 3;
        if (purchaseHouseUpgrade(state, lvl)) {
          audioManager.playSfx('jingle_level_up');
          audioManager.playAmbient(lvl === 2 ? 'on_house_upgrade_2' : 'on_house_upgrade_3', true);
          onBought('house', String(lvl));
          this.render(state, onBought, onClose);
        } else {
          audioManager.playSfx('not_enough_money');
        }
      });
    });

    backdrop.querySelectorAll('[data-buy-deco]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = (btn as HTMLElement).dataset.buyDeco!;
        if (purchaseFurniture(state, id)) {
          audioManager.playSfx('buy');
          if (id === 'aquarium') audioManager.playAmbient('on_buy:aquarium', true);
          else if (id === 'crystal_shelf') audioManager.playAmbient('on_buy:crystal_shelf', true);
          onBought('deco', id);
          this.render(state, onBought, onClose);
        } else {
          audioManager.playSfx('not_enough_money');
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

export { getItemName };
