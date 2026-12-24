const fs = require('fs');
const path = require('path');

const SAMPLE_RATE = 22050;
const DURATION_SECONDS = 24;
const CROSSFADE_SECONDS = 2;
const TARGET_PEAK = 0.84;
const OUTPUT = path.join(__dirname, '..', 'assets', 'sounds');

const definitions = [
  { id: 'white-noise', seed: 183745, kind: 'white', label: 'White Noise' },
  { id: 'pink-noise', seed: 927413, kind: 'pink', label: 'Pink Noise' },
  { id: 'brown-noise', seed: 410297, kind: 'brown', label: 'Brown Noise' },
  { id: 'green-noise', seed: 775301, kind: 'green', label: 'Green Noise' },
  { id: 'low-fan', seed: 621109, kind: 'lowFan', label: 'Low Fan' },
  { id: 'box-fan', seed: 349819, kind: 'boxFan', label: 'Box Fan' },
  { id: 'soft-rain', seed: 552007, kind: 'softRain', label: 'Soft Rain' },
  { id: 'heavy-rain', seed: 864233, kind: 'heavyRain', label: 'Heavy Rain' },
  { id: 'fireplace', seed: 235877, kind: 'fireplace', label: 'Fireplace' },
  { id: 'night-coast', seed: 998269, kind: 'nightCoast', label: 'Night Coast' },
];

function rng(seed) {
  let state = seed >>> 0;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

function lowpass(input, amount) {
  const out = new Float64Array(input.length);
  let value = 0;
  for (let i = 0; i < input.length; i++) {
    value += amount * (input[i] - value);
    out[i] = value;
  }
  return out;
}

function highpass(input, amount) {
  const low = lowpass(input, amount);
  const out = new Float64Array(input.length);
  for (let i = 0; i < input.length; i++) out[i] = input[i] - low[i];
  return out;
}

function noise(count, random) {
  const out = new Float64Array(count);
  for (let i = 0; i < count; i++) out[i] = random() * 2 - 1;
  return out;
}

function synthesize(definition) {
  const count = SAMPLE_RATE * DURATION_SECONDS;
  const random = rng(definition.seed);
  const raw = noise(count, random);
  let out = new Float64Array(count);

  switch (definition.kind) {
    case 'white':
      out = raw;
      break;
    case 'pink': {
      const a = lowpass(raw, 0.045);
      const b = lowpass(raw, 0.008);
      for (let i = 0; i < count; i++) out[i] = raw[i] * 0.2 + a[i] * 1.7 + b[i] * 2.2;
      break;
    }
    case 'brown': {
      let value = 0;
      for (let i = 0; i < count; i++) {
        value = value * 0.995 + raw[i] * 0.035;
        out[i] = value;
      }
      break;
    }
    case 'green': {
      const body = lowpass(raw, 0.025);
      const air = highpass(raw, 0.18);
      for (let i = 0; i < count; i++) out[i] = body[i] * 2.5 + air[i] * 0.12;
      break;
    }
    case 'lowFan': {
      const bed = lowpass(raw, 0.018);
      for (let i = 0; i < count; i++) {
        const t = i / SAMPLE_RATE;
        out[i] = bed[i] * 2.2 + Math.sin(t * Math.PI * 2 * 58) * 0.2 + Math.sin(t * Math.PI * 2 * 116) * 0.08;
      }
      break;
    }
    case 'boxFan': {
      const bed = lowpass(raw, 0.07);
      for (let i = 0; i < count; i++) {
        const t = i / SAMPLE_RATE;
        const pulse = 0.76 + 0.24 * Math.sin(t * Math.PI * 2 * 2.5);
        out[i] = bed[i] * 1.6 + raw[i] * 0.13 + Math.sin(t * Math.PI * 2 * 92) * 0.11 * pulse;
      }
      break;
    }
    case 'softRain':
    case 'heavyRain': {
      const intensity = definition.kind === 'heavyRain' ? 1 : 0.45;
      const bed = highpass(raw, 0.025);
      for (let i = 0; i < count; i++) {
        const drop = random() > 1 - 0.003 * intensity ? (random() * 2 - 1) * 1.8 : 0;
        out[i] = bed[i] * (0.22 + intensity * 0.22) + drop;
      }
      out = lowpass(out, definition.kind === 'heavyRain' ? 0.38 : 0.24);
      break;
    }
    case 'fireplace': {
      const warmth = lowpass(raw, 0.02);
      let crackle = 0;
      for (let i = 0; i < count; i++) {
        if (random() > 0.99935) crackle = (random() * 2 - 1) * 2.3;
        crackle *= 0.91;
        out[i] = warmth[i] * 1.8 + crackle;
      }
      break;
    }
    case 'nightCoast': {
      const surf = lowpass(raw, 0.012);
      const wind = lowpass(noise(count, random), 0.004);
      for (let i = 0; i < count; i++) {
        const t = i / SAMPLE_RATE;
        const swell = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(t * Math.PI * 2 / 6));
        out[i] = surf[i] * 2.9 * swell + wind[i] * 2.1;
      }
      break;
    }
  }

  const fade = Math.floor(CROSSFADE_SECONDS * SAMPLE_RATE);
  for (let i = 0; i < fade; i++) {
    const t = i / (fade - 1);
    const a = Math.cos(t * Math.PI * 0.5) ** 2;
    const b = Math.sin(t * Math.PI * 0.5) ** 2;
    const blended = out[i] * a + out[count - fade + i] * b;
    out[i] = blended;
    out[count - fade + i] = blended;
  }

  // A tiny symmetric zero crossing guarantees a click-free sample boundary
  // after encoding while remaining imperceptible inside the two-second blend.
  const seam = 256;
  for (let i = 0; i < seam; i++) {
    const gain = Math.sin((i / (seam - 1)) * Math.PI * 0.5);
    out[i] *= gain;
    out[count - 1 - i] *= gain;
  }

  let peak = 0;
  for (const sample of out) peak = Math.max(peak, Math.abs(sample));
  const gain = TARGET_PEAK / Math.max(peak, 0.0001);
  for (let i = 0; i < count; i++) out[i] *= gain;
  return out;
}

function writeWav(file, samples) {
  const dataBytes = samples.length * 2;
  const buffer = Buffer.alloc(44 + dataBytes);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataBytes, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataBytes, 40);
  for (let i = 0; i < samples.length; i++) {
    buffer.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), 44 + i * 2);
  }
  fs.writeFileSync(file, buffer);
}

fs.mkdirSync(OUTPUT, { recursive: true });
const manifest = {
  product: 'Murmurfield',
  generator: 'scripts/generate-sounds.js',
  sampleRate: SAMPLE_RATE,
  channels: 1,
  bitDepth: 16,
  durationSeconds: DURATION_SECONDS,
  crossfadeSeconds: CROSSFADE_SECONDS,
  targetPeak: TARGET_PEAK,
  rights: 'Procedurally synthesized for Murmurfield. No recordings, samples, music, or third-party audio were used.',
  sounds: definitions.map(({ id, seed, kind, label }) => ({ id, label, seed, algorithm: kind, file: `${id}.wav` })),
};

for (const definition of definitions) {
  writeWav(path.join(OUTPUT, `${definition.id}.wav`), synthesize(definition));
}
fs.writeFileSync(path.join(OUTPUT, 'rights-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Generated ${definitions.length} original Murmurfield loops in ${OUTPUT}`);
