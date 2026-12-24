import { getIconUrl } from '../art/cozyAssetLoader';
import { audioManager } from '../core/audioManager';
import { getItemCount, type GameState } from '../core/gameState';
import { getItemName, getSideQuest, story } from '../core/storyLoader';
import {
  FRIENDS_LIST,
  canFulfillWish,
  fulfillDailyWish,
  generateDailyWishes,
  getFriendHearts,
} from '../core/wishesAndFriends';

export type PinboardTab = 'wishes' | 'friends' | 'chapters';

export class PinboardOverlay {
  private root: HTMLElement;
  private el: HTMLElement | null = null;
  private tab: PinboardTab = 'wishes';

  constructor(root: HTMLElement) {
    this.root = root;
  }

  public isOpen(): boolean {
    return this.el !== null;
  }

  public show(
    state: GameState,
    onClose: () => void,
    onChanged?: () => void,
    initialTab?: PinboardTab,
  ): void {
    if (initialTab) this.tab = initialTab;
    this.render(state, onClose, onChanged);
  }

  private render(state: GameState, onClose: () => void, onChanged?: () => void): void {
    this.close();
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());

    let contentHtml = '';
    if (this.tab === 'wishes') {
      const wishes = generateDailyWishes(state.dayNumber, state);
      const wishCards = wishes
        .map((w) => {
          const done = state.completedDailyWishes?.includes(w.id);
          const have = getItemCount(state, w.item);
          const ready = canFulfillWish(state, w);
          return `
            <div class="recipe-card" style="background:${done ? '#d7f5c4' : 'var(--cream)'}; padding:12px;">
              <div style="display:flex; align-items:center; justify-content:space-between; gap:12px;">
                <div style="display:flex; align-items:center; gap:10px; flex:1;">
                  <img class="px-icon" src="${getIconUrl(`portrait_${w.friendId}`)}" width="44" height="44" alt="${w.friendName}" />
                  <div>
                    <div style="font-weight:900; font-size:16px;">${done ? '✓ ' : ''}${w.title}</div>
                    <div style="display:flex; align-items:center; flex-wrap:wrap; gap:6px; margin-top:4px;">
                      <span class="task-chip ${have >= w.count || done ? 'done' : ''}" style="font-size:13px;">
                        <img class="px-icon" src="${getIconUrl(w.item)}" width="20" height="20" alt="" />${done ? '✓' : `${have}/${w.count}`} ${getItemName(w.item)}
                      </span>
                      <span style="display:inline-flex; align-items:center; gap:3px; font-weight:900; font-size:13px; color:#8a5a00;">
                        <img class="px-icon" src="${getIconUrl('gold')}" width="16" height="16" alt="" />+${w.goldReward}
                      </span>
                      <span style="font-weight:900; font-size:13px; color:#c93c5a;">❤️ +1</span>
                    </div>
                  </div>
                </div>
                ${
                  done
                    ? `<strong style="color:#2d6e1e; font-size:15px;">Erfüllt!</strong>`
                    : `<button class="wood-btn ${ready ? 'green pulse' : ''}" data-wish="${w.id}" ${ready ? '' : 'style="opacity:0.55;"'}>
                         Erfüllen!
                       </button>`
                }
              </div>
            </div>
          `;
        })
        .join('');
      contentHtml = `
        <div style="font-size:13px; font-weight:800; opacity:0.85; margin-bottom:8px;">
          Jeden Tag hängen hier 3 neue Wünsche — erfülle sie für Gold und Freundschafts-Herzen!
        </div>
        <div style="display:grid; grid-template-columns:1fr; gap:10px; max-height:330px; overflow-y:auto;">
          ${wishCards}
        </div>
      `;
    } else if (this.tab === 'friends') {
      const friendRows = FRIENDS_LIST.map((f) => {
        const hearts = getFriendHearts(state, f.id);
        const heartIcons = Array.from({ length: 5 }, (_, idx) =>
          idx < hearts ? '❤️' : '<span style="color:#c49d95; font-size:20px; vertical-align:1px;">♡</span>',
        ).join('');
        return `
          <div class="recipe-card" style="background:var(--cream); padding:10px 12px;">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:10px;">
              <div style="display:flex; align-items:center; gap:10px;">
                <img class="px-icon" src="${getIconUrl(f.portrait)}" width="44" height="44" alt="${f.name}" />
                <div>
                  <div style="font-weight:900; font-size:17px;">${f.name}</div>
                  <div style="font-size:13px; font-weight:700; opacity:0.82;">${f.favoriteText}</div>
                </div>
              </div>
              <div style="font-size:20px; letter-spacing:2px; white-space:nowrap;">${heartIcons}</div>
            </div>
          </div>
        `;
      }).join('');
      contentHtml = `
        <div style="display:grid; grid-template-columns:1fr; gap:8px; max-height:350px; overflow-y:auto;">
          ${friendRows}
        </div>
      `;
    } else {
      const chapterRows = story.chapters.map((ch) => {
        const total = ch.quests.length;
        const done = ch.quests.filter((q) => state.completedQuests.includes(q.id)).length;
        const active = state.currentChapter === ch.chapter_id;
        return `
          <div class="recipe-card" style="padding:10px 14px; background:${done === total ? '#c7f0af' : active ? '#fff3c4' : 'var(--cream)'}; cursor:default;">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:10px;">
              <div style="font-weight:900; font-size:16px;">Kap. ${ch.chapter_id}: ${ch.title}</div>
              <div style="font-weight:900; font-size:16px;">⭐ ${done} / ${total}</div>
            </div>
          </div>
        `;
      });

      const sqCards = state.unlockedSideQuests.map((sid) => {
        const sq = getSideQuest(sid);
        if (!sq) return '';
        const done = state.completedSideQuests.includes(sid);
        const locName = story.locations[sq.location]?.name ?? sq.location;
        return `
          <div class="recipe-card" data-sq="${sq.id}" style="background:${done ? '#d7f5c4' : 'var(--cream)'};">
            <div style="display:flex; align-items:center; gap:12px;">
              <img class="px-icon" src="${getIconUrl(sq.icon) || getIconUrl('star')}" width="42" height="42" alt="${sq.title}" />
              <div style="flex:1;">
                <div style="font-weight:900; font-size:16px;">${done ? '✓ ' : ''}${sq.title}</div>
                <div style="font-size:13px; font-weight:700; opacity:0.85;">${done ? 'Geschafft!' : `Ort: ${locName}`}</div>
              </div>
              <button class="wood-btn" data-hear="${done ? sq.complete_audio || sq.audio : sq.audio}">
                <img class="px-icon" src="${getIconUrl('speaker')}" width="24" height="24" alt="Hören" />
              </button>
            </div>
          </div>
        `;
      });

      contentHtml = `
        <div style="max-height:350px; overflow-y:auto;">
          <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:12px;">
            ${
              state.worldFlags.endlessMode
                ? `<div class="recipe-card" style="padding:10px 14px; background:#ffe89c; border-color:#d9981e; text-align:center; font-weight:900; font-size:16px;">
                     🎉 Hurra! Das große Glückshof-Fest ist gefeiert — spiel weiter, so lange du magst!
                   </div>`
                : ''
            }
            ${chapterRows.join('')}
          </div>
          <div style="font-weight:900; font-size:17px; margin-bottom:8px;">Tier-Wünsche & Nebenquests</div>
          ${
            sqCards.length > 0
              ? `<div style="display:grid; grid-template-columns:1fr; gap:8px;">${sqCards.join('')}</div>`
              : `<div style="text-align:center; padding:14px; font-weight:800; font-size:16px; background:var(--cream); border:3px solid var(--outline); border-radius:14px;">
                   Bald hängen hier die ersten Tier-Wünsche aus dem Dorf!
                 </div>`
          }
        </div>
      `;
    }

    backdrop.innerHTML = `
      <div class="modal-card wood-panel" style="max-width:700px;">
        <div class="modal-header">
          <div style="display:flex; align-items:center; gap:10px;">
            <img class="px-icon" src="${getIconUrl('star')}" width="36" height="36" alt="Pinnwand" />
            <h2 class="modal-title" style="margin:0;">Dorf-Pinnwand</h2>
          </div>
          <button class="wood-btn" data-close="1" aria-label="Schließen">✖</button>
        </div>
        <div style="display:flex; gap:8px; margin-bottom:12px;">
          <button class="wood-btn ${this.tab === 'wishes' ? 'green' : ''}" data-tab="wishes" style="flex:1; font-size:14px;">📬 Tages-Wünsche</button>
          <button class="wood-btn ${this.tab === 'friends' ? 'green' : ''}" data-tab="friends" style="flex:1; font-size:14px;">❤️ Freunde</button>
          <button class="wood-btn ${this.tab === 'chapters' ? 'green' : ''}" data-tab="chapters" style="flex:1; font-size:14px;">⭐ Kapitel & Quests</button>
        </div>
        ${contentHtml}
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
        this.tab = (btn as HTMLElement).dataset.tab as PinboardTab;
        audioManager.playSfx('ui_click');
        this.render(state, onClose, onChanged);
      });
    });

    backdrop.querySelectorAll('[data-wish]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const wid = (btn as HTMLElement).dataset.wish!;
        const wishes = generateDailyWishes(state.dayNumber, state);
        const target = wishes.find((w) => w.id === wid);
        if (!target) return;
        const res = fulfillDailyWish(state, target);
        if (res.ok) {
          audioManager.playSfx('sell_coins');
          audioManager.playAmbient('on_wish_done', true);
          onChanged?.();
          this.render(state, onClose, onChanged);
        } else {
          audioManager.playSfx('ui_error');
        }
      });
    });

    backdrop.querySelectorAll('[data-hear]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const audio = (btn as HTMLElement).dataset.hear;
        if (audio) audioManager.playVoice(audio, 'high');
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
