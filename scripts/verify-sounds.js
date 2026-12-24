const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'assets', 'sounds');
const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'rights-manifest.json'), 'utf8'));
let failed = false;

for (const sound of manifest.sounds) {
  const buffer = fs.readFileSync(path.join(dir, sound.file));
  const channels = buffer.readUInt16LE(22);
  const sampleRate = buffer.readUInt32LE(24);
  const bitDepth = buffer.readUInt16LE(34);
  const dataBytes = buffer.readUInt32LE(40);
  const frames = dataBytes / (bitDepth / 8) / channels;
  const duration = frames / sampleRate;
  let peak = 0;
  for (let offset = 44; offset < buffer.length; offset += 2) peak = Math.max(peak, Math.abs(buffer.readInt16LE(offset) / 32767));
  const boundary = Math.abs(buffer.readInt16LE(44) - buffer.readInt16LE(buffer.length - 2)) / 32767;
  const ok = channels === 1 && sampleRate === manifest.sampleRate && Math.abs(duration - manifest.durationSeconds) < 0.001 && peak <= 0.85 && boundary < 0.02;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${sound.id}: ${duration.toFixed(2)}s mono peak=${peak.toFixed(3)} boundary=${boundary.toFixed(4)}`);
  failed ||= !ok;
}

if (failed) process.exit(1);

