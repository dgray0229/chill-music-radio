const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'assets', 'sounds');
const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'rights-manifest.json'), 'utf8'));
let failed = false;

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
  const edgeFrames = Math.min(512, frames);
  const headRms = rmsRange(buffer, 0, edgeFrames);
  const tailRms = rmsRange(buffer, frames - edgeFrames, edgeFrames);
  const ok =
    channels === 1 &&
    sampleRate === manifest.sampleRate &&
    Math.abs(duration - manifest.durationSeconds) < 0.001 &&
    peak <= 0.85 &&
    overallRms >= 0.08 &&
    headRms >= overallRms * 0.35 &&
    tailRms >= overallRms * 0.35;
  console.log(
    `${ok ? 'PASS' : 'FAIL'} ${sound.id}: ${duration.toFixed(2)}s mono peak=${peak.toFixed(3)} rms=${overallRms.toFixed(3)} headRms=${headRms.toFixed(3)} tailRms=${tailRms.toFixed(3)}`
  );
  failed ||= !ok;
}

if (failed) process.exit(1);
