// assets/art/ klasörünü tarar ve src/art/registry.ts dosyasını üretir.
// Kullanım: npm run art   (görselleri assets/art içine koyduktan sonra)
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const dir = path.join(root, 'assets', 'art');
const exts = new Set(['.png', '.webp', '.jpg', '.jpeg']);
const found = [];
(function walk(d, prefix) {
  if (!fs.existsSync(d)) return;
  for (const f of fs.readdirSync(d)) {
    const full = path.join(d, f);
    if (fs.statSync(full).isDirectory()) walk(full, prefix + f + '/');
    else if (exts.has(path.extname(f).toLowerCase())) found.push([prefix + path.basename(f, path.extname(f)), 'assets/art/' + prefix + f]);
  }
})(dir, '');
found.sort((a, b) => a[0].localeCompare(b[0]));
const lines = found.map(([k, p]) => `  '${k}': require('../../${p}'),`);
fs.writeFileSync(
  path.join(root, 'src', 'art', 'registry.ts'),
  `// OTOMATİK ÜRETİLİR: \`npm run art\`. Elle düzenleme.\n/* eslint-disable */\nexport const ART: Record<string, number> = {\n${lines.join('\n')}\n};\n`,
);
console.log(`${found.length} görsel kaydedildi:`, found.map((f) => f[0]).join(', ') || '(yok)');
