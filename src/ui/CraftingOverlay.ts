import { getIconUrl } from '../art/cozyAssetLoader';
import { audioManager } from '../core/audioManager';
import { getItemCount, type GameState } from '../core/gameState';
import { canCraftRecipe, craftRecipe, getActiveTasks, type QuestEvent } from '../core/questEngine';
import { getEarlyAccessRecipes, getItemName, getQuestInfo, story } from '../core/storyLoader';
import type { RecipeDef } from '../core/storyTypes';

export type StationKey =
  | 'hof_werkzeugkiste'
  | 'brumms_werkbank'
  | 'fridas_muehle'
  | 'fridas_backkueche'
  | 'lottas_basteltisch';

const STATION_META: Record<StationKey, { title: string; icon: string; ambient: string; sfx: 'hammer' | 'chime' }> = {
  hof_werkzeugkiste: { title: 'Werkzeugkiste', icon: 'hammer', ambient: 'on_craft:brumms_werkbank', sfx: 'hammer' },
  brumms_werkbank: { title: 'Brumms Werkbank', icon: 'hammer', ambient: 'on_craft:brumms_werkbank', sfx: 'hammer' },
  fridas_muehle: { title: 'Fridas Mühle', icon: 'mill', ambient: 'on_craft:fridas_muehle', sfx: 'chime' },
  fridas_backkueche: { title: 'Fridas Backstube', icon: 'karotten_muffin', ambient: 'on_craft:fridas_backkueche', sfx: 'chime' },
  lottas_basteltisch: { title: 'Lottas Basteltisch', icon: 'blumenkranz', ambient: 'on_craft:lottas_basteltisch', sfx: 'chime' },
};

export class CraftingOverlay {
  private root: HTMLElement;
  private el: HTMLElement | null = null;
  private selectedId: string | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
  }

  public isOpen(): boolean {
    return this.el !== null;
  }

  public show(
    state: GameState,
    onCrafted: (events: QuestEvent[]) => void,
    onClose: () => void,
    station: StationKey = 'hof_werkzeugkiste',
  ): void {
    this.close();
    const recipes = this.getRecipesForStation(state, station);
    if (!this.selectedId || !recipes.some((r) => r.id === this.selectedId)) {
      this.selectedId = recipes[0]?.id ?? null;
    }
    this.render(state, station, recipes, onCrafted, onClose);
  }

  private getRecipesForStation(state: GameState, station: StationKey): RecipeDef[] {
    let list: RecipeDef[] = [];
    if (station === 'hof_werkzeugkiste') {
      list = getEarlyAccessRecipes();
    } else {
      list = [...(story.crafting_stations[station]?.recipes ?? [])];
    }
    // Put currently needed quest recipe FIRST so 5-year-old Levi sees it immediately!
    const q = getQuestInfo(state.activeQuestId)?.quest;
    const needed = new Set(
      getActiveTasks(q)
        .filter((t) => t.type === 'craft' && t.recipe)
        .map((t) => t.recipe!),
    );
    return list.sort((a, b) => Number(needed.has(b.id)) - Number(needed.has(a.id)));
  }

  private render(
    state: GameState,
    station: StationKey,
    recipes: RecipeDef[],
    onCrafted: (events: QuestEvent[]) => void,
    onClose: () => void,
  ): void {
    this.close();
    const meta = STATION_META[station];
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());

    const q = getQuestInfo(state.activeQuestId)?.quest;
    const needed = new Set(
      getActiveTasks(q)
        .filter((t) => t.type === 'craft' && t.recipe)
        .map((t) => t.recipe!),
    );

    const cardsHtml = recipes
      .map((r) => {
        const craftable = canCraftRecipe(state, r.id);
        const sel = this.selectedId === r.id ? 'selected' : '';
        const isQuest = needed.has(r.id);
        const ingHtml = r.inputs
          .map((inp) => {
            const have = getItemCount(state, inp.item);
            const missing = have < inp.count;
            return `
              <div class="recipe-ing ${missing ? 'missing' : ''}">
                <img class="px-icon" src="${getIconUrl(inp.item)}" width="40" height="40" alt="${getItemName(inp.item)}" />
                <span>${have}/${inp.count}</span>
              </div>
            `;
          })
          .join('');
        return `
          <div class="recipe-card ${sel}" data-recipe="${r.id}" style="${isQuest ? 'border-color:#d9981e;' : ''}">
            ${isQuest ? `<div style="font-size:13px; font-weight:900; color:#9c6200;">★ Aktuelle Aufgabe</div>` : ''}
            <div class="recipe-flow">
              ${ingHtml}
              <span class="recipe-arrow">➔</span>
              <div class="recipe-ing" style="background:#dff5cf;">
                <img class="px-icon" src="${getIconUrl(r.output.item)}" width="42" height="42" alt="${r.name}" />
                <span style="font-size:13px;">${r.name}</span>
              </div>
            </div>
            <div style="display:flex; gap:8px; justify-content:center;">
              <button class="wood-btn" data-listen="${r.id}" title="Zutaten anhören">
                <img class="px-icon" src="${getIconUrl('speaker')}" width="30" height="30" alt="Hören" />
              </button>
              <button class="wood-btn ${craftable ? 'green pulse' : ''}" data-craft="${r.id}" ${craftable ? '' : 'style="opacity:0.55;"'}>
                <img class="px-icon" src="${getIconUrl(meta.icon)}" width="28" height="28" alt="Machen" style="margin-right:6px;" />
                ${
                  station === 'fridas_backkueche'
                    ? 'Backen!'
                    : station === 'fridas_muehle'
                      ? 'Mahlen!'
                      : station === 'lottas_basteltisch'
                        ? 'Basteln!'
                        : 'Bauen!'
                }
              </button>
            </div>
          </div>
        `;
      })
      .join('');

    backdrop.innerHTML = `
      <div class="modal-card wood-panel">
        <div class="modal-header">
          <div style="display:flex; align-items:center; gap:10px;">
            <img class="px-icon" src="${getIconUrl(meta.icon)}" width="36" height="36" alt="${meta.title}" />
            <h2 class="modal-title">${meta.title}</h2>
          </div>
          <button class="wood-btn" data-close="1" aria-label="Schließen">✖</button>
        </div>
        <div class="recipe-list">${cardsHtml}</div>
      </div>
    `;

    backdrop.querySelector('[data-close="1"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      audioManager.playSfx('menu_close');
      this.close();
      onClose();
    });

    backdrop.querySelectorAll('[data-recipe]').forEach((card) => {
      card.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        const rid = (card as HTMLElement).dataset.recipe!;
        this.selectedId = rid;
        const rec = recipes.find((r) => r.id === rid);
        if (rec) audioManager.playVoice(rec.audio, 'high');
        this.render(state, station, recipes, onCrafted, onClose);
      });
    });

    backdrop.querySelectorAll('[data-listen]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const rid = (btn as HTMLElement).dataset.listen!;
        const rec = recipes.find((r) => r.id === rid);
        if (rec) audioManager.playVoice(rec.audio, 'high');
      });
    });

    backdrop.querySelectorAll('[data-craft]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const rid = (btn as HTMLElement).dataset.craft!;
        if (!canCraftRecipe(state, rid)) {
          const rec = recipes.find((r) => r.id === rid);
          audioManager.playSfx('ui_error');
          if (rec) audioManager.playVoice(rec.audio, 'high');
          return;
        }
        const res = craftRecipe(state, rid);
        if (res.ok) {
          audioManager.playSfx(meta.sfx);
          audioManager.playAmbient(meta.ambient, true);
          onCrafted(res.events);
          if (this.isOpen()) {
            this.render(state, station, this.getRecipesForStation(state, station), onCrafted, onClose);
          }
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
