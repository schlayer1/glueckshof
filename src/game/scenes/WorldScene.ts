import Phaser from 'phaser';
import { createCozyAnimations, getSeasonalTileKey, resolveSeasonalTexture } from '../../art/cozyAssetLoader';
import { createExtra16Animations } from '../../art/extra16Loader';
import { COZY_TILE_IDS } from '../../art/cozyTileMap';
import { audioManager, type AmbienceKind } from '../../core/audioManager';
import { registerNativeHandlers } from '../../core/nativeBridge';
import { initSaveStorage, saveGameNow } from '../../core/saveStorage';
import {
  isEvening,
  recordFishCatch,
  recordMineralFind,
  rollFishCatch,
  settleEndOfDay,
} from '../../core/economy';
import {
  DAY_LENGTH_MS,
  addItem,
  advanceGardenGrowth,
  consumeSnack,
  getItemCount,
  getWateringCanMax,
  loadSavedGame,
  removeItem,
  saveGame,
  tillPlot,
  type GameState,
} from '../../core/gameState';
import {
  canCompleteBasketSideQuest,
  completeActiveQuest,
  consumeRepairItem,
  describeActiveQuestStep,
  emitAction,
  getNextHopLocation,
  isDialogueOnlyQuest,
  resolveActiveQuestTarget,
  type QuestEvent,
} from '../../core/questEngine';
import { SEASON_META, getSeasonFromDay, getWeatherEmoji, getWeatherLabel, type SeasonId, type WeatherId } from '../../core/seasons';
import { unlockSticker } from '../../core/stickers';
import { getLocationIntro, getQuestInfo, story } from '../../core/storyLoader';
import { digTreasureSpot, getDailyDigSpots } from '../../core/treasures';
import { addFriendship } from '../../core/wishesAndFriends';
import { CraftingOverlay, type StationKey } from '../../ui/CraftingOverlay';
import { DayEndOverlay } from '../../ui/DayEndOverlay';
import { DialogueOverlay } from '../../ui/DialogueOverlay';
import { HudOverlay } from '../../ui/HudOverlay';
import { PinboardOverlay } from '../../ui/PinboardOverlay';
import { ShippingBinOverlay } from '../../ui/ShippingBinOverlay';
import { ShopOverlay } from '../../ui/ShopOverlay';
import { SaveLoadOverlay } from '../../ui/SaveLoadOverlay';
import { StickerAlbumOverlay } from '../../ui/StickerAlbumOverlay';
import { WorldMapOverlay } from '../../ui/WorldMapOverlay';
import { getBlobTileId, getFenceMask, getGrassTileId } from '../maps/autoTiler';
import { TILE_SIZE, WORLD_MAPS, getWorldMap, type MapProp, type WorldMapDef } from '../maps/worldData';

interface InteractTarget {
  id: string;
  kind: 'prop' | 'weed' | 'pickup' | 'plot' | 'exit' | 'dig' | 'animal';
  x: number;
  y: number;
  radius: number;
  icon: string;
  prop?: MapProp;
  plotId?: number;
  pickupItem?: 'wood' | 'pebble' | 'meadow_flower' | 'sparkle_pebble' | 'mushroom';
  animalSticker?: string;
  animalName?: string;
}

const PICKUP_RESPAWN_MS = 22000;
const ANIMAL_PRODUCT_RESPAWN_MS = 18000;
const TREE_SHAKE_COOLDOWN_MS = 7000;
const WHEAT_FIELD_RESPAWN_MS = 16000;

export class WorldScene extends Phaser.Scene {
  private state!: GameState;
  private mapDef!: WorldMapDef;
  private player!: Phaser.GameObjects.Sprite;
  private playerDir: 'down' | 'up' | 'side' = 'down';
  private playerFlipX = false;
  private actionLockUntil = 0;

  private moveTarget: { x: number; y: number; pending?: InteractTarget } | null = null;
  private joyVec = { x: 0, y: 0 };
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd?: Record<string, Phaser.Input.Keyboard.Key>;

  private worldGroup!: Phaser.GameObjects.Group;
  private interactables: InteractTarget[] = [];
  private propSprites = new Map<string, Phaser.GameObjects.Sprite>();
  private plotSoilSprites = new Map<number, Phaser.GameObjects.Image>();
  private plotCropSprites = new Map<number, Phaser.GameObjects.Image>();
  private weedSprites = new Map<string, Phaser.GameObjects.Sprite>();
  private pickupSprites = new Map<string, Phaser.GameObjects.Sprite>();
  private questArrow!: Phaser.GameObjects.Image;
  private edgeBadge!: Phaser.GameObjects.Container;
  private edgePointer!: Phaser.GameObjects.Image;
  private edgeBadgeIcon!: Phaser.GameObjects.Image;
  private edgeBadgeLabel!: Phaser.GameObjects.Text;
  private tapMarker!: Phaser.GameObjects.Graphics;
  private highlightRing!: Phaser.GameObjects.Graphics;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private movingShadows: Array<{ target: Phaser.GameObjects.Sprite; shadow: Phaser.GameObjects.Ellipse; offsetY: number }> = [];

  private hud!: HudOverlay;
  private dialogue!: DialogueOverlay;
  private crafting!: CraftingOverlay;
  private pinboard!: PinboardOverlay;
  private worldMap!: WorldMapOverlay;
  private shippingBin!: ShippingBinOverlay;
  private dayEnd!: DayEndOverlay;
  private shop!: ShopOverlay;
  private stickerAlbum!: StickerAlbumOverlay;
  private saveLoad!: SaveLoadOverlay;

  private eveningTint!: Phaser.GameObjects.Rectangle;
  private weatherTint!: Phaser.GameObjects.Rectangle;
  private weatherSprites: Phaser.GameObjects.Sprite[] = [];
  private isBoating = false;
  private canoeSprite: Phaser.GameObjects.Sprite | null = null;
  private isRidingPony = false;
  private ponySprite: Phaser.GameObjects.Sprite | null = null;
  private digSprites = new Map<string, Phaser.GameObjects.Image>();
  private treeHits = new Map<string, number>();
  private rockHits = new Map<string, number>();
  private speedBoostUntil = 0;
  private rippleTimer = 0;
  private demoSeasonOverride: SeasonId | null = null;

  private fishingState: 'idle' | 'waiting' | 'bite' = 'idle';
  private fishingBobber: Phaser.GameObjects.Sprite | null = null;
  private fishingPrompt: Phaser.GameObjects.Text | null = null;
  private fishingTimer: Phaser.Time.TimerEvent | null = null;

  private transitioning = false;
  private lastActivityAt = Date.now();
  private lastActionIcon = 'hand';
  private nearestTarget: InteractTarget | null = null;
  private stepTimer = 0;
  private pollenSprites: Phaser.GameObjects.Image[] = [];

  constructor() {
    super({ key: 'WorldScene' });
  }

  public create(): void {
    void initSaveStorage();
    this.state = loadSavedGame();

    // Optional visual QA helpers: ?demo=m2 | m3 | m4 | m4b | m5 (&loc=&fest=1&house=3&evening=1&shop=1&bin=1&season=&weather=&album=1&pinboard=1&pony=1&backpack=1)
    const params = new URLSearchParams(window.location.search);
    const demo = params.get('demo');
    if (demo === 'm2' || demo === 'm3' || demo === 'm4' || demo === 'm4b' || demo === 'm5') {
      this.state.unlockedLocations = Object.keys(WORLD_MAPS);
      this.state.unlockedSideQuests =
        demo === 'm2' ? ['sq1', 'sq2', 'sq3', 'sq4'] : ['sq1', 'sq2', 'sq3', 'sq4', 'sq5', 'sq6', 'sq7', 'sq8'];
      this.state.currentChapter = demo === 'm2' ? 2 : demo === 'm3' ? 4 : 5;
      this.state.activeQuestId = demo === 'm2' ? 'c2_q1' : demo === 'm3' ? 'c4_q1' : null;
      this.state.worldFlags.repairedTargets.push('gartenstufe', 'garden_path_spot');
      if (demo === 'm4' || demo === 'm4b' || demo === 'm5') {
        this.state.gold = 420;
        this.state.houseLevel = (Number(params.get('house')) === 2 ? 2 : Number(params.get('house')) === 3 ? 3 : 1);
        this.state.caughtFish = ['fish_goldfish', 'fish_bluegill', 'fish_trout', 'fish_salmon'];
        this.state.foundMinerals = ['copper_ore', 'gold_ore', 'crystal_blue', 'crystal_amber', 'crystal_violet'];
        this.state.ownedFurniture = ['aquarium', 'crystal_shelf', 'star_rug', 'fairy_lights', 'armchair', 'pet_bed'];
        this.state.unlockedSeeds = ['carrot', 'wheat', 'strawberry', 'sunflower', 'pumpkin'];
        this.state.inventory = {
          carrot: 4,
          strawberry: 3,
          pumpkin: 2,
          fish_goldfish: 2,
          fish_salmon: 1,
          crystal_blue: 2,
          wood: 12,
          stone: 10,
          copper_ore: 4,
          apple: 2,
          wild_berry: 3,
          wheat: 3,
          karotten_muffin: 2,
          erdbeertoertchen: 1,
        };
        this.state.shippingBin = { carrot: 2, fish_goldfish: 1 };
        this.state.worldFlags.zauberbaumState = 'blooming';
        if (params.get('evening') === '1') {
          this.state.dayTimeMs = 285_000;
        }
      }
      if (demo === 'm5') {
        this.state.weather = 'sunny';
        this.state.selectedHotbarItem = params.get('tool') || 'hoe';
        this.state.gardenPlots.forEach((p, idx) => {
          p.tilled = idx < 4;
          p.cropId = idx < 2 ? 'carrot' : null;
          p.stage = idx < 2 ? 3 : 0;
          p.watered = idx < 2;
        });
      }
      if (demo === 'm4b') {
        const sParam = params.get('season');
        if (sParam === 'spring' || sParam === 'summer' || sParam === 'autumn' || sParam === 'winter') {
          this.demoSeasonOverride = sParam;
          const idx = ['spring', 'summer', 'autumn', 'winter'].indexOf(sParam);
          this.state.dayNumber = idx * 7 + 1;
        }
        const wParam = params.get('weather');
        this.state.weather =
          wParam === 'sunny' || wParam === 'rain' || wParam === 'snow' ? wParam : 'sunny';
        this.state.unlockedStickers = [
          'crop_carrot', 'crop_strawberry', 'crop_pumpkin',
          'fish_goldfish', 'fish_salmon', 'min_crystal_blue', 'min_crystal_violet',
          'treasure_acorn', 'treasure_compass', 'animal_pony', 'animal_pig',
          'season_spring', 'season_autumn', 'season_winter', 'place_greenhouse', 'place_treehouse',
        ];
        this.state.friendships = { bibo: 8, mila: 6, lotta: 6, brumm: 4, frida: 4, quaki: 4, pip: 6 };
        this.state.greenhousePlots[0].tilled = true;
        this.state.greenhousePlots[0].cropId = 'carrot';
        this.state.greenhousePlots[0].stage = 3;
        this.state.greenhousePlots[0].watered = true;
        this.state.greenhousePlots[1].tilled = true;
        this.state.greenhousePlots[1].cropId = 'strawberry';
        this.state.greenhousePlots[1].stage = 2;
        this.state.greenhousePlots[1].watered = true;
        this.state.greenhousePlots[6].tilled = true;
        this.state.greenhousePlots[6].cropId = 'sunflower';
        this.state.greenhousePlots[6].stage = 3;
        this.state.greenhousePlots[6].watered = true;
      }
      if (params.get('fest') === '1') {
        this.state.currentChapter = 5;
        this.state.activeQuestId = null;
        this.state.worldFlags.zauberbaumState = 'blooming';
        this.state.worldFlags.festivalCelebrated = true;
        this.state.worldFlags.endlessMode = true;
        this.state.worldFlags.characterVariants.pip = 'with_scarf';
        this.state.worldFlags.repairedTargets.push('wimpel_spot', 'laterne_spot', 'bank_spot', 'schirm_spot');
        this.state.worldFlags.festtafelItems = ['fest_kuerbissuppe', 'honig_apfel_kuchen'];
        this.state.completedSideQuests = ['sq1', 'sq2', 'sq3', 'sq4', 'sq5', 'sq6', 'sq7', 'sq8'];
      }
      const targetLoc = params.get('loc');
      if (targetLoc && WORLD_MAPS[targetLoc]) {
        this.state.currentLocation = targetLoc;
        const m = getWorldMap(targetLoc, this.state.houseLevel);
        this.state.playerPos = { ...(m?.defaultSpawn ?? { x: 20, y: 18 }) };
      }
    }

    if (!WORLD_MAPS[this.state.currentLocation]) {
      this.state.currentLocation = 'hofmitte';
      this.state.playerPos = { ...WORLD_MAPS.hofmitte.defaultSpawn };
    }
    audioManager.setSettings(this.state.settings.voiceEnabled, this.state.settings.musicEnabled);
    createCozyAnimations(this);
    createExtra16Animations(this);

    const uiRoot = document.getElementById('ui-root')!;
    uiRoot.innerHTML = '';

    this.dialogue = new DialogueOverlay(uiRoot);
    this.crafting = new CraftingOverlay(uiRoot);
    this.pinboard = new PinboardOverlay(uiRoot);
    this.worldMap = new WorldMapOverlay(uiRoot);
    this.shippingBin = new ShippingBinOverlay(uiRoot);
    this.dayEnd = new DayEndOverlay(uiRoot);
    this.shop = new ShopOverlay(uiRoot);
    this.stickerAlbum = new StickerAlbumOverlay(uiRoot);
    this.saveLoad = new SaveLoadOverlay(uiRoot);

    registerNativeHandlers({
      onBeforeBackground: () => {
        if (this.state) void saveGameNow(this.state);
        audioManager.setAppBackgrounded(true);
      },
      onResumeForeground: () => {
        audioManager.setAppBackgrounded(false);
      },
      onBackButton: () => this.closeTopModal(),
    });

    this.hud = new HudOverlay(uiRoot, {
      onRepeatHint: () => {
        this.markActive();
        audioManager.repeatCurrentQuestHint(this.state);
      },
      onOpenMap: () => {
        if (this.isAnyModalOpen()) return;
        this.markActive();
        this.worldMap.show(
          this.state,
          (locId) => {
            if (locId === this.state.currentLocation) return;
            const spawn = WORLD_MAPS[locId]?.defaultSpawn ?? { x: 20, y: 18 };
            this.transitionTo(locId, spawn.x, spawn.y);
          },
          () => this.refreshHud(),
        );
      },
      onToggleMusic: () => {
        this.state.settings.musicEnabled = !this.state.settings.musicEnabled;
        audioManager.setSettings(this.state.settings.voiceEnabled, this.state.settings.musicEnabled);
        saveGame(this.state);
        this.refreshHud();
      },
      onOpenAlbum: () => {
        if (this.isAnyModalOpen()) return;
        this.markActive();
        audioManager.playSfx('menu_open');
        this.stickerAlbum.show(this.state, () => this.refreshHud());
      },
      onOpenSave: () => {
        if (this.isAnyModalOpen()) return;
        this.markActive();
        this.openSaveLoadModal();
      },
      onDismountPony: () => {
        this.dismountPony(true);
      },
      onEatSnack: (itemId: string) => {
        this.handleEatSnack(itemId);
      },
      onSelectHotbar: (itemId) => {
        this.state.selectedHotbarItem = itemId;
        this.refreshHud();
      },
      onActionButton: () => {
        this.markActive();
        if (this.isAnyModalOpen()) return;
        if (this.fishingState !== 'idle') {
          this.handleFishingTap();
          return;
        }
        if (this.isBoating) {
          this.startFishing();
          return;
        }
        if (this.nearestTarget) {
          this.executeInteraction(this.nearestTarget);
        }
      },
      onJoystick: (dx, dy) => {
        this.joyVec.x = dx;
        this.joyVec.y = dy;
        if (Math.abs(dx) > 0.1 || Math.abs(dy) > 0.1) {
          this.moveTarget = null;
          this.markActive();
        }
      },
    });
    this.hud.mount();

    this.worldGroup = this.add.group();
    this.tapMarker = this.add.graphics().setDepth(950);
    this.highlightRing = this.add.graphics().setDepth(8);
    this.questArrow = this.add.image(0, 0, 'fx_arrow').setScale(1.35).setDepth(9999).setVisible(false);

    const badgeBg = this.add.circle(0, 0, 20, 0xffe680, 0.96).setStrokeStyle(3, 0x3a212e);
    this.edgeBadgeIcon = this.add.image(0, 0, 'fx_arrow').setDisplaySize(24, 24);
    this.edgePointer = this.add.image(0, -28, 'fx_arrow').setScale(1.2);
    this.edgeBadgeLabel = this.add
      .text(0, 26, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fff6e0',
        backgroundColor: '#3a212e',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5, 0);
    this.edgeBadge = this.add
      .container(0, 0, [badgeBg, this.edgeBadgeIcon, this.edgePointer, this.edgeBadgeLabel])
      .setScrollFactor(0)
      .setDepth(9998)
      .setVisible(false);
    this.eveningTint = this.add
      .rectangle(0, 0, 4000, 3000, 0xff8c42, 0)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(9400);
    this.weatherTint = this.add
      .rectangle(0, 0, 4000, 3000, 0x5c89c9, 0)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(9395);

    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = this.input.keyboard.addKeys('W,A,S,D,SPACE,E') as Record<string, Phaser.Input.Keyboard.Key>;
    }

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.isAnyModalOpen() || this.transitioning) return;
      this.markActive();
      if (this.fishingState !== 'idle') {
        this.handleFishingTap();
        return;
      }
      const wx = pointer.worldX;
      const wy = pointer.worldY;
      const hit = this.findTappedTarget(wx, wy);
      if (hit) {
        this.showTapPulse(hit.x, hit.y, 0xffe478);
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, hit.x, hit.y);
        if (dist <= hit.radius + 24) {
          this.executeInteraction(hit);
        } else {
          this.moveTarget = { x: hit.x, y: hit.y, pending: hit };
        }
      } else {
        this.showTapPulse(wx, wy, 0xffffff);
        this.moveTarget = { x: wx, y: wy };
      }
    });

    this.loadMap(this.state.currentLocation, this.state.playerPos.x, this.state.playerPos.y);
    this.updateCameraZoom();
    this.scale.on('resize', () => this.updateCameraZoom());

    this.cameras.main.fadeIn(320, 47, 92, 42);
    this.refreshHud();

    if (!demo) {
      this.time.delayedCall(450, () => {
        const q = getQuestInfo(this.state.activeQuestId)?.quest;
        if (q && q.id === 'c1_q1') {
          this.dialogue.show({ speaker: q.speaker, text: q.text, audio: q.audio });
        }
      });
    } else if (demo === 'm4' || demo === 'm4b' || demo === 'm5') {
      if (params.get('bin') === '1') {
        this.time.delayedCall(250, () => this.openShippingBin());
      } else if (params.get('shop') === '1') {
        this.time.delayedCall(250, () => this.openShop());
      } else if (params.get('album') === '1') {
        this.time.delayedCall(250, () => this.stickerAlbum.show(this.state, () => this.refreshHud()));
      } else if (params.get('pinboard') === '1') {
        this.time.delayedCall(250, () => this.pinboard.show(this.state, () => this.refreshHud(), () => this.refreshHud()));
      } else if (params.get('backpack') === '1') {
        this.time.delayedCall(250, () => this.hud.openBackpackModal());
      } else if (params.get('save') === '1') {
        this.time.delayedCall(250, () => this.openSaveLoadModal());
      }
      if (params.get('pony') === '1' && this.mapDef.type === 'outdoor') {
        this.time.delayedCall(120, () => this.mountPony(false));
      }
    }
  }

  private openSaveLoadModal(): void {
    audioManager.playSfx('menu_open');
    this.saveLoad.show({
      mode: 'ingame',
      currentState: this.state,
      onSaved: (slot) => {
        this.hud.showToast(`💾 Spielstand ${slot} gespeichert!`);
      },
      onStartOrLoad: (slot, loadedState) => {
        if (!loadedState) return;
        this.state = loadedState;
        this.loadMap(this.state.currentLocation, this.state.playerPos.x, this.state.playerPos.y);
        this.refreshHud();
        this.hud.showToast(`▶️ Spielstand ${slot} geladen!`);
      },
    });
  }

  private updateCameraZoom(): void {
    const sw = this.scale.width;
    const sh = this.scale.height;
    const isInterior = this.mapDef?.type === 'interior';
    const zoom = isInterior
      ? Math.max(sw / (this.mapDef.width * TILE_SIZE), sh / (this.mapDef.height * TILE_SIZE))
      : Phaser.Math.Clamp(Math.min(sw / (22 * TILE_SIZE), sh / (13.5 * TILE_SIZE)), 2.6, 4.2);
    this.cameras.main.setZoom(zoom);
    this.cameras.main.setBackgroundColor(isInterior ? '#2b1d19' : '#2f5c2a');
  }

  private isAnyModalOpen(): boolean {
    return (
      this.dialogue.isOpen() ||
      this.crafting.isOpen() ||
      this.pinboard.isOpen() ||
      this.worldMap.isOpen() ||
      this.shippingBin.isOpen() ||
      this.dayEnd.isOpen() ||
      this.shop.isOpen() ||
      this.stickerAlbum.isOpen() ||
      this.saveLoad.isOpen() ||
      this.hud.isBackpackOpen()
    );
  }

  private closeTopModal(): boolean {
    if (this.saveLoad.isOpen()) {
      this.saveLoad.close();
      return true;
    }
    if (this.hud.isBackpackOpen()) {
      this.hud.closeBackpack();
      return true;
    }
    if (this.stickerAlbum.isOpen()) {
      this.stickerAlbum.close();
      return true;
    }
    if (this.shop.isOpen()) {
      this.shop.close();
      return true;
    }
    if (this.shippingBin.isOpen()) {
      this.shippingBin.close();
      return true;
    }
    if (this.pinboard.isOpen()) {
      this.pinboard.close();
      return true;
    }
    if (this.crafting.isOpen()) {
      this.crafting.close();
      return true;
    }
    if (this.worldMap.isOpen()) {
      this.worldMap.close();
      return true;
    }
    if (this.dialogue.isOpen()) {
      this.dialogue.close();
      return true;
    }
    return false;
  }

  private markActive(): void {
    this.lastActivityAt = Date.now();
    this.hud.setHintPulse(false);
  }

  private isExitCurrentlyUnlocked(ex: { targetLocation: string; locked?: boolean }): boolean {
    if (ex.locked) return false;
    if (ex.targetLocation === 'waldteich' && this.mapDef.id === 'holzwerkstatt') {
      return this.state.worldFlags.repairedTargets.includes('broken_bridge') ||
        this.state.unlockedLocations.includes('waldteich');
    }
    return this.state.unlockedLocations.includes(ex.targetLocation);
  }

  private loadMap(locId: string, spawnTx: number, spawnTy: number): void {
    this.worldGroup.clear(true, true);
    this.pollenSprites = [];
    this.movingShadows = [];
    this.interactables = [];
    this.propSprites.clear();
    this.plotSoilSprites.clear();
    this.plotCropSprites.clear();
    this.weedSprites.clear();
    this.pickupSprites.clear();
    this.digSprites.clear();
    this.treeHits.clear();
    this.rockHits.clear();
    this.clearWeatherOverlays();
    this.moveTarget = null;
    this.isBoating = false;
    this.canoeSprite = null;
    this.dismountPony(false);
    this.cancelFishing();

    // Seamlessly auto-unlock Glitzerhöhle (with Werkstatt) & Glitzersee (with Waldteich)
    if (this.state.unlockedLocations.includes('holzwerkstatt') && !this.state.unlockedLocations.includes('glitzerhoehle')) {
      this.state.unlockedLocations.push('glitzerhoehle');
    }
    if (this.state.unlockedLocations.includes('waldteich') && !this.state.unlockedLocations.includes('glitzersee')) {
      this.state.unlockedLocations.push('glitzersee');
    }

    const map = getWorldMap(locId, this.state.houseLevel);
    if (!map) return;
    this.mapDef = map;
    this.state.currentLocation = locId;
    this.state.playerPos = { x: spawnTx, y: spawnTy };

    const mood =
      map.type === 'interior'
        ? 'indoor'
        : locId === 'picknickwiese' && this.state.worldFlags.festivalCelebrated
          ? 'party'
          : 'outdoor';
    audioManager.setLocationMood(mood);

    // 1. Ground rendering
    if (map.type === 'interior') {
      this.renderInteriorGround(map);
    } else {
      this.renderOutdoorGround(map);
    }

    // 2. Auto-joining fences
    if (map.fences && map.fences.length > 0) {
      const fenceMap = new Map<string, 'wood' | 'white'>();
      for (const f of map.fences) fenceMap.set(`${f.tx},${f.ty}`, f.style);
      for (const f of map.fences) {
        const has = (x: number, y: number) => fenceMap.get(`${x},${y}`) === f.style;
        const mask = getFenceMask(has, f.tx, f.ty);
        const key = `prop_fence_${f.style}_${mask}`;
        const wx = f.tx * TILE_SIZE + 8;
        const wy = f.ty * TILE_SIZE + 16;
        const img = this.add.image(wx, wy, key).setOrigin(0.5, 1).setDepth(wy - 1);
        this.worldGroup.add(img);
      }
    }

    // 3. Connected auto-tiled garden plots (gemuesegarten)
    for (const coord of map.gardenPlots ?? []) {
      const wx = coord.tx * TILE_SIZE + 8;
      const wy = coord.ty * TILE_SIZE + 8;
      const soilTileKey = map.type === 'interior' ? 'cozy_tiles' : getSeasonalTileKey(this.getCurrentSeason());
      const soil = this.add.image(wx, wy, soilTileKey, COZY_TILE_IDS.farm_00000000).setDepth(4);
      const crop = this.add.image(wx, wy + 7, 'prop_crop_carrot_0').setOrigin(0.5, 1).setDepth(wy + 6).setVisible(false);
      this.worldGroup.add(soil);
      this.worldGroup.add(crop);
      this.plotSoilSprites.set(coord.id, soil);
      this.plotCropSprites.set(coord.id, crop);
      this.interactables.push({
        id: `plot_${coord.id}`,
        kind: 'plot',
        x: wx,
        y: wy,
        radius: 16,
        icon: 'hand',
        plotId: coord.id,
      });
    }
    this.syncGardenPlotVisuals();

    const now = Date.now();

    // 4. Static & interactive props
    for (const prop of map.props) {
      // Hide locked border gates automatically once their chapters/locations unlock!
      if (prop.id === 'sign_workshop_locked' && this.state.unlockedLocations.includes('holzwerkstatt')) {
        continue;
      }
      if (prop.id === 'mb_gate_locked' && this.state.unlockedLocations.includes('blumenhuegel')) {
        continue;
      }
      if (prop.id === 'wt_gate_locked' && this.state.unlockedLocations.includes('beerenpfad')) {
        continue;
      }
      if (
        prop.id === 'bluetentor_hof' &&
        !this.state.unlockedLocations.includes('picknickwiese') &&
        this.state.worldFlags.zauberbaumState !== 'blooming'
      ) {
        continue;
      }

      // Skip already-mined rocks & split logs for today!
      if (prop.interactive === 'mine_rock') {
        if (
          this.state.caveRocksMined[prop.id] === this.state.dayNumber ||
          this.state.outdoorRocksMined?.[prop.id] === this.state.dayNumber
        ) {
          continue;
        }
      }
      if (prop.interactive === 'chop_log' && this.state.choppedTrees?.[prop.id] === this.state.dayNumber) {
        continue;
      }
      const alreadyChoppedTree =
        prop.interactive === 'chop_tree' && this.state.choppedTrees?.[prop.id] === this.state.dayNumber;

      let tex = alreadyChoppedTree ? 'prop_stump' : prop.texture;
      if (prop.id === 'zauberbaum' && this.state.worldFlags.zauberbaumState === 'blooming') {
        tex = 'bldg_zauberbaum_blooming';
      }
      if (prop.id === 'wohnhaus') {
        tex = this.state.houseLevel === 3 ? 'ex_lodge_green' : this.state.houseLevel === 2 ? 'prop_house_blue' : 'prop_house_red';
      }
      if (prop.interactive === 'berry_bushes') {
        const ts = this.state.worldFlags.berriesCollected[prop.id] ?? 0;
        if (ts > 0 && now - ts < ANIMAL_PRODUCT_RESPAWN_MS) {
          tex = tex === 'ex_red_berry_bush' ? 'ex_red_berry_bush_picked' : 'ex_blueberry_bush_picked';
        }
      }
      if (prop.interactive === 'mine_rock' && this.state.caveRocksMined[prop.id] === this.state.dayNumber) {
        continue;
      }
      if (prop.id === 'festtafel') {
        const items = this.state.worldFlags.festtafelItems;
        if (items.includes('fest_kuerbissuppe') && items.includes('honig_apfel_kuchen')) {
          tex = 'bldg_festtafel_full';
        } else if (items.includes('fest_kuerbissuppe') || items.includes('honig_apfel_kuchen')) {
          tex = 'bldg_festtafel_soup';
        } else {
          tex = 'bldg_festtafel_empty';
        }
      }
      if (prop.id === 'gartenstufe') {
        tex = this.state.worldFlags.repairedTargets.includes('gartenstufe')
          ? 'bldg_stufe_fixed'
          : 'bldg_stufe_broken';
      }
      if (prop.id === 'broken_fence_1' || prop.id === 'broken_fence_2') {
        tex = this.state.worldFlags.repairedTargets.includes(prop.id)
          ? 'bldg_fixed_fence'
          : 'bldg_broken_fence';
      }
      if (prop.id === 'broken_bridge') {
        tex = this.state.worldFlags.repairedTargets.includes('broken_bridge')
          ? 'bldg_fixed_bridge'
          : 'bldg_broken_bridge';
      }
      if (prop.id === 'heunest_mila') {
        const ts = this.state.worldFlags.animalProductsCollected['egg'] ?? 0;
        const ready = ts === 0 || now - ts >= ANIMAL_PRODUCT_RESPAWN_MS;
        tex = ready ? 'int_hay_nest_egg' : 'int_hay_nest';
      }
      if (prop.id === 'strohecke_lotta') {
        const ts = this.state.worldFlags.animalProductsCollected['wool'] ?? 0;
        const ready = ts === 0 || now - ts >= ANIMAL_PRODUCT_RESPAWN_MS;
        tex = ready ? 'int_straw_corner_wool' : 'int_straw_corner';
      }

      tex = resolveSeasonalTexture(this, tex, this.getCurrentSeason());
      const sp = this.add
        .sprite(prop.x * TILE_SIZE, prop.y * TILE_SIZE, tex)
        .setOrigin(0.5, prop.originY ?? 1)
        .setDepth(prop.layer === 'ground' ? 5 : prop.y * TILE_SIZE + (prop.depthOffset ?? 0));
      if (prop.id === 'wohnhaus' && this.state.houseLevel === 3) {
        sp.setScale(0.72);
      }
      if (prop.id === 'pony_sternchen' && this.anims.exists('cozy_horse_idle')) {
        sp.play('cozy_horse_idle');
      }
      if (prop.id === 'insel_truhe' && this.state.islandChestOpenedDay === this.state.dayNumber) {
        sp.setAlpha(0.65);
      }

      // Ground contact shadow for upright props (skip ground-flat, wall-mounted, ghost spots & pre-shadowed NPCs)
      const isWallMount = map.type === 'interior' && prop.y <= 3.2;
      const isPreShadowedNpc = ['bibo', 'brumm', 'frida', 'pip', 'bibo_fest', 'brumm_fest', 'frida_fest', 'pip_fest', 'ws_brumm', 'bs_frida'].includes(prop.id);
      const isGhostSpot =
        prop.id === 'futterkrippe_spot' ||
        prop.id === 'vogelscheuche_spot' ||
        prop.id === 'boot_spot' ||
        prop.id === 'wimpel_spot' ||
        prop.id === 'laterne_spot' ||
        prop.id === 'bank_spot' ||
        prop.id === 'schirm_spot';
      if (prop.layer !== 'ground' && !isWallMount && !isPreShadowedNpc && !isGhostSpot) {
        const isTree = tex.includes('tree_') || tex.includes('zauberbaum');
        const isBuilding = tex.includes('house') || tex.includes('barn') || tex.includes('coop') || tex.includes('shed') || tex.includes('greenhouse') || tex.includes('cottage') || tex.includes('lodge') || tex.includes('treehouse') || tex.includes('windmill') || tex.includes('cave_granite') || tex.includes('cave_snowy');
        const rawW = sp.displayWidth || 16;
        const sw = isTree
          ? Phaser.Math.Clamp(rawW * 0.62, 16, 46)
          : isBuilding
            ? Phaser.Math.Clamp(rawW * 0.86, 26, 86)
            : Phaser.Math.Clamp(rawW * 0.78, 10, 44);
        const sh = isTree
          ? Phaser.Math.Clamp(sw * 0.32, 6, 13)
          : isBuilding
            ? Phaser.Math.Clamp(sw * 0.24, 9, 18)
            : Phaser.Math.Clamp(sw * 0.34, 4, 12);
        const shadowY = prop.y * TILE_SIZE - (prop.originY === 0.5 ? 0 : 1);
        const shObj = this.add
          .ellipse(prop.x * TILE_SIZE, shadowY, sw, sh, 0x1a1317, isBuilding ? 0.26 : 0.22)
          .setDepth(Math.max(4, sp.depth - 0.5));
        this.worldGroup.add(shObj);
      }

      // Translucent cue ghosts until placed!
      if (prop.id === 'garden_path_spot') {
        sp.setOrigin(0.5, 0.5).setDepth(5).setAlpha(this.state.worldFlags.repairedTargets.includes('garden_path_spot') ? 1 : 0.35);
      }
      if (prop.id === 'futterkrippe_spot') {
        sp.setAlpha(this.state.worldFlags.repairedTargets.includes('futterkrippe_spot') ? 1 : 0.5);
      }
      if (prop.id === 'vogelscheuche_spot') {
        sp.setAlpha(this.state.worldFlags.sideQuestFlags.scarecrowPlaced ? 1 : 0.45);
      }
      if (prop.id === 'boot_spot') {
        const sailing = this.state.worldFlags.sideQuestFlags.quakiSails;
        sp.setAlpha(sailing ? 1 : 0.45);
        if (sailing) {
          this.tweens.add({
            targets: sp,
            x: sp.x + 28,
            y: sp.y - 6,
            duration: 3800,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
        }
      }
      if (
        prop.id === 'wimpel_spot' ||
        prop.id === 'laterne_spot' ||
        prop.id === 'bank_spot' ||
        prop.id === 'schirm_spot'
      ) {
        const placed =
          this.state.worldFlags.repairedTargets.includes(prop.id) ||
          (prop.id === 'schirm_spot' && this.state.completedSideQuests.includes('sq7'));
        sp.setAlpha(placed ? 1 : 0.42);
        if (prop.id === 'laterne_spot' && placed && this.textures.exists('glow_lamp_64')) {
          const glow = this.add
            .image(sp.x, sp.y - 24, 'glow_lamp_64')
            .setAlpha(0.45)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(850);
          this.worldGroup.add(glow);
        }
      }
      if (prop.interactive === 'weizenfeld') {
        const harvestedAt = this.state.worldFlags.fieldWheatHarvested[prop.id] ?? 0;
        if (harvestedAt > 0 && now - harvestedAt < WHEAT_FIELD_RESPAWN_MS) {
          sp.setVisible(false);
        } else if (this.anims.exists('cozy_wheat_sway')) {
          sp.play('cozy_wheat_sway');
        }
      }

      // Play animated sprites on NPCs & Windmill!
      if (prop.id === 'bibo' || prop.id === 'bibo_fest') {
        if (this.anims.exists('bibo_idle')) sp.play('bibo_idle');
      }
      if (prop.id === 'brumm' || prop.id === 'ws_brumm' || prop.id === 'brumm_fest') {
        if (this.anims.exists('brumm_idle')) sp.play('brumm_idle');
      }
      if (prop.id === 'frida' || prop.id === 'bs_frida' || prop.id === 'frida_fest') {
        if (this.anims.exists('frida_idle')) sp.play('frida_idle');
      }
      if (prop.id === 'pip' || prop.id === 'pip_fest') {
        const scarf = this.state.worldFlags.characterVariants.pip === 'with_scarf';
        const anim = scarf ? 'pip_scarf_idle' : 'pip_idle';
        if (this.anims.exists(anim)) sp.play(anim);
      }
      if ((prop.id === 'mila' || prop.id === 'mila_fest') && this.anims.exists('cozy_chicken_idle')) {
        sp.play('cozy_chicken_idle');
      }
      if ((prop.id === 'lotta' || prop.id === 'lotta_bh' || prop.id === 'lotta_fest') && this.anims.exists('cozy_sheep_idle')) {
        sp.play('cozy_sheep_idle');
      }
      if ((prop.id === 'quaki' || prop.id === 'quaki_fest') && this.anims.exists('cozy_frog_idle')) {
        sp.play('cozy_frog_idle');
      }
      if (prop.id === 'fridas_muehle' && this.anims.exists('cozy_windmill')) sp.play('cozy_windmill');

      this.worldGroup.add(sp);
      this.propSprites.set(prop.id, sp);

      if (prop.interactive && !alreadyChoppedTree) {
        let icon = 'hand';
        if (prop.interactive === 'bibo' || prop.interactive === 'zauberbaum') icon = 'portrait_bibo';
        else if (prop.interactive === 'mila') icon = 'portrait_mila';
        else if (prop.interactive === 'lotta') icon = 'portrait_lotta';
        else if (prop.interactive === 'brumm') icon = 'portrait_brumm';
        else if (prop.interactive === 'frida') icon = 'portrait_frida';
        else if (prop.interactive === 'quaki') icon = 'portrait_quaki';
        else if (prop.interactive === 'pip') icon = 'portrait_pip';
        else if (prop.interactive.startsWith('door_') || prop.interactive.startsWith('tuer_') || prop.interactive === 'bluetentor') icon = 'door';
        else if (
          prop.interactive === 'hof_werkzeugkiste' ||
          prop.interactive === 'brumms_werkbank' ||
          prop.interactive === 'gartenstufe' ||
          prop.interactive === 'garden_path_spot' ||
          prop.interactive === 'broken_fence_1' ||
          prop.interactive === 'broken_fence_2' ||
          prop.interactive === 'futterkrippe_spot' ||
          prop.interactive === 'broken_bridge' ||
          prop.interactive === 'wimpel_spot' ||
          prop.interactive === 'laterne_spot' ||
          prop.interactive === 'bank_spot' ||
          prop.interactive === 'schirm_spot'
        ) {
          icon = 'hammer';
        } else if (prop.interactive === 'lottas_basteltisch') icon = 'blumenkranz';
        else if (prop.interactive === 'bienenstock') icon = 'honey';
        else if (prop.interactive === 'berry_bushes') icon = 'wild_berry';
        else if (prop.interactive === 'festtafel') icon = 'fest_kuerbissuppe';
        else if (prop.interactive === 'party_bell') icon = 'bell';
        else if (prop.interactive === 'verkaufsbox') icon = 'shipping_bin';
        else if (prop.interactive === 'ausbau_laden') icon = 'gold';
        else if (prop.interactive === 'mine_rock') icon = 'pickaxe';
        else if (prop.interactive === 'chop_tree' || prop.interactive === 'chop_log') icon = 'axe';
        else if (prop.interactive === 'fishing_spot') icon = 'fishing_rod';
        else if (prop.interactive === 'canoe_dock') icon = 'kleines_holzboot';
        else if (prop.interactive === 'island_chest') icon = 'gold';
        else if (prop.interactive === 'door_glitzerhoehle' || prop.interactive === 'tuer_glitzerhoehle_exit') icon = 'door';
        else if (prop.interactive === 'door_gewaechshaus') icon = 'greenhouse';
        else if (prop.interactive === 'door_baumhaus') icon = 'treehouse';
        else if (prop.interactive === 'baumhaus_fernglas') icon = 'binoculars';
        else if (prop.interactive === 'baumhaus_sticker_tafel') icon = 'sticker_album';
        else if (prop.interactive === 'ride_pony') icon = 'pony';
        else if (prop.interactive === 'fridas_muehle') icon = 'mill';
        else if (prop.interactive === 'fridas_backkueche') icon = 'karotten_muffin';
        else if (prop.interactive === 'dorf_pinnwand') icon = 'star';
        else if (prop.interactive === 'wasserfass') icon = 'watering_can_full';
        else if (prop.interactive === 'wassersteg') icon = 'pond_water';
        else if (prop.interactive === 'heunest_mila') icon = 'egg';
        else if (prop.interactive === 'strohecke_lotta') icon = 'wool';
        else if (prop.interactive === 'weizenfeld') icon = 'wheat';
        else if (prop.interactive === 'apfelbaeume' || prop.interactive === 'rand_apfelbaum') icon = 'apple';
        else if (prop.interactive === 'bett_speichern') icon = 'bed';

        this.interactables.push({
          id: prop.id,
          kind: 'prop',
          x: prop.x * TILE_SIZE,
          y: (prop.y - (prop.originY === 0.5 ? 0 : 0.2)) * TILE_SIZE,
          radius:
            prop.id === 'wohnhaus' ||
            prop.id === 'zauberbaum' ||
            prop.id === 'dorf_pinnwand' ||
            prop.id === 'fridas_muehle' ||
            prop.id === 'broken_bridge' ||
            prop.id === 'brumms_werkbank' ||
            prop.id === 'huehnerstall' ||
            prop.id === 'backstube_haus' ||
            prop.id === 'werkstatthuette'
              ? 34
              : 24,
          icon,
          prop,
        });
      }
    }

    // Show upgraded birdhouse & fluttering extra16 bluebirds after sq2 in gemuesegarten!
    if (locId === 'gemuesegarten' && this.state.worldFlags.sideQuestFlags.birdhousePlaced) {
      const bh = this.add.image(7.5 * TILE_SIZE, 9.8 * TILE_SIZE, 'ex_birdhouse_blue').setDepth(200);
      this.worldGroup.add(bh);
      if (this.state.worldFlags.sideQuestFlags.songbirdsSpawned && this.anims.exists('extra_bluebird_fly')) {
        for (let i = 0; i < 3; i++) {
          const bird = this.add
            .sprite((6 + i * 2) * TILE_SIZE, (8 + (i % 2)) * TILE_SIZE, 'exanim_bluebird_fly')
            .setDepth(920);
          bird.play('extra_bluebird_fly');
          this.worldGroup.add(bird);
          this.tweens.add({
            targets: bird,
            x: bird.x + (i % 2 === 0 ? 36 : -36),
            y: bird.y - 16,
            duration: 2100 + i * 400,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
        }
      }
    }

    // Owned house furniture inside innen_wohnhaus (incl. live Aquarium & Crystal Shelf!)
    if (locId === 'innen_wohnhaus') {
      const owned = this.state.ownedFurniture;
      const aqX = map.width >= 28 ? 17.5 : map.width >= 24 ? 13.6 : 13.8;
      const aqY = map.width >= 28 ? 6.2 : 5.6;
      if (owned.includes('star_rug')) {
        this.worldGroup.add(this.add.image((map.width / 2 - 4) * TILE_SIZE, (map.height - 5.2) * TILE_SIZE, 'int_star_rug').setDepth(4));
      }
      if (owned.includes('fairy_lights')) {
        const fl = this.add.image((map.width / 2) * TILE_SIZE, 2.5 * TILE_SIZE, 'int_fairy_lights').setDepth(500);
        this.worldGroup.add(fl);
        this.worldGroup.add(this.add.image((map.width / 2) * TILE_SIZE, 3.0 * TILE_SIZE, 'glow_lamp_128').setAlpha(0.24).setBlendMode(Phaser.BlendModes.ADD).setDepth(850));
      }
      if (owned.includes('aquarium')) {
        const ax = aqX * TILE_SIZE;
        const ay = aqY * TILE_SIZE;
        this.worldGroup.add(this.add.image(ax, ay, 'int_aquarium').setOrigin(0.5, 1).setDepth(ay));
        const fishList = this.state.caughtFish.length > 0 ? this.state.caughtFish : [];
        fishList.slice(0, 5).forEach((fid, idx) => {
          const animName =
            fid === 'fish_goldfish'
              ? 'fish_swim_goldfish'
              : fid === 'fish_salmon'
                ? 'fish_swim_salmon'
                : fid === 'fish_trout' || fid === 'fish_pike'
                  ? 'fish_swim_trout'
                  : 'fish_swim_bluegill';
          if (!this.anims.exists(`extra_${animName}`)) return;
          const fx = ax - 11 + (idx % 3) * 11;
          const fy = ay - 25 + Math.floor(idx / 3) * 7;
          const fsp = this.add.sprite(fx, fy, `exanim_${animName}`).setScale(0.52).setDepth(ay + 5);
          fsp.play(`extra_${animName}`);
          this.worldGroup.add(fsp);
          this.tweens.add({
            targets: fsp,
            x: fx + (idx % 2 === 0 ? 6 : -6),
            duration: 1800 + idx * 350,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
            onYoyo: () => fsp.setFlipX(!fsp.flipX),
            onRepeat: () => fsp.setFlipX(!fsp.flipX),
          });
        });
      }
      if (owned.includes('crystal_shelf')) {
        const sx = (map.width >= 28 ? 5.6 : 6.4) * TILE_SIZE;
        const sy = (map.width >= 28 ? 6.0 : 5.4) * TILE_SIZE;
        this.worldGroup.add(this.add.image(sx, sy, 'int_crystal_shelf').setOrigin(0.5, 1).setDepth(sy));
        const gemMap: Record<string, string> = {
          crystal_blue: 'ex_crystals_blue',
          crystal_amber: 'ex_crystals_amber',
          crystal_green: 'ex_crystals_green',
          crystal_violet: 'ex_crystals_violet',
          copper_ore: 'ex_sandstone_boulder_2',
          gold_ore: 'ex_redrock_boulder_2',
        };
        this.state.foundMinerals.slice(0, 6).forEach((mid, idx) => {
          const gtex = gemMap[mid];
          if (!gtex || !this.textures.exists(gtex)) return;
          const gx = sx - 12 + (idx % 3) * 12;
          const gy = sy - (idx < 3 ? 25 : 15);
          this.worldGroup.add(this.add.image(gx, gy, gtex).setScale(0.32).setDepth(sy + 4));
        });
      }
      if (owned.includes('armchair')) {
        const cx = (map.width >= 28 ? 9.8 : map.width - 4.0) * TILE_SIZE;
        const cy = (map.height - 6.0) * TILE_SIZE;
        this.worldGroup.add(this.add.image(cx, cy, 'int_armchair').setOrigin(0.5, 1).setDepth(cy));
      }
      if (owned.includes('pet_bed')) {
        const px = 4.0 * TILE_SIZE;
        const py = (map.height - 3.0) * TILE_SIZE;
        this.worldGroup.add(this.add.image(px, py, 'int_pet_bed').setOrigin(0.5, 1).setDepth(py));
        if (this.anims.exists('cozy_cat_idle')) {
          const cat = this.add.sprite(px, py - 5, 'anim_cat_idle').setDepth(py + 2);
          cat.play('cozy_cat_idle');
          this.worldGroup.add(cat);
        }
      }
    }

    // Drifting blossom petals around blooming Zauberbaum & Picknickwiese
    if (
      (locId === 'hofmitte' && this.state.worldFlags.zauberbaumState === 'blooming') ||
      locId === 'picknickwiese'
    ) {
      if (this.anims.exists('extra_falling_petals')) {
        const petals = this.add
          .sprite((locId === 'hofmitte' ? 23 : 23.5) * TILE_SIZE, (locId === 'hofmitte' ? 12 : 16) * TILE_SIZE, 'exanim_falling_petals')
          .setScale(1.4)
          .setAlpha(0.75)
          .setDepth(922);
        petals.play('extra_falling_petals');
        this.worldGroup.add(petals);
      }
    }

    // Side-quest reward decorations displayed visibly in the world!
    if (locId === 'picknickwiese') {
      if (this.state.completedSideQuests.includes('sq7')) {
        const blanket = this.add.image(29.8 * TILE_SIZE, 24.2 * TILE_SIZE, 'ex_picnic_blanket_red').setDepth(6);
        this.worldGroup.add(blanket);
      }
      if (this.state.completedSideQuests.includes('sq5')) {
        const stool = this.add.image(27.2 * TILE_SIZE, 23.6 * TILE_SIZE, 'bldg_pilz_hocker').setDepth(23.6 * TILE_SIZE);
        this.worldGroup.add(stool);
      }
      if (this.state.worldFlags.festivalCelebrated) {
        this.spawnConfettiBurst(23.5 * TILE_SIZE, 16 * TILE_SIZE, 24);
      }
    }
    if (locId === 'innen_backstube' && this.state.completedSideQuests.includes('sq8')) {
      const medal = this.add.image(10.0 * TILE_SIZE, 2.5 * TILE_SIZE, 'bldg_meister_abzeichen').setDepth(900);
      this.worldGroup.add(medal);
    }
    if (locId === 'holzwerkstatt' && this.state.completedSideQuests.includes('sq5')) {
      const stool = this.add.image(23.4 * TILE_SIZE, 16.4 * TILE_SIZE, 'bldg_pilz_hocker').setDepth(16.4 * TILE_SIZE);
      this.worldGroup.add(stool);
    }

    // 5. Ambient warm light glow overlays
    for (const g of map.glows ?? []) {
      if (!this.textures.exists(g.key)) continue;
      const glow = this.add
        .image(g.x * TILE_SIZE, g.y * TILE_SIZE, g.key)
        .setAlpha(g.alpha)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(850);
      this.worldGroup.add(glow);
    }

    // 6. Living animated props & animals (supports both cozy_ and extra: prefixed strips!)
    for (const ap of map.animated ?? []) {
      const isExtra = ap.anim.startsWith('extra:');
      const rawName = isExtra ? ap.anim.slice('extra:'.length) : ap.anim;
      const animKey = isExtra ? `extra_${rawName}` : `cozy_${rawName}`;
      const texKey = isExtra ? `exanim_${rawName}` : `anim_${rawName}`;
      if (!this.anims.exists(animKey) || !this.textures.exists(texKey)) continue;
      const wx = ap.x * TILE_SIZE;
      const wy = ap.y * TILE_SIZE;
      const sp = this.add
        .sprite(wx, wy, texKey)
        .setOrigin(0.5, 1)
        .setDepth(ap.depth ?? wy)
        .setFlipX(Boolean(ap.flipX));
      if (ap.scale) sp.setScale(ap.scale);
      sp.play(animKey);
      this.worldGroup.add(sp);

      const isGroundAnimal =
        /^(cow|sheep|pig|dog|cat|chicken|chick|bunny|frog)/.test(rawName) ||
        ['mountain_goat_walk', 'hedgehog_walk', 'fawn_walk', 'red_fox_idle', 'otter_walk', 'turtle_walk', 'snowy_owl_idle'].includes(rawName);
      if (isGroundAnimal) {
        const sw = Phaser.Math.Clamp((sp.displayWidth || 18) * 0.72, 10, 32);
        const sh = Phaser.Math.Clamp(sw * 0.34, 4, 10);
        const shadow = this.add
          .ellipse(wx, wy - 1, sw, sh, 0x1a1317, 0.24)
          .setDepth(Math.max(4, sp.depth - 0.5));
        this.worldGroup.add(shadow);
        if (ap.patrol) {
          this.movingShadows.push({ target: sp, shadow, offsetY: -1 });
        }
      }

      if (ap.glow && this.textures.exists(ap.glow)) {
        const g = this.add
          .image(wx, wy - 10, ap.glow)
          .setAlpha(ap.glowAlpha ?? 0.35)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(850);
        this.worldGroup.add(g);
      }

      if (ap.patrol) {
        this.tweens.add({
          targets: sp,
          x: wx + ap.patrol.dx,
          y: wy + ap.patrol.dy,
          duration: ap.patrol.duration,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
          onYoyo: () => {
            if (!ap.anim.startsWith('butterfly') && ap.anim !== 'bee') sp.setFlipX(!sp.flipX);
          },
          onRepeat: () => {
            if (!ap.anim.startsWith('butterfly') && ap.anim !== 'bee') sp.setFlipX(!sp.flipX);
          },
        });
      }

      // Make M4B extra farm & forest animals pettable with hearts & stickers!
      const animalStickerMap: Record<string, [string, string]> = {
        pig_idle: ['animal_pig', 'Schweinchen'],
        pig_walk: ['animal_pig', 'Schweinchen'],
        'extra:mountain_goat_walk': ['animal_goat', 'Bergziege'],
        'extra:hedgehog_walk': ['animal_hedgehog', 'Igel'],
        'extra:fawn_walk': ['animal_fawn', 'Rehkitz'],
        'extra:red_fox_idle': ['animal_hedgehog', 'Fuchs'],
        'extra:duckling_swim': ['animal_fawn', 'Entenküken'],
      };
      const meta = animalStickerMap[ap.anim];
      if (meta) {
        this.interactables.push({
          id: `animal_${ap.id}`,
          kind: 'animal',
          x: wx,
          y: wy - 8,
          radius: 20,
          icon: 'heart',
          animalSticker: meta[0],
          animalName: meta[1],
        });
      }
    }

    // M4B Winter decor (Snowman + Snowy Owl!) & daily sparkling treasure dig spots
    const curSeason = this.getCurrentSeason();
    if (map.type === 'outdoor' && curSeason === 'winter') {
      const snowPositions: Array<[number, number]> =
        locId === 'hofmitte'
          ? [[18.8, 18.2], [32.6, 22.8]]
          : locId === 'picknickwiese'
            ? [[18.5, 22.0]]
            : [];
      for (const [sx, sy] of snowPositions) {
        if (this.textures.exists('ex_snowman')) {
          this.worldGroup.add(this.add.image(sx * TILE_SIZE, sy * TILE_SIZE, 'ex_snowman').setOrigin(0.5, 1).setDepth(sy * TILE_SIZE));
        }
      }
      if ((locId === 'hofmitte' || locId === 'glitzersee') && this.anims.exists('extra_snowy_owl_idle')) {
        const ox = (locId === 'hofmitte' ? 20.6 : 29.5) * TILE_SIZE;
        const oy = (locId === 'hofmitte' ? 10.6 : 8.4) * TILE_SIZE;
        const owl = this.add.sprite(ox, oy, 'exanim_snowy_owl_idle').setOrigin(0.5, 1).setScale(0.75).setDepth(oy);
        owl.play('extra_snowy_owl_idle');
        this.worldGroup.add(owl);
        this.interactables.push({
          id: `animal_owl_${locId}`,
          kind: 'animal',
          x: ox,
          y: oy - 10,
          radius: 22,
          icon: 'heart',
          animalSticker: 'animal_owl',
          animalName: 'Schneeeule',
        });
      }
    }

    if (map.type === 'outdoor') {
      const spots = getDailyDigSpots(this.state.dayNumber, this.state.unlockedLocations);
      for (const ds of spots) {
        if (ds.location !== locId) continue;
        if (this.state.dugTreasureSpots?.[ds.id] === this.state.dayNumber) continue;
        const dx = ds.x * TILE_SIZE;
        const dy = ds.y * TILE_SIZE;
        const digImg = this.add.image(dx, dy, 'fx_dig_spot').setOrigin(0.5, 0.5).setDepth(6);
        this.tweens.add({ targets: digImg, alpha: 0.72, duration: 900, yoyo: true, repeat: -1 });
        this.worldGroup.add(digImg);
        this.digSprites.set(ds.id, digImg);
        this.interactables.push({
          id: ds.id,
          kind: 'dig',
          x: dx,
          y: dy,
          radius: 18,
          icon: 'shovel',
        });
      }
    }

    this.applyWeatherOverlays(map.type === 'outdoor');
    audioManager.setSeason(curSeason);
    this.updateAmbience();
    if (locId === 'innen_gewaechshaus') this.tryUnlockSticker('place_greenhouse');
    if (locId === 'innen_baumhaus') this.tryUnlockSticker('place_treehouse');

    // 7. Garden weeds (c1_q2)
    for (const weed of map.weeds ?? []) {
      if (this.state.worldFlags.weedsCleared.includes(weed.id)) continue;
      const wx = weed.x * TILE_SIZE;
      const wy = weed.y * TILE_SIZE;
      const sp = this.add.sprite(wx, wy, 'prop_grass_tall').setOrigin(0.5, 0.85).setDepth(wy);
      this.tweens.add({
        targets: sp,
        angle: { from: -4, to: 4 },
        duration: 900 + Math.random() * 400,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.worldGroup.add(sp);
      this.weedSprites.set(weed.id, sp);
      this.interactables.push({ id: weed.id, kind: 'weed', x: wx, y: wy, radius: 16, icon: 'hand' });
    }

    // 8. Pickups (wood, pebble, meadow_flower, sparkle_pebble)
    for (const pk of map.pickups ?? []) {
      const collectedAt = this.state.worldFlags.pickupsCollected[pk.id] ?? 0;
      if (collectedAt > 0 && now - collectedAt < PICKUP_RESPAWN_MS) continue;
      const wx = pk.x * TILE_SIZE;
      const wy = pk.y * TILE_SIZE;
      const tex =
        pk.item === 'wood'
          ? 'prop_log'
          : pk.item === 'pebble'
            ? 'prop_pebbles'
            : pk.item === 'meadow_flower'
              ? 'prop_flowers_mixed'
              : pk.item === 'mushroom'
                ? 'prop_icon_mushroom'
                : 'sparkle_pebble';
      const sp = this.add.sprite(wx, wy, tex).setDepth(wy);
      if (pk.item === 'wood') sp.setScale(0.72);
      this.worldGroup.add(sp);
      const pkShadow = this.add
        .ellipse(wx, wy + 5, 11, 4, 0x1a1317, 0.2)
        .setDepth(Math.max(4, wy - 0.5));
      this.worldGroup.add(pkShadow);
      this.pickupSprites.set(pk.id, sp);
      this.tweens.add({
        targets: sp,
        y: wy - 2,
        duration: 1150,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.interactables.push({
        id: pk.id,
        kind: 'pickup',
        x: wx,
        y: wy,
        radius: 18,
        icon: pk.item,
        pickupItem: pk.item,
      });
    }

    // 9. Extra celebration butterflies after c1_q9!
    if (locId === 'hofmitte' && this.state.worldFlags.butterfliesSpawned) {
      this.spawnExtraButterflies();
    }

    // 10. Drifting sunlight pollen motes outdoors
    if (map.type === 'outdoor') {
      for (let i = 0; i < 16; i++) {
        const mote = this.add
          .image(Math.random() * map.width * TILE_SIZE, Math.random() * map.height * TILE_SIZE, 'fx_sparkle')
          .setScale(0.32)
          .setAlpha(0.28)
          .setDepth(925);
        this.worldGroup.add(mote);
        this.pollenSprites.push(mote);
      }
    }

    // 11. Levi player sprite + contact shadow
    this.playerShadow = this.add
      .ellipse(spawnTx * TILE_SIZE, spawnTy * TILE_SIZE, 14, 5.5, 0x1a1317, 0.26)
      .setDepth(Math.max(4, spawnTy * TILE_SIZE - 0.5));
    this.worldGroup.add(this.playerShadow);

    this.player = this.add
      .sprite(spawnTx * TILE_SIZE, spawnTy * TILE_SIZE, 'char_farmer_idle_down')
      .setOrigin(0.5, 0.92)
      .setDepth(spawnTy * TILE_SIZE);
    this.player.play(`levi_idle_${this.playerDir}`);
    this.worldGroup.add(this.player);

    this.cameras.main.setBounds(0, 0, map.width * TILE_SIZE, map.height * TILE_SIZE);
    this.cameras.main.startFollow(this.player, true, 0.14, 0.14);

    if (!this.state.visitedLocations.includes(locId)) {
      this.state.visitedLocations.push(locId);
      const intro = getLocationIntro(locId);
      if (intro) {
        this.time.delayedCall(350, () => {
          if (!this.dialogue.isOpen()) audioManager.playVoice(intro.audio, 'normal');
        });
      }
      saveGame(this.state);
    }

    const visitEvents = emitAction(this.state, { type: 'visit', location: locId });
    if (visitEvents.length > 0) {
      saveGame(this.state);
      this.handleEvents(visitEvents);
    }

    this.updateCameraZoom();
    this.refreshHud();
  }

  private renderOutdoorGround(map: WorldMapDef): void {
    const w = map.width;
    const h = map.height;
    const tileKey = getSeasonalTileKey(this.getCurrentSeason());

    if (map.tiledTileLayers && map.tiledTileLayers.length > 0) {
      const sortedLayers = [...map.tiledTileLayers].sort((a, b) => a.depth - b.depth);
      const rt = this.add.renderTexture(0, 0, w * TILE_SIZE, h * TILE_SIZE).setOrigin(0, 0).setDepth(0);
      rt.beginDraw();
      for (const layer of sortedLayers) {
        for (let ty = 0; ty < h; ty++) {
          for (let tx = 0; tx < w; tx++) {
            const gid = layer.data[ty * w + tx] ?? 0;
            if (gid <= 0) continue;
            rt.batchDrawFrame(tileKey, gid - 1, tx * TILE_SIZE, ty * TILE_SIZE);
          }
        }
      }
      rt.endDraw();
      this.worldGroup.add(rt);
      return;
    }

    for (let ty = 0; ty < h; ty++) {
      for (let tx = 0; tx < w; tx++) {
        const dark = map.isDarkGrass ? map.isDarkGrass(tx, ty) : false;
        const fid = getGrassTileId(tx, ty, dark);
        this.worldGroup.add(this.add.image(tx * TILE_SIZE + 8, ty * TILE_SIZE + 8, tileKey, fid).setDepth(0));
      }
    }

    if (map.hasCliff) {
      const hasCliff = map.hasCliff;
      for (let ty = 0; ty < h; ty++) {
        for (let tx = 0; tx < w; tx++) {
          if (!hasCliff(tx, ty)) continue;
          const fid = getBlobTileId('cliff', hasCliff, tx, ty);
          this.worldGroup.add(this.add.image(tx * TILE_SIZE + 8, ty * TILE_SIZE + 8, tileKey, fid).setDepth(1));
          if (ty + 1 < h && !hasCliff(tx, ty + 1)) {
            const leftC = hasCliff(tx - 1, ty);
            const rightC = hasCliff(tx + 1, ty);
            const end = !leftC ? 'l' : !rightC ? 'r' : tx % 2 === 0 ? 'm' : 'm2';
            const faceId = COZY_TILE_IDS[`face_cliff_b0${end}`] ?? COZY_TILE_IDS.face_cliff_b0m;
            if (faceId !== undefined) {
              this.worldGroup.add(this.add.image(tx * TILE_SIZE + 8, (ty + 1) * TILE_SIZE + 8, tileKey, faceId).setDepth(2));
            }
            if (COZY_TILE_IDS.cliff_shadow !== undefined && ty + 2 < h) {
              this.worldGroup.add(this.add.image(tx * TILE_SIZE + 8, (ty + 2) * TILE_SIZE + 8, tileKey, COZY_TILE_IDS.cliff_shadow).setDepth(2));
            }
          }
        }
      }
    }

    const drawBlob = (
      fn: ((x: number, y: number) => boolean) | undefined,
      prefix: 'path' | 'straw' | 'cobble' | 'pond' | 'farm_wet',
      depth: number,
    ) => {
      if (!fn) return;
      for (let ty = 0; ty < h; ty++) {
        for (let tx = 0; tx < w; tx++) {
          if (!fn(tx, ty)) continue;
          const fid = getBlobTileId(prefix, fn, tx, ty);
          this.worldGroup.add(this.add.image(tx * TILE_SIZE + 8, ty * TILE_SIZE + 8, tileKey, fid).setDepth(depth));
        }
      }
    };

    drawBlob(map.hasPath, 'path', 2);
    drawBlob(map.hasStraw, 'straw', 2.5);
    drawBlob(map.hasCobble, 'cobble', 3);
    drawBlob(map.hasPond, 'pond', 3);
    drawBlob(map.hasDecoFarm, 'farm_wet', 3.5);
  }

  private renderInteriorGround(map: WorldMapDef): void {
    const isCave = map.id === 'glitzerhoehle';
    const isGh = map.id === 'innen_gewaechshaus';
    const isTh = map.id === 'innen_baumhaus';
    const rt = this.add
      .renderTexture(0, 0, map.width * TILE_SIZE, map.height * TILE_SIZE)
      .setOrigin(0, 0)
      .setDepth(0);
    rt.beginDraw();
    for (let ty = 0; ty < map.height; ty++) {
      for (let tx = 0; tx < map.width; tx++) {
        let key = isCave
          ? `cave_floor_${(tx + ty * 2) % 4}`
          : isGh
            ? `gh_floor_${(tx + ty * 2) % 3}`
            : isTh
              ? `th_floor_${(tx + ty * 2) % 3}`
              : `int_plank_${(tx + ty * 2) % 4}`;
        if (ty === 0) key = isCave ? 'cave_wall_top' : isGh ? 'gh_wall_top' : isTh ? 'th_wall_top' : 'int_wall_top';
        else if (ty === 1) key = isCave ? 'cave_wall_mid' : isGh ? 'gh_wall_top' : isTh ? 'th_wall_top' : 'int_wall_mid';
        else if (ty === 2) key = isCave ? 'cave_wall_base' : isGh ? 'gh_wall_base' : isTh ? 'th_wall_base' : 'int_wall_base';
        rt.batchDrawFrame(key, undefined, tx * TILE_SIZE, ty * TILE_SIZE);
      }
    }
    if (isCave && map.hasPond) {
      const fn = map.hasPond;
      for (let ty = 0; ty < map.height; ty++) {
        for (let tx = 0; tx < map.width; tx++) {
          if (!fn(tx, ty)) continue;
          rt.batchDrawFrame('cave_water', undefined, tx * TILE_SIZE, ty * TILE_SIZE);
        }
      }
    }
    rt.endDraw();
    this.worldGroup.add(rt);
    if (map.hasStraw) {
      // Draw warm wooden-bordered golden straw bedding without exterior grass edge tiles!
      const fn = map.hasStraw;
      const g = this.add.graphics().setDepth(2);
      for (let ty = 0; ty < map.height; ty++) {
        for (let tx = 0; tx < map.width; tx++) {
          if (!fn(tx, ty)) continue;
          const x = tx * TILE_SIZE;
          const y = ty * TILE_SIZE;
          // Base warm golden hay fill
          g.fillStyle(0xd9ad4e, 1);
          g.fillRect(x, y, TILE_SIZE, TILE_SIZE);
          // Soft wooden curb on outer edges facing planks
          const n = fn(tx, ty - 1);
          const s = fn(tx, ty + 1);
          const w = fn(tx - 1, ty);
          const e = fn(tx + 1, ty);
          g.fillStyle(0x9e6c38, 1);
          if (!n) g.fillRect(x, y, TILE_SIZE, 2);
          if (!s) g.fillRect(x, y + TILE_SIZE - 2, TILE_SIZE, 2);
          if (!w) g.fillRect(x, y, 2, TILE_SIZE);
          if (!e) g.fillRect(x + TILE_SIZE - 2, y, 2, TILE_SIZE);
          // Golden hay texture wisps (deterministic per tile)
          const seed = ((tx * 37 + ty * 17) & 15);
          g.fillStyle(0xf0d27a, 1);
          g.fillRect(x + 2 + (seed % 9), y + 3 + ((seed * 3) % 8), 5, 1);
          g.fillRect(x + 4 + ((seed * 5) % 8), y + 9 + ((seed * 2) % 4), 4, 1);
          g.fillStyle(0xb88632, 1);
          g.fillRect(x + 3 + ((seed * 7) % 9), y + 6 + (seed % 6), 4, 1);
          g.fillRect(x + 7 + (seed % 5), y + 12, 3, 1);
        }
      }
      this.worldGroup.add(g);
    }
  }

  private spawnExtraButterflies(): void {
    const anims = ['cozy_butterfly_blue', 'cozy_butterfly_pink', 'cozy_butterfly_yellow'];
    anims.forEach((animKey, i) => {
      const bf = this.add
        .sprite((20 + i * 3) * TILE_SIZE, (15 + (i % 2) * 5) * TILE_SIZE, animKey.replace('cozy_', 'anim_'))
        .setDepth(920);
      bf.play(animKey);
      this.worldGroup.add(bf);
      this.tweens.add({
        targets: bf,
        x: `+=${i % 2 === 0 ? 40 : -40}`,
        y: `+=${i % 2 === 0 ? -20 : 20}`,
        duration: 2800 + i * 400,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    });
  }

  private getActivePlotsList() {
    return this.mapDef?.id === 'innen_gewaechshaus' ? this.state.greenhousePlots : this.state.gardenPlots;
  }

  private syncGardenPlotVisuals(): void {
    const coords = this.mapDef?.gardenPlots ?? [];
    if (coords.length === 0) return;

    const plotList = this.getActivePlotsList();
    const soilTileKey = this.mapDef?.type === 'interior' ? 'cozy_tiles' : getSeasonalTileKey(this.getCurrentSeason());
    const plotByCoord = new Map<string, (typeof this.state.gardenPlots)[number]>();
    for (const c of coords) {
      const p = plotList.find((gp) => gp.id === c.id);
      if (p) plotByCoord.set(`${c.tx},${c.ty}`, p);
    }
    const hasTilledSoil = (tx: number, ty: number) => Boolean(plotByCoord.get(`${tx},${ty}`)?.tilled);

    for (const c of coords) {
      const p = plotByCoord.get(`${c.tx},${c.ty}`);
      if (!p) continue;
      const soil = this.plotSoilSprites.get(c.id);
      if (soil) {
        if (p.tilled) {
          soil.setTexture(soilTileKey, getBlobTileId(p.watered ? 'farm_wet' : 'farm', hasTilledSoil, c.tx, c.ty));
        } else {
          soil.setTexture('fx_untilled_plot');
        }
      }
      const crop = this.plotCropSprites.get(c.id);
      if (crop) {
        if (p.cropId && p.stage > 0) {
          const stageNum = p.stage === 1 ? 1 : p.stage === 2 ? 3 : 4;
          const tex = `prop_crop_${p.cropId}_${stageNum}`;
          if (this.textures.exists(tex)) {
            crop.setTexture(tex).setVisible(true);
            if (p.stage === 3) crop.setTint(0xfffde6);
            else crop.clearTint();
          }
        } else {
          crop.setVisible(false);
        }
      }
    }
  }

  private playToolAnim(action: 'water' | 'hoe' | 'axe' | 'pickaxe'): void {
    this.actionLockUntil = this.time.now + 440;
    const key = `levi_${action}_${this.playerDir}`;
    if (this.anims.exists(key)) {
      this.player.setFlipX(this.playerDir === 'side' ? this.playerFlipX : false);
      this.player.play(key, true);
    }
  }

  private requireTool(toolId: 'watering_can' | 'hoe' | 'axe' | 'pickaxe', message: string): boolean {
    if (this.state.selectedHotbarItem === toolId) return true;
    audioManager.playSfx('ui_error');
    this.hud.showToast(message);
    this.hud.pulseHotbarSlot(toolId);
    return false;
  }

  private requireSeed(): string | null {
    const sel = this.state.selectedHotbarItem;
    if (sel && sel.startsWith('seed_')) {
      const crop = sel.replace('seed_', '');
      if (this.state.unlockedSeeds.includes(crop)) return crop;
    }
    const preferred =
      this.state.activeQuestId === 'c1_q7'
        ? 'wheat'
        : this.state.activeQuestId === 'c2_q8'
          ? 'strawberry'
          : this.state.activeQuestId === 'c4_q7'
            ? 'sunflower'
            : this.state.activeQuestId === 'c5_q5'
              ? 'pumpkin'
              : (this.state.unlockedSeeds[0] ?? 'carrot');
    const slotId = `seed_${this.state.unlockedSeeds.includes(preferred) ? preferred : (this.state.unlockedSeeds[0] ?? 'carrot')}`;
    audioManager.playSfx('ui_error');
    this.hud.showToast('Wähl erst einen Samenbeutel aus!');
    this.hud.pulseHotbarSlot(slotId);
    return null;
  }

  private openStation(station: StationKey): void {
    audioManager.playSfx('menu_open');
    this.crafting.show(
      this.state,
      (events) => {
        this.handleEvents(events);
        saveGame(this.state);
        this.refreshHud();
        const nextTarget = resolveActiveQuestTarget(this.state);
        if (nextTarget && nextTarget.targetKind === 'prop' && nextTarget.targetId !== station) {
          this.time.delayedCall(450, () => {
            this.crafting.close();
            if (nextTarget.hintToast) this.hud.showToast(nextTarget.hintToast);
            this.refreshHud();
          });
        }
      },
      () => this.refreshHud(),
      station,
    );
  }

  private findTappedTarget(wx: number, wy: number): InteractTarget | null {
    let best: InteractTarget | null = null;
    let bestDist = Infinity;
    for (const t of this.interactables) {
      if (t.kind === 'exit') continue;
      const d = Phaser.Math.Distance.Between(wx, wy, t.x, t.y);
      if (d <= t.radius + 10 && d < bestDist) {
        best = t;
        bestDist = d;
      }
    }
    return best;
  }

  private executeInteraction(target: InteractTarget): void {
    this.moveTarget = null;
    this.markActive();

    if (target.kind === 'weed') {
      if (!this.requireTool('hoe', 'Nimm erst die Hacke fürs Unkraut!')) return;
      this.playToolAnim('hoe');
      const sp = this.weedSprites.get(target.id);
      if (sp) {
        this.spawnSparkles(sp.x, sp.y - 4);
        sp.destroy();
        this.weedSprites.delete(target.id);
      }
      this.interactables = this.interactables.filter((i) => i.id !== target.id);
      this.state.worldFlags.weedsCleared.push(target.id);
      audioManager.playSfx('scythe_swish');
      this.handleEvents(emitAction(this.state, { type: 'clear_weed', target: target.id }));
      saveGame(this.state);
      this.refreshHud();
      return;
    }

    if (target.kind === 'pickup' && target.pickupItem) {
      const sp = this.pickupSprites.get(target.id);
      if (sp) {
        this.spawnSparkles(sp.x, sp.y - 4, target.pickupItem === 'sparkle_pebble' ? 0x7ce0ff : 0xffffff);
        sp.destroy();
        this.pickupSprites.delete(target.id);
      }
      this.interactables = this.interactables.filter((i) => i.id !== target.id);
      this.state.worldFlags.pickupsCollected[target.id] = Date.now();
      addItem(this.state, target.pickupItem, 1);
      audioManager.playSfx(target.pickupItem === 'sparkle_pebble' ? 'pickup_rare' : 'pickup_item');
      this.handleEvents(emitAction(this.state, { type: 'collect', item: target.pickupItem, count: 1 }));
      saveGame(this.state);
      this.refreshHud();
      return;
    }

    if (target.kind === 'dig') {
      if (!this.requireTool('hoe', 'Nimm erst die Hacke zum Ausgraben!')) return;
      const res = digTreasureSpot(this.state, target.id);
      if (!res.ok || !res.treasure) return;
      this.playToolAnim('hoe');
      const oldImg = this.digSprites.get(target.id);
      oldImg?.destroy();
      this.digSprites.delete(target.id);
      this.interactables = this.interactables.filter((i) => i.id !== target.id);
      if (this.anims.exists('extra_dig_up_treasure')) {
        const fx = this.add.sprite(target.x, target.y, 'exanim_dig_up_treasure').setDepth(target.y + 8);
        fx.play('extra_dig_up_treasure');
        fx.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => fx.destroy());
      }
      this.spawnSparkles(target.x, target.y - 10, 0xffe478);
      audioManager.playSfx('hoe_dig');
      this.time.delayedCall(260, () => audioManager.playSfx('pickup_rare'));
      audioManager.playAmbient('on_treasure_dig', true);
      this.hud.showToast(`Schatz gefunden! ${res.treasure.name} +${res.bonusGold} Gold! 💎`);
      saveGame(this.state);
      this.refreshHud();
      return;
    }

    if (target.kind === 'animal') {
      this.spawnHeartFx(target.x, target.y - 12);
      audioManager.playSfx('chime');
      if (target.animalSticker) {
        const unlocked = this.tryUnlockSticker(target.animalSticker);
        if (!unlocked) {
          this.hud.showToast(`${target.animalName ?? 'Tier'} freut sich sehr! ❤️`);
        }
      }
      saveGame(this.state);
      this.refreshHud();
      return;
    }

    if (target.kind === 'plot' && target.plotId !== undefined) {
      const plotList = this.getActivePlotsList();
      const plot = plotList.find((p) => p.id === target.plotId);
      if (!plot) return;

      if (plot.cropId && plot.stage >= 3) {
        const harvested = plot.cropId;
        const bonus = this.state.tools.upgrades.includes('big_picnic_basket') ? 2 : 1;
        addItem(this.state, harvested, bonus);
        this.tryUnlockSticker(`crop_${harvested}`);
        plot.cropId = null;
        plot.stage = 0;
        plot.watered = false;
        this.spawnSparkles(target.x, target.y - 6, 0xffe478);
        audioManager.playSfx('harvest');
        audioManager.playAmbient('on_harvest');
        const label =
          harvested === 'carrot'
            ? 'Karotte'
            : harvested === 'strawberry'
              ? 'Erdbeere'
              : harvested === 'sunflower'
                ? 'Sonnenblume'
                : harvested === 'pumpkin'
                  ? 'Kürbis'
                  : 'Weizen';
        this.hud.showToast(`+${bonus} ${label}!`);
        this.syncGardenPlotVisuals();
        this.handleEvents(emitAction(this.state, { type: 'harvest', item: harvested }));
        saveGame(this.state);
        this.refreshHud();
        return;
      }

      if (!plot.tilled) {
        if (!this.requireTool('hoe', 'Nimm erst die Hacke zum Umgraben!')) return;
        tillPlot(plot);
        this.playToolAnim('hoe');
        this.spawnSparkles(target.x, target.y, 0xc79161);
        audioManager.playSfx('hoe_dig');
        this.syncGardenPlotVisuals();
        saveGame(this.state);
        this.refreshHud();
        return;
      }

      if (!plot.cropId) {
        if (this.mapDef.type === 'outdoor' && this.getCurrentSeason() === 'winter' && this.state.currentChapter > 1) {
          this.hud.showToast('❄️ Im Winter wächst alles warm im Gewächshaus!');
          return;
        }
        const cropToPlant = this.requireSeed();
        if (!cropToPlant) return;
        const rainNow = this.mapDef.type === 'outdoor' && this.state.weather === 'rain';
        plot.cropId = cropToPlant;
        plot.stage = 1;
        plot.watered = rainNow;
        plot.plantedAt = Date.now();
        plot.wateredAt = rainNow ? Date.now() : 0;
        this.playToolAnim('hoe');
        this.spawnSparkles(target.x, target.y, rainNow ? 0x7ce0ff : 0xffffff);
        audioManager.playSfx('seed_plant');
        audioManager.playAmbient('on_plant');
        if (rainNow) this.hud.showToast('🌧️ Der Regen gießt sofort mit!');
        this.syncGardenPlotVisuals();
        this.handleEvents(emitAction(this.state, { type: 'plant', item: cropToPlant }));
        saveGame(this.state);
        this.refreshHud();
        return;
      }

      if (!plot.watered) {
        if (!this.requireTool('watering_can', 'Nimm erst die Gießkanne!')) return;
        if (this.state.wateringCanCharges <= 0) {
          audioManager.playSfx('ui_error');
          this.hud.showToast('Erst am Wasserfass füllen!');
          return;
        }
        this.playToolAnim('water');
        const hasMagic = this.state.tools.upgrades.includes('magic_watering_can');
        const coord = this.mapDef.gardenPlots?.find((c) => c.id === plot.id);
        const now = Date.now();

        if (hasMagic && coord) {
          // Glitzer-Gießkanne waters a sparkling 3x3 area!
          let wateredAny = false;
          for (const other of this.mapDef.gardenPlots ?? []) {
            if (Math.abs(other.tx - coord.tx) <= 1 && Math.abs(other.ty - coord.ty) <= 1) {
              const op = plotList.find((gp) => gp.id === other.id);
              if (op && op.cropId && !op.watered) {
                op.watered = true;
                op.wateredAt = now;
                wateredAny = true;
                this.spawnSparkles(other.tx * TILE_SIZE + 8, other.ty * TILE_SIZE + 8, 0x7ce0ff);
                this.handleEvents(emitAction(this.state, { type: 'water', item: op.cropId }));
              }
            }
          }
          if (wateredAny) this.state.wateringCanCharges = Math.max(0, this.state.wateringCanCharges - 1);
        } else {
          this.state.wateringCanCharges = Math.max(0, this.state.wateringCanCharges - 1);
          plot.watered = true;
          plot.wateredAt = now;
          this.spawnSparkles(target.x, target.y, 0x7ce0ff);
          this.handleEvents(emitAction(this.state, { type: 'water', item: plot.cropId }));
        }
        audioManager.playSfx('water');
        audioManager.playAmbient('on_water');
        this.syncGardenPlotVisuals();
        saveGame(this.state);
        this.refreshHud();
        return;
      }

      audioManager.playSfx('chime');
      this.hud.showToast('Wächst gleich fertig!');
      return;
    }

    if (target.kind === 'prop' && target.prop) {
      switch (target.prop.interactive) {
        case 'bibo':
        case 'brumm':
        case 'frida':
        case 'quaki':
        case 'pip': {
          const spk = target.prop.interactive;
          // Brumm accepts karotten_muffin (c3_q5) and pilzpfanne (sq5)!
          if (spk === 'brumm' && this.state.activeQuestId === 'c3_q5' && getItemCount(this.state, 'karotten_muffin') > 0) {
            removeItem(this.state, 'karotten_muffin', 1);
            this.spawnSparkles(target.x, target.y - 12, 0xffe478);
            audioManager.playSfx('fanfare');
            this.handleEvents(emitAction(this.state, { type: 'give', target: 'brumm', item: 'karotten_muffin' }));
            saveGame(this.state);
            this.refreshHud();
            return;
          }
          if (spk === 'brumm' && this.state.unlockedSideQuests.includes('sq5') && !this.state.completedSideQuests.includes('sq5') && getItemCount(this.state, 'pilzpfanne') > 0) {
            removeItem(this.state, 'pilzpfanne', 1);
            this.spawnSparkles(target.x, target.y - 12, 0xffe478);
            audioManager.playSfx('fanfare');
            this.handleEvents(emitAction(this.state, { type: 'give', target: 'brumm', item: 'pilzpfanne' }));
            saveGame(this.state);
            this.refreshHud();
            return;
          }
          // Pip accepts bunter_schal (sq6)!
          if (spk === 'pip' && this.state.unlockedSideQuests.includes('sq6') && !this.state.completedSideQuests.includes('sq6') && getItemCount(this.state, 'bunter_schal') > 0) {
            removeItem(this.state, 'bunter_schal', 1);
            this.spawnSparkles(target.x, target.y - 12, 0xff85b3);
            audioManager.playSfx('fanfare');
            this.handleEvents(emitAction(this.state, { type: 'give', target: 'pip', item: 'bunter_schal' }));
            const sp = this.propSprites.get(target.id);
            if (sp && this.anims.exists('pip_scarf_idle')) sp.play('pip_scarf_idle');
            saveGame(this.state);
            this.refreshHud();
            return;
          }
          const fr = addFriendship(this.state, spk, 1, true);
          if (fr.added) this.spawnHeartFx(target.x, target.y - 20);
          const evs = emitAction(this.state, { type: 'talk', target: spk });
          const q = getQuestInfo(this.state.activeQuestId)?.quest;
          if (evs.length > 0) {
            this.handleEvents(evs);
          } else if (q) {
            this.dialogue.show({ speaker: spk, text: q.hint_text || q.text, audio: q.hint_audio || q.audio });
          } else {
            this.hud.showToast('Hurra! Alles blüht und feiert!');
            this.spawnSparkles(target.x, target.y - 12, 0xffe478);
            audioManager.playSfx('chime');
            audioManager.playAmbient('on_idle_long', true);
          }
          saveGame(this.state);
          this.refreshHud();
          return;
        }
        case 'mila': {
          if (this.state.activeQuestId === 'c2_q2' && getItemCount(this.state, 'carrot') > 0) {
            removeItem(this.state, 'carrot', 1);
            this.spawnSparkles(target.x, target.y - 8, 0xffe478);
            audioManager.playSfx('fanfare');
            this.handleEvents(emitAction(this.state, { type: 'feed', target: 'mila', item: 'carrot' }));
            saveGame(this.state);
            this.refreshHud();
            return;
          }
          if (this.state.unlockedSideQuests.includes('sq8') && !this.state.completedSideQuests.includes('sq8') && getItemCount(this.state, 'erdbeertoertchen') > 0) {
            removeItem(this.state, 'erdbeertoertchen', 1);
            this.spawnSparkles(target.x, target.y - 8, 0xff99ba);
            audioManager.playSfx('fanfare');
            this.hud.showToast('Mila liebt ihr Erdbeertörtchen!');
            this.handleEvents(emitAction(this.state, { type: 'give', target: 'mila', item: 'erdbeertoertchen' }));
            saveGame(this.state);
            this.refreshHud();
            return;
          }
          const frMila = addFriendship(this.state, 'mila', 1, true);
          if (frMila.added) this.spawnHeartFx(target.x, target.y - 14);
          const evs = emitAction(this.state, { type: 'talk', target: 'mila' });
          if (evs.length > 0) {
            this.handleEvents(evs);
          } else {
            audioManager.playAmbient('on_pet:mila', true);
            this.spawnSparkles(target.x, target.y - 8, 0xff99ba);
          }
          saveGame(this.state);
          this.refreshHud();
          return;
        }
        case 'lotta': {
          if (this.state.activeQuestId === 'c2_q8' && getItemCount(this.state, 'strawberry') > 0) {
            removeItem(this.state, 'strawberry', 1);
            this.spawnSparkles(target.x, target.y - 8, 0xff99ba);
            audioManager.playSfx('fanfare');
            this.hud.showToast('Lotta freut sich über die Erdbeere!');
            this.handleEvents(emitAction(this.state, { type: 'feed', target: 'lotta', item: 'strawberry' }));
            saveGame(this.state);
            this.refreshHud();
            return;
          }
          if (this.state.unlockedSideQuests.includes('sq7') && !this.state.completedSideQuests.includes('sq7') && getItemCount(this.state, 'kuscheldecke') > 0) {
            removeItem(this.state, 'kuscheldecke', 1);
            this.spawnSparkles(target.x, target.y - 8, 0xffe478);
            audioManager.playSfx('fanfare');
            this.handleEvents(emitAction(this.state, { type: 'give', target: 'lotta', item: 'kuscheldecke' }));
            saveGame(this.state);
            this.refreshHud();
            return;
          }
          if (this.state.unlockedSideQuests.includes('sq8') && !this.state.completedSideQuests.includes('sq8') && getItemCount(this.state, 'erdbeertoertchen') > 0) {
            removeItem(this.state, 'erdbeertoertchen', 1);
            this.spawnSparkles(target.x, target.y - 8, 0xff99ba);
            audioManager.playSfx('fanfare');
            this.hud.showToast('Lotta liebt ihr Erdbeertörtchen!');
            this.handleEvents(emitAction(this.state, { type: 'give', target: 'lotta', item: 'erdbeertoertchen' }));
            saveGame(this.state);
            this.refreshHud();
            return;
          }
          const frLotta = addFriendship(this.state, 'lotta', 1, true);
          if (frLotta.added) this.spawnHeartFx(target.x, target.y - 14);
          const evs = emitAction(this.state, { type: 'talk', target: 'lotta' });
          if (evs.length > 0) {
            this.handleEvents(evs);
          } else {
            audioManager.playAmbient('on_pet:lotta', true);
            this.spawnSparkles(target.x, target.y - 8, 0xff99ba);
          }
          saveGame(this.state);
          this.refreshHud();
          return;
        }
        case 'zauberbaum': {
          if (this.state.activeQuestId === 'c4_q4' && getItemCount(this.state, 'blumenkranz') > 0) {
            removeItem(this.state, 'blumenkranz', 1);
            this.spawnSparkles(target.x, target.y - 38, 0xff85b3);
            audioManager.playSfx('fanfare');
            this.hud.showToast('Die erste Knospe blüht auf!');
            this.handleEvents(emitAction(this.state, { type: 'give', target: 'zauberbaum', item: 'blumenkranz' }));
            saveGame(this.state);
            this.refreshHud();
            return;
          }
          if (this.state.activeQuestId === 'c4_q9') {
            if (!this.state.worldFlags.zauberbaumGifts.includes('beerenmarmelade') && getItemCount(this.state, 'beerenmarmelade') > 0) {
              removeItem(this.state, 'beerenmarmelade', 1);
              this.state.worldFlags.zauberbaumGifts.push('beerenmarmelade');
              this.spawnSparkles(target.x, target.y - 32, 0xff7ca6);
              audioManager.playSfx('chime');
              this.hud.showToast('Mmmhh, süße Marmelade!');
              this.handleEvents(emitAction(this.state, { type: 'give', target: 'zauberbaum', item: 'beerenmarmelade' }));
              saveGame(this.state);
              this.refreshHud();
              return;
            }
            if (!this.state.worldFlags.zauberbaumGifts.includes('gluecks_blueten_trank') && getItemCount(this.state, 'gluecks_blueten_trank') > 0) {
              removeItem(this.state, 'gluecks_blueten_trank', 1);
              this.state.worldFlags.zauberbaumGifts.push('gluecks_blueten_trank');
              this.spawnSparkles(target.x, target.y - 44, 0xffe478);
              audioManager.playSfx('fanfare');
              this.hud.showToast('Der Zauberbaum erwacht!');
              this.handleEvents(emitAction(this.state, { type: 'give', target: 'zauberbaum', item: 'gluecks_blueten_trank' }));
              if (this.state.worldFlags.zauberbaumState === 'blooming') {
                this.loadMap(this.state.currentLocation, this.player.x / TILE_SIZE, this.player.y / TILE_SIZE);
              }
              saveGame(this.state);
              this.refreshHud();
              return;
            }
          }
          const evs = emitAction(this.state, { type: 'talk', target: 'zauberbaum' });
          if (evs.length > 0) {
            this.handleEvents(evs);
            saveGame(this.state);
            this.refreshHud();
            return;
          }
          audioManager.playSfx('chime');
          this.spawnSparkles(target.x, target.y - 44, 0xffe478);
          this.hud.showToast(
            this.state.worldFlags.zauberbaumState === 'blooming'
              ? 'Der Zauberbaum blüht!'
              : 'Der Zauberbaum schläft noch...',
          );
          return;
        }
        case 'bluetentor':
          if (this.state.currentLocation === 'picknickwiese') {
            this.transitionTo('hofmitte', 27.6, 13.8);
          } else if (this.state.unlockedLocations.includes('picknickwiese')) {
            this.transitionTo('picknickwiese', 23.5, 31.2);
          } else {
            audioManager.playSfx('soft_nope');
            this.hud.showToast('Weck erst den Zauberbaum auf!');
          }
          return;
        // Doors
        case 'door_wohnhaus':
          this.transitionTo('innen_wohnhaus', 10, 11.4);
          return;
        case 'tuer_hofmitte':
          this.transitionTo('hofmitte', 11.0, 12.8);
          return;
        case 'door_tierstall':
          this.transitionTo('innen_tierstall', 10, 11.4);
          return;
        case 'tuer_tierwiese':
          this.transitionTo('tierwiese', 19.6, 13.0);
          return;
        case 'door_werkstatt':
          this.transitionTo('innen_werkstatt', 10, 11.4);
          return;
        case 'tuer_holzwerkstatt':
          this.transitionTo('holzwerkstatt', 22.0, 13.8);
          return;
        case 'door_backstube':
          this.transitionTo('innen_backstube', 10, 11.4);
          return;
        case 'tuer_muehle':
          this.transitionTo('muehle_backkueche', 28.2, 14.2);
          return;
        // Crafting stations
        case 'hof_werkzeugkiste':
          this.openStation('hof_werkzeugkiste');
          return;
        case 'brumms_werkbank':
          this.openStation('brumms_werkbank');
          return;
        case 'fridas_muehle':
          this.openStation('fridas_muehle');
          return;
        case 'fridas_backkueche':
          this.openStation('fridas_backkueche');
          return;
        case 'lottas_basteltisch':
          this.openStation('lottas_basteltisch');
          return;
        case 'bienenstock': {
          const ts = this.state.worldFlags.honeyCollected[target.id] ?? 0;
          if (ts > 0 && Date.now() - ts < ANIMAL_PRODUCT_RESPAWN_MS) {
            this.hud.showToast('Die Bienen machen gleich neuen Honig!');
            return;
          }
          this.state.worldFlags.honeyCollected[target.id] = Date.now();
          addItem(this.state, 'honey', 1);
          this.spawnSparkles(target.x, target.y - 10, 0xffe478);
          audioManager.playSfx('harvest');
          this.hud.showToast('+1 Honig!');
          this.handleEvents(emitAction(this.state, { type: 'collect', item: 'honey', count: 1 }));
          saveGame(this.state);
          this.refreshHud();
          return;
        }
        case 'berry_bushes': {
          const ts = this.state.worldFlags.berriesCollected[target.id] ?? 0;
          if (ts > 0 && Date.now() - ts < ANIMAL_PRODUCT_RESPAWN_MS) {
            this.hud.showToast('Bald wachsen hier neue Beeren!');
            return;
          }
          this.state.worldFlags.berriesCollected[target.id] = Date.now();
          const bsp = this.propSprites.get(target.id);
          if (bsp) {
            bsp.setTexture(target.prop.texture === 'ex_red_berry_bush' ? 'ex_red_berry_bush_picked' : 'ex_blueberry_bush_picked');
          }
          const rustleAnim =
            target.prop.texture === 'ex_red_berry_bush'
              ? 'extra_red_berry_bush_rustle'
              : 'extra_blueberry_bush_rustle';
          if (this.anims.exists(rustleAnim)) {
            const rfx = this.add.sprite(target.x, target.y - 6, rustleAnim.replace('extra_', 'exanim_')).setDepth(target.y + 8);
            rfx.play(rustleAnim);
            rfx.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => rfx.destroy());
          }
          addItem(this.state, 'wild_berry', 1);
          this.spawnSparkles(target.x, target.y - 10, 0xff7ca6);
          audioManager.playSfx('bush_rustle');
          this.hud.showToast('+1 Waldbeere!');
          this.handleEvents(emitAction(this.state, { type: 'collect', item: 'wild_berry', count: 1 }));
          saveGame(this.state);
          this.refreshHud();
          return;
        }
        case 'wimpel_spot':
        case 'laterne_spot':
        case 'bank_spot': {
          const sid = target.prop.interactive;
          if (this.state.worldFlags.repairedTargets.includes(sid)) return;
          const needed = sid === 'wimpel_spot' ? 'wimpelkette' : sid === 'laterne_spot' ? 'holzlaterne' : 'gartenbank';
          if (getItemCount(this.state, needed) > 0) {
            removeItem(this.state, needed, 1);
            this.state.worldFlags.repairedTargets.push(sid);
            this.propSprites.get(sid)?.setAlpha(1);
            if (sid === 'laterne_spot' && this.textures.exists('glow_lamp_64')) {
              const g = this.add
                .image(target.x, target.y - 24, 'glow_lamp_64')
                .setAlpha(0.45)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setDepth(850);
              this.worldGroup.add(g);
            }
            this.spawnSparkles(target.x, target.y - 12, 0xffe478);
            audioManager.playSfx('hammer');
            this.hud.showToast(
              sid === 'wimpel_spot'
                ? 'Wimpelkette hängt!'
                : sid === 'laterne_spot'
                  ? 'Holzlaterne leuchtet!'
                  : 'Gartenbank steht!',
            );
            this.handleEvents(emitAction(this.state, { type: 'place', target: sid, item: needed }));
            saveGame(this.state);
            this.refreshHud();
          } else {
            audioManager.playSfx('soft_nope');
            this.hud.showToast(
              sid === 'wimpel_spot'
                ? 'Bastel erst eine Wimpelkette bei Lotta!'
                : sid === 'laterne_spot'
                  ? 'Bau erst eine Holzlaterne bei Brumm!'
                  : 'Bau erst eine Gartenbank bei Brumm!',
            );
          }
          return;
        }
        case 'schirm_spot':
          if (this.state.worldFlags.repairedTargets.includes('schirm_spot')) return;
          if (this.state.completedSideQuests.includes('sq7') || getItemCount(this.state, 'blumen_sonnenschirm') > 0) {
            this.state.worldFlags.repairedTargets.push('schirm_spot');
            this.propSprites.get('schirm_spot')?.setAlpha(1);
            this.spawnSparkles(target.x, target.y - 14, 0xff85b3);
            audioManager.playSfx('chime');
            this.hud.showToast('Blumen-Sonnenschirm steht!');
            saveGame(this.state);
            this.refreshHud();
          } else {
            this.hud.showToast('Den Schirm schenkt dir Lotta für die Kuscheldecke!');
          }
          return;
        case 'festtafel': {
          let placedAny = false;
          if (
            !this.state.worldFlags.festtafelItems.includes('fest_kuerbissuppe') &&
            getItemCount(this.state, 'fest_kuerbissuppe') > 0
          ) {
            removeItem(this.state, 'fest_kuerbissuppe', 1);
            this.state.worldFlags.festtafelItems.push('fest_kuerbissuppe');
            this.handleEvents(emitAction(this.state, { type: 'place', target: 'festtafel', item: 'fest_kuerbissuppe' }));
            placedAny = true;
          }
          if (
            !this.state.worldFlags.festtafelItems.includes('honig_apfel_kuchen') &&
            getItemCount(this.state, 'honig_apfel_kuchen') > 0
          ) {
            removeItem(this.state, 'honig_apfel_kuchen', 1);
            this.state.worldFlags.festtafelItems.push('honig_apfel_kuchen');
            this.handleEvents(emitAction(this.state, { type: 'place', target: 'festtafel', item: 'honig_apfel_kuchen' }));
            placedAny = true;
          }
          const items = this.state.worldFlags.festtafelItems;
          if (items.includes('fest_kuerbissuppe') && items.includes('honig_apfel_kuchen')) {
            this.propSprites.get('festtafel')?.setTexture('bldg_festtafel_full');
          } else if (items.length > 0) {
            this.propSprites.get('festtafel')?.setTexture('bldg_festtafel_soup');
          }
          if (placedAny) {
            this.spawnSparkles(target.x, target.y - 12, 0xffe478);
            audioManager.playSfx('fanfare');
            this.hud.showToast('Mmmhh, das Festessen steht auf dem Tisch!');
            saveGame(this.state);
            this.refreshHud();
          } else if (items.length < 2) {
            this.hud.showToast('Bring Kürbissuppe & Honig-Apfel-Kuchen aus Fridas Backstube!');
          } else {
            this.hud.showToast('Jetzt läute die goldene Festglocke!');
          }
          return;
        }
        case 'party_bell':
          audioManager.playSfx('fanfare');
          this.spawnConfettiBurst(target.x, target.y - 16, 40);
          audioManager.setLocationMood('party');
          if (this.state.activeQuestId === 'c5_q8') {
            this.handleEvents(emitAction(this.state, { type: 'ring_bell', target: 'party_bell' }));
          } else {
            this.hud.showToast('Bing-Bong! Das Glückshof-Fest!');
          }
          saveGame(this.state);
          this.refreshHud();
          return;
        case 'dorf_pinnwand':
          audioManager.playSfx('plopp');
          this.pinboard.show(
            this.state,
            () => this.refreshHud(),
            () => {
              saveGame(this.state);
              this.refreshHud();
            },
          );
          return;
        case 'door_gewaechshaus':
          this.transitionTo('innen_gewaechshaus', 12.0, 12.8);
          return;
        case 'tuer_gemuesegarten_gh':
          this.transitionTo('gemuesegarten', 38.2, 14.6);
          return;
        case 'door_baumhaus':
          this.transitionTo('innen_baumhaus', 10.0, 10.8);
          return;
        case 'tuer_hofmitte_th':
          this.transitionTo('hofmitte', 11.2, 29.8);
          return;
        case 'baumhaus_sticker_tafel':
          audioManager.playSfx('plopp');
          this.stickerAlbum.show(this.state, () => this.refreshHud());
          return;
        case 'baumhaus_fernglas': {
          const spots = getDailyDigSpots(this.state.dayNumber, this.state.unlockedLocations)
            .filter((s) => this.state.dugTreasureSpots?.[s.id] !== this.state.dayNumber)
            .map((s) => story.locations[s.location]?.name ?? s.location);
          const uniqueNames = [...new Set(spots)];
          const wText = `${getWeatherEmoji(this.state.weather)} ${getWeatherLabel(this.state.weather)}`;
          const msg = uniqueNames.length
            ? `🔭 Schätze heute: ${uniqueNames.join(' & ')} | ${wText}`
            : `🔭 Alle Schätze heute gefunden! | ${wText}`;
          audioManager.playSfx('chime');
          this.hud.showToast(msg);
          return;
        }
        case 'ride_pony':
          if (this.isRidingPony) this.dismountPony(true);
          else this.mountPony(true);
          return;
        // Animal products in Tierstall
        case 'heunest_mila': {
          const ts = this.state.worldFlags.animalProductsCollected['egg'] ?? 0;
          if (ts > 0 && Date.now() - ts < ANIMAL_PRODUCT_RESPAWN_MS) {
            this.hud.showToast('Mila legt gleich ein neues Ei!');
            return;
          }
          this.state.worldFlags.animalProductsCollected['egg'] = Date.now();
          addItem(this.state, 'egg', 1);
          this.propSprites.get('heunest_mila')?.setTexture('int_hay_nest');
          this.spawnSparkles(target.x, target.y - 6, 0xffe478);
          audioManager.playSfx('egg_collect');
          audioManager.playAmbient('on_collect:egg', true);
          this.hud.showToast('+1 Ei!');
          this.handleEvents(emitAction(this.state, { type: 'collect', item: 'egg', count: 1 }));
          saveGame(this.state);
          this.refreshHud();
          return;
        }
        case 'strohecke_lotta': {
          const ts = this.state.worldFlags.animalProductsCollected['wool'] ?? 0;
          if (ts > 0 && Date.now() - ts < ANIMAL_PRODUCT_RESPAWN_MS) {
            this.hud.showToast('Lotta hat bald wieder Wolle!');
            return;
          }
          this.state.worldFlags.animalProductsCollected['wool'] = Date.now();
          addItem(this.state, 'wool', 1);
          this.propSprites.get('strohecke_lotta')?.setTexture('int_straw_corner');
          this.spawnSparkles(target.x, target.y - 6, 0xffffff);
          audioManager.playSfx('harvest');
          audioManager.playAmbient('on_collect:wool', true);
          this.hud.showToast('+1 Wolle!');
          this.handleEvents(emitAction(this.state, { type: 'collect', item: 'wool', count: 1 }));
          saveGame(this.state);
          this.refreshHud();
          return;
        }
        // Water & pond
        case 'wasserfass':
          this.playToolAnim('water');
          this.state.wateringCanCharges = getWateringCanMax(this.state);
          this.state.selectedHotbarItem = 'watering_can';
          this.spawnSparkles(target.x, target.y - 8, 0x7ce0ff);
          audioManager.playSfx('water');
          this.hud.showToast('Gießkanne voll!');
          this.handleEvents(emitAction(this.state, { type: 'fill_can', location: this.state.currentLocation }));
          saveGame(this.state);
          this.refreshHud();
          return;
        case 'wassersteg':
          addItem(this.state, 'pond_water', 1);
          this.state.wateringCanCharges = getWateringCanMax(this.state);
          this.spawnSparkles(target.x, target.y - 6, 0x7ce0ff);
          audioManager.playSfx('water');
          this.hud.showToast('+1 frisches Teichwasser!');
          this.handleEvents(emitAction(this.state, { type: 'collect', item: 'pond_water', count: 1 }));
          saveGame(this.state);
          this.refreshHud();
          return;
        // Field wheat & shakeable apple trees
        case 'weizenfeld': {
          const sp = this.propSprites.get(target.id);
          if (!sp || !sp.visible) return;
          sp.setVisible(false);
          this.state.worldFlags.fieldWheatHarvested[target.id] = Date.now();
          addItem(this.state, 'wheat', 1);
          this.spawnSparkles(target.x, target.y - 8, 0xffe478);
          audioManager.playSfx('harvest');
          this.hud.showToast('+1 Weizen!');
          this.handleEvents(emitAction(this.state, { type: 'harvest', item: 'wheat' }));
          saveGame(this.state);
          this.refreshHud();
          return;
        }
        case 'apfelbaeume':
        case 'rand_apfelbaum': {
          // Side quest sq2: place vogelhaus on rand_apfelbaum!
          if (
            target.prop.interactive === 'rand_apfelbaum' &&
            this.state.unlockedSideQuests.includes('sq2') &&
            !this.state.completedSideQuests.includes('sq2') &&
            getItemCount(this.state, 'vogelhaus') > 0
          ) {
            removeItem(this.state, 'vogelhaus', 1);
            this.spawnSparkles(target.x, target.y - 18, 0xffe478);
            audioManager.playSfx('fanfare');
            this.handleEvents(emitAction(this.state, { type: 'place', target: 'rand_apfelbaum', item: 'vogelhaus' }));
            saveGame(this.state);
            this.loadMap(this.state.currentLocation, this.player.x / TILE_SIZE, this.player.y / TILE_SIZE);
            return;
          }
          const lastShake = this.state.worldFlags.treesShaken[target.id] ?? 0;
          if (Date.now() - lastShake < TREE_SHAKE_COOLDOWN_MS) {
            this.hud.showToast('Wächst gleich ein neuer Apfel!');
            return;
          }
          this.state.worldFlags.treesShaken[target.id] = Date.now();
          const tsp = this.propSprites.get(target.id);
          if (tsp) {
            this.tweens.add({ targets: tsp, x: tsp.x + 2, duration: 55, yoyo: true, repeat: 3 });
          }
          addItem(this.state, 'apple', 1);
          this.spawnSparkles(target.x, target.y - 20, 0xff9999);
          audioManager.playSfx('bush_rustle');
          this.hud.showToast('+1 Apfel!');
          this.handleEvents(emitAction(this.state, { type: 'collect', item: 'apple', count: 1 }));
          saveGame(this.state);
          this.refreshHud();
          return;
        }
        // Repairs & Placements
        case 'gartenstufe':
          if (this.state.worldFlags.repairedTargets.includes('gartenstufe')) return;
          if (getItemCount(this.state, 'holzbrett') > 0) {
            removeItem(this.state, 'holzbrett', 1);
            this.state.worldFlags.repairedTargets.push('gartenstufe');
            this.propSprites.get('gartenstufe')?.setTexture('bldg_stufe_fixed');
            this.spawnSparkles(target.x, target.y);
            audioManager.playSfx('hammer');
            this.hud.showToast('Gartenstufe fertig!');
            this.handleEvents(emitAction(this.state, { type: 'place', target: 'gartenstufe', item: 'holzbrett' }));
            saveGame(this.state);
            this.refreshHud();
          } else {
            audioManager.playSfx('soft_nope');
            this.hud.showToast('Bau erst ein Holzbrett!');
          }
          return;
        case 'garden_path_spot':
          if (this.state.worldFlags.repairedTargets.includes('garden_path_spot')) return;
          if (getItemCount(this.state, 'gartenweg') > 0) {
            removeItem(this.state, 'gartenweg', 1);
            this.state.worldFlags.repairedTargets.push('garden_path_spot');
            this.propSprites.get('garden_path_spot')?.setAlpha(1);
            this.spawnSparkles(target.x, target.y);
            audioManager.playSfx('hammer');
            this.hud.showToast('Schöner Gartenweg!');
            this.handleEvents(emitAction(this.state, { type: 'place', target: 'garden_path_spot', item: 'gartenweg' }));
            saveGame(this.state);
            this.refreshHud();
          } else {
            audioManager.playSfx('soft_nope');
            this.hud.showToast('Bau erst einen Gartenweg!');
          }
          return;
        case 'broken_fence_1':
        case 'broken_fence_2': {
          const fid = target.prop.interactive;
          if (this.state.worldFlags.repairedTargets.includes(fid)) return;
          if (consumeRepairItem(this.state, 'zaun_set', 2)) {
            this.state.worldFlags.repairedTargets.push(fid);
            this.propSprites.get(fid)?.setTexture('bldg_fixed_fence');
            this.spawnSparkles(target.x, target.y);
            audioManager.playSfx('hammer');
            this.hud.showToast('Zaun repariert!');
            this.handleEvents(emitAction(this.state, { type: 'repair', target: 'broken_fence', item: 'zaun_set' }));
            saveGame(this.state);
            this.refreshHud();
          } else {
            audioManager.playSfx('soft_nope');
            this.hud.showToast('Bau erst ein Zaun-Set bei Brumm!');
          }
          return;
        }
        case 'futterkrippe_spot':
          if (this.state.worldFlags.repairedTargets.includes('futterkrippe_spot')) return;
          if (getItemCount(this.state, 'futterkrippe') > 0) {
            removeItem(this.state, 'futterkrippe', 1);
            this.state.worldFlags.repairedTargets.push('futterkrippe_spot');
            this.propSprites.get('futterkrippe_spot')?.setAlpha(1);
            this.spawnSparkles(target.x, target.y);
            audioManager.playSfx('hammer');
            this.hud.showToast('Futterkrippe aufgebaut!');
            this.handleEvents(emitAction(this.state, { type: 'place', target: 'futterkrippe_spot', item: 'futterkrippe' }));
            saveGame(this.state);
            this.refreshHud();
          } else {
            audioManager.playSfx('soft_nope');
            this.hud.showToast('Bau erst eine Futterkrippe bei Brumm!');
          }
          return;
        case 'broken_bridge':
          if (this.state.worldFlags.repairedTargets.includes('broken_bridge')) return;
          if (getItemCount(this.state, 'brueckenbalken_pack') > 0) {
            removeItem(this.state, 'brueckenbalken_pack', 1);
            this.state.worldFlags.repairedTargets.push('broken_bridge');
            this.propSprites.get('broken_bridge')?.setTexture('bldg_fixed_bridge');
            this.spawnSparkles(target.x, target.y, 0xffe478);
            audioManager.playSfx('hammer');
            this.hud.showToast('Brücke fertig! Der Waldteich ist offen!');
            this.handleEvents(emitAction(this.state, { type: 'repair', target: 'broken_bridge', item: 'brueckenbalken_pack' }));
            saveGame(this.state);
            this.refreshHud();
          } else {
            audioManager.playSfx('soft_nope');
            this.hud.showToast('Bau erst das Brückenpaket bei Brumm!');
          }
          return;
        // Side quests sq1, sq3, sq4
        case 'hoppel_busch':
          if (this.state.unlockedSideQuests.includes('sq1') && !this.state.completedSideQuests.includes('sq1')) {
            if (canCompleteBasketSideQuest(this.state, 'sq1')) {
              removeItem(this.state, 'carrot', 2);
              removeItem(this.state, 'apple', 1);
              this.spawnSparkles(target.x, target.y - 10, 0xffe478);
              audioManager.playSfx('fanfare');
              this.handleEvents(emitAction(this.state, { type: 'place_in_basket', target: 'hoppel_busch' }));
              saveGame(this.state);
              this.refreshHud();
              return;
            }
            this.hud.showToast('Hoppel mag 2 Karotten & 1 Apfel!');
            return;
          }
          this.hud.showToast('Da raschelt ein weißes Kaninchen!');
          return;
        case 'boot_spot':
          if (!this.state.worldFlags.sideQuestFlags.quakiSails && getItemCount(this.state, 'kleines_holzboot') > 0) {
            removeItem(this.state, 'kleines_holzboot', 1);
            this.spawnSparkles(target.x, target.y, 0x7ce0ff);
            audioManager.playSfx('fanfare');
            this.handleEvents(emitAction(this.state, { type: 'place', target: 'boot_spot', item: 'kleines_holzboot' }));
            saveGame(this.state);
            this.loadMap(this.state.currentLocation, this.player.x / TILE_SIZE, this.player.y / TILE_SIZE);
          } else {
            this.hud.showToast('Bastel bei Brumm ein kleines Boot!');
          }
          return;
        case 'vogelscheuche_spot':
          if (!this.state.worldFlags.sideQuestFlags.scarecrowPlaced && getItemCount(this.state, 'vogelscheuche') > 0) {
            removeItem(this.state, 'vogelscheuche', 1);
            this.propSprites.get('vogelscheuche_spot')?.setAlpha(1);
            this.spawnSparkles(target.x, target.y - 10, 0xffe478);
            audioManager.playSfx('fanfare');
            this.handleEvents(emitAction(this.state, { type: 'place', target: 'vogelscheuche_spot', item: 'vogelscheuche' }));
            saveGame(this.state);
            this.refreshHud();
          } else {
            this.hud.showToast('Bastel bei Brumm die Vogelscheuche!');
          }
          return;
        case 'verkaufsbox':
          this.openShippingBin();
          return;
        case 'ausbau_laden':
          this.openShop();
          return;
        case 'door_glitzerhoehle':
          this.transitionTo('glitzerhoehle', 16.0, 20.4);
          return;
        case 'tuer_glitzerhoehle_exit':
          this.transitionTo('holzwerkstatt', 32.5, 7.6);
          return;
        case 'chop_tree':
        case 'chop_log': {
          const isLog = target.prop.interactive === 'chop_log';
          if (!this.requireTool('axe', 'Nimm erst die Axt zum Holzhacken!')) return;
          const tid = target.id;
          if (this.state.choppedTrees?.[tid] === this.state.dayNumber) return;
          this.playToolAnim('axe');
          const hitsNeeded = isLog ? 2 : 3;
          const hits = (this.treeHits.get(tid) ?? 0) + 1;
          this.treeHits.set(tid, hits);
          const sp = this.propSprites.get(tid);

          if (hits < hitsNeeded) {
            audioManager.playSfx('axe_chop');
            if (sp) {
              this.tweens.add({ targets: sp, x: sp.x + 2.5, duration: 50, yoyo: true, repeat: 2 });
            }
            this.spawnSparkles(target.x, target.y - (isLog ? 4 : 14), 0xd9a066);
            return;
          }

          if (!this.state.choppedTrees) this.state.choppedTrees = {};
          this.state.choppedTrees[tid] = this.state.dayNumber;
          this.treeHits.delete(tid);
          this.interactables = this.interactables.filter((i) => i.id !== tid);

          if (isLog) {
            sp?.destroy();
            this.propSprites.delete(tid);
            if (this.anims.exists('extra_log_split')) {
              const fx = this.add.sprite(target.x, target.y, 'exanim_log_split').setDepth(target.y + 8);
              fx.play('extra_log_split');
              fx.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => fx.destroy());
            }
            audioManager.playSfx('axe_chop');
            addItem(this.state, 'wood', 2);
            this.hud.showToast('+2 Holz gespalten! 🪵');
            this.handleEvents(emitAction(this.state, { type: 'collect', item: 'wood', count: 2 }));
          } else {
            const rawTex = target.prop.texture;
            const fallAnim = rawTex.includes('birch')
              ? 'extra_birch_chop_and_fall'
              : rawTex.includes('pine')
                ? 'extra_pine_chop_and_fall'
                : 'extra_oak_chop_and_fall';
            if (sp) sp.setTexture('prop_stump');
            if (this.anims.exists(fallAnim)) {
              const fx = this.add
                .sprite(target.x, target.y, fallAnim.replace('extra_', 'exanim_'))
                .setOrigin(0.5, 1)
                .setDepth(target.y + 10);
              fx.play(fallAnim);
              fx.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => fx.destroy());
            }
            audioManager.playSfx('tree_fall');
            addItem(this.state, 'wood', 3);
            this.hud.showToast('+3 Holz gefällt! 🪓');
            this.handleEvents(emitAction(this.state, { type: 'collect', item: 'wood', count: 3 }));
          }
          this.spawnSparkles(target.x, target.y - 10, 0xffe478);
          saveGame(this.state);
          this.refreshHud();
          return;
        }
        case 'mine_rock': {
          if (!this.requireTool('pickaxe', 'Nimm erst die Spitzhacke zum Steineklopfen!')) return;
          const rid = target.id;
          const isCave = this.mapDef.id === 'glitzerhoehle';
          if (
            this.state.caveRocksMined[rid] === this.state.dayNumber ||
            this.state.outdoorRocksMined?.[rid] === this.state.dayNumber
          ) {
            return;
          }
          this.playToolAnim('pickaxe');
          const hits = (this.rockHits.get(rid) ?? 0) + 1;
          this.rockHits.set(rid, hits);
          const sp = this.propSprites.get(rid);
          if (hits < 2) {
            audioManager.playSfx('pickaxe_rock');
            if (sp) {
              this.tweens.add({ targets: sp, x: sp.x + 2, duration: 45, yoyo: true, repeat: 2 });
            }
            this.spawnSparkles(target.x, target.y - 6, 0xfff0a0);
            return;
          }

          this.rockHits.delete(rid);
          const tex = target.prop.texture;
          const drop =
            tex === 'ex_sandstone_boulder_2'
              ? 'copper_ore'
              : tex === 'ex_redrock_boulder_2'
                ? 'gold_ore'
                : tex === 'ex_crystals_blue'
                  ? 'crystal_blue'
                  : tex === 'ex_crystals_amber'
                    ? 'crystal_amber'
                    : tex === 'ex_crystals_green'
                      ? 'crystal_green'
                      : tex === 'ex_crystals_violet'
                        ? 'crystal_violet'
                        : 'stone';
          const breakAnim =
            drop === 'copper_ore'
              ? 'extra_sandstone_boulder_break'
              : drop === 'gold_ore'
                ? 'extra_redrock_boulder_break'
                : drop === 'crystal_blue'
                  ? 'extra_blue_crystals_break'
                  : drop === 'crystal_amber'
                    ? 'extra_amber_crystals_break'
                    : drop === 'crystal_green'
                      ? 'extra_green_crystals_break'
                      : drop === 'crystal_violet'
                        ? 'extra_violet_crystals_break'
                        : 'extra_granite_boulder_break';
          if (isCave) {
            this.state.caveRocksMined[rid] = this.state.dayNumber;
          } else {
            if (!this.state.outdoorRocksMined) this.state.outdoorRocksMined = {};
            this.state.outdoorRocksMined[rid] = this.state.dayNumber;
          }
          this.propSprites.get(rid)?.destroy();
          this.propSprites.delete(rid);
          this.interactables = this.interactables.filter((i) => i.id !== rid);
          if (this.anims.exists(breakAnim)) {
            const fx = this.add.sprite(target.x, target.y, breakAnim.replace('extra_', 'exanim_')).setDepth(target.y + 8);
            fx.play(breakAnim);
            fx.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => fx.destroy());
          }
          recordMineralFind(this.state, drop);
          if (drop !== 'stone') this.tryUnlockSticker(`min_${drop}`);
          audioManager.playSfx('rock_break');
          if (drop.startsWith('crystal_')) {
            this.time.delayedCall(220, () => audioManager.playSfx('pickup_rare'));
            audioManager.playAmbient('on_mine_crystal', true);
          }
          const label =
            drop === 'stone'
              ? 'Stein'
              : drop === 'copper_ore'
                ? 'Kupfererz'
                : drop === 'gold_ore'
                  ? 'Golderz'
                  : 'Glitzer-Kristall';
          this.spawnSparkles(target.x, target.y - 6, drop.startsWith('crystal_') ? 0x69d4ff : 0xffe478);
          this.hud.showToast(`+1 ${label}!`);
          saveGame(this.state);
          this.refreshHud();
          return;
        }
        case 'canoe_dock':
          if (this.mapDef.id !== 'glitzersee') return;
          if (!this.isBoating) {
            this.isBoating = true;
            this.propSprites.get('boot_steg')?.setVisible(false);
            const onIsland = this.player.y > 16 * TILE_SIZE;
            this.player.setPosition(24.0 * TILE_SIZE, (onIsland ? 16.5 : 14.2) * TILE_SIZE);
            this.canoeSprite = this.add
              .sprite(this.player.x, this.player.y, 'exanim_canoe_afloat_red')
              .setScale(0.6)
              .setDepth(this.player.y - 2);
            if (this.anims.exists('extra_canoe_afloat_red')) this.canoeSprite.play('extra_canoe_afloat_red');
            this.worldGroup.add(this.canoeSprite);
            audioManager.playSfx('water');
            audioManager.playAmbient('on_boat_start', true);
            this.hud.showToast('Ahoi! Fahr frei über den See!');
          } else {
            this.isBoating = false;
            this.propSprites.get('boot_steg')?.setVisible(true);
            this.canoeSprite?.destroy();
            this.canoeSprite = null;
            const nearIsland = target.id === 'insel_steg';
            this.player.setPosition(24.0 * TILE_SIZE, (nearIsland ? 19.6 : 11.4) * TILE_SIZE);
            audioManager.playSfx('plopp');
            this.hud.showToast(nearIsland ? 'Willkommen auf der Blumen-Insel!' : 'Zurück am Steg!');
          }
          return;
        case 'fishing_spot':
          this.startFishing();
          return;
        case 'island_chest':
          if (this.state.islandChestOpenedDay === this.state.dayNumber) {
            this.hud.showToast('Morgen ist wieder ein neuer Schatz drin!');
            return;
          }
          this.state.islandChestOpenedDay = this.state.dayNumber;
          this.state.gold += 45;
          recordMineralFind(this.state, 'crystal_violet');
          if (this.anims.exists('extra_chest_oak_gold_open')) {
            const chestFx = this.add.sprite(target.x, target.y, 'exanim_chest_oak_gold_open').setDepth(target.y + 8);
            chestFx.play('extra_chest_oak_gold_open');
            chestFx.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => chestFx.destroy());
          }
          this.propSprites.get('insel_truhe')?.setAlpha(0.65);
          this.spawnSparkles(target.x, target.y - 12, 0xffe478);
          audioManager.playSfx('chest_open');
          this.time.delayedCall(350, () => audioManager.playSfx('pickup_rare'));
          audioManager.playAmbient('on_island_chest', true);
          this.hud.showToast('Schatz! +45 Gold & 1 Amethyst-Kristall!');
          saveGame(this.state);
          this.refreshHud();
          return;
        case 'bett_speichern':
          this.triggerEndOfDay();
          return;
        case 'locked_exit':
          audioManager.playSfx('soft_nope');
          this.hud.showToast(target.prop.label || 'Öffnet bald!');
          return;
      }
    }
  }

  private handleEvents(events: QuestEvent[]): void {
    for (const ev of events) {
      if (ev.kind === 'quest_started' && ev.quest) {
        audioManager.playSfx('fanfare');
        const q = ev.quest;
        this.time.delayedCall(250, () => {
          this.dialogue.show({
            speaker: q.speaker,
            text: q.text,
            audio: q.audio,
            onClose: () => {
              if (isDialogueOnlyQuest(q)) {
                const follow = completeActiveQuest(this.state);
                saveGame(this.state);
                this.handleEvents(follow);
                if (this.state.currentLocation === 'hofmitte' && this.state.worldFlags.butterfliesSpawned) {
                  this.spawnExtraButterflies();
                }
                this.refreshHud();
              }
            },
          });
        });
      } else if (ev.kind === 'chapter_completed') {
        this.hud.showToast(`🎉 Kapitel ${ev.chapterId} geschafft!`);
        this.spawnSparkles(this.player.x, this.player.y - 12, 0xffe478);
      } else if (ev.kind === 'side_quest_completed' && ev.sideQuest) {
        const sq = ev.sideQuest;
        this.hud.showToast(`⭐ Wunsch erfüllt: ${sq.title}!`);
        this.time.delayedCall(200, () => {
          this.dialogue.show({
            speaker: sq.giver,
            text: sq.complete_text || sq.title,
            audio: sq.complete_audio,
          });
        });
      } else if (ev.kind === 'reward_granted' && ev.reward) {
        if (ev.reward.transform === 'zauberbaum_blooms') {
          this.propSprites.get('zauberbaum')?.setTexture('bldg_zauberbaum_blooming');
          this.spawnConfettiBurst(this.player.x, this.player.y - 24, 30);
        }
        if (ev.reward.effect === 'confetti_and_party_music') {
          this.spawnConfettiBurst(this.player.x, this.player.y - 20, 48);
          audioManager.setLocationMood('party');
        }
      }
    }
  }

  private spawnConfettiBurst(wx: number, wy: number, count: number): void {
    const colors = [0xff6b8b, 0xffd84d, 0x5eb5f7, 0x78db63, 0xb988ff, 0xff9e4f];
    for (let i = 0; i < count; i++) {
      const c = this.add
        .rectangle(wx + (Math.random() - 0.5) * 140, wy - 40 - Math.random() * 50, 4, 4, colors[i % colors.length])
        .setDepth(960);
      this.worldGroup.add(c);
      this.tweens.add({
        targets: c,
        x: c.x + (Math.random() - 0.5) * 60,
        y: c.y + 110 + Math.random() * 70,
        angle: (Math.random() - 0.5) * 360,
        alpha: 0,
        duration: 1800 + Math.random() * 1400,
        ease: 'Sine.easeIn',
        onComplete: () => c.destroy(),
      });
    }
  }

  private openShippingBin(): void {
    audioManager.playSfx('menu_open');
    audioManager.playAmbient('on_open:verkaufsbox', true);
    this.shippingBin.show(
      this.state,
      () => {
        saveGame(this.state);
        this.refreshHud();
      },
      () => this.refreshHud(),
    );
  }

  private openShop(): void {
    audioManager.playSfx('shop_bell');
    this.shop.show(
      this.state,
      (kind, id) => {
        saveGame(this.state);
        this.refreshHud();
        if (kind === 'house') {
          this.hud.showToast(`🎉 Hausstufe ${id} fertig gebaut!`);
          this.spawnConfettiBurst(this.player.x, this.player.y - 20, 32);
        } else {
          this.hud.showToast('Super! Gleich in deinem Haus zu sehen!');
          this.spawnSparkles(this.player.x, this.player.y - 12, 0xffe478);
        }
      },
      () => this.refreshHud(),
    );
  }

  private triggerEndOfDay(): void {
    if (this.dayEnd.isOpen()) return;
    this.cancelFishing();
    const summary = settleEndOfDay(this.state);
    saveGame(this.state);
    void saveGameNow(this.state);
    audioManager.playSfx('lullaby');
    audioManager.playAmbient('on_day_end', true);
          this.dayEnd.show(summary, () => {
      this.refreshHud();
      this.syncGardenPlotVisuals();
      if (this.mapDef.type === 'outdoor' || this.mapDef.id === 'glitzerhoehle' || this.mapDef.id === 'beerenpfad') {
        this.loadMap(this.mapDef.id, this.player.x / TILE_SIZE, this.player.y / TILE_SIZE);
      }
      if (summary.seasonChanged) {
        audioManager.playAmbient(`on_season:${summary.nextSeason}`, true);
        const sMeta = SEASON_META[summary.nextSeason];
        this.hud.showToast(`${sMeta.emoji} Willkommen im ${sMeta.name}!`);
      } else if (summary.nextWeather === 'rain') {
        audioManager.playAmbient('on_weather:rain', true);
      } else if (summary.nextWeather === 'snow') {
        audioManager.playAmbient('on_weather:snow', true);
      }
    });
  }

  private startFishing(): void {
    if (this.fishingState !== 'idle') return;
    this.fishingState = 'waiting';
    this.moveTarget = null;
    const bx = this.player.x + (this.playerFlipX ? -24 : 24);
    const by = this.player.y + (this.isBoating ? 16 : 24);
    if (this.anims.exists('extra_splash_medium')) {
      const sp = this.add.sprite(bx, by, 'exanim_splash_medium').setScale(0.6).setDepth(by + 2);
      sp.play('extra_splash_medium');
      sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
    }
    this.fishingBobber = this.add
      .sprite(bx, by, 'exanim_fishing_bobber')
      .setScale(0.85)
      .setDepth(by + 4);
    if (this.anims.exists('extra_fishing_bobber')) this.fishingBobber.play('extra_fishing_bobber');
    this.worldGroup.add(this.fishingBobber);
    audioManager.playSfx('fishing_cast');
    this.time.delayedCall(260, () => audioManager.playSfx('splash'));
    this.hud.showToast('Warte auf ein Platsch...');
    this.fishingTimer = this.time.delayedCall(1800 + Math.random() * 1400, () => {
      if (this.fishingState !== 'waiting') return;
      this.fishingState = 'bite';
      audioManager.playSfx('fishing_bite');
      this.fishingPrompt = this.add
        .text(bx, by - 26, '❗ 🐟', { fontSize: '20px' })
        .setOrigin(0.5)
        .setDepth(9600);
      this.worldGroup.add(this.fishingPrompt);
      this.tweens.add({ targets: this.fishingPrompt, y: by - 34, duration: 240, yoyo: true, repeat: -1 });
      this.hud.showToast('JETZT TIPPEN! 🐟');
      this.fishingTimer = this.time.delayedCall(2600, () => {
        if (this.fishingState === 'bite') {
          this.hud.showToast('Knapp! Versuch es nochmal!');
          this.cancelFishing();
        }
      });
    });
  }

  private handleFishingTap(): void {
    if (this.fishingState === 'waiting') {
      this.cancelFishing();
      this.hud.showToast('Kurz warten bis es platscht!');
      return;
    }
    if (this.fishingState === 'bite') {
      const fish = rollFishCatch(isEvening(this.state));
      recordFishCatch(this.state, fish.id);
      this.tryUnlockSticker(fish.id);
      const bx = this.fishingBobber?.x ?? this.player.x;
      const by = this.fishingBobber?.y ?? this.player.y;
      if (this.anims.exists(fish.jumpAnimKey)) {
        const jf = this.add.sprite(bx, by, fish.jumpAnimKey.replace('extra_', 'exanim_')).setDepth(960);
        jf.play(fish.jumpAnimKey);
        jf.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => jf.destroy());
      }
      this.cancelFishing();
      this.spawnSparkles(bx, by - 10, 0x7ce0ff);
      audioManager.playSfx('fishing_reel');
      this.time.delayedCall(280, () => audioManager.playSfx('pickup_rare'));
      audioManager.playAmbient('on_fish_catch', true);
      this.hud.showToast(`Gefangen: ${fish.name}! 🐟`);
      saveGame(this.state);
      this.refreshHud();
    }
  }

  private cancelFishing(): void {
    this.fishingState = 'idle';
    this.fishingTimer?.remove();
    this.fishingTimer = null;
    this.fishingBobber?.destroy();
    this.fishingBobber = null;
    this.fishingPrompt?.destroy();
    this.fishingPrompt = null;
  }

  private transitionTo(locId: string, spawnTx: number, spawnTy: number): void {
    if (this.transitioning || !getWorldMap(locId, this.state.houseLevel)) return;
    this.transitioning = true;
    this.moveTarget = null;
    this.cancelFishing();
    this.isBoating = false;
    this.dismountPony(false);
    audioManager.playSfx('door');
    this.cameras.main.fadeOut(220, 47, 92, 42);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.loadMap(locId, spawnTx, spawnTy);
      saveGame(this.state);
      this.cameras.main.fadeIn(220, 47, 92, 42);
      this.transitioning = false;
    });
  }

  private getCurrentSeason(): SeasonId {
    return this.demoSeasonOverride ?? getSeasonFromDay(this.state.dayNumber);
  }

  private tryUnlockSticker(stickerId: string): boolean {
    if (unlockSticker(this.state, stickerId)) {
      audioManager.playSfx('chime');
      audioManager.playAmbient('on_sticker_new', true);
      this.hud.showToast('✨ Neuer Sticker im Album!');
      return true;
    }
    return false;
  }

  private spawnHeartFx(wx: number, wy: number): void {
    if (!this.textures.exists('fx_heart')) return;
    const h = this.add.image(wx, wy, 'fx_heart').setScale(0.95).setDepth(999);
    this.worldGroup.add(h);
    this.tweens.add({
      targets: h,
      y: wy - 20,
      alpha: 0,
      duration: 950,
      ease: 'Sine.easeOut',
      onComplete: () => h.destroy(),
    });
  }

  private mountPony(playVoice = true): void {
    if (this.isRidingPony || this.mapDef.type !== 'outdoor' || this.isBoating) return;
    this.isRidingPony = true;
    this.propSprites.get('pony_sternchen')?.setVisible(false);
    this.ponySprite = this.add
      .sprite(this.player.x, this.player.y + 11, 'anim_horse_idle')
      .setOrigin(0.5, 1)
      .setDepth(this.player.y);
    if (this.anims.exists('cozy_horse_idle')) this.ponySprite.play('cozy_horse_idle');
    this.worldGroup.add(this.ponySprite);
    this.hud.setPonyRiding(true);
    this.spawnHeartFx(this.player.x, this.player.y - 18);
    this.tryUnlockSticker('animal_pony');
    if (playVoice) {
      audioManager.playSfx('fanfare');
      audioManager.playAmbient('on_pony_ride', true);
      this.hud.showToast('Hopp! Du reitest auf Pony Sternchen! 🐴');
    }
  }

  private dismountPony(showToast: boolean): void {
    if (!this.isRidingPony) return;
    this.isRidingPony = false;
    this.ponySprite?.destroy();
    this.ponySprite = null;
    this.propSprites.get('pony_sternchen')?.setVisible(true);
    this.hud?.setPonyRiding(false);
    if (showToast) {
      audioManager.playSfx('plopp');
      this.hud.showToast('Abgestiegen!');
    }
  }

  private clearWeatherOverlays(): void {
    for (const sp of this.weatherSprites) sp.destroy();
    this.weatherSprites = [];
    this.weatherTint?.setAlpha(0);
  }

  private applyWeatherOverlays(isOutdoor: boolean): void {
    this.clearWeatherOverlays();
    if (!isOutdoor) return;
    const season = this.getCurrentSeason();
    const weather: WeatherId = this.state.weather ?? 'sunny';
    const animName =
      weather === 'rain'
        ? 'rain_light'
        : weather === 'snow'
          ? 'snow_light'
          : season === 'autumn'
            ? 'falling_orange_leaves'
            : season === 'spring'
              ? 'falling_petals'
              : null;

    if (weather === 'rain') this.weatherTint.setAlpha(0.08);
    else if (weather === 'snow') this.weatherTint.setAlpha(0.04);

    if (!animName || !this.anims.exists(`extra_${animName}`)) return;
    const sw = this.scale.width;
    const sh = this.scale.height;
    for (let r = -1.5; r <= 1.5; r += 1) {
      for (let c = -2; c <= 2; c += 1) {
        const sp = this.add
          .sprite(sw / 2 + c * 96, sh / 2 + r * 96, `exanim_${animName}`)
          .setScrollFactor(0)
          .setAlpha(weather === 'rain' ? 0.55 : weather === 'snow' ? 0.72 : 0.58)
          .setScale(1.0)
          .setDepth(9398);
        sp.play(`extra_${animName}`);
        this.weatherSprites.push(sp);
      }
    }
  }

  private updateAmbience(): void {
    if (!this.mapDef) return;
    const indoor = this.mapDef.type === 'interior';
    let kind: AmbienceKind = 'birds';
    if (this.mapDef.id === 'glitzerhoehle') {
      kind = 'stream';
    } else if (this.state.weather === 'rain') {
      kind = 'rain';
    } else if (this.mapDef.id === 'glitzersee' || this.mapDef.id === 'waldteich') {
      kind = 'stream';
    } else if (isEvening(this.state)) {
      kind = 'crickets';
    } else {
      const s = this.getCurrentSeason();
      kind = s === 'autumn' || s === 'winter' ? 'wind' : 'birds';
    }
    audioManager.setAmbience(kind, indoor);
  }

  private handleEatSnack(itemId: string): void {
    const res = consumeSnack(this.state, itemId);
    if (!res) return;
    this.speedBoostUntil = Math.max(this.speedBoostUntil, Date.now()) + res.boostMs;
    audioManager.playSfx(res.kind);
    this.spawnHeartFx(this.player.x, this.player.y - 18);
    this.spawnSparkles(this.player.x, this.player.y - 8, 0xffe478);
    this.hud.showToast(`😋 Lecker! ${res.label} — Flitzer-Kraft aktiv!`);
    saveGame(this.state);
    this.refreshHud();
  }

  private showTapPulse(wx: number, wy: number, color: number): void {
    this.tapMarker.clear();
    this.tapMarker.lineStyle(2, color, 0.9);
    this.tapMarker.strokeCircle(wx, wy, 8);
    this.tweens.killTweensOf(this.tapMarker);
    this.tapMarker.setAlpha(1);
    this.tweens.add({ targets: this.tapMarker, alpha: 0, duration: 420 });
  }

  private spawnSparkles(wx: number, wy: number, tint = 0xffffff): void {
    for (let i = 0; i < 6; i++) {
      const sp = this.add.image(wx, wy, 'fx_sparkle').setTint(tint).setScale(0.7).setDepth(999);
      const ang = (Math.PI * 2 * i) / 6;
      this.tweens.add({
        targets: sp,
        x: wx + Math.cos(ang) * 20,
        y: wy + Math.sin(ang) * 20 - 8,
        alpha: 0,
        scale: 0.25,
        duration: 480,
        onComplete: () => sp.destroy(),
      });
    }
  }

  private refreshHud(): void {
    this.hud.syncState(this.state);
  }

  private isBlocked(wx: number, wy: number): boolean {
    const r = 5;
    if (this.isBoating && this.mapDef.id === 'glitzersee' && this.mapDef.hasPond) {
      const tx = Math.floor(wx / TILE_SIZE);
      const ty = Math.floor(wy / TILE_SIZE);
      return !this.mapDef.hasPond(tx, ty);
    }
    if (!this.isBoating && this.mapDef.id === 'glitzersee' && this.mapDef.hasPond) {
      const tx = Math.floor(wx / TILE_SIZE);
      const ty = Math.floor(wy / TILE_SIZE);
      // Allow walking on the wooden piers even over water!
      const onNorthPier = tx >= 23 && tx <= 25 && ty >= 10 && ty <= 13;
      const onIslandPier = tx >= 23 && tx <= 25 && ty >= 17 && ty <= 19;
      if (this.mapDef.hasPond(tx, ty) && !onNorthPier && !onIslandPier) return true;
    }
    for (const c of this.mapDef.colliders) {
      // Allow walking across the wooden bridge in holzwerkstatt once repaired!
      if (this.mapDef.id === 'holzwerkstatt' && this.state.worldFlags.repairedTargets.includes('broken_bridge')) {
        if (wy >= 17.6 * TILE_SIZE && wy <= 21.4 * TILE_SIZE && c.x >= 38) continue;
      }
      const cx = c.x * TILE_SIZE;
      const cy = c.y * TILE_SIZE;
      if (wx + r > cx && wx - r < cx + c.w * TILE_SIZE && wy + r > cy && wy - r < cy + c.h * TILE_SIZE) return true;
    }
    for (const prop of this.mapDef.props) {
      if (!prop.solid) continue;
      if (prop.id === 'sign_workshop_locked' && this.state.unlockedLocations.includes('holzwerkstatt')) continue;
      if (prop.id === 'mb_gate_locked' && this.state.unlockedLocations.includes('blumenhuegel')) continue;
      if (prop.id === 'wt_gate_locked' && this.state.unlockedLocations.includes('beerenpfad')) continue;
      if (prop.interactive === 'mine_rock' && this.state.caveRocksMined[prop.id] === this.state.dayNumber) continue;
      const pw = prop.solid.w * TILE_SIZE;
      const ph = prop.solid.h * TILE_SIZE;
      const px = prop.x * TILE_SIZE - pw / 2;
      const py = (prop.y + (prop.solid.offsetY ?? 0)) * TILE_SIZE - ph;
      if (wx + r > px && wx - r < px + pw && wy + r > py && wy - r < py + ph) return true;
    }
    for (const f of this.mapDef.fences ?? []) {
      if (!f.solid) continue;
      const fx = f.tx * TILE_SIZE + 2;
      const fy = f.ty * TILE_SIZE + 4;
      if (wx + r > fx && wx - r < fx + 12 && wy + r > fy && wy - r < fy + 10) return true;
    }
    return false;
  }

  private resolvePhaserIconKey(iconId: string): string {
    const candidates = [
      iconId,
      `prop_${iconId}`,
      `prop_icon_${iconId}`,
      `ex_${iconId}`,
      iconId === 'wild_berry' ? 'ex_red_berries' : '',
      iconId === 'honey' ? 'ex_honey_jar' : '',
      iconId === 'mushroom' ? 'ex_mushroom_brown' : '',
      iconId === 'wood' ? 'prop_log' : '',
      iconId === 'pebble' ? 'prop_pebbles' : '',
      iconId === 'meadow_flower' ? 'prop_flowers_mixed' : '',
      iconId === 'weed' ? 'prop_grass_tall' : '',
      iconId === 'sunflower' ? 'prop_sunflower' : '',
      iconId === 'watering_can_full' ? 'watering_can' : '',
      'fx_arrow',
    ];
    for (const c of candidates) {
      if (c && this.textures.exists(c)) return c;
    }
    return 'fx_arrow';
  }

  private playFootstepForPosition(): void {
    if (this.isBoating) return;
    const jitter = 0.94 + Math.random() * 0.12;
    if (this.isRidingPony) {
      audioManager.playSfx('step_dirt', { playbackRate: 0.78 + Math.random() * 0.1, volumeScale: 0.85 });
      return;
    }

    const tx = Math.floor(this.player.x / TILE_SIZE);
    const ty = Math.floor(this.player.y / TILE_SIZE);

    // Outdoor wooden piers & repaired bridge
    const onWoodDock =
      (this.mapDef.id === 'holzwerkstatt' &&
        this.state.worldFlags.repairedTargets.includes('broken_bridge') &&
        tx >= 38 &&
        tx <= 42 &&
        ty >= 17 &&
        ty <= 21) ||
      (this.mapDef.id === 'waldteich' && tx >= 15 && tx <= 18 && ty >= 18 && ty <= 21) ||
      (this.mapDef.id === 'glitzersee' &&
        ((tx >= 23 && tx <= 25 && ty >= 10 && ty <= 13) ||
          (tx >= 23 && tx <= 25 && ty >= 17 && ty <= 19)));
    if (onWoodDock) {
      audioManager.playSfx('step_wood', { playbackRate: jitter });
      return;
    }

    if (this.mapDef.type === 'interior') {
      if (this.mapDef.id === 'glitzerhoehle') {
        audioManager.playSfx('step_dirt', { playbackRate: 1.14 + Math.random() * 0.1, volumeScale: 0.9 });
        return;
      }
      if (this.mapDef.id === 'innen_tierstall' && this.mapDef.hasStraw?.(tx, ty)) {
        audioManager.playSfx('step_grass', { playbackRate: 0.84 + Math.random() * 0.08, volumeScale: 0.82 });
        return;
      }
      if (this.mapDef.id === 'innen_gewaechshaus') {
        const onPlot = this.mapDef.gardenPlots?.some((p) => p.tx === tx && p.ty === ty);
        audioManager.playSfx('step_dirt', {
          playbackRate: onPlot ? jitter : 1.12 + Math.random() * 0.08,
          volumeScale: 0.9,
        });
        return;
      }
      audioManager.playSfx('step_wood', { playbackRate: jitter });
      return;
    }

    if (this.mapDef.hasCobble?.(tx, ty)) {
      audioManager.playSfx('step_dirt', { playbackRate: 1.14 + Math.random() * 0.1, volumeScale: 0.92 });
      return;
    }
    if (this.mapDef.hasStraw?.(tx, ty)) {
      audioManager.playSfx('step_grass', { playbackRate: 0.85 + Math.random() * 0.08, volumeScale: 0.82 });
      return;
    }
    const onPlot = this.mapDef.gardenPlots?.some((p) => p.tx === tx && p.ty === ty);
    if (this.mapDef.hasPath?.(tx, ty) || this.mapDef.hasDecoFarm?.(tx, ty) || onPlot) {
      audioManager.playSfx('step_dirt', { playbackRate: jitter });
      return;
    }
    const isWinter = this.getCurrentSeason() === 'winter';
    audioManager.playSfx('step_grass', { playbackRate: isWinter ? 1.08 + Math.random() * 0.08 : jitter });
  }

  private updateQuestHighlight(time: number): void {
    this.highlightRing.clear();
    const resolved = resolveActiveQuestTarget(this.state);
    if (!resolved) {
      this.questArrow.setVisible(false);
      this.edgeBadge.setVisible(false);
      return;
    }

    const stepSummary = describeActiveQuestStep(this.state);
    let targetPos: { x: number; y: number } | null = null;
    let badgeText = stepSummary?.label ?? '';
    let badgeIconKey = this.resolvePhaserIconKey(stepSummary?.icon ?? 'fx_arrow');

    if (resolved.location !== this.state.currentLocation) {
      const hop = getNextHopLocation(this.state, this.state.currentLocation, resolved.location);
      const ex =
        this.mapDef.exits.find((e) => this.isExitCurrentlyUnlocked(e) && e.targetLocation === hop) ??
        this.mapDef.exits.find((e) => this.isExitCurrentlyUnlocked(e) && e.targetLocation === resolved.location) ??
        this.mapDef.exits.find((e) => this.isExitCurrentlyUnlocked(e));
      if (ex) {
        targetPos = { x: (ex.x + ex.w / 2) * TILE_SIZE, y: (ex.y + ex.h / 2) * TILE_SIZE };
        badgeText = `→ ${ex.label}`;
        badgeIconKey = this.resolvePhaserIconKey('door');
      }
    } else if (resolved.targetKind === 'weed') {
      const firstWeed = this.weedSprites.values().next().value as Phaser.GameObjects.Sprite | undefined;
      if (firstWeed) targetPos = { x: firstWeed.x, y: firstWeed.y };
    } else if (resolved.targetKind === 'pickup') {
      const match = this.interactables.find(
        (i) => i.kind === 'pickup' && (!resolved.item || i.pickupItem === resolved.item),
      );
      if (match) targetPos = { x: match.x, y: match.y };
    } else if (resolved.targetKind === 'wheat_field') {
      const wf = this.interactables.find((i) => i.prop?.interactive === 'weizenfeld' && this.propSprites.get(i.id)?.visible);
      if (wf) targetPos = { x: wf.x, y: wf.y };
    } else if (resolved.targetKind === 'apple_tree') {
      const prop = this.propSprites.get(resolved.targetId ?? 'apfelbaum_1') ?? this.propSprites.get('apfelbaum_1');
      if (prop) targetPos = { x: prop.x, y: prop.y - 16 };
    } else if (resolved.targetKind === 'plot_empty') {
      const firstPlot = this.state.gardenPlots.find((p) => !p.cropId);
      const soil = firstPlot ? this.plotSoilSprites.get(firstPlot.id) : undefined;
      if (soil) targetPos = { x: soil.x, y: soil.y };
    } else if (resolved.targetKind === 'plot_dry') {
      const firstPlot =
        this.state.gardenPlots.find((p) => p.cropId && !p.watered && (!resolved.item || p.cropId === resolved.item)) ??
        this.state.gardenPlots.find((p) => p.cropId && !p.watered);
      const soil = firstPlot ? this.plotSoilSprites.get(firstPlot.id) : undefined;
      if (soil) targetPos = { x: soil.x, y: soil.y };
    } else if (resolved.targetKind === 'plot_ripe') {
      const firstPlot =
        this.state.gardenPlots.find((p) => p.stage >= 3 && (!resolved.item || p.cropId === resolved.item)) ??
        this.state.gardenPlots.find((p) => p.cropId === resolved.item);
      const soil = firstPlot ? this.plotSoilSprites.get(firstPlot.id) : undefined;
      if (soil) targetPos = { x: soil.x, y: soil.y };
    } else if (resolved.targetId) {
      const prop = this.propSprites.get(resolved.targetId);
      if (prop) targetPos = { x: prop.x, y: prop.y - 6 };
    }

    if (!targetPos) {
      this.questArrow.setVisible(false);
      this.edgeBadge.setVisible(false);
      return;
    }

    const view = this.cameras.main.worldView;
    const inView =
      targetPos.x >= view.x + 12 &&
      targetPos.x <= view.right - 12 &&
      targetPos.y >= view.y + 12 &&
      targetPos.y <= view.bottom - 12;

    if (inView) {
      this.edgeBadge.setVisible(false);
      const bob = Math.sin(time * 0.0065) * 5.5;
      this.questArrow.setPosition(targetPos.x, targetPos.y - 28 + bob).setVisible(true);
      const pulse = 11 + Math.sin(time * 0.0055) * 3.5;
      this.highlightRing.lineStyle(3, 0xffe478, 0.95);
      this.highlightRing.strokeEllipse(targetPos.x, targetPos.y + 4, pulse * 2.2, pulse * 1.05);
      this.highlightRing.lineStyle(1.5, 0xfff8d6, 0.65);
      this.highlightRing.strokeEllipse(targetPos.x, targetPos.y + 4, pulse * 2.7, pulse * 1.3);
    } else {
      this.questArrow.setVisible(false);
      const ang = Math.atan2(targetPos.y - this.player.y, targetPos.x - this.player.x);
      const sw = this.scale.width;
      const sh = this.scale.height;
      const cx = sw / 2 + Math.cos(ang) * (sw * 0.34);
      const cy = sh / 2 + Math.sin(ang) * (sh * 0.27);
      const pulse = 1 + Math.sin(time * 0.006) * 0.06;
      this.edgeBadge
        .setPosition(Phaser.Math.Clamp(cx, 128, sw - 128), Phaser.Math.Clamp(cy, 118, sh - 140))
        .setScale(pulse)
        .setVisible(true);
      this.edgeBadgeIcon.setTexture(badgeIconKey).setDisplaySize(22, 22);
      this.edgePointer
        .setPosition(Math.cos(ang) * 28, Math.sin(ang) * 28)
        .setRotation(ang - Math.PI / 2);
      this.edgeBadgeLabel.setText(badgeText);
    }
  }

  public update(time: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000;

    for (const ms of this.movingShadows) {
      if (!ms.target.active) continue;
      ms.shadow
        .setPosition(ms.target.x, ms.target.y + ms.offsetY)
        .setDepth(Math.max(4, ms.target.depth - 0.5));
    }

    // Gentle Harvest Moon day/evening cycle (pauses during dialogues/modals)
    if (!this.isAnyModalOpen() && !this.transitioning) {
      const prevEv = isEvening(this.state);
      this.state.dayTimeMs += Math.min(delta, 100);
      if (isEvening(this.state) !== prevEv) {
        this.refreshHud();
        if (isEvening(this.state)) {
          this.hud.showToast('🌅 Abendstimmung! Bald leert sich die Verkaufsbox.');
          audioManager.playAmbient('on_evening_fish_hint', true);
          this.updateAmbience();
        }
      }
      if (this.state.dayTimeMs >= DAY_LENGTH_MS) {
        this.triggerEndOfDay();
        return;
      }
    }

    // Soft warm amber tint outdoors during evening (never too dark for kids!)
    if (this.mapDef.type === 'outdoor' && isEvening(this.state)) {
      const progress = Math.min(1, (this.state.dayTimeMs - 230_000) / 100_000);
      this.eveningTint.setAlpha(progress * 0.22);
    } else {
      this.eveningTint.setAlpha(0);
    }

    for (let i = 0; i < this.pollenSprites.length; i++) {
      const m = this.pollenSprites[i];
      m.x += Math.sin(time * 0.0005 + i) * 6 * dt;
      m.y += 4 * dt;
      if (m.y > this.mapDef.height * TILE_SIZE) m.y = 4 * TILE_SIZE;
    }

    if (advanceGardenGrowth(this.state)) {
      this.syncGardenPlotVisuals();
      saveGame(this.state);
    }

    if (Date.now() - this.lastActivityAt > 20000 && !this.isAnyModalOpen()) {
      this.hud.setHintPulse(true);
    }

    this.updateQuestHighlight(time);

    if (this.isAnyModalOpen() || this.transitioning) {
      this.player.play(`levi_idle_${this.playerDir}`, true);
      return;
    }

    if (this.time.now < this.actionLockUntil) return;

    let vx = this.joyVec.x;
    let vy = this.joyVec.y;

    if (this.cursors && this.wasd) {
      if (this.cursors.left.isDown || this.wasd.A.isDown) vx -= 1;
      if (this.cursors.right.isDown || this.wasd.D.isDown) vx += 1;
      if (this.cursors.up.isDown || this.wasd.W.isDown) vy -= 1;
      if (this.cursors.down.isDown || this.wasd.S.isDown) vy += 1;
      if (Phaser.Input.Keyboard.JustDown(this.wasd.SPACE) || Phaser.Input.Keyboard.JustDown(this.wasd.E)) {
        if (this.nearestTarget) this.executeInteraction(this.nearestTarget);
      }
    }

    if (Math.hypot(vx, vy) > 0.08) {
      this.moveTarget = null;
      const len = Math.hypot(vx, vy);
      vx /= Math.max(1, len);
      vy /= Math.max(1, len);
    } else if (this.moveTarget) {
      const dx = this.moveTarget.x - this.player.x;
      const dy = this.moveTarget.y - this.player.y;
      const dist = Math.hypot(dx, dy);
      const stopRadius = this.moveTarget.pending ? this.moveTarget.pending.radius + 8 : 6;
      if (dist <= stopRadius) {
        const pending = this.moveTarget.pending;
        this.moveTarget = null;
        vx = 0;
        vy = 0;
        if (pending) this.executeInteraction(pending);
      } else {
        vx = dx / dist;
        vy = dy / dist;
      }
    } else {
      vx = 0;
      vy = 0;
    }

    const boosted = Date.now() < this.speedBoostUntil;
    const speed = (this.isRidingPony ? 150 : 90) * (boosted ? 1.3 : 1.0);
    if (Math.abs(vx) > 0.02 || Math.abs(vy) > 0.02) {
      const nx = this.player.x + vx * speed * dt;
      const ny = this.player.y + vy * speed * dt;
      if (!this.isBlocked(nx, this.player.y)) this.player.x = nx;
      if (!this.isBlocked(this.player.x, ny)) this.player.y = ny;

      if (Math.abs(vx) > Math.abs(vy)) {
        this.playerDir = 'side';
        this.playerFlipX = vx < 0;
      } else {
        this.playerDir = vy > 0 ? 'down' : 'up';
        this.playerFlipX = false;
      }
      this.player.setFlipX(this.playerFlipX);
      this.player.play(`levi_walk_${this.playerDir}`, true);
      if (this.isRidingPony && this.ponySprite) {
        this.ponySprite.setFlipX(this.playerFlipX);
        if (this.anims.exists('cozy_horse_walk')) this.ponySprite.play('cozy_horse_walk', true);
      }
      this.stepTimer += dt;
      if (this.stepTimer > (this.isRidingPony ? 0.22 : boosted ? 0.25 : 0.31)) {
        this.stepTimer = 0;
        this.playFootstepForPosition();
        if (boosted && !this.isBoating) {
          this.spawnSparkles(this.player.x, this.player.y - 2, 0xffe478);
        }
      }
      this.state.playerPos = { x: this.player.x / TILE_SIZE, y: this.player.y / TILE_SIZE };
    } else {
      this.player.setFlipX(this.playerFlipX);
      this.player.play(`levi_idle_${this.playerDir}`, true);
      if (this.isRidingPony && this.ponySprite && this.anims.exists('cozy_horse_idle')) {
        this.ponySprite.play('cozy_horse_idle', true);
      }
    }

    this.player.setDepth(this.player.y + (this.isRidingPony ? 4 : 0));
    if (this.playerShadow) {
      if (this.isBoating) {
        this.playerShadow.setVisible(false);
      } else if (this.isRidingPony && this.ponySprite) {
        this.playerShadow
          .setVisible(true)
          .setPosition(this.player.x, this.player.y + 10)
          .setSize(26, 9)
          .setDepth(Math.max(4, this.ponySprite.depth - 0.5));
      } else {
        this.playerShadow
          .setVisible(true)
          .setPosition(this.player.x, this.player.y)
          .setSize(14, 5.5)
          .setDepth(Math.max(4, this.player.depth - 0.5));
      }
    }
    if (this.isRidingPony && this.ponySprite) {
      this.ponySprite.setPosition(this.player.x, this.player.y + 11).setDepth(this.player.y);
    }
    if (this.isBoating && this.canoeSprite) {
      this.canoeSprite.setPosition(this.player.x, this.player.y + 4).setDepth(this.player.y - 2);
      if (Math.abs(vx) > 0.02 || Math.abs(vy) > 0.02) {
        this.rippleTimer += dt;
        if (this.rippleTimer > 0.25 && this.anims.exists('extra_ripples_small')) {
          this.rippleTimer = 0;
          const rp = this.add.sprite(this.player.x, this.player.y + 6, 'exanim_ripples_small').setDepth(8);
          rp.play('extra_ripples_small');
          this.time.delayedCall(600, () => rp.destroy());
        }
      }
    }

    // Check unlocked map edge exits
    for (const ex of this.mapDef.exits) {
      if (!this.isExitCurrentlyUnlocked(ex)) continue;
      const exX = ex.x * TILE_SIZE;
      const exY = ex.y * TILE_SIZE;
      if (
        this.player.x >= exX &&
        this.player.x <= exX + ex.w * TILE_SIZE &&
        this.player.y >= exY &&
        this.player.y <= exY + ex.h * TILE_SIZE
      ) {
        this.transitionTo(ex.targetLocation, ex.spawnX, ex.spawnY);
        return;
      }
    }

    // Nearest interactable
    let nearest: InteractTarget | null = null;
    let bestD = Infinity;
    for (const t of this.interactables) {
      if (t.kind === 'exit') continue;
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, t.x, t.y);
      if (d <= t.radius + 18 && d < bestD) {
        nearest = t;
        bestD = d;
      }
    }
    this.nearestTarget = nearest;
    const icon = this.fishingState === 'bite' ? 'fish_goldfish' : this.isBoating ? 'fishing_rod' : (nearest?.icon ?? 'hand');
    const ready = this.fishingState === 'bite' || this.isBoating || nearest !== null;
    if (icon !== this.lastActionIcon || ready) {
      this.lastActionIcon = icon;
      this.hud.setContextAction(icon, ready);
    } else {
      this.hud.setContextAction('hand', false);
    }
  }
}
