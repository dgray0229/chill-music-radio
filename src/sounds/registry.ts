import type { MixLayer, SoundLayer } from './types';

export const SOUND_LAYERS: SoundLayer[] = [
  { id: 'white-noise', label: 'White Noise', asset: require('../../assets/sounds/white-noise.wav'), category: 'noise', color: '#A9B8BF' },
  { id: 'pink-noise', label: 'Pink Noise', asset: require('../../assets/sounds/pink-noise.wav'), category: 'noise', color: '#B8A69B' },
  { id: 'brown-noise', label: 'Brown Noise', asset: require('../../assets/sounds/brown-noise.wav'), category: 'noise', color: '#967B64' },
  { id: 'green-noise', label: 'Green Noise', asset: require('../../assets/sounds/green-noise.wav'), category: 'noise', color: '#81947C' },
  { id: 'low-fan', label: 'Low Fan', asset: require('../../assets/sounds/low-fan.wav'), category: 'air', color: '#718C99' },
  { id: 'box-fan', label: 'Box Fan', asset: require('../../assets/sounds/box-fan.wav'), category: 'air', color: '#839DA6' },
  { id: 'soft-rain', label: 'Soft Rain', asset: require('../../assets/sounds/soft-rain.wav'), category: 'weather', color: '#647F91' },
  { id: 'heavy-rain', label: 'Heavy Rain', asset: require('../../assets/sounds/heavy-rain.wav'), category: 'weather', color: '#4F6B7D' },
  { id: 'fireplace', label: 'Fireplace', asset: require('../../assets/sounds/fireplace.wav'), category: 'nature', color: '#C78458' },
  { id: 'night-coast', label: 'Night Coast', asset: require('../../assets/sounds/night-coast.wav'), category: 'nature', color: '#567786' },
  { id: 'rainforest', label: 'Rainforest', asset: require('../../assets/sounds/rainforest.wav'), category: 'nature', color: '#5B8A67' },
  { id: 'thunderstorm-rain', label: 'Thunderstorm Rain', asset: require('../../assets/sounds/thunderstorm-rain.wav'), category: 'weather', color: '#4A6278' },
  { id: 'forest-stream', label: 'Forest Stream', asset: require('../../assets/sounds/forest-stream.wav'), category: 'nature', color: '#4F8A86' },
  { id: 'night-wind', label: 'Night Wind', asset: require('../../assets/sounds/night-wind.wav'), category: 'air', color: '#7A8B96' },
  { id: 'ocean-waves', label: 'Ocean Waves', asset: require('../../assets/sounds/ocean-waves.wav'), category: 'nature', color: '#3F6F88' },
  { id: 'distant-thunder', label: 'Distant Thunder', asset: require('../../assets/sounds/distant-thunder.wav'), category: 'weather', color: '#6A5E78' },
];

const layer = (soundId: string, volume: number, enabled = true): MixLayer => ({ soundId, volume, enabled });

export const PRESETS = [
  { id: 'night-window', name: 'Night Window', description: 'Rain at the glass, a low room fan, and distant night air.', layers: [layer('soft-rain', .72), layer('low-fan', .38), layer('night-coast', .22)] },
  { id: 'forest-cabin', name: 'Forest Cabin', description: 'Warm fire, rain on timber, and a moss-soft noise floor.', layers: [layer('fireplace', .62), layer('soft-rain', .46), layer('green-noise', .24)] },
  { id: 'deep-focus', name: 'Deep Focus', description: 'A steady low spectrum with gentle airflow and no surprises.', layers: [layer('brown-noise', .64), layer('low-fan', .32)] },
  { id: 'quiet-room', name: 'Quiet Room', description: 'Soft air and balanced noise for an almost-silent room.', layers: [layer('pink-noise', .38), layer('box-fan', .22)] },
  { id: 'open-coast', name: 'Open Coast', description: 'Slow dark water, offshore wind, and a broad mineral hush.', layers: [layer('night-coast', .78), layer('green-noise', .2)] },
  { id: 'warm-rain', name: 'Warm Rain', description: 'Dense rain softened by firelight and a deep, quiet bed.', layers: [layer('heavy-rain', .62), layer('fireplace', .34), layer('brown-noise', .2)] },
  { id: 'rainforest-canopy', name: 'Rainforest Canopy', description: 'Warm mist through broad leaves, gentle foliage breeze, and a mossy floor.', layers: [layer('rainforest', .72), layer('soft-rain', .26), layer('green-noise', .18)] },
  { id: 'storm-porch', name: 'Storm Porch', description: 'Close rain, rolling thunder, and wind moving around the eaves.', layers: [layer('thunderstorm-rain', .7), layer('night-wind', .32), layer('brown-noise', .18)] },
  { id: 'creek-path', name: 'Creek Path', description: 'A small forest stream under night wind and a soft green hush.', layers: [layer('forest-stream', .68), layer('night-wind', .28), layer('green-noise', .2)] },
  { id: 'tide-line', name: 'Tide Line', description: 'Rhythmic ocean waves with a cooler offshore breeze.', layers: [layer('ocean-waves', .76), layer('night-wind', .24)] },
  { id: 'far-thunder', name: 'Far Thunder', description: 'Soft rain nearby and thunder still a long way off.', layers: [layer('soft-rain', .58), layer('distant-thunder', .46), layer('low-fan', .18)] },
] as const;

export type Preset = (typeof PRESETS)[number];

export function describeLayers(layers: readonly MixLayer[]): string {
  const labels = layers
    .filter(item => item.enabled)
    .map(item => findSound(item.soundId)?.label.toLowerCase())
    .filter((label): label is string => Boolean(label));
  if (labels.length === 0) return 'Add rain, fan, or another sound to begin';
  if (labels.length === 1) return `Play ${labels[0]}`;
  if (labels.length === 2) return `Play ${labels[0]} and ${labels[1]}`;
  return `Play ${labels.slice(0, -1).join(', ')}, and ${labels[labels.length - 1]}`;
}

export const DEFAULT_MIX = {
  name: 'Night Window',
  layers: PRESETS[0].layers.map(item => ({ ...item })),
};

export const findSound = (id: string) => SOUND_LAYERS.find(sound => sound.id === id);
