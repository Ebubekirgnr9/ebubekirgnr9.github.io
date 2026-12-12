// Web duman testi: 390×844 mobil görünümde tüm ekranları gezer, konsol hatalarını toplar,
// ekran görüntülerini <çıktı klasörü>'ne kaydeder.   Kullanım: node scripts/smoke.cjs [çıktı klasörü]
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { createServer } = require('./serve.cjs');

const OUT = process.argv[2] || path.join(__dirname, '..', 'smoke-out');
fs.mkdirSync(OUT, { recursive: true });
const failures = [];
const logs = [];
const check = (name, cond, extra = '') => {
  console.log(`${cond ? 'OK  ' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`);
  if (!cond) failures.push(name);
};

(async () => {
  const server = createServer().listen(0);
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) logs.push(`[${m.type()}] ${m.text()}`); });
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.stack || e.message}`));
  const shot = (n) => page.screenshot({ path: path.join(OUT, `${n}.png`) });
  const sleep = (ms) => page.waitForTimeout(ms);
  const tid = (id) => page.locator(`[data-testid="${id}"]:visible`).first();
  const vis = async (id) => tid(id).isVisible().catch(() => false);
  const text = (t) => page.getByText(t, { exact: false }).first();
  const readNum = async (id) => Number((await tid(id).innerText()).replace(/\D/g, '') || 0);
  const safe = async (name, fn) => {
    try { await fn(); } catch (e) { check(name, false, String(e.message).split('\n')[0]); await shot('HATA-' + name.replace(/\W+/g, '_')).catch(() => {}); }
  };

  // Sürükle-bırak: tepsideki i. parçayı tahtada yaklaşık (3,3) civarına bırakır.
  async function dragPiece(i, targetRowF = 6, targetColF = 3.5, hold = false) {
    const slot = await tid(`tray-${i}`).boundingBox();
    const grid = await tid('board-grid').boundingBox();
    const cs = grid.width / 8;
    await page.mouse.move(slot.x + slot.width / 2, slot.y + slot.height / 2);
    await page.mouse.down();
    await page.mouse.move(slot.x + slot.width / 2 + 6, slot.y + slot.height / 2 - 12, { steps: 3 });
    const tx = grid.x + targetColF * cs;
    const ty = grid.y + targetRowF * cs;
    await page.mouse.move(tx, ty, { steps: 12 });
    await sleep(150);
    if (hold) return;
    await page.mouse.up();
    await sleep(500);
  }

  await page.goto(base + '/');
  await sleep(2200);
  // ---------------- Giriş / kayıt (sahte sağlayıcılar)
  check('Giriş ekranı açıldı', await vis('google-btn') && await vis('apple-btn'));
  await shot('00-giris');
  await tid('auth-mode-register').click();
  await tid('auth-submit').click();
  await sleep(900);
  check('Boş kayıt reddedildi', await vis('auth-error'));
  await tid('auth-name').fill('Deniz');
  await tid('auth-email').fill('deniz@ornek.com');
  await tid('auth-password').fill('123456');
  await shot('00b-kayit');
  await tid('auth-submit').click();
  await sleep(1800);
  check('E-posta ile kayıt sonrası ana sayfa', await vis('mode-arena'));
  check('Oyuncu adı korundu', (await tid('player-name').innerText()).length > 0);
  await tid('settings-btn').click();
  await sleep(600);
  check('Hesap bilgisi görünüyor', (await tid('account-info').innerText()).includes('Deniz'));
  await tid('signout-btn').click();
  await sleep(800);
  check('Çıkış yapınca giriş ekranı', await vis('google-btn'));
  await tid('apple-btn').click();
  await sleep(1800);
  check('Apple ile giriş', await vis('mode-arena'));
  check('Ana sayfa yüklendi', await vis('mode-arena'));
  await shot('01-ana-sayfa');

  // ---------------- Tekli: seviye haritası + oynanış
  await safe('Tekli akış', async () => {
    await tid('mode-solo').click();
    await sleep(1200);
    check('Seviye haritası', await text('Seviye Haritası').isVisible());
    await shot('02-seviye-haritasi');
    await tid('chapter-2').click();
    await sleep(300);
    check('Bölüm 2 seçilebilir', (await tid('chapter-title').innerText()).includes('Sakin Vadi'));
    await tid('chapter-1').click();
    await sleep(300);
    await tid('level-13').click({ force: true });
    await sleep(600);
    await shot('03-seviye-detay');
    await tid('level-start').click();
    await sleep(1500);
    check('Tekli oynanış açıldı', await vis('level-title'));
    await dragPiece(0, 6, 3.5, true);
    await shot('04-tekli-surukleme-hayalet');
    await page.mouse.up();
    await sleep(600);
    const s1 = await readNum('score');
    check('Sürükle-bırak skor kazandırdı', s1 > 0, `skor=${s1}`);
    await shot('05-tekli-oynanis');
    // dokun-yerleştir: 2. parçayı seç, tahtada boş bir hücreye dokun
    await tid('tray-1').click();
    await sleep(200);
    const grid = await tid('board-grid').boundingBox();
    await page.mouse.click(grid.x + grid.width * 0.8, grid.y + grid.height * 0.2);
    await sleep(500);
    const s2 = await readNum('score');
    check('Dokun-yerleştir skor kazandırdı', s2 > s1, `skor=${s2}`);
    // power-up: Tek Blok -> hücre kır
    await tid('pu-single').click();
    await sleep(300);
    await shot('06-tekli-powerup-hedef');
    await page.mouse.click(grid.x + grid.width * 0.8, grid.y + grid.height * 0.2);
    await sleep(500);
    // Bomba
    await tid('pu-bomb').click();
    await sleep(200);
    await page.mouse.click(grid.x + grid.width * 0.5, grid.y + grid.height * 0.7);
    await sleep(500);
    await tid('pu-refresh').click();
    await sleep(500);
    await shot('07-tekli-powerup-sonrasi');
    await tid('back-btn').click();
    await sleep(800);
  });

  // ---------------- Sonsuz
  await safe('Sonsuz akış', async () => {
    await page.goto(base + '/');
    await sleep(1500);
    await tid('mode-endless').click();
    await sleep(1200);
    check('Sonsuz mod açıldı', await vis('daily-best'));
    await dragPiece(0);
    await dragPiece(1, 3, 3.5);
    check('Sonsuz skor > 0', (await readNum('score')) > 0);
    await shot('08-sonsuz-mod');
  });

  // ---------------- Arena lobisi
  await safe('Arena lobisi', async () => {
    await page.goto(base + '/arena');
    await sleep(1800);
    check('Karakter sahnesi', await vis('character-stage'));
    await shot('09-arena-lobisi');
    await tid('create-room').click();
    await sleep(900);
    check('Oda kodu 6 haneli', (await tid('room-code').innerText()).replace(/\D/g, '').length === 6);
    await shot('10-oda-kur');
    await tid('copy-code').click();
    await sleep(400);
    await page.getByText('Odayı Kapat').click();
    await sleep(400);
    await tid('join-room').click();
    await sleep(500);
    await tid('join-input').fill('123456');
    await shot('11-odaya-katil');
    await page.getByText('Vazgeç').first().click();
    await sleep(400);
    await tid('friends-open').click();
    await sleep(400);
    await shot('11b-arkadaslar');
    await tid('invite-f1').click();
    await sleep(1400);
    await shot('12-davet');
    await sleep(4500);
  });

  // ---------------- Savaş (hızlı maç → zafer)
  await safe('Savaş akışı', async () => {
    await page.goto(base + '/battle?zayif=1');
    await sleep(2200);
    check('Savaş ekranı', await vis('timer'));
    await shot('13-savas-tur-basi');
    await sleep(1100);
    await dragPiece(0, 6, 3.5);
    {
      const g = await tid('board-grid').boundingBox();
      await tid('tray-1').click();
      await page.mouse.click(g.x + g.width * 0.8, g.y + g.height * 0.2);
    }
    await sleep(500);
    check('Savaşta skor kazanıldı', (await readNum('score-me')) > 0);
    await shot('14-savas-oynanis');
    const t0 = await tid('timer').innerText();
    await sleep(2200);
    const t1 = await tid('timer').innerText();
    check('Geri sayım işliyor', t0 !== t1, `${t0} → ${t1}`);
    // yetenek
    if (await vis('skill-btn-ice')) { await tid('skill-btn-ice').click(); await sleep(300); }
    if (await vis('skill-btn-shield')) { await tid('skill-btn-shield').click(); await sleep(300); }
    await shot('15-savas-yetenek');
    await tid('fast-forward').click();
    await sleep(1700);
    await shot('16-savas-saldiri-1');
    await sleep(700);
    await shot('17-savas-saldiri-2');
    // maçı bitir
    for (let r = 0; r < 6 && !(await vis('match-result')); r++) {
      await sleep(3600);
      if (await vis('match-result')) break;
      if (await vis('fast-forward')) {
        await dragPiece(0, 6, 3.5).catch(() => {});
        const g = await tid('board-grid').boundingBox();
        await tid('tray-1').click().catch(() => {});
        await page.mouse.click(g.x + g.width * 0.8, g.y + g.height * 0.2);
        await sleep(300);
        await tid('fast-forward').click().catch(() => {});
      }
    }
    await sleep(2500);
    check('Maç sonucu ekranı', await vis('match-result'));
    await shot('18-savas-sonuc');
    if (await vis('result-open-box')) {
      await tid('result-open-box').click();
      await sleep(800);
      await shot('19-kutu-hazir');
      await tid('box-open-btn').click();
      await sleep(900);
      await shot('20-kutu-buyuyor');
      await sleep(900);
      await shot('21-kutu-sallaniyor');
      await sleep(1000);
      await shot('22-kutu-isik');
      await sleep(2200);
      await shot('23-kutu-kartlar');
      await sleep(3500);
      await shot('24-kutu-acildi');
    }
  });

  // ---------------- Karakter & İtemler, Yetenekler, Kutular
  await safe('Arena alt sekmeleri', async () => {
    await page.goto(base + '/arena');
    await sleep(1500);
    await tid('open-items').click();
    await sleep(700);
    await shot('25a-magaza-kostum');
    await tid('store-tab-extra').click();
    await sleep(500);
    await shot('25-karakter-itemler');
    const gold0 = await readNum('cur-gold');
    await tid('item-head_crown').click();
    await sleep(500);
    await shot('26-item-onizleme');
    await tid('buy-head_crown').click(); // 180 elmas > 160: yetersiz bakiye, satın alınmamalı
    await sleep(600);
    check('Yetersiz bakiyede satın alma reddedildi', !(await vis('act-head_crown')));
    await tid('buy-head_horns').click();
    await sleep(600);
    check('Elmasla item satın alındı', await vis('act-head_horns'));
    await tid('act-weapon_steel').click();
    await sleep(500);
    await tid('store-tab-costume').click();
    await sleep(300);
    await tid('buy-armor_chain').click();
    await sleep(500);
    await shot('27-item-satin-alindi');
    await tid('store-tab-skills').click();
    await sleep(700);
    await shot('28-yetenekler');
    if (await vis('unlock-blast')) { await tid('unlock-blast').click(); await sleep(500); }
    await tid('equip-blast').click();
    await sleep(400);
    await tid('upgrade-ice').click();
    await sleep(500);
    await shot('29-yetenek-guncel');
    await tid('store-tab-boxes').click();
    await sleep(700);
    await shot('30-kutular');
    const b0 = await readNum('box-count-bronze');
    await tid('open-bronze').click();
    await sleep(700);
    await tid('box-open-btn').click();
    await sleep(2600);
    await shot('31-kutu-kartlar-erken');
    await sleep(4500);
    await shot('32-kutu-acildi');
    await tid('box-collect-btn').click();
    await sleep(500);
    check('Kutu sayısı azaldı', (await vis('box-count-bronze')) ? (await readNum('box-count-bronze')) < b0 : b0 === 1);
  });

  // ---------------- Liderlik, Ayarlar, koyu tema, sıfırlama
  await safe('Liderlik ve ayarlar', async () => {
    await page.goto(base + '/leaderboard');
    await sleep(1500);
    await shot('33-liderlik');
    await tid('lb-endless').click();
    await sleep(700);
    await page.goto(base + '/settings');
    await sleep(1200);
    await shot('34-ayarlar');
    await tid('theme-dark').click();
    await sleep(600);
    await shot('35-ayarlar-koyu');
    await tid('haptics-toggle').click();
    await tid('back-btn').click();
    await sleep(900);
    await shot('36-ana-sayfa-koyu');
    await tid('mode-solo').click();
    await sleep(900);
    await shot('37-seviyeler-koyu');
    await page.goto(base + '/play?level=250');
    await sleep(1500);
    await shot('38-seviye-250-engeller-koyu');
    await page.goto(base + '/settings');
    await sleep(1200);
    await tid('reset-btn').click();
    await sleep(400);
    await shot('39-sifirla-onay');
    await tid('reset-confirm').click();
    await sleep(600);
    check('Sıfırlama sonrası tema açık', !(await page.evaluate(() => document.body.style.backgroundColor === 'rgb(11, 26, 45)')));
    await tid('theme-light').click();
  });

  await browser.close();
  server.close();
  console.log('\nKonsol:', logs.length ? '\n' + [...new Set(logs)].join('\n') : 'TEMİZ');
  if (failures.length) { console.log('\nBAŞARISIZ:', failures.join(', ')); process.exit(1); }
})();
