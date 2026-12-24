import Phaser from 'phaser';
import { getIconUrl } from '../../art/cozyAssetLoader';
import { createCozyAnimations, preloadCozyAssets } from '../../art/cozyAssetLoader';
import { createExtra16Animations, preloadExtra16Assets } from '../../art/extra16Loader';
import { registerCustomStorySprites } from '../../art/customStorySprites';
import { audioManager } from '../../core/audioManager';
import { clearSavedGame, hasSavedGame } from '../../core/gameState';
import { initSaveStorage, setActiveSaveSlot } from '../../core/saveStorage';
import { applyReadyOtaUpdateNow, subscribeOtaStatus } from '../../core/otaUpdater';
import { SaveLoadOverlay } from '../../ui/SaveLoadOverlay';

export class TitleScene extends Phaser.Scene {
  private cornerWrap: HTMLElement | null = null;
  private saveOverlay: SaveLoadOverlay | null = null;
  private otaBtn: HTMLButtonElement | null = null;
  private unsubscribeOta: (() => void) | null = null;
  private started = false;

  constructor() {
    super({ key: 'TitleScene' });
  }

  public preload(): void {
    this.load.image('title_bg', '/assets/title/title-bg.jpg');
    preloadCozyAssets(this);
    preloadExtra16Assets(this);
  }

  public create(): void {
    this.started = false;
    registerCustomStorySprites(this.textures);
    createCozyAnimations(this);
    createExtra16Animations(this);

    const w = this.scale.width;
    const h = this.scale.height;

    const bg = this.add.image(w / 2, h / 2, 'title_bg');
    const fitBg = () => {
      const sw = this.scale.width;
      const sh = this.scale.height;
      bg.setPosition(sw / 2, sh / 2);
      const scale = Math.max(sw / bg.width, sh / bg.height);
      bg.setScale(scale);
    };
    fitBg();

    // Subtle pulsing golden halo over the bottom wooden "Tippe zum Starten" button
    const glow = this.add.graphics();
    const drawGlow = () => {
      glow.clear();
      const sw = this.scale.width;
      const sh = this.scale.height;
      const bw = Math.min(sw * 0.34, 420);
      const bh = Math.min(sh * 0.12, 86);
      const bx = sw / 2 - bw / 2;
      const by = sh * 0.855 - bh / 2;
      glow.lineStyle(6, 0xffe478, 0.9);
      glow.strokeRoundedRect(bx, by, bw, bh, 12);
    };
    drawGlow();
    this.tweens.add({
      targets: glow,
      alpha: { from: 0.25, to: 1 },
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Live animated cozy_farm butterflies fluttering across the meadow!
    const bfAnims = ['cozy_butterfly_blue', 'cozy_butterfly_pink', 'cozy_butterfly_yellow', 'cozy_butterfly_blue'];
    bfAnims.forEach((animKey, i) => {
      const texKey = animKey.replace('cozy_', 'anim_');
      if (!this.anims.exists(animKey) || !this.textures.exists(texKey)) return;
      const bf = this.add.sprite(w * (0.16 + i * 0.23), h * (0.24 + (i % 2) * 0.42), texKey);
      bf.setScale(3.2);
      bf.play(animKey);
      this.tweens.add({
        targets: bf,
        x: `+=${i % 2 === 0 ? 115 : -115}`,
        y: `+=${i % 2 === 0 ? -36 : 36}`,
        duration: 3300 + i * 550,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    });

    // Soft floating sparkles
    for (let i = 0; i < 16; i++) {
      const sp = this.add.image(
        Phaser.Math.Between(Math.round(w * 0.1), Math.round(w * 0.9)),
        Phaser.Math.Between(Math.round(h * 0.12), Math.round(h * 0.88)),
        'fx_sparkle',
      );
      sp.setScale(Phaser.Math.FloatBetween(1.1, 2.2));
      sp.setAlpha(0.15);
      this.tweens.add({
        targets: sp,
        alpha: { from: 0.1, to: 0.95 },
        y: sp.y - 24,
        duration: Phaser.Math.Between(1600, 2900),
        delay: Phaser.Math.Between(0, 1800),
        yoyo: true,
        repeat: -1,
      });
    }

    this.scale.on('resize', () => {
      fitBg();
      drawGlow();
    });

    // Native + multi-slot save controls (wait for Android native storage hydration)
    void this.mountSaveCornerControls();

    // Tap anywhere to start, unlock Android Chrome WebAudio & start pastoral music!
    this.input.on('pointerdown', () => {
      if (this.saveOverlay?.isOpen()) return;
      this.startGame();
    });
  }

  private async mountSaveCornerControls(): Promise<void> {
    await initSaveStorage();
    if (this.started || !this.scene.isActive('TitleScene')) return;
    const uiRoot = document.getElementById('ui-root');
    if (!uiRoot) return;

    this.saveOverlay = new SaveLoadOverlay(uiRoot);
    const wrap = document.createElement('div');
    wrap.className = 'title-corner-btn';
    wrap.style.display = 'flex';
    wrap.style.gap = '10px';
    wrap.style.alignItems = 'center';
    wrap.style.padding = '0';
    wrap.style.background = 'none';
    wrap.style.border = 'none';
    wrap.style.boxShadow = 'none';

    const slotsBtn = document.createElement('button');
    slotsBtn.className = 'wood-btn';
    slotsBtn.style.display = 'inline-flex';
    slotsBtn.style.alignItems = 'center';
    slotsBtn.style.gap = '6px';
    slotsBtn.style.padding = '8px 14px';
    slotsBtn.style.fontSize = '15px';
    slotsBtn.innerHTML = `<img class="px-icon" src="${getIconUrl('save_floppy')}" width="20" height="20" alt="" /><span>Spielstände</span>`;
    slotsBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
    slotsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      audioManager.unlock();
      audioManager.playSfx('menu_open');
      this.saveOverlay?.show({
        mode: 'title',
        onStartOrLoad: (slot) => {
          setActiveSaveSlot(slot);
          this.startGame();
        },
        onClose: () => {
          // stay on title screen
        },
      });
    });
    wrap.appendChild(slotsBtn);

    if (hasSavedGame()) {
      const btn = document.createElement('button');
      btn.className = 'wood-btn';
      btn.style.padding = '8px 14px';
      btn.style.fontSize = '15px';
      btn.textContent = 'Neuer Hof';
      btn.addEventListener('pointerdown', (e) => e.stopPropagation());
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        clearSavedGame();
        this.startGame();
      });
      wrap.appendChild(btn);
    }

    uiRoot.appendChild(wrap);
    this.cornerWrap = wrap;

    this.unsubscribeOta?.();
    this.unsubscribeOta = subscribeOtaStatus((ota) => {
      if (!this.cornerWrap || this.started) return;
      if (ota.phase === 'ready' && ota.availableVersion) {
        if (!this.otaBtn) {
          const btn = document.createElement('button');
          btn.className = 'wood-btn green';
          btn.style.padding = '8px 14px';
          btn.style.fontSize = '15px';
          btn.addEventListener('pointerdown', (e) => e.stopPropagation());
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            audioManager.playSfx('ui_confirm');
            void applyReadyOtaUpdateNow();
          });
          this.cornerWrap.prepend(btn);
          this.otaBtn = btn;
        }
        this.otaBtn.textContent = `✨ Update v${ota.availableVersion} starten`;
      } else if (this.otaBtn) {
        this.otaBtn.remove();
        this.otaBtn = null;
      }
    });
  }

  private startGame(): void {
    if (this.started) return;
    this.started = true;
    this.unsubscribeOta?.();
    this.unsubscribeOta = null;
    this.otaBtn = null;
    this.saveOverlay?.close();
    this.saveOverlay = null;
    this.cornerWrap?.remove();
    this.cornerWrap = null;
    audioManager.unlock();
    audioManager.playSfx('fanfare');
    this.cameras.main.fadeOut(320, 47, 92, 42);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start('WorldScene');
    });
  }

  public shutdown(): void {
    this.unsubscribeOta?.();
    this.unsubscribeOta = null;
    this.otaBtn = null;
    this.saveOverlay?.close();
    this.saveOverlay = null;
    this.cornerWrap?.remove();
    this.cornerWrap = null;
  }
}
