import type {
  AnimatedProp,
  ColliderRect,
  ExitZone,
  FenceCell,
  GardenPlotCoord,
  InteractiveKind,
  MapProp,
  PickupSpot,
  WeedSpot,
  WorldMapDef,
} from './worldData';

interface TmjProperty {
  name: string;
  type?: string;
  value: string | number | boolean;
}

interface TmjObject {
  id: number;
  name: string;
  type?: string;
  class?: string;
  gid?: number;
  point?: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  properties?: TmjProperty[];
}

interface TmjLayer {
  id: number;
  name: string;
  type: 'tilelayer' | 'objectgroup' | string;
  visible?: boolean;
  data?: number[];
  objects?: TmjObject[];
  properties?: TmjProperty[];
}

interface TmjMap {
  width: number;
  height: number;
  tilewidth: number;
  tileheight: number;
  layers: TmjLayer[];
  properties?: TmjProperty[];
}

const LAYER_DEPTHS: Record<string, number> = {
  ground: 0,
  cliff: 1.5,
  paths: 2,
  straw: 2.5,
  cobble: 3,
  pond: 3,
  farm_wet: 3.5,
};

function propMap(props?: TmjProperty[]): Map<string, string | number | boolean> {
  const m = new Map<string, string | number | boolean>();
  if (!props) return m;
  for (const p of props) m.set(p.name, p.value);
  return m;
}

function getStr(m: Map<string, string | number | boolean>, key: string): string | undefined {
  const v = m.get(key);
  return typeof v === 'string' ? v : undefined;
}

function getNum(m: Map<string, string | number | boolean>, key: string): number | undefined {
  const v = m.get(key);
  return typeof v === 'number' ? v : undefined;
}

function getBool(m: Map<string, string | number | boolean>, key: string): boolean | undefined {
  const v = m.get(key);
  return typeof v === 'boolean' ? v : undefined;
}

/**
 * Parses a Tiled JSON map (.tmj) into a full WorldMapDef while keeping
 * seasonal tilesets, interactive handlers, colliders, fences, and animations intact.
 */
export function parseTmjMap(rawJson: string): WorldMapDef {
  const tmj = JSON.parse(rawJson) as TmjMap;
  const tileSize = tmj.tilewidth || 16;
  const mapProps = propMap(tmj.properties);

  const id = getStr(mapProps, 'mapId') ?? 'unknown';
  const name = getStr(mapProps, 'mapName') ?? id;
  const type = (getStr(mapProps, 'mapType') as 'outdoor' | 'interior') ?? 'outdoor';

  const tiledTileLayers: NonNullable<WorldMapDef['tiledTileLayers']> = [];
  const props: MapProp[] = [];
  const fences: FenceCell[] = [];
  const animated: AnimatedProp[] = [];
  const exits: ExitZone[] = [];
  const colliders: ColliderRect[] = [];
  const pickups: PickupSpot[] = [];
  const weeds: WeedSpot[] = [];
  const gardenPlots: GardenPlotCoord[] = [];
  const glows: NonNullable<WorldMapDef['glows']> = [];
  let defaultSpawn = { x: tmj.width / 2, y: tmj.height / 2 };

  for (const layer of tmj.layers) {
    if (layer.type === 'tilelayer' && layer.data) {
      const lp = propMap(layer.properties);
      const depth = getNum(lp, 'depth') ?? LAYER_DEPTHS[layer.name] ?? 1;
      tiledTileLayers.push({ name: layer.name, depth, data: layer.data });
      continue;
    }

    if (layer.type !== 'objectgroup' || !layer.objects) continue;

    for (const obj of layer.objects) {
      const om = propMap(obj.properties);
      const objType = obj.type || obj.class || '';

      if (objType === 'fence') {
        const style = (getStr(om, 'fenceStyle') as 'wood' | 'white') ?? 'wood';
        const tx = getNum(om, 'tx') ?? Math.floor((obj.x + obj.width / 2) / tileSize);
        const ty = getNum(om, 'ty') ?? Math.floor((obj.y - 1) / tileSize);
        fences.push({ tx, ty, style, solid: true });
        continue;
      }

      if (objType === 'exit') {
        const targetLocation = getStr(om, 'targetLocation');
        if (!targetLocation) continue;
        exits.push({
          id: obj.name,
          targetLocation,
          spawnX: getNum(om, 'spawnX') ?? 10,
          spawnY: getNum(om, 'spawnY') ?? 10,
          x: obj.x / tileSize,
          y: obj.y / tileSize,
          w: obj.width / tileSize,
          h: obj.height / tileSize,
          locked: getBool(om, 'locked'),
          label: getStr(om, 'label') ?? targetLocation,
        });
        continue;
      }

      if (objType === 'collider') {
        colliders.push({
          x: obj.x / tileSize,
          y: obj.y / tileSize,
          w: obj.width / tileSize,
          h: obj.height / tileSize,
        });
        continue;
      }

      if (objType === 'pickup') {
        const item = getStr(om, 'item') as PickupSpot['item'] | undefined;
        if (!item) continue;
        pickups.push({
          id: obj.name,
          item,
          x: obj.x / tileSize,
          y: obj.y / tileSize,
        });
        continue;
      }

      if (objType === 'weed') {
        weeds.push({ id: obj.name, x: obj.x / tileSize, y: obj.y / tileSize });
        continue;
      }

      if (objType === 'garden_plot') {
        const plotId = getNum(om, 'plotId');
        if (plotId === undefined) continue;
        gardenPlots.push({
          id: plotId,
          tx: Math.floor(obj.x / tileSize),
          ty: Math.floor(obj.y / tileSize),
        });
        continue;
      }

      if (objType === 'glow') {
        const key = getStr(om, 'key');
        if (!key) continue;
        glows.push({
          key,
          x: obj.x / tileSize,
          y: obj.y / tileSize,
          alpha: getNum(om, 'alpha') ?? 0.32,
        });
        continue;
      }

      if (objType === 'spawn' || obj.name === 'defaultSpawn') {
        defaultSpawn = { x: obj.x / tileSize, y: obj.y / tileSize };
        continue;
      }

      if (objType === 'animated' || layer.name === 'animated') {
        const anim = getStr(om, 'anim');
        if (!anim) continue;
        const dx = getNum(om, 'patrolDx');
        const dy = getNum(om, 'patrolDy');
        const duration = getNum(om, 'patrolDuration');
        animated.push({
          id: obj.name,
          anim,
          x: obj.x / tileSize,
          y: obj.y / tileSize,
          depth: getNum(om, 'depth'),
          scale: getNum(om, 'scale'),
          flipX: getBool(om, 'flipX'),
          patrol:
            dx !== undefined && dy !== undefined && duration !== undefined
              ? { dx, dy, duration }
              : undefined,
        });
        continue;
      }

      // Static & interactive props (ground_decor & props layers)
      const texture = getStr(om, 'texture');
      if (!texture) continue;

      const originY = getNum(om, 'originY');
      const isTileObject = obj.gid !== undefined;
      const centerX = (obj.x + obj.width / 2) / tileSize;
      // In Tiled, tile objects have y at bottom-left; rectangle objects have y at top-left.
      const bottomY = isTileObject
        ? originY !== undefined
          ? (obj.y - obj.height * (1 - originY)) / tileSize
          : obj.y / tileSize
        : (obj.y + obj.height) / tileSize;

      const solidW = getNum(om, 'solidW');
      const solidH = getNum(om, 'solidH');
      const solidOffsetY = getNum(om, 'solidOffsetY');

      props.push({
        id: obj.name,
        texture,
        x: Math.round(centerX * 100) / 100,
        y: Math.round(bottomY * 100) / 100,
        originY,
        depthOffset: getNum(om, 'depthOffset'),
        layer: (getStr(om, 'layer') as 'ground' | 'sorted' | undefined) ??
          (layer.name === 'ground_decor' ? 'ground' : undefined),
        solid:
          solidW !== undefined && solidH !== undefined
            ? { w: solidW, h: solidH, ...(solidOffsetY !== undefined ? { offsetY: solidOffsetY } : {}) }
            : undefined,
        interactive: getStr(om, 'interactive') as InteractiveKind | undefined,
        label: getStr(om, 'label'),
      });
    }
  }

  const makeLayerPredicate = (layerName: string) => {
    const layer = tiledTileLayers.find((l) => l.name === layerName);
    if (!layer) return undefined;
    return (tx: number, ty: number) =>
      tx >= 0 && tx < tmj.width && ty >= 0 && ty < tmj.height && (layer.data[ty * tmj.width + tx] ?? 0) > 0;
  };

  const hasPath = makeLayerPredicate('paths');
  const hasPond = makeLayerPredicate('pond');
  const hasCobble = makeLayerPredicate('cobble');
  const hasStraw = makeLayerPredicate('straw');
  const hasCliff = makeLayerPredicate('cliff');
  const hasDecoFarm = makeLayerPredicate('farm_wet');

  return {
    id,
    name,
    type,
    width: tmj.width,
    height: tmj.height,
    defaultSpawn,
    tiledTileLayers,
    ...(hasPath ? { hasPath } : {}),
    ...(hasPond ? { hasPond } : {}),
    ...(hasCobble ? { hasCobble } : {}),
    ...(hasStraw ? { hasStraw } : {}),
    ...(hasCliff ? { hasCliff } : {}),
    ...(hasDecoFarm ? { hasDecoFarm } : {}),
    colliders,
    exits,
    props,
    ...(animated.length > 0 ? { animated } : {}),
    ...(fences.length > 0 ? { fences } : {}),
    ...(weeds.length > 0 ? { weeds } : {}),
    ...(pickups.length > 0 ? { pickups } : {}),
    ...(gardenPlots.length > 0 ? { gardenPlots } : {}),
    ...(glows.length > 0 ? { glows } : {}),
  };
}
