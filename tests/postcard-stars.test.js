/**
 * 信封星星装饰点击交互测试
 * 运行：node tests/postcard-stars.test.js
 * 依赖：playwright（可用 PLAYWRIGHT_PATH 指定模块路径）
 */
const path = require('path');
const fs = require('fs');
const http = require('http');

function loadPlaywright() {
  const candidates = [
    'playwright',
    process.env.PLAYWRIGHT_PATH,
    path.join(__dirname, '..', 'node_modules', 'playwright'),
    'C:/Users/weny/AppData/Local/Temp/pwtest/node_modules/playwright'
  ].filter(Boolean);
  for (const c of candidates) { try { return require(c); } catch (_) {} }
  throw new Error('未找到 playwright，请先安装：npm i -D playwright');
}

const ROOT = path.join(__dirname, '..');
const PORT = 8123;
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PAGES = ['shengdan', 'festival-spring', 'festival-lantern', 'festival-valentine',
  'festival-thanksgiving', 'festival-halloween', 'festival-newyear', 'festival-graduation', 'festival-birthday'];

let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) { pass++; console.log('  PASS', msg); } else { fail++; console.log('  FAIL', msg); } };

function startServer() {
  const types = { '.html': 'text/html; charset=utf-8', '.wav': 'audio/wav', '.png': 'image/png', '.ico': 'image/x-icon' };
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p === '/') p = '/shengdan.html';
    fs.readFile(path.join(ROOT, p), (err, buf) => {
      if (err) { res.writeHead(404); res.end('not found'); return; }
      res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' });
      res.end(buf);
    });
  });
  return new Promise((r) => srv.listen(PORT, () => r(srv)));
}

(async () => {
  const { chromium } = loadPlaywright();
  const server = await startServer();
  const browser = await chromium.launch({ executablePath: EDGE, headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const base = `http://localhost:${PORT}`;

  try {
    // —— 用例 1：9 页星星数量与初始状态 ——
    console.log('\n[1] 所有页面：星星存在且初始为 idle');
    for (const name of PAGES) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const page = await ctx.newPage();
      const errs = [];
      page.on('pageerror', (e) => errs.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
      await page.goto(`${base}/${name}.html`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForTimeout(600);
      const s = await page.evaluate(() => ({
        count: document.querySelectorAll('.postcard-star').length,
        states: window.postcardStars ? window.postcardStars.getState() : [],
        api: typeof (window.postcardStars && window.postcardStars.onStarClick) !== 'undefined',
        pe: getComputedStyle(document.querySelector('.postcard-star')).pointerEvents,
        anim: getComputedStyle(document.querySelector('.postcard-star'), '::before').animationName
      }));
      ok(s.count === 6 && s.states.every((x) => x === 'idle') && s.pe === 'auto' && s.anim === 'postcardStarTwinkle' && errs.length === 0,
        `${name}: count=${s.count} idle=${s.states.every((x) => x === 'idle')} pe=${s.pe} anim=${s.anim} err=${errs.length}`);
      await ctx.close();
    }

    // —— 用例 2：点击触发三态与动画、回调、自定义事件 ——
    console.log('\n[2] 点击交互：三态切换 / 动画 / 回调钩子 / CustomEvent');
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const page = await ctx.newPage();
      const errs = [];
      page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(`${base}/festival-birthday.html`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForTimeout(600);
      // 注入外部回调 + 事件监听
      await page.evaluate(() => {
        window.__cbHits = [];
        window.__evtHits = [];
        window.postcardStars.onStarClick = (d) => window.__cbHits.push(d);
        document.getElementById('postcard').addEventListener('starclick', (e) => window.__evtHits.push(e.detail));
      });
      const star = page.locator('.postcard-star').first();
      await star.click({ position: { x: 3, y: 3 } });
      const pressing = await page.evaluate(() => {
        const el = document.querySelector('.postcard-star');
        return {
          state: el.dataset.state,
          pressed: el.classList.contains('is-pressed'),
          halo: getComputedStyle(el, '::after').animationName,
          haloDur: getComputedStyle(el, '::after').animationDuration,
          front: getComputedStyle(el, '::before').animationName
        };
      });
      ok(pressing.state === 'pressing' && pressing.pressed, `点击中态: state=${pressing.state} is-pressed=${pressing.pressed}`);
      ok(pressing.halo === 'postcardStarHalo' && pressing.haloDur === '0.46s', `光晕扩散动画: ${pressing.halo} ${pressing.haloDur}`);
      ok(pressing.front === 'none', `点击中暂停闪烁动画: ${pressing.front}`);

      await page.waitForTimeout(520);
      const done = await page.evaluate(() => {
        const el = document.querySelector('.postcard-star');
        return { state: el.dataset.state, starred: el.classList.contains('is-starred'), pressed: el.classList.contains('is-pressed') };
      });
      ok(done.state === 'done' && done.starred && !done.pressed, `完成态: state=${done.state} is-starred=${done.starred}`);

      const hooks = await page.evaluate(() => ({
        cb: window.__cbHits, evt: window.__evtHits,
        all: window.postcardStars.getState()
      }));
      ok(hooks.cb.length === 1 && hooks.cb[0].index === 0 && typeof hooks.cb[0].festival === 'string', `外部回调触发: ${JSON.stringify(hooks.cb[0])}`);
      ok(hooks.evt.length === 1 && hooks.evt[0].index === 0, `CustomEvent 触发: ${JSON.stringify(hooks.evt[0])}`);
      ok(hooks.all[0] === 'done' && hooks.all.filter((x) => x === 'idle').length === 5, `状态数组: ${hooks.all.join(',')}`);
      ok(errs.length === 0, `无运行时错误: ${errs.length}`);
      await ctx.close();
    }

    // —— 用例 3：移动端触摸 ——
    console.log('\n[3] 移动端触摸点击');
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      const errs = [];
      page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(`${base}/festival-halloween.html`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForTimeout(600);
      const star3 = page.locator('.postcard-star').nth(2);
      await star3.scrollIntoViewIfNeeded();
      await star3.tap();
      await page.waitForTimeout(520);
      const s = await page.evaluate(() => ({ states: window.postcardStars.getState(), starred: document.querySelectorAll('.postcard-star.is-starred').length }));
      ok(s.states[2] === 'done' && s.starred === 1, `触摸后完成态: states=${s.states.join(',')} starred=${s.starred}`);
      ok(errs.length === 0, `移动端无错误: ${errs.length}`);
      await ctx.close();
    }

    // —— 用例 4：不影响原有交互（邮票可点、发现计数正常） ——
    console.log('\n[4] 不破坏原有交互');
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const page = await ctx.newPage();
      await page.goto(`${base}/shengdan.html`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForTimeout(600);
      const before = await page.evaluate(() => document.getElementById('discoveryText').textContent);
      await page.locator('#stampButton').click({ force: true });
      await page.waitForTimeout(300);
      const after = await page.evaluate(() => document.getElementById('discoveryText').textContent);
      const stampOk = await page.evaluate(() => { const r = document.getElementById('stampButton').getBoundingClientRect(); return r.width > 0 && r.height > 0; });
      ok(stampOk && before !== after, `邮票仍可点击并计数: "${before}" -> "${after}"`);
      await ctx.close();
    }

    // —— 用例 5：粒子爆炸特效 ——
    console.log('\n[5] 粒子爆炸：数量 / 配色 / 时长 / 并发与清理');
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const page = await ctx.newPage();
      const errs = [];
      page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(`${base}/festival-newyear.html`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForTimeout(600);

      await page.locator('.postcard-star').first().click({ position: { x: 3, y: 3 } });
      const info = await page.evaluate(() => {
        const burst = document.querySelector('.star-burst');
        if (!burst) return { exists: false };
        const ps = Array.from(burst.querySelectorAll('i'));
        const colors = Array.from(new Set(ps.map((p) => getComputedStyle(p).backgroundColor)));
        const durs = Array.from(new Set(ps.map((p) => getComputedStyle(p).animationDuration)));
        const r = burst.getBoundingClientRect();
        return { exists: true, count: ps.length, colors, durs, x: Math.round(r.left), y: Math.round(r.top), pe: getComputedStyle(burst).pointerEvents };
      });
      ok(info.exists && info.count >= 15 && info.count <= 25, `粒子数量 15-25: ${info.count}`);
      ok(info.colors.length >= 3, `配色种类 >=3（金/黄/浅白）: ${info.colors.join(' | ')}`);
      ok(info.durs.every((d) => parseFloat(d) >= 0.6 && parseFloat(d) <= 1.0), `动画时长 0.6-1s: ${info.durs.join(',')}`);
      ok(info.pe === 'none', `粒子层不拦截事件: ${info.pe}`);

      // 连续快速点击 10 次
      for (let i = 0; i < 10; i++) {
        await page.locator('.postcard-star').nth(i % 6).click({ position: { x: 3, y: 3 }, force: true });
      }
      const concurrent = await page.evaluate(() => document.querySelectorAll('.star-burst').length);
      ok(concurrent <= 4, `并发上限 <=4: 实际 ${concurrent}`);
      await page.waitForTimeout(1300);
      const leftover = await page.evaluate(() => document.querySelectorAll('.star-burst').length);
      ok(leftover === 0, `1s 后全部释放无泄漏: 残留 ${leftover}`);
      ok(errs.length === 0, `无运行时错误: ${errs.length}`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }

  console.log(`\n结果：${pass} passed, ${fail} failed`);
  process.exit(fail === 0 ? 0 : 1);
})().catch((e) => { console.error('测试执行异常:', e); process.exit(1); });
