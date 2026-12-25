import { getIconUrl } from '../art/cozyAssetLoader';
import { audioManager } from '../core/audioManager';
import type { GameState } from '../core/gameState';
import { resolveActiveQuestTarget } from '../core/questEngine';
import { getQuestInfo, story } from '../core/storyLoader';
import { WORLD_MAPS } from '../game/maps/worldData';

const MAP_ORDER = [
  'gemuesegarten',
  'innen_gewaechshaus',
  'hofmitte',
  'innen_wohnhaus',
  'innen_baumhaus',
  'tierwiese',
  'innen_tierstall',
  'holzwerkstatt',
  'innen_werkstatt',
  'kornfeld_apfelwiese',
  'muehle_backkueche',
  'innen_backstube',
  'waldteich',
  'glitzersee',
  'glitzerhoehle',
  'blumenhuegel',
  'beerenpfad',
  'picknickwiese',
];

export class WorldMapOverlay {
  private root: HTMLElement;
  private el: HTMLElement | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
  }

  public isOpen(): boolean {
    return this.el !== null;
  }

  public show(state: GameState, onTravel: (locId: string) => void, onClose: () => void): void {
    this.close();
    const activeQuest = getQuestInfo(state.activeQuestId)?.quest;
    const questLoc = resolveActiveQuestTarget(state)?.location ?? activeQuest?.location;

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());

    const nodes = MAP_ORDER.map((locId) => {
      const loc = story.locations[locId];
      if (!loc) return '';
      const built = Boolean(WORLD_MAPS[locId]);
      const unlocked = built && state.unlockedLocations.includes(locId);
      const isCurrent = state.currentLocation === locId;
      const hasQuest = questLoc === locId;
      const icon =
        locId === 'innen_gewaechshaus'
          ? 'greenhouse'
          : locId === 'innen_baumhaus'
            ? 'treehouse'
            : loc.type === 'interior'
              ? locId === 'glitzerhoehle'
                ? 'pickaxe'
                : 'door'
              : locId === 'waldteich' || locId === 'glitzersee'
                ? 'fish_goldfish'
                : unlocked
                  ? 'star'
                  : 'map';

      return `
        <button
          class="map-node ${isCurrent ? 'current' : ''} ${hasQuest ? 'quest-target' : ''} ${unlocked ? '' : 'locked'}"
          data-loc="${unlocked ? locId : ''}"
          style="cursor:${unlocked ? 'pointer' : 'default'};"
        >
          ${hasQuest ? `<span class="badge-dot">★</span>` : ''}
          <img class="px-icon" src="${getIconUrl(icon)}" width="26" height="26" alt="" style="opacity:${unlocked ? 1 : 0.45};" />
          <span style="font-size:13px;">${loc.name}</span>
          ${hasQuest && !isCurrent ? `<span style="font-size:11px; color:#8a4f00; font-weight:900;">🎯 Hierhin!</span>` : ''}
          ${!unlocked ? `<span style="font-size:11px;">Kap. ${loc.unlock_chapter}</span>` : ''}
        </button>
      `;
    }).join('');

    backdrop.innerHTML = `
      <div class="modal-card wood-panel">
        <div class="modal-header">
          <div style="display:flex; align-items:center; gap:10px;">
            <img class="px-icon" src="${getIconUrl('map')}" width="36" height="36" alt="Karte" />
            <h2 class="modal-title">Hof-Karte</h2>
          </div>
          <button class="wood-btn" data-close="1" aria-label="Schließen">✖</button>
        </div>
        <div class="map-grid">${nodes}</div>
      </div>
    `;

    backdrop.querySelector('[data-close="1"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      audioManager.playSfx('menu_close');
      this.close();
      onClose();
    });

    backdrop.querySelectorAll('[data-loc]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const loc = (btn as HTMLElement).dataset.loc;
        if (!loc) {
          audioManager.playSfx('soft_nope');
          return;
        }
        audioManager.playSfx('door');
        this.close();
        onTravel(loc);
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
