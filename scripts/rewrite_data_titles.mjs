// data.ts 内の特集・比較タイトルを新ビルダーで一括置換する（一回限りの移行スクリプト）
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { buildFeatureTitle, buildComparisonTitle } from './titleDesc.mjs';

const projectRoot = process.cwd();
const dataTsPath = path.join(projectRoot, 'src', 'data.ts');
const content = fs.readFileSync(dataTsPath, 'utf8');

const blogMarker = 'export const INITIAL_BLOG_POSTS: BlogPost[] = ';
const compMarker = 'export const INITIAL_COMPARISONS: ProductComparison[] = ';
const blogIdx = content.indexOf(blogMarker);
const compIdx = content.indexOf(compMarker);
if (blogIdx === -1 || compIdx === -1) throw new Error('markers not found');

const blogCode = content.slice(blogIdx + blogMarker.length, compIdx).trim().replace(/;\s*$/, '');
const compCode = content.slice(compIdx + compMarker.length).trim().replace(/;\s*$/, '');
const blogs = vm.runInNewContext(`(${blogCode})`);
const comparisons = vm.runInNewContext(`(${compCode})`);

let out = content;
let changed = 0;
let skipped = 0;
const samples = [];

for (const b of blogs) {
  const oldT = String(b.title || '');
  const newT = buildFeatureTitle({ rawTitle: oldT, subtitle: b.subtitle || '', slug: b.slug || b.id || '' });
  if (newT !== oldT) {
    if (!out.includes(oldT)) { console.log('NOT FOUND (blog): ' + oldT.slice(0, 60)); skipped++; continue; }
    out = out.replace(oldT, newT);
    changed++;
    if (samples.length < 6) samples.push('BLOG: ' + newT);
  }
}
for (const c of comparisons) {
  const oldT = String(c.title || '');
  const newT = buildComparisonTitle({ rawTitle: oldT });
  if (newT !== oldT) {
    if (!out.includes(oldT)) { console.log('NOT FOUND (comp): ' + oldT.slice(0, 60)); skipped++; continue; }
    out = out.replace(oldT, newT);
    changed++;
    if (samples.length < 10) samples.push('COMP: ' + newT);
  }
}

fs.writeFileSync(dataTsPath, out, 'utf8');
console.log('DATA TITLES REWRITTEN changed=' + changed + ' skipped=' + skipped);
samples.forEach((s) => console.log(s));
