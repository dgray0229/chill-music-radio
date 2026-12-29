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
  { id: 'rainforest', seed: 614821, kind: 'rainforest', label: 'Rainforest' },
  { id: 'thunderstorm-rain', seed: 441209, kind: 'thunderstormRain', label: 'Thunderstorm Rain' },
  { id: 'forest-stream', seed: 773154, kind: 'forestStream', label: 'Forest Stream' },
  { id: 'night-wind', seed: 290861, kind: 'nightWind', label: 'Night Wind' },
  { id: 'ocean-waves', seed: 518473, kind: 'oceanWaves', label: 'Ocean Waves' },
  { id: 'distant-thunder', seed: 906337, kind: 'distantThunder', label: 'Distant Thunder' },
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
  const fade = Math.floor(CROSSFADE_SECONDS * SAMPLE_RATE);
  const totalCount = count + fade;
  const random = rng(definition.seed);
  const raw = noise(totalCount, random);
  let out = new Float64Array(totalCount);

  switch (definition.kind) {
    case 'white':
      out = raw;
      break;
    case 'pink': {
      const a = lowpass(raw, 0.045);
      const b = lowpass(raw, 0.008);
      for (let i = 0; i < totalCount; i++) out[i] = raw[i] * 0.2 + a[i] * 1.7 + b[i] * 2.2;
      break;
    }
    case 'brown': {
      let value = 0;
      for (let i = 0; i < totalCount; i++) {
        value = value * 0.995 + raw[i] * 0.035;
        out[i] = value;
      }
      break;
    }
    case 'green': {
      const body = lowpass(raw, 0.025);
      const air = highpass(raw, 0.18);
      for (let i = 0; i < totalCount; i++) out[i] = body[i] * 2.5 + air[i] * 0.12;
      break;
    }
    case 'lowFan': {
      const bed = lowpass(raw, 0.018);
      for (let i = 0; i < totalCount; i++) out[i] = bed[i] * 2.2;
      break;
    }
    case 'boxFan': {
      const bed = lowpass(raw, 0.07);
      for (let i = 0; i < totalCount; i++) out[i] = bed[i] * 1.6 + raw[i] * 0.12;
      break;
    }
    case 'softRain':
    case 'heavyRain': {
      const intensity = definition.kind === 'heavyRain' ? 1 : 0.45;
      const bed = highpass(raw, 0.025);
      for (let i = 0; i < totalCount; i++) {
        const drop = random() > 1 - 0.01 * intensity ? (random() * 2 - 1) * 0.55 : 0;
        out[i] = bed[i] * (0.24 + intensity * 0.24) + Math.tanh(drop);
      }
      out = lowpass(out, definition.kind === 'heavyRain' ? 0.34 : 0.22);
      break;
    }
    case 'fireplace': {
      const warmth = lowpass(raw, 0.02);
      const embers = new Float64Array(totalCount);
      let crackle = 0;
      for (let i = 0; i < totalCount; i++) {
        if (random() > 0.9985) crackle = (random() * 2 - 1) * 0.65;
        crackle *= 0.89;
        embers[i] = Math.tanh(crackle);
      }
      const smoothEmbers = lowpass(embers, 0.45);
      for (let i = 0; i < totalCount; i++) out[i] = warmth[i] * 1.85 + smoothEmbers[i] * 0.45;
      break;
    }
    case 'nightCoast': {
      const surf = lowpass(raw, 0.012);
      const wind = lowpass(noise(totalCount, random), 0.004);
      for (let i = 0; i < totalCount; i++) {
        const t = i / SAMPLE_RATE;
        const swell = 0.72 + 0.28 * (0.5 + 0.5 * Math.sin(t * Math.PI * 2 / 12 + 0.5 * Math.sin(t * Math.PI * 2 / 24)));
        out[i] = surf[i] * 2.9 * swell + wind[i] * 2.1;
      }
      break;
    }
    case 'rainforest': {
      // Continuous foliage/mist texture with zero birds, frogs, crickets, or thunderclaps.
      const raw2 = noise(totalCount, random);
      const raw3 = noise(totalCount, random);
      const canopy = lowpass(highpass(raw, 0.03), 0.30);
      const breeze = lowpass(raw2, 0.026);
      const dripsRaw = new Float64Array(totalCount);
      for (let i = 0; i < totalCount; i++) {
        dripsRaw[i] = random() > 0.994 ? (random() * 2 - 1) * 0.32 : 0;
      }
      const drips = lowpass(dripsRaw, 0.28);
      const moss = lowpass(raw3, 0.008);
      for (let i = 0; i < totalCount; i++) {
        const t = i / SAMPLE_RATE;
        const drift = 0.84 + 0.16 * (0.5 + 0.5 * Math.sin(t * Math.PI * 2 / 24 + 0.45 * Math.sin(t * Math.PI * 2 / 12)));
        out[i] = canopy[i] * 0.55 + breeze[i] * drift * 1.85 + Math.tanh(drips[i]) + moss[i] * 1.4;
      }
      break;
    }
    case 'thunderstormRain': {
      const rain = highpass(raw, 0.022);
      const rumbleSrc = lowpass(noise(totalCount, random), 0.0055);
      let rumbleEnv = 0.16;
      for (let i = 0; i < totalCount; i++) {
        if (random() > 0.99935) rumbleEnv = 0.62 + random() * 0.38;
        rumbleEnv = rumbleEnv * 0.99952 + 0.16 * 0.00048;
        const drop = random() > 0.987 ? (random() * 2 - 1) * 0.52 : 0;
        out[i] = rain[i] * 0.4 + Math.tanh(drop) + rumbleSrc[i] * rumbleEnv * 3.4;
      }
      out = lowpass(out, 0.34);
      break;
    }
    case 'forestStream': {
      const flow = lowpass(highpass(raw, 0.038), 0.24);
      const trickle = highpass(noise(totalCount, random), 0.22);
      const bed = lowpass(noise(totalCount, random), 0.011);
      for (let i = 0; i < totalCount; i++) {
        const t = i / SAMPLE_RATE;
        const current = 0.76 + 0.24 * (0.5 + 0.5 * Math.sin(t * Math.PI * 2 / 7.2));
        const bubble = random() > 0.9955 ? (random() * 2 - 1) * 0.2 : 0;
        out[i] = flow[i] * current * 1.95 + trickle[i] * 0.16 + bed[i] * 1.15 + Math.tanh(bubble);
      }
      break;
    }
    case 'nightWind': {
      const body = lowpass(raw, 0.015);
      const air = highpass(lowpass(noise(totalCount, random), 0.18), 0.07);
      for (let i = 0; i < totalCount; i++) {
        const t = i / SAMPLE_RATE;
        const gust = 0.52 + 0.48 * (0.5 + 0.5 * Math.sin(t * Math.PI * 2 / 8.5) * Math.sin(t * Math.PI * 2 / 14.8));
        out[i] = body[i] * gust * 2.45 + air[i] * gust * 0.58;
      }
      break;
    }
    case 'oceanWaves': {
      const surf = lowpass(raw, 0.028);
      const foam = highpass(noise(totalCount, random), 0.11);
      const wash = lowpass(noise(totalCount, random), 0.0075);
      for (let i = 0; i < totalCount; i++) {
        const t = i / SAMPLE_RATE;
        const cycle = 0.5 + 0.5 * Math.sin(t * Math.PI * 2 / 6.4);
        const crash = Math.pow(cycle, 2.35);
        out[i] = surf[i] * (0.72 + crash * 2.15) + foam[i] * crash * 0.42 + wash[i] * 1.9;
      }
      break;
    }
    case 'distantThunder': {
      const rain = highpass(raw, 0.02);
      const rumbleSrc = lowpass(noise(totalCount, random), 0.0048);
      let rumbleEnv = 0.08;
      for (let i = 0; i < totalCount; i++) {
        if (random() > 0.99972) rumbleEnv = 0.48 + random() * 0.28;
        rumbleEnv = rumbleEnv * 0.99962 + 0.08 * 0.00038;
        const drop = random() > 0.993 ? (random() * 2 - 1) * 0.28 : 0;
        out[i] = rain[i] * 0.28 + Math.tanh(drop) * 0.7 + rumbleSrc[i] * rumbleEnv * 3.1;
      }
      out = lowpass(out, 0.26);
      break;
    }
  }

  // True equal-power overlap-add crossfade: fold the extra 2s tail onto the first 2s
  // with cos/sin weights so RMS stays flat and sample[count - 1] flows seamlessly into sample[0].
  const loop = new Float64Array(count);
  for (let i = 0; i < count; i++) loop[i] = out[i];
  for (let i = 0; i < fade; i++) {
    const t = i / fade;
    loop[i] = out[count + i] * Math.cos(t * Math.PI * 0.5) + out[i] * Math.sin(t * Math.PI * 0.5);
  }

  // Add integer-cycle motor hum tones after crossfading so there is zero coherent ripple at the seam.
  if (definition.kind === 'lowFan') {
    for (let i = 0; i < count; i++) {
      const t = i / SAMPLE_RATE;
      loop[i] += Math.sin(t * Math.PI * 2 * 58) * 0.16 + Math.sin(t * Math.PI * 2 * 116) * 0.06;
    }
  } else if (definition.kind === 'boxFan') {
    for (let i = 0; i < count; i++) {
      const t = i / SAMPLE_RATE;
      loop[i] += Math.sin(t * Math.PI * 2 * 92) * 0.08;
    }
  }

  let peak = 0;
  for (const sample of loop) peak = Math.max(peak, Math.abs(sample));
  const gain = TARGET_PEAK / Math.max(peak, 0.0001);
  for (let i = 0; i < count; i++) loop[i] *= gain;
  return loop;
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
