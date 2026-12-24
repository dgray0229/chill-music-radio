export type SoundCategory = 'noise' | 'air' | 'weather' | 'nature';

export interface SoundLayer {
  id: string;
  label: string;
  asset: number;
  category: SoundCategory;
  color: string;
}

export interface MixLayer {
  soundId: string;
  enabled: boolean;
  volume: number;
}

export interface SoundMix {
  id: string;
  name: string;
  layers: MixLayer[];
  createdAt: string;
  updatedAt: string;
}

