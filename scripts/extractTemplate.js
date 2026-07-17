/**
 * Extract template data from data.json (run once at build time)
 * Outputs: src/data/lottieTemplate.json
 */
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const dataPath = resolve(__dirname, '../../data.json');
const outPath = resolve(__dirname, '../src/data/lottieTemplate.json');

const data = JSON.parse(readFileSync(dataPath, 'utf-8'));

// Extract assets info (without base64 data for defaults - we'll load those separately)
const assets = data.assets.map(a => ({
  id: a.id,
  w: a.w,
  h: a.h,
  e: a.e
}));

// Extract default asset base64 strings
const defaultAssets = {};
data.assets.forEach(a => {
  defaultAssets[a.id] = a.p;
});

// Extract the full comp/layer structure
// We need the entire layers array from each comp, preserving masks, keyframes, etc.
// The approach: store the entire data.json structure but allow replacing specific values

const template = {
  // Top-level properties
  v: data.v,
  fr: data.fr,
  ip: data.ip,
  op: data.op,
  w: data.w,
  h: data.h,
  nm: data.nm,
  ddd: data.ddd,
  
  // Full assets array (comps + images)
  assets: data.assets,
  
  // Full layers array
  layers: data.layers,
  
  // Markers if any
  markers: data.markers || []
};

// Ensure output directory exists
mkdirSync(dirname(outPath), { recursive: true });

writeFileSync(outPath, JSON.stringify(template));
console.log(`Template extracted to ${outPath}`);
console.log(`Assets: ${assets.length}`);
console.log(`Layers: ${data.layers.length}`);
console.log(`File size: ${(readFileSync(outPath).length / 1024 / 1024).toFixed(2)} MB`);
