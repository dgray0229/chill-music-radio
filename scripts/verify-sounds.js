const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'assets', 'sounds');
const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'rights-manifest.json'), 'utf8'));
let failed = false;
const profiles = {};
const MIN_SPECTRUM_DISTANCE = 0.18;

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i];
      re[i] = re[j];
      re[j] = tr;
      const ti = im[i];
      im[i] = im[j];
      im[j] = ti;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const angle = (-2 * Math.PI) / len;
    const stepRe = Math.cos(angle);
    const stepIm = Math.sin(angle);
    for (let i = 0; i < n; i += len) {
      let wr = 1;
      let wi = 0;
      for (let j = 0; j < len / 2; j++) {
        const even = i + j;
        const odd = even + len / 2;
        const tr = wr * re[odd] - wi * im[odd];
        const ti = wr * im[odd] + wi * re[odd];
        re[odd] = re[even] - tr;
        im[odd] = im[even] - ti;
        re[even] += tr;
        im[even] += ti;
        const nextWr = wr * stepRe - wi * stepIm;
        wi = wr * stepIm + wi * stepRe;
        wr = nextWr;
      }
    }
  }
}

function bandProfile(buffer, frames, sampleRate) {
  const size = 4096;
  const bands = [0, 0, 0, 0, 0, 0];
  const edges = [80, 250, 800, 2500, 6000, sampleRate];
  const hops = Math.max(1, Math.floor(frames / size));
  const hann = new Float64Array(size);
  for (let i = 0; i < size; i++) hann[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1));

  for (let hop = 0; hop < hops; hop++) {
    const start = hop * size;
    const re = new Float64Array(size);
    const im = new Float64Array(size);
    for (let i = 0; i < size; i++) {
      re[i] = (buffer.readInt16LE(44 + (start + i) * 2) / 32767) * hann[i];
    }
    fft(re, im);
    for (let bin = 1; bin < size / 2; bin++) {
      const mag = Math.hypot(re[bin], im[bin]);
      const freq = (bin * sampleRate) / size;
      const band = edges.findIndex(edge => freq < edge);
      if (band >= 0) bands[band] += mag;
    }
  }
  const total = bands.reduce((sum, value) => sum + value, 0) || 1;
  return bands.map(value => value / total);
}

function rmsRange(buffer, startFrame, frameCount) {
  let sumSq = 0;
  for (let i = 0; i < frameCount; i++) {
    const sample = buffer.readInt16LE(44 + (startFrame + i) * 2) / 32767;
    sumSq += sample * sample;
  }
  return Math.sqrt(sumSq / frameCount);
}

for (const sound of manifest.sounds) {
  const buffer = fs.readFileSync(path.join(dir, sound.file));
  const channels = buffer.readUInt16LE(22);
  const sampleRate = buffer.readUInt32LE(24);
  const bitDepth = buffer.readUInt16LE(34);
  const dataBytes = buffer.readUInt32LE(40);
  const frames = dataBytes / (bitDepth / 8) / channels;
  const duration = frames / sampleRate;
  let peak = 0;
  for (let offset = 44; offset < buffer.length; offset += 2) {
    peak = Math.max(peak, Math.abs(buffer.readInt16LE(offset) / 32767));
  }
  const overallRms = rmsRange(buffer, 0, frames);
  const edgeFrames = Math.min(Math.round(sampleRate * 0.25), frames);
  const shortEdgeFrames = Math.min(512, frames);
  const headRms = rmsRange(buffer, 0, edgeFrames);
  const tailRms = rmsRange(buffer, frames - edgeFrames, edgeFrames);
  const shortHeadRms = rmsRange(buffer, 0, shortEdgeFrames);
  const shortTailRms = rmsRange(buffer, frames - shortEdgeFrames, shortEdgeFrames);
  const ok =
    channels === 1 &&
    sampleRate === manifest.sampleRate &&
    Math.abs(duration - manifest.durationSeconds) < 0.001 &&
    peak <= 0.85 &&
    overallRms >= 0.08 &&
    headRms >= overallRms * 0.35 &&
    tailRms >= overallRms * 0.35 &&
    shortHeadRms >= overallRms * 0.35 &&
    shortTailRms >= overallRms * 0.35;
  profiles[sound.id] = bandProfile(buffer, frames, sampleRate);
  console.log(
    `${ok ? 'PASS' : 'FAIL'} ${sound.id}: ${duration.toFixed(2)}s mono peak=${peak.toFixed(3)} rms=${overallRms.toFixed(3)} headRms=${headRms.toFixed(3)} tailRms=${tailRms.toFixed(3)} shortHeadRms=${shortHeadRms.toFixed(3)} shortTailRms=${shortTailRms.toFixed(3)}`
  );
  failed ||= !ok;
}

const ids = Object.keys(profiles);
let closest = { distance: Infinity, a: '', b: '' };
for (let i = 0; i < ids.length; i++) {
  for (let j = i + 1; j < ids.length; j++) {
    const distance = profiles[ids[i]].reduce((sum, value, index) => sum + Math.abs(value - profiles[ids[j]][index]), 0);
    if (distance < closest.distance) closest = { distance, a: ids[i], b: ids[j] };
    if (distance < MIN_SPECTRUM_DISTANCE) {
      console.log(`FAIL ${ids[i]} and ${ids[j]} are too alike: spectrum distance ${distance.toFixed(3)}`);
      failed = true;
    }
  }
}
console.log(`Closest spectrum pair: ${closest.a} ~ ${closest.b} (${closest.distance.toFixed(3)})`);

if (failed) process.exit(1);
