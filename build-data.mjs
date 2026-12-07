#!/usr/bin/env node
/* Build the single-file app from src/index.template.html + data/*.json.
 * No runtime fetch: the data is embedded into the generated index.html.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const write = (p, s) => fs.writeFileSync(path.join(root, p), s, 'utf8');

const dataFiles = {
  '@@BUS_DATA_JSON@@': 'data/bus-data.json',
  '@@ROUTE_DATA_JSON@@': 'data/route-data.json',
  '@@TRANSIT_NETWORK_DATA_JSON@@': 'data/transit-network-data.json',
  '@@COMMON_BUS_DATA_JSON@@': 'data/common-bus-data.json',
  '@@SZ_FARE_DATA_JSON@@': 'data/sz-fare-data.json',
};

let template = read('src/index.template.html');
for (const [token, file] of Object.entries(dataFiles)) {
  const raw = read(file);
  try { JSON.parse(raw); } catch (e) { throw new Error(`${file} is not valid JSON: ${e.message}`); }
  if ((template.split(token).length - 1) !== 1) throw new Error(`${token} must appear exactly once in template`);
  template = template.replace(token, raw);
}

// Fail closed on a malformed Shenzhen fare matrix.
{
  const fare = JSON.parse(read('data/sz-fare-data.json'));
  if (!Array.isArray(fare.szNames) || fare.szN !== fare.szNames.length) throw new Error('sz fare: szN does not match szNames');
  if (new Set(fare.szNames).size !== fare.szNames.length) throw new Error('sz fare: duplicate station names');
  const expected = Math.ceil(fare.szN * (fare.szN - 1) / 2 / 2);
  const packed = Buffer.from(fare.szFarePacked, 'base64');
  if (packed.length !== expected) throw new Error(`sz fare: packed bytes ${packed.length} != ${expected}`);
}
if (!template.includes('Version 1.15')) throw new Error('unexpected template version');

write('index.html', template);
const sha = crypto.createHash('sha256').update(template).digest('hex');
console.log('built index.html', fs.statSync(path.join(root, 'index.html')).size, 'bytes', sha);
