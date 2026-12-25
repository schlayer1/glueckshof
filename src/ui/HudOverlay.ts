import { getIconUrl } from '../art/cozyAssetLoader';
import { audioManager } from '../core/audioManager';
import { isEvening } from '../core/economy';
import { SNACK_ITEMS, getItemCount, getWateringCanMax, type GameState } from '../core/gameState';
import { describeActiveQuestStep, getActiveTasks, getTaskProgress, getTaskTargetCount } from '../core/questEngine';
import { SEASON_META, getDayOfSeason, getSeasonFromDay, getWeatherEmoji } from '../core/seasons';
import { getItemName, getQuestInfo, story } from '../core/storyLoader';

export interface HudCallbacks {
  onRepeatHint: () => void;
  onOpenMap: () => void;
  onToggleMusic: () => void;
  onOpenAlbum: () => void;
  onOpenSave: () => void;
  onDismountPony: () => void;
  onEatSnack: (itemId: string) => void;
  onSelectHotbar: (itemId: string) => void;
  onActionButton: () => void;
  onJoystick: (dx: number, dy: number) => void;
}

const HOTBAR_ITEMS = [
  'wood',
  'pebble',
  'sparkle_pebble',
  'pond_water',
  'meadow_flower',
  'wild_berry',
  'mushroom',
  'honey',
  'apple',
  'egg',
  'wool',
  'carrot',
  'wheat',
  'strawberry',
  'sunflower',
  'pumpkin',
  'holzbrett',
  'gartenweg',
  'zaun_set',
  'futterkrippe',
  'brueckenbalken_pack',
  'holzlaterne',
  'gartenbank',
  'wimpelkette',
  'blumenkranz',
  'gluecks_blueten_trank',
  'mehl',
  'karotten_muffin',
  'beerenmarmelade',
  'fest_kuerbissuppe',
  'honig_apfel_kuchen',
  'pilzpfanne',
  'erdbeertoertchen',
  'vogelhaus',
  'vogelscheuche',
  'kleines_holzboot',
  'bunter_schal',
  'kuscheldecke',
  'stone',
  'copper_ore',
  'gold_ore',
  'crystal_blue',
  'crystal_amber',
  'crystal_green',
  'crystal_violet',
  'fish_bluegill',
  'fish_goldfish',
  'fish_perch',
  'fish_trout',
  'fish_salmon',
  'fish_pike',
  'treasure_acorn',
  'treasure_compass',
  'treasure_key',
  'treasure_feather',
  'treasure_letter',
  'treasure_pinecone',
];

export class HudOverlay {
  private root: HTMLElement;
  private el: HTMLElement | null = null;
  private cbs: HudCallbacks;
  private backpackOpen = false;
  private backpackEl: HTMLElement | null = null;
  private lastActionIcon = 'hand';
  private lastActionReady = false;
  private joyPointerId: number | null = null;
  private lastState: GameState | null = null;

  constructor(root: HTMLElement, cbs: HudCallbacks) {
    this.root = root;
    this.cbs = cbs;
  }

  public mount(): void {
    if (this.el) return;
    const layer = document.createElement('div');
    layer.className = 'hud-layer';
    layer.innerHTML = `
      <div class="hud-top">
        <div class="hud-top-left">
          <button class="wood-btn" data-btn="hint" title="Aufgabe vorlesen">
            <img class="px-icon" src="${getIconUrl('speaker')}" width="36" height="36" alt="Tipp" />
          </button>
          <button class="wood-btn" data-btn="map" title="Karte">
            <img class="px-icon" src="${getIconUrl('map')}" width="36" height="36" alt="Karte" />
          </button>
          <button class="wood-btn" data-btn="music" title="Musik">
            <img class="px-icon" data-music-img src="${getIconUrl('music_on')}" width="36" height="36" alt="Musik" />
          </button>
          <button class="wood-btn" data-btn="album" title="Sticker-Album">
            <img class="px-icon" src="${getIconUrl('sticker_album')}" width="36" height="36" alt="Sticker-Album" />
          </button>
          <button class="wood-btn" data-btn="save" title="Spielstände & Speichern">
            <img class="px-icon" src="${getIconUrl('save_floppy')}" width="36" height="36" alt="Speichern" />
          </button>
        </div>

        <div class="wood-panel hud-quest-card" data-btn="quest">
          <div class="hud-quest-portrait">
            <img class="px-icon" data-quest-portrait src="${getIconUrl('portrait_bibo')}" width="42" height="42" alt="Sprecher" />
          </div>
          <div class="hud-quest-body">
            <div class="hud-quest-hint" data-quest-hint></div>
            <div class="hud-quest-tasks" data-quest-tasks></div>
          </div>
        </div>

        <div style="display:flex; flex-direction:column; align-items:flex-end; gap:6px;">
          <div class="wood-panel hud-location-badge" data-location-badge>
            <span data-location-name>Hofmitte</span>
          </div>
          <div class="wood-panel" data-day-gold style="padding:4px 10px; display:flex; align-items:center; gap:8px; font-weight:900; font-size:14px;">
            <span data-day-label>☀️ Tag 1</span>
            <span style="opacity:0.45;">|</span>
            <span style="display:flex; align-items:center; gap:4px; color:#6b4000;">
              <img class="px-icon" src="${getIconUrl('gold')}" width="18" height="18" alt="Gold" />
              <span data-gold-amount>0</span>
            </span>
          </div>
        </div>
      </div>

      <div class="hud-bottom">
        <div class="joystick-base" data-joystick>
          <div class="joystick-knob" data-joy-knob></div>
        </div>

        <div class="wood-panel hotbar-wrap" data-hotbar></div>

        <div class="hud-bottom-right" style="position:relative;">
          <button class="wood-btn" data-btn="dismount" title="Absteigen" style="display:none; position:absolute; right:0; bottom:84px; padding:6px 12px; font-size:13px; white-space:nowrap;">
            🐴 Absteigen
          </button>
          <button class="wood-btn" data-btn="backpack" title="Rucksack" style="width:68px; height:68px;">
            <img class="px-icon" src="${getIconUrl('backpack')}" width="42" height="42" alt="Rucksack" />
          </button>
          <button class="wood-btn action-btn-big" data-btn="action" title="Aktion">
            <img class="px-icon" data-action-img src="${getIconUrl('hand')}" width="48" height="48" alt="Aktion" />
          </button>
        </div>
      </div>
    `;

    layer.querySelectorAll('button, .wood-panel, .joystick-base').forEach((node) => {
      node.addEventListener('pointerdown', (e) => e.stopPropagation());
    });

    layer.querySelector('[data-btn="hint"]')?.addEventListener('click', () => this.cbs.onRepeatHint());
    layer.querySelector('[data-btn="quest"]')?.addEventListener('click', () => this.cbs.onRepeatHint());
    layer.querySelector('[data-btn="map"]')?.addEventListener('click', () => this.cbs.onOpenMap());
    layer.querySelector('[data-btn="music"]')?.addEventListener('click', () => this.cbs.onToggleMusic());
    layer.querySelector('[data-btn="album"]')?.addEventListener('click', () => this.cbs.onOpenAlbum());
    layer.querySelector('[data-btn="save"]')?.addEventListener('click', () => this.cbs.onOpenSave());
    layer.querySelector('[data-btn="dismount"]')?.addEventListener('click', () => this.cbs.onDismountPony());
    layer.querySelector('[data-btn="action"]')?.addEventListener('click', () => this.cbs.onActionButton());
    layer.querySelector('[data-btn="backpack"]')?.addEventListener('click', () => this.toggleBackpack());

    this.setupJoystick(layer);
    this.root.appendChild(layer);
    this.el = layer;
  }

  public destroy(): void {
    this.closeBackpack();
    this.el?.remove();
    this.el = null;
  }

  public setVisible(visible: boolean): void {
    if (this.el) this.el.style.display = visible ? 'flex' : 'none';
  }

  public setHintPulse(pulse: boolean): void {
    const btn = this.el?.querySelector('[data-btn="hint"]');
    if (btn) btn.classList.toggle('pulse', pulse);
  }

  public setContextAction(iconId: string, ready: boolean): void {
    if (this.lastActionIcon === iconId && this.lastActionReady === ready) return;
    this.lastActionIcon = iconId;
    this.lastActionReady = ready;
    const btn = this.el?.querySelector('[data-btn="action"]');
    const img = this.el?.querySelector('[data-action-img]') as HTMLImageElement | null;
    if (btn) btn.classList.toggle('ready', ready);
    if (img) img.src = getIconUrl(iconId) || getIconUrl('hand');
  }

  public setPonyRiding(riding: boolean): void {
    const btn = this.el?.querySelector('[data-btn="dismount"]') as HTMLElement | null;
    if (btn) btn.style.display = riding ? 'inline-flex' : 'none';
  }

  public openBackpackModal(): void {
    if (!this.backpackOpen && this.lastState) {
      this.backpackOpen = true;
      audioManager.playSfx('inventory_open');
      this.renderBackpack(this.lastState);
    }
  }

  public pulseHotbarSlot(slotId: string): void {
    const btn = this.el?.querySelector(`[data-slot="${slotId}"]`) as HTMLElement | null;
    if (!btn) return;
    btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    btn.classList.remove('pulse');
    void btn.offsetWidth;
    btn.classList.add('pulse');
    btn.style.boxShadow = '0 0 0 3px #ffd84d, 0 0 14px rgba(255,216,77,0.95)';
    window.setTimeout(() => {
      btn.classList.remove('pulse');
      btn.style.boxShadow = '';
    }, 1700);
  }

  public showToast(text: string): void {
    const old = this.root.querySelector('.toast-banner');
    old?.remove();
    const toast = document.createElement('div');
    toast.className = 'toast-banner';
    toast.textContent = text;
    this.root.appendChild(toast);
    window.setTimeout(() => toast.remove(), 2500);
  }

  public update(state: GameState): void {
    if (!this.el) return;

    const musicImg = this.el.querySelector('[data-music-img]') as HTMLImageElement | null;
    if (musicImg) {
      musicImg.src = getIconUrl(state.settings.musicEnabled ? 'music_on' : 'music_off');
    }

    const locName = this.el.querySelector('[data-location-name]');
    if (locName) {
      locName.textContent =
        state.currentLocation === 'innen_wohnhaus'
          ? state.houseLevel === 3
            ? 'Glückshof-Villa'
            : state.houseLevel === 2
              ? 'Großes Bauernhaus'
              : 'Mein Wohnhaus'
          : state.currentLocation === 'innen_gewaechshaus'
            ? 'Gewächshaus'
            : state.currentLocation === 'innen_baumhaus'
              ? 'Baumhaus'
              : (story.locations[state.currentLocation]?.name ?? state.currentLocation);
    }

    const dayLabel = this.el.querySelector('[data-day-label]');
    if (dayLabel) {
      const season = getSeasonFromDay(state.dayNumber);
      const sMeta = SEASON_META[season];
      const dayInS = getDayOfSeason(state.dayNumber);
      const wEmoji = isEvening(state) ? '🌅' : getWeatherEmoji(state.weather ?? 'sunny');
      dayLabel.textContent = `${sMeta.emoji} ${sMeta.name} ${dayInS}/7 ${wEmoji}`;
    }
    const goldAmt = this.el.querySelector('[data-gold-amount]');
    if (goldAmt) {
      goldAmt.textContent = String(state.gold);
    }

    // Dynamic speaker portrait + quest chips
    const qInfo = getQuestInfo(state.activeQuestId);
    const portrait = this.el.querySelector('[data-quest-portrait]') as HTMLImageElement | null;
    if (portrait && qInfo) {
      portrait.src = getIconUrl(`portrait_${qInfo.quest.speaker}`) || getIconUrl('portrait_bibo');
    }

    const stepSummary = describeActiveQuestStep(state);
    const mapBtn = this.el.querySelector('[data-btn="map"]');
    if (mapBtn) {
      mapBtn.classList.toggle('pulse', Boolean(stepSummary?.isOtherLocation));
    }

    const hintWrap = this.el.querySelector('[data-quest-hint]');
    if (hintWrap) {
      if (!qInfo || !stepSummary) {
        hintWrap.innerHTML = '';
      } else {
        hintWrap.innerHTML = `
          <span>${stepSummary.label}</span>
          ${
            stepSummary.isOtherLocation
              ? `<span class="hud-quest-loc-pill">➡️ ${stepSummary.targetLocationName}</span>`
              : ''
          }
        `;
      }
    }

    const tasksWrap = this.el.querySelector('[data-quest-tasks]');
    if (tasksWrap) {
      if (!qInfo) {
        tasksWrap.innerHTML = `<span class="task-chip done">⭐ Glückshof-Fest!</span>`;
      } else {
        const tasks = getActiveTasks(qInfo.quest);
        if (tasks.length === 0) {
          tasksWrap.innerHTML = `
            <span class="task-chip done">
              <img class="px-icon" src="${getIconUrl(qInfo.quest.icon) || getIconUrl('star')}" width="26" height="26" alt="" />
              Hurra!
            </span>`;
        } else {
          tasksWrap.innerHTML = tasks
            .map((t, idx) => {
              const target = getTaskTargetCount(t);
              const cur = getTaskProgress(state, qInfo.quest.id, idx);
              const done = cur >= target;
              let icon = qInfo.quest.icon;
              if (t.type === 'clear_weed') icon = 'weed';
              else if (t.type === 'fill_can') icon = 'watering_can_full';
              else if (t.type === 'water') icon = 'watering_can';
              else if (t.type === 'plant' && t.item) icon = `seed_${t.item}`;
              else if ((t.type === 'harvest' || t.type === 'collect' || t.type === 'feed' || t.type === 'give') && t.item) icon = t.item;
              else if (t.type === 'craft' && t.recipe) icon = t.recipe;
              else if (t.type === 'place' || t.type === 'repair') icon = 'hammer';
              else if (t.type === 'ring_bell') icon = 'bell';
              else if (t.type === 'visit') icon = 'star';
              else if (t.type === 'talk' && t.target) icon = `portrait_${t.target}`;

              return `
                <span class="task-chip ${done ? 'done' : ''}">
                  <img class="px-icon" src="${getIconUrl(icon) || getIconUrl('star')}" width="26" height="26" alt="" />
                  ${done ? '✓' : `${cur}/${target}`}
                </span>
              `;
            })
            .join('');
        }
      }
    }

    // Hotbar
    const hotbar = this.el.querySelector('[data-hotbar]');
    if (hotbar) {
      const hasMagicCan = state.tools.upgrades.includes('magic_watering_can');
      const maxWater = getWateringCanMax(state);
      const slots: Array<{ id: string; icon: string; badge?: string; waterPct?: number; magic?: boolean }> = [
        {
          id: 'watering_can',
          icon: hasMagicCan ? 'magic_watering_can' : state.wateringCanCharges > 0 ? 'watering_can_full' : 'watering_can',
          waterPct: Math.round((state.wateringCanCharges / maxWater) * 100),
          magic: hasMagicCan,
        },
        { id: 'hoe', icon: 'hoe' },
        { id: 'axe', icon: 'axe' },
        { id: 'pickaxe', icon: 'pickaxe' },
      ];
      for (const seed of state.unlockedSeeds) {
        slots.push({ id: `seed_${seed}`, icon: `seed_${seed}`, badge: '∞' });
      }
      for (const itemId of HOTBAR_ITEMS) {
        const count = getItemCount(state, itemId);
        if (count > 0) {
          slots.push({ id: itemId, icon: itemId, badge: String(count) });
        }
      }

      const suggestedSlot = stepSummary?.suggestedHotbar;
      hotbar.innerHTML = slots
        .map((s) => {
          const sel = state.selectedHotbarItem === s.id ? 'selected' : '';
          const hint = !sel && suggestedSlot === s.id ? 'quest-hint' : '';
          const magicStyle = s.magic ? 'box-shadow:0 0 0 2px #69d4ff, 0 0 10px rgba(105,212,255,0.65);' : '';
          return `
            <button class="hotbar-slot ${sel} ${hint}" data-slot="${s.id}" title="${getItemName(s.id)}" style="${magicStyle}">
              <img class="px-icon" src="${getIconUrl(s.icon) || getIconUrl('star')}" width="40" height="40" alt="${getItemName(s.id)}" />
              ${s.badge ? `<span class="slot-badge">${s.badge}</span>` : ''}
              ${
                s.waterPct !== undefined
                  ? `<div class="water-meter"><div class="water-meter-fill" style="width:${s.waterPct}%"></div></div>`
                  : ''
              }
            </button>
          `;
        })
        .join('');

      hotbar.querySelectorAll('[data-slot]').forEach((btn) => {
        btn.addEventListener('pointerdown', (e) => e.stopPropagation());
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const id = (btn as HTMLElement).dataset.slot!;
          audioManager.playSfx('ui_click');
          this.cbs.onSelectHotbar(id);
        });
      });
    }

    if (this.backpackOpen) {
      this.renderBackpack(state);
    }
  }

  public syncState(state: GameState): void {
    this.lastState = state;
    this.update(state);
  }

  private toggleBackpack(): void {
    if (this.backpackOpen) {
      audioManager.playSfx('menu_close');
      this.closeBackpack();
    } else if (this.lastState) {
      this.backpackOpen = true;
      audioManager.playSfx('inventory_open');
      this.renderBackpack(this.lastState);
    }
  }

  public isBackpackOpen(): boolean {
    return this.backpackOpen;
  }

  public closeBackpack(): void {
    this.backpackOpen = false;
    this.backpackEl?.remove();
    this.backpackEl = null;
  }

  private renderBackpack(state: GameState): void {
    this.backpackEl?.remove();
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());

    const entries = Object.entries(state.inventory).filter(([, c]) => c > 0);
    const body =
      entries.length > 0
        ? entries
            .map(([id, count]) => {
              const snack = SNACK_ITEMS[id];
              return `
            <div class="inv-tile">
              <img class="px-icon" src="${getIconUrl(id) || getIconUrl('star')}" width="46" height="46" alt="${getItemName(id)}" />
              <span>${getItemName(id)}</span>
              <span style="font-size:15px; color:#5e3630;">× ${count}</span>
              ${
                snack
                  ? `<button class="wood-btn green" data-eat="${id}" style="margin-top:4px; padding:4px 8px; font-size:12px;">😋 Naschen</button>`
                  : ''
              }
            </div>
          `;
            })
            .join('')
        : `<div style="grid-column:1/-1; text-align:center; font-weight:800; font-size:18px; padding:24px;">Dein Rucksack ist noch leer!</div>`;

    backdrop.innerHTML = `
      <div class="modal-card wood-panel">
        <div class="modal-header">
          <div style="display:flex; align-items:center; gap:10px;">
            <img class="px-icon" src="${getIconUrl('backpack')}" width="36" height="36" alt="Rucksack" />
            <h2 class="modal-title">Mein Rucksack</h2>
          </div>
          <button class="wood-btn" data-close="1">✖</button>
        </div>
        <div class="inventory-grid">${body}</div>
      </div>
    `;

    backdrop.querySelector('[data-close="1"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      audioManager.playSfx('menu_close');
      this.closeBackpack();
    });
    backdrop.querySelectorAll('[data-eat]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const itemId = (btn as HTMLElement).dataset.eat!;
        this.closeBackpack();
        this.cbs.onEatSnack(itemId);
      });
    });
    this.root.appendChild(backdrop);
    this.backpackEl = backdrop;
  }

  private setupJoystick(layer: HTMLElement): void {
    const base = layer.querySelector('[data-joystick]') as HTMLElement | null;
    const knob = layer.querySelector('[data-joy-knob]') as HTMLElement | null;
    if (!base || !knob) return;

    const maxDist = 34;

    const reset = () => {
      this.joyPointerId = null;
      knob.style.transform = 'translate(-50%, -50%)';
      this.cbs.onJoystick(0, 0);
    };

    const move = (clientX: number, clientY: number) => {
      const rect = base.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxDist) {
        dx = (dx / dist) * maxDist;
        dy = (dy / dist) * maxDist;
      }
      knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      this.cbs.onJoystick(dx / maxDist, dy / maxDist);
    };

    base.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.joyPointerId = e.pointerId;
      base.setPointerCapture(e.pointerId);
      move(e.clientX, e.clientY);
    });
    base.addEventListener('pointermove', (e) => {
      if (this.joyPointerId !== e.pointerId) return;
      e.stopPropagation();
      move(e.clientX, e.clientY);
    });
    base.addEventListener('pointerup', (e) => {
      if (this.joyPointerId === e.pointerId) reset();
    });
    base.addEventListener('pointercancel', (e) => {
      if (this.joyPointerId === e.pointerId) reset();
    });
  }
}
