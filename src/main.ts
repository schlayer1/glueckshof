import Phaser from 'phaser';
import './styles.css';
import { initNativeBridge } from './core/nativeBridge';
import { initOtaUpdater } from './core/otaUpdater';
import { TitleScene } from './game/scenes/TitleScene';
import { WorldScene } from './game/scenes/WorldScene';

initNativeBridge();
void initOtaUpdater();

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'phaser-container',
  backgroundColor: '#2f5c2a',
  pixelArt: true,
  antialias: false,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: window.innerWidth,
    height: window.innerHeight,
  },
  scene: [TitleScene, WorldScene],
};

new Phaser.Game(config);
