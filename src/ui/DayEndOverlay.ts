import { getIconUrl } from '../art/cozyAssetLoader';
import { audioManager } from '../core/audioManager';
import type { DaySummary } from '../core/economy';
import { SEASON_META, getDayOfSeason, getWeatherEmoji, getWeatherLabel } from '../core/seasons';
import { getItemName } from '../core/storyLoader';

export class DayEndOverlay {
  private root: HTMLElement;
  private el: HTMLElement | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
  }

  public isOpen(): boolean {
    return this.el !== null;
  }

  public show(summary: DaySummary, onMorning: () => void): void {
    this.close();
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.style.background = 'rgba(22, 28, 56, 0.78)';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());

    const rows = summary.lines.length
      ? summary.lines
          .map(
            (l) => `
              <div style="display:flex; align-items:center; justify-content:space-between; padding:8px 12px; background:var(--cream); border:2px solid var(--outline); border-radius:10px;">
                <div style="display:flex; align-items:center; gap:10px; font-weight:800; font-size:16px;">
                  <img class="px-icon" src="${getIconUrl(l.itemId)}" width="32" height="32" alt="" />
                  <span>${getItemName(l.itemId)} ×${l.count}</span>
                </div>
                <div style="font-weight:900; font-size:17px; color:#8a5a00;">
                  +${l.subtotal} Gold
                </div>
              </div>
            `,
          )
          .join('')
      : `<div style="text-align:center; padding:14px; background:var(--cream); border:2px solid var(--outline); border-radius:10px; font-weight:800; font-size:16px;">
           Heute war nichts in der Verkaufsbox — morgen ist ein neuer Tag!
         </div>`;

    const sMeta = SEASON_META[summary.nextSeason];
    const nextDayInSeason = getDayOfSeason(summary.nextDay);
    const weatherText = `${getWeatherEmoji(summary.nextWeather)} ${getWeatherLabel(summary.nextWeather)}`;

    backdrop.innerHTML = `
      <div class="modal-card wood-panel" style="max-width:560px; text-align:center;">
        <div style="font-size:38px; margin-bottom:4px;">🌙 ⭐</div>
        <h2 class="modal-title" style="margin:0 0 6px;">Tag ${summary.dayEnded} geschafft!</h2>
        ${
          summary.seasonChanged
            ? `<div style="padding:8px 12px; margin-bottom:10px; background:#ffe8ff; border:3px solid #c972d9; border-radius:12px; font-weight:900; font-size:16px; color:#5a1f66;">
                 ${sMeta.emoji} Neue Jahreszeit: ${sMeta.name}! ${sMeta.hint}
               </div>`
            : ''
        }
        <div style="font-size:14px; font-weight:800; opacity:0.9; margin-bottom:12px;">
          Morgen: <strong>${sMeta.emoji} ${sMeta.name}, Tag ${nextDayInSeason}/7</strong> · ${weatherText}
        </div>
        <div style="display:flex; flex-direction:column; gap:6px; max-height:200px; overflow-y:auto; margin-bottom:14px;">
          ${rows}
        </div>
        <div style="display:flex; align-items:center; justify-content:center; gap:12px; padding:12px; margin-bottom:14px; background:#ffe89c; border:3px solid #d9981e; border-radius:14px; font-weight:900; font-size:20px; color:#6b4000;">
          <img class="px-icon" src="${getIconUrl('gold')}" width="28" height="28" alt="Gold" />
          <span>+${summary.totalGoldEarned} Gold</span>
          <span style="opacity:0.6;">•</span>
          <span>Gesamt: ${summary.newGoldBalance} Gold</span>
        </div>
        <button class="wood-btn green pulse" data-morning="1" style="font-size:20px; padding:12px 26px;">
          ☀️ Guten Morgen! (${sMeta.name} ${nextDayInSeason}/7)
        </button>
      </div>
    `;

    backdrop.querySelector('[data-morning="1"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      audioManager.playSfx('jingle_new_day');
      this.close();
      onMorning();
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
