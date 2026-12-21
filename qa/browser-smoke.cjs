const fs = require('node:fs');
const http = require('node:http');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function freePort() {
  const socket = net.createServer();
  await new Promise((resolve) => socket.listen(0, '127.0.0.1', resolve));
  const port = socket.address().port;
  socket.close();
  return port;
}

async function main() {
  const server = http.createServer((req, res) => {
    const relative = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.resolve(root, relative);
    if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
    fs.stat(file, (error, stat) => {
      if (error || !stat.isFile()) { res.writeHead(404).end(); return; }
      res.writeHead(200, { 'Content-Type': path.extname(file) === '.pdf' ? 'application/pdf' : `${mime[path.extname(file)] || 'application/octet-stream'}; charset=utf-8`, 'Cache-Control': 'no-store' });
      if (req.method === 'HEAD') { res.end(); return; }
      fs.createReadStream(file).pipe(res);
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const sitePort = server.address().port;
  const siteUrl = process.argv[2] || `http://127.0.0.1:${sitePort}/`;
  const debugPort = await freePort();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'codex-site-smoke-'));
  const browser = spawn(edge, [
    '--headless=new', '--no-first-run', '--disable-extensions', '--enable-unsafe-swiftshader',
    `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, `--window-size=${process.env.SMOKE_WINDOW_SIZE || '1280,900'}`,
    siteUrl,
  ], { windowsHide: true, stdio: 'ignore' });
  let ws;
  try {
    let target;
    for (let i = 0; i < 100; i++) {
      try {
        const pages = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
        target = pages.find((page) => page.type === 'page' && page.url.startsWith(siteUrl));
        if (target) break;
      } catch { /* browser still starting */ }
      await wait(100);
    }
    assert.ok(target, 'Edge did not start its debugging endpoint');
    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
    let id = 0;
    const pending = new Map();
    ws.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (!message.id || !pending.has(message.id)) return;
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message)); else resolve(message.result);
    };
    const call = (method, params = {}) => new Promise((resolve, reject) => {
      const requestId = ++id;
      pending.set(requestId, { resolve, reject });
      ws.send(JSON.stringify({ id: requestId, method, params }));
    });
    const evaluate = async (expression) => {
      const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
      return result.result.value;
    };
    const until = async (expression, timeout = 25000) => {
      const start = Date.now();
      while (Date.now() - start < timeout) {
        try { if (await evaluate(expression)) return; } catch { /* navigation may replace the execution context */ }
        await wait(200);
      }
      throw new Error(`Timed out: ${expression}`);
    };
    await call('Runtime.enable');
    if (process.env.EXPORT_DIRECTORY === '1') {
      // Export the site's own console model for browsers without WebGL.
      await call('Page.enable');
      await call('Emulation.setDeviceMetricsOverride', {width:1200,height:936,deviceScaleFactor:1,mobile:false});
      await call('Page.addScriptToEvaluateOnNewDocument', {source:`
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function(kind,opts) {
          return get.call(this,kind, kind.includes('webgl') ? {...opts,preserveDrawingBuffer:true} : opts);
        };
      `});
      await call('Page.navigate',{url:new URL('nintendo-3ds-website/index.html?embed=1&3d=1&layout=poster&vh=936&vw=1200&still=1',siteUrl).href});
      await until('window.__handheld && document.readyState==="complete"');
      for (const state of ['closed','open']) {
        if (state === 'open') await evaluate('window.__handheld.scrollOpen()');
        await wait(1800);
        const data = await evaluate('document.querySelector("#gl").toDataURL("image/webp",.94)');
        assert.ok(data.startsWith('data:image/webp;base64,'));
        const bytes = Buffer.from(data.split(',')[1], 'base64');
        assert.ok(bytes.length > 5000);
        fs.writeFileSync(path.join(root,'assets','console-'+state+'.webp'),bytes);
        console.log(state,bytes.length,await evaluate('window.__handheld.debugDrive()'));
      }
      return;
    }

    if (process.env.SMOKE_LITE) {
      const test = process.env.SMOKE_LITE;
      const width = 393, height = 756;
      await call('Page.enable');
      await call('Emulation.setDeviceMetricsOverride', { width,height,deviceScaleFactor:1,mobile:true,screenWidth:width,screenHeight:height });
      await call('Emulation.setTouchEmulationEnabled', {enabled:true,maxTouchPoints:5});
      if (test === 'blocked') {
        await call('Network.enable');
        await call('Network.setBlockedURLs',{urls:['*/nintendo-3ds-website/main.js*']});
      } else {
        await call('Page.addScriptToEvaluateOnNewDocument', { source: `
          const get = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function(kind,...args) {
            return kind.includes('webgl') ? null : get.call(this,kind,...args);
          };
        `});
      }
      await call('Page.reload', {ignoreCache:true});
      await until('window.__siteLoaderFinished && document.querySelector("#directory.has-fallback .lite-toggle")',25000);
      await evaluate('document.querySelector("#directory").scrollIntoView({behavior:"instant"})');
      await until('[...document.querySelectorAll(".directory-lite img")].every(i=>i.naturalWidth>0)');
      await wait(1250);
      const snapshot = async name => {
        const shot = await call('Page.captureScreenshot',{format:'png'});
        fs.writeFileSync(path.join(__dirname,'lite-'+name+'.png'),Buffer.from(shot.data,'base64'));
      };
      const center = selector=>evaluate(`(()=>{const r=document.querySelector("${selector}").getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
      const touch = (type,point)=>call('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
      const tap = async selector=>{await touch('touchStart',await center(selector));await touch('touchEnd');};
      await snapshot('closed');
      await tap('.lite-toggle');
      await until('document.querySelector("#directory.is-open")',3000);
      await wait(1100);
      await snapshot('open');
      assert.equal(await evaluate('getComputedStyle(document.querySelector(".project-links")).opacity'),'0');
      const entries = await evaluate('[...document.querySelectorAll(".lite-disc")].map(a=>a.pathname.split("/").pop())');
      assert.deepEqual(entries,['portfolio.html','portfolio-2.html','portfolio-3.html']);
      if (test === 'blocked') {
        await tap('.lite-disc[data-entry=gallery]');
      } else {
        const start = await center('.lite-disc[data-entry=gallery-2]');
        const target = await evaluate('(()=>{const r=document.querySelector(".lite-stage").getBoundingClientRect();return {x:r.x+r.width*.281,y:r.y+r.height*.597}})()');
        assert.ok(start.x>width/2 && target.x<width/2);
        await touch('touchStart',start);
        await touch('touchMove',target);
        await touch('touchCancel');
        assert.ok(await evaluate('!document.querySelector(".is-held,.is-reading")'));
        await wait(500);
        await touch('touchStart',start);
        for(let i=1;i<=8;i++){
          await touch('touchMove',{x:start.x+(target.x-start.x)*i/8,y:start.y+(target.y-start.y)*i/8});
          await wait(45);
        }
        await touch('touchEnd');
      }
      await until('document.querySelector(".directory-lite.is-reading")',2000);
      await snapshot('loading');
      const page = test === 'blocked' ? 'portfolio.html' : 'portfolio-2.html';
      await until(`location.pathname.endsWith("/${page}") && document.images[0]?.naturalWidth>0`,25000);
      console.log('PASS: fallback',test,'opened',page);
      return;
    }
    if (process.env.SMOKE_AUDIT === '1') {
      await call('Page.enable');
      await call('Page.addScriptToEvaluateOnNewDocument', { source: `
        if (window !== window.top) {
          const original = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function(kind, ...args) {
            return kind.includes('webgl') ? null : original.call(this, kind, ...args);
          };
        }
      ` });
      await call('Page.reload', { ignoreCache: true });
      await until('window.__siteLoaderFinished && document.querySelector("#directory.has-fallback")', 32000);
      const projects = await evaluate(`[...document.querySelectorAll('.directory-lite .lite-disc')].map(a => a.pathname.split('/').pop())`);
      assert.deepEqual(projects, ['portfolio.html','portfolio-2.html','portfolio-3.html']);
      for (const i of [0,1]) {
        await evaluate(`document.querySelectorAll('.copy-contact')[${i}].click()`);
        await until(`['已复制','已选中'].includes(document.querySelectorAll('.copy-contact')[${i}].textContent)`, 2000);
      }
      const pdfs = await evaluate(`Promise.all([...document.querySelectorAll('.contact-download[download]')].map(async a => {
        const res = await fetch(a.href, {method:'HEAD'});
        return res.ok && res.headers.get('content-type')?.includes('pdf') && a.pathname.split('/').pop();
      }))`);
      assert.deepEqual(pdfs, ['portfolio.pdf','resume.pdf']);
      console.log('PASS: direct projects without WebGL, copy feedback and both PDF links');
      return;
    }
    if (process.env.SMOKE_STALLED === '1') {
      await call('Page.enable');
      await call('Page.addScriptToEvaluateOnNewDocument', { source: `
        const originalFetch = window.fetch;
        window.fetch = (url, ...args) => String(url).includes('lanyard.bundle')
          ? new Promise(() => {}) : originalFetch(url, ...args);
      ` });
      await call('Page.reload', { ignoreCache: true });
      await until('window.__siteLoaderFinished && document.querySelector("#hero-lanyard").classList.contains("is-fallback")', 14500);
      await evaluate('scrollTo({top:innerHeight,behavior:"instant"})');
      await wait(300);
      assert.ok(await evaluate('document.querySelector(".lanyard-fallback-card").getBoundingClientRect().bottom <= 0'), 'fallback must leave with the cover');
      console.log('PASS: stalled badge does not block the page');
      return;
    }
    if (process.env.SMOKE_RESPONSIVE) {
      const [width, height] = process.env.SMOKE_RESPONSIVE.split('x').map(Number);
      assert.ok(width > 0 && height > 0, 'SMOKE_RESPONSIVE must be WIDTHxHEIGHT');
      await call('Page.enable');
      await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 700, screenWidth: width, screenHeight: height });
      await call('Emulation.setTouchEmulationEnabled', { enabled: width < 700, maxTouchPoints: 5 });
      await call('Page.reload', { ignoreCache: true });
      await until('window.__siteLoaderFinished === true', 30000);
      await until('!document.querySelector("#hero-lanyard").classList.contains("is-awaiting-drop")', 6000);
      await wait(1800);
      const rects = await evaluate('(() => {const names={hero:"#home",headline:".hero-headline",tagline:".hero-tagline",button:".hero-explore",lanyard:".lanyard-hit-target",directory:"#directory",contact:"#contact",contactTitle:".contact h2",phone:".contact-method:first-child .contact-value",email:".contact-method:last-child .contact-value",downloads:".contact-downloads",footer:"footer"};return {width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,rects:Object.fromEntries(Object.entries(names).map(([k,q])=>{const e=document.querySelector(q),r=e?.getBoundingClientRect();return [k,r?{x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.round(r.height)}:null]}))}})()');
      console.log('Responsive baseline', JSON.stringify(rects));
      assert.ok(rects.scrollWidth <= rects.width + 1, 'cover must not scroll horizontally');
      assert.ok(rects.rects.lanyard.x + rects.rects.lanyard.width <= rects.width + 2, 'hanging card must stay in the viewport');
      if (width <= 1000) {
        const {headline, lanyard, tagline, button} = rects.rects;
        assert.ok(headline.height < width * .11 && headline.width > width * .5, 'single-line poster heading');
        assert.ok(headline.x + headline.width <= lanyard.x + 2, 'badge clears the title');
        for (const r of [tagline,button]) assert.ok(Math.abs(r.x+r.width/2-rects.rects.hero.width/2) < 3, 'centered detail');
        assert.equal(await evaluate('document.querySelectorAll(".hero-headline .rb-title-char").length'), 8);
      }
      const cover = await call('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, `responsive-${width}-cover.png`), Buffer.from(cover.data, 'base64'));
      await until('!!document.querySelector(".directory-frame")?.contentWindow?.__handheld', 30000);
      await evaluate('(() => {const s=document.querySelector("#directory");scrollTo({top:s.offsetTop+Math.max(0,(s.offsetHeight-innerHeight)/2),behavior:"instant"})})()');
      await wait(900);
      const directory = await call('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, `responsive-${width}-directory.png`), Buffer.from(directory.data, 'base64'));
      console.log('Directory mobile state', await evaluate('(() => {const f=document.querySelector(".directory-frame"),s=document.querySelector("#directory");return {sectionHeight:s.offsetHeight,frameHeight:f.offsetHeight,frameTop:Math.round(f.getBoundingClientRect().top),childWidth:f.contentWindow.innerWidth,childHeight:f.contentWindow.innerHeight,childScroll:f.contentWindow.scrollY,open:s.classList.contains("is-open")}})()'));
      if (width < 700) {
        await evaluate('document.querySelector(".directory-frame").contentWindow.__handheld.scrollOpen()');
        await until('document.querySelector(".directory-frame").contentWindow.scrollY > 100', 8000);
        await wait(2850);
        const opened = await call('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(path.join(__dirname, `responsive-${width}-opened.png`), Buffer.from(opened.data, 'base64'));
        const openedState = await evaluate('(() => {const f=document.querySelector(".directory-frame"),s=document.querySelector("#directory");return {sectionHeight:s.offsetHeight,childScroll:f.contentWindow.scrollY,childOpen:f.contentDocument.body.classList.contains("open"),parentOpen:s.classList.contains("is-open")}})()');
        console.log('Directory phone opened', openedState);
        assert.ok(openedState.childOpen && openedState.parentOpen, 'phone console must open and expand its section');
      }
      if (width < 700) {
        const mobileDrive = () => evaluate('(() => {const f=document.querySelector(".directory-frame"),r=f.getBoundingClientRect(),d=f.contentWindow.__handheld.debugDrive();return {...d,x:d.x+r.left,y:d.y+r.top}})()');
        const start = await evaluate('(() => {const f=document.querySelector(".directory-frame"), r=f.getBoundingClientRect();return [...f.contentDocument.querySelectorAll(".disc-item")].map(d=>d.getBoundingClientRect()).filter(b=>b.width && b.right<innerWidth && b.top+r.y>0 && b.bottom+r.y<innerHeight).map(b=>({x:b.x+b.width/2,y:b.y+r.y+b.height/2})).sort((a,b)=>a.x-b.x)[0]})()');
        assert.ok(start && start.x > width / 2 && (await mobileDrive()).x < width/2, 'computer left, discs right');
        if (process.env.SMOKE_TOUCH_DISC) {
          const touch = (type, point) => call('Input.dispatchTouchEvent',{type,touchPoints:point ? [point] : []});
          await touch('touchStart', start);
          await wait(100);
          assert.ok((await mobileDrive()).dragging, 'finger picked up disc');
          for (let i=1;i<=12;i++) {
            const d=await mobileDrive();
            await touch('touchMove',{x:start.x+(d.x-start.x)*i/12,y:start.y+(d.y-start.y)*i/12});
            await wait(50);
          }
          const d = await mobileDrive();
          await touch('touchMove',{x:d.x,y:d.y});
          await touch('touchEnd');
          await until('location.pathname.includes("/portfolio") && document.images[0]?.naturalWidth > 0',25000);
          console.log('PASS: touch drag opened project');
          return;
        }
      }
      await evaluate('scrollTo({top:document.querySelector("#contact").offsetTop,behavior:"instant"})');
      await wait(1600);
      const contact = await call('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, `responsive-${width}-contact.png`), Buffer.from(contact.data, 'base64'));
      console.log('Contact rects', await evaluate('(() => {const names=[".contact h2",".contact-methods",".contact-downloads","footer"];return Object.fromEntries(names.map(q=>{const r=document.querySelector(q).getBoundingClientRect();return [q,{x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.round(r.height)}]}))})()'));
      if (process.env.SMOKE_RESIZE) {
        const nextWidth = width + 40, nextHeight = height + 70;
        await call('Emulation.setDeviceMetricsOverride', { width: nextWidth, height: nextHeight, deviceScaleFactor: 1, mobile: width < 700, screenWidth: nextWidth, screenHeight: nextHeight });
        await until(`document.querySelector(".directory-frame").contentDocument.documentElement.style.getPropertyValue("--base-vh") === "${nextWidth <= 1000 ? Math.round(nextWidth * .78) : nextHeight}px"`, 5000);
        const resized = await evaluate('({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,sectionHeight:document.querySelector("#directory").offsetHeight,frameHeight:document.querySelector(".directory-frame").offsetHeight})');
        console.log('After resize', resized);
        assert.ok(resized.scrollWidth <= resized.width + 1, 'resized page must not scroll horizontally');
      }
      if (width < 700) {
        assert.ok(await evaluate('[...document.querySelectorAll(".copy-contact")].every(el=>el.getBoundingClientRect().height>=40)'), 'phone copy buttons must be easy to tap');
        for (const page of ['portfolio.html', 'portfolio-2.html', 'portfolio-3.html']) {
          await call('Page.navigate', { url: new URL(`nintendo-3ds-website/${page}`, siteUrl).href });
          await until('document.readyState === "complete"', 15000);
          const projectWidth = await evaluate('({width:innerWidth,scrollWidth:document.documentElement.scrollWidth})');
          console.log(page, projectWidth);
          assert.ok(projectWidth.scrollWidth <= projectWidth.width + 1, `${page} must not scroll horizontally`);
        }
      }
      return;
    }
    await until('window.__siteLoaderFinished === true', 25000);
    const coverMs = Math.round(await evaluate('performance.now()'));
    console.log('Cover appeared in', coverMs, 'ms');
    await until('performance.getEntriesByType("resource").some(r=>r.name.includes("lanyard.bundle.js"))', 10000);
    const lanyardStart = Math.round(await evaluate('performance.getEntriesByType("resource").find(r=>r.name.includes("lanyard.bundle.js")).startTime'));
    const finishedAt = await evaluate('window.__siteLoaderFinishedAt ?? null');
    if (finishedAt !== null) assert.ok(lanyardStart < finishedAt, 'loader must wait for the lanyard artwork');
    assert.equal(await evaluate('document.querySelector("#hero-lanyard").dataset.lanyardTextures'), 'ready', 'loader must finish only after card artwork loads');
    await until('!document.querySelector("#hero-lanyard").classList.contains("is-awaiting-drop")', 5000);
    const firstCard = await evaluate('(() => {const r=document.querySelector(".lanyard-hit-target").getBoundingClientRect();return {centerX:r.x+r.width/2,right:r.right,viewport:innerWidth}})()');
    console.log('Initial card position', firstCard);
    assert.ok(firstCard.centerX > firstCard.viewport * .68, 'initial card should hang on the right side');
    if (process.env.SMOKE_CARD_ONLY === '1') return;
    if (process.argv[2]) console.log('Navigation timing', await evaluate('({responseEnd:Math.round(performance.getEntriesByType("navigation")[0].responseEnd),domContentLoaded:Math.round(performance.getEntriesByType("navigation")[0].domContentLoadedEventEnd),resources:performance.getEntriesByType("resource").filter(r=>/styles\\.css|app\\.js|lanyard\\.bundle/.test(r.name)).map(r=>({name:r.name.split("/").pop(),duration:Math.round(r.duration),end:Math.round(r.responseEnd)}))})'));
    await until('!!document.querySelector(".directory-frame")?.contentWindow?.__handheld', 30000);
    if (process.env.SMOKE_SPACING === '1') {
      const spacing = await evaluate('(() => {const s=document.querySelector("#directory"),f=s.querySelector("iframe"),sr=s.getBoundingClientRect(),fr=f.getBoundingClientRect(),cr=f.contentDocument.querySelector("#gl").getBoundingClientRect();return {sectionTop:s.offsetTop,sectionHeight:s.offsetHeight,canvasBottom:fr.top+cr.bottom-sr.top,bottomGap:s.offsetHeight-(fr.top+cr.bottom-sr.top),viewportHeight:innerHeight,open:s.classList.contains("is-open")}})()');
      assert.ok(spacing.bottomGap >= 60, 'closed console canvas should clear the section bottom');
      await evaluate('(() => {const s=document.querySelector("#directory");scrollTo({top:s.offsetTop+s.offsetHeight-430,behavior:"instant"})})()');
      await wait(1000);
      const shot = await call('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'directory-spacing-after.png'), Buffer.from(shot.data, 'base64'));
      const full = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: spacing.sectionTop, width: await evaluate('innerWidth'), height: spacing.sectionHeight, scale: 1 } });
      fs.writeFileSync(path.join(__dirname, 'directory-full-preview.png'), Buffer.from(full.data, 'base64'));
      console.log('Directory spacing', spacing, 'scroll', await evaluate('scrollY'));
      return;
    }
    if (process.argv[2]) console.log('Computer scripts', await evaluate('document.querySelector(".directory-frame").contentWindow.performance.getEntriesByType("resource").filter(r=>/three.min.js|JsBarcode|stickers.js|outer-decals.js|main.js/.test(r.name)).map(r=>({name:r.name.split("/").pop(),duration:Math.round(r.duration),end:Math.round(r.responseEnd)}))'));
    await evaluate('window.scrollTo({top:document.querySelector("#contact").offsetTop,behavior:"instant"})');
    await wait(600);
    console.log('Offscreen check', await evaluate('({scrollY, contactTop:document.querySelector("#contact").offsetTop, frameTop:document.querySelector(".directory-frame").getBoundingClientRect().top, height:innerHeight, rendering:document.querySelector(".directory-frame").contentWindow.__handheld.isRendering()})'));
    assert.equal(await evaluate('document.querySelector(".directory-frame").contentWindow.__handheld.isRendering()'), false, 'offscreen computer should stop rendering');
    await evaluate('window.scrollTo({top:document.querySelector("#directory").offsetTop + 450,behavior:"instant"})');
    await wait(800);
    assert.equal(await evaluate('document.querySelector(".directory-frame").contentWindow.__handheld.isRendering()'), true, 'returning to computer should resume rendering');
    await evaluate('document.querySelector(".directory-frame").contentWindow.__handheld.scrollOpen()');
    const openingStartedAt = Date.now();
    try {
      await until('document.querySelector(".directory-frame").contentDocument.body.classList.contains("open")', 8000);
    } catch (error) {
      console.log('Opening state', await evaluate('(() => {const f=document.querySelector(".directory-frame"),w=f.contentWindow,d=f.contentDocument;return {parentScroll:scrollY,frameTop:f.getBoundingClientRect().top,frameScroll:w.scrollY,frameScrollMax:d.documentElement.scrollHeight-w.innerHeight,rendering:w.__handheld.isRendering(),body:d.body.className}})()'));
      throw error;
    }
    console.log('Computer opened in', Date.now() - openingStartedAt, 'ms');
    const state = await evaluate('({open:document.querySelector(".directory-frame").contentDocument.body.classList.contains("open"),discs:document.querySelector(".directory-frame").contentDocument.querySelectorAll(".disc-item").length})');
    assert.equal(state.open, true, 'computer should open');
    assert.equal(state.discs, 9, 'all discs should remain');
    await evaluate('document.querySelector(".directory-frame").contentWindow.dispatchEvent(new PageTransitionEvent("pageshow", {persisted:false}))');
    assert.ok(await evaluate('document.querySelector(".directory-frame").contentWindow.scrollY > 0'), 'late page load must not reset an opened computer');
    const screenshot = await call('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(__dirname, 'directory-integrated-after.png'), Buffer.from(screenshot.data, 'base64'));
    if (process.env.SMOKE_REAL_DISC === '1' || process.env.SMOKE_CANCEL_DISC === '1') {
      const discPoint = await evaluate('(() => {const f=document.querySelector(".directory-frame"),d=f.contentDocument.querySelector(".disc-item[data-portfolio-entry=\'gallery-2\']"),r=d.getBoundingClientRect(),fr=f.getBoundingClientRect();return {x:fr.left+r.left+r.width/2,y:fr.top+r.top+r.height/2,frameTop:fr.top}})()');
      console.log('Real disc start', discPoint);
      await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: discPoint.x, y: discPoint.y });
      await call('Input.dispatchMouseEvent', { type: 'mousePressed', x: discPoint.x, y: discPoint.y, button: 'left', clickCount: 1 });
      await wait(180);
      const driveState = () => evaluate('(() => {const f=document.querySelector(".directory-frame"),r=f.getBoundingClientRect(),d=f.contentWindow.__handheld.debugDrive();return {...d,x:d.x+r.left,y:d.y+r.top}})()');
      console.log('Drive on press', await driveState());
      for (let i = 1; i <= 8; i++) {
        const drive = await driveState();
        await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: discPoint.x + (drive.x-discPoint.x)*i/8, y: discPoint.y + (drive.y-discPoint.y)*i/8, button: 'left', buttons: 1 });
        await wait(50);
      }
      const drive = await driveState();
      await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: drive.x, y: drive.y, button: 'left', buttons: 1 });
      await wait(160);
      console.log('Drive before release', await driveState());
      if (process.env.SMOKE_CANCEL_DISC === '1') {
        await evaluate('(() => {const w=document.querySelector(".directory-frame").contentWindow;w.dispatchEvent(new w.PointerEvent("pointercancel",{pointerId:1}))})()');
        const canceled = await driveState();
        assert.ok(!canceled.dragging && !canceled.placed && canceled.phase === 'idle', 'canceling over the drive must release without inserting');
        console.log('PASS: canceled disc drag');
        return;
      }
      const insertedAt = Date.now();
      await call('Input.dispatchMouseEvent', { type: 'mouseReleased', x: drive.x, y: drive.y, button: 'left', clickCount: 1 });
      console.log('Drive after release', await driveState());
      assert.equal((await driveState()).phase, 'settling', 'computer should show its loading screen after disc insertion');
      const loadingShot = await call('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'portfolio-loading-phase.png'), Buffer.from(loadingShot.data, 'base64'));
      await until('document.querySelector(".directory-frame").contentWindow.__handheld.debugDrive().phase === "artwork"', 15000);
      console.log('Project artwork appeared in', Date.now() - insertedAt, 'ms');
      const artworkShot = await call('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'portfolio-artwork-phase.png'), Buffer.from(artworkShot.data, 'base64'));
      await until('location.pathname.endsWith("/portfolio-2.html")', 8000);
      console.log('Real disc to project', Date.now() - insertedAt, 'ms');
      await until('document.querySelector(".gallery-kicker")?.textContent === "叮咚买菜"', 8000);
      assert.ok(await evaluate('document.title.includes("叮咚买菜")'));
      const history = await call('Page.getNavigationHistory');
      await call('Page.navigateToHistoryEntry', { entryId: history.entries[history.currentIndex - 1].id });
      await until('window.__siteLoaderFinished && !!document.querySelector(".directory-frame")?.contentWindow?.__handheld', 30000);
      assert.ok(await evaluate('!document.querySelector(".is-transitioning,.site-portfolio-transition.is-active") && dispatchEvent(new WheelEvent("wheel",{cancelable:true}))'), 'browser back must restore scrolling and remove the zoom');
      console.log('PASS: real navigation and browser back');
      return;
    }
    await until('document.querySelector("#hero-lanyard").classList.contains("is-ready")', 20000);
    assert.equal(await evaluate('document.querySelector("#hero-lanyard").dataset.lanyardTextures'), 'ready', 'lanyard should be shown only after card artwork is ready');
    const lanyardState = '(() => { const host=document.querySelector("#hero-lanyard"),hit=host.querySelector(".lanyard-hit-target"),r=hit?.getBoundingClientRect(); return {scrollY,ready:host.classList.contains("is-ready"),hit:!!hit,hitTop:r?.top,hitLeft:r?.left,hitWidth:r?.width,hitHeight:r?.height,canvas:!!host.querySelector("canvas")}; })()';
    console.log('Lanyard before project', await evaluate(lanyardState));
    await call('Page.enable');
    const homeUrl = await evaluate('location.href');
    const projectUrl = new URL('nintendo-3ds-website/portfolio-2.html?from=site', homeUrl).href;
    await call('Page.navigate', { url: projectUrl });
    await until('document.querySelector(".back-link")?.href.endsWith("#home")', 25000);
    const returnUrl = await evaluate('document.querySelector(".back-link").href');
    console.log('Project return link', returnUrl);
    await call('Page.navigate', { url: returnUrl });
    if (process.env.SMOKE_EARLY_RETURN === '1') {
      await until('window.__siteLoaderFinished === true', 25000);
      await evaluate('scrollTo({top:900,behavior:"instant"})');
      for (const ms of [50, 250, 750, 1650]) {
        await wait(ms);
        const state = await evaluate('(() => {const h=document.querySelector("#hero-lanyard"),r=h.querySelector(".lanyard-hit-target")?.getBoundingClientRect();return {scrollY,classes:h.className,hitTop:r?.top,hitBottom:r?.bottom,transform:getComputedStyle(h).transform}})()');
        console.log('Lanyard early return', ms, state);
        assert.ok(state.hitBottom < 0, 'undragged lanyard must remain above the viewport while scrolling into the directory');
        const shot = await call('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(path.join(__dirname, `lanyard-early-return-${ms}.png`), Buffer.from(shot.data, 'base64'));
      }
      await evaluate('scrollTo({top:0,behavior:"instant"})');
      await wait(300);
    }
    await wait(1200);
    await until('window.__siteLoaderFinished === true', 25000);
    await until('document.querySelector("#hero-lanyard").classList.contains("is-ready")', 20000);
    await until('!document.querySelector("#hero-lanyard").classList.contains("is-awaiting-drop")', 5000);
    await until('(() => {const r=document.querySelector(".lanyard-hit-target")?.getBoundingClientRect();return !!r && r.width>50 && r.top<innerHeight-100 && r.bottom>100})()', 5000);
    console.log('Lanyard after project', await evaluate(lanyardState));
    if (process.env.SMOKE_FAST_RETURN === '1') {
      for (const y of [400, 900, 1400]) {
        await evaluate(`scrollTo({top:${y},behavior:"instant"})`);
        await wait(300);
        const state = await evaluate(lanyardState);
        console.log('Lanyard fast-scroll', y, state);
        if (y >= 900) assert.ok(state.hitTop + state.hitHeight < 0, 'the card must leave the viewport with its cover');
      }
      const shot = await call('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(__dirname, 'lanyard-fast-return-before.png'), Buffer.from(shot.data, 'base64'));
      await evaluate('scrollTo({top:0,behavior:"instant"})');
      await wait(300);
    }
    const hitRect = await evaluate('(() => { const r=document.querySelector(".lanyard-hit-target").getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })()');
    console.log('Lanyard pointer state', await evaluate('(() => {const h=document.querySelector("#hero-lanyard"),t=h.querySelector(".lanyard-hit-target"),r=t.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {classes:h.className,pointerEvents:getComputedStyle(t).pointerEvents,element:e?.className,transform:getComputedStyle(h).transform,finishedAt:window.__siteLoaderFinishedAt,now:performance.now()}})()'));
    await evaluate('(() => {const t=document.querySelector(".lanyard-hit-target");window.__dragDebug={downs:0,captured:false};t.addEventListener("pointerdown",()=>window.__dragDebug.downs++,{capture:true,once:true});const original=t.setPointerCapture.bind(t);t.setPointerCapture=(id)=>{window.__dragDebug.captured=true;return original(id)};})()');
    await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: hitRect.x, y: hitRect.y });
    await call('Input.dispatchMouseEvent', { type: 'mousePressed', x: hitRect.x, y: hitRect.y, button: 'left', clickCount: 1 });
    console.log('Lanyard press', await evaluate('window.__dragDebug'));
    await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: hitRect.x - 90, y: hitRect.y + 65, button: 'left', buttons: 1 });
    await wait(350);
    const draggedRect = await evaluate('(() => { const r=document.querySelector(".lanyard-hit-target").getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })()');
    await call('Input.dispatchMouseEvent', { type: 'mouseReleased', x: hitRect.x - 90, y: hitRect.y + 65, button: 'left', clickCount: 1 });
    console.log('Lanyard drag moved', Math.round(draggedRect.x - hitRect.x), Math.round(draggedRect.y - hitRect.y));
    assert.ok(Math.hypot(draggedRect.x - hitRect.x, draggedRect.y - hitRect.y) > 20, 'lanyard should remain draggable after returning from a project');
    await evaluate('window.scrollTo({top:document.querySelector("#directory").offsetTop + 450,behavior:"instant"})');
    await wait(500);
    await call('Page.navigate', { url: projectUrl });
    await until('document.querySelector(".back-link")?.href.endsWith("#home")', 25000);
    const history = await call('Page.getNavigationHistory');
    await call('Page.navigateToHistoryEntry', { entryId: history.entries[history.currentIndex - 1].id });
    await wait(1000);
    await until('document.querySelector("#hero-lanyard")?.classList.contains("is-ready")', 25000);
    await until('window.__siteLoaderFinished === true && !document.querySelector("#hero-lanyard").classList.contains("is-awaiting-drop")', 7000);
    const backState = await evaluate(lanyardState);
    console.log('Lanyard after browser back', backState);
    assert.equal(await evaluate('document.querySelector("#hero-lanyard").classList.contains("is-restoring")'), false, 'lanyard must leave its restore state');
    if (backState.scrollY > 500) assert.ok(backState.hitTop < 0, 'restored lanyard must follow the cover position');
    await evaluate('window.scrollTo({top:document.querySelector("#directory").offsetTop + 450,behavior:"instant"})');
    await wait(400);
    assert.ok((await evaluate(lanyardState)).hitTop < 0, 'lanyard position must follow scrolling after browser back');
    await evaluate('document.querySelector(".directory-frame").contentWindow.eval("parent.postMessage({type: \'portfolio-warmup\', entryKey: \'gallery-2\'}, \'*\')")');
    await until('!!document.querySelector(".site-portfolio-transition iframe")', 5000);
    assert.equal(await evaluate('document.querySelector(".directory-frame").contentDocument.querySelector("#portfolio-transition-page").getAttribute("src")'), null, 'embedded computer should not load a duplicate preview');
    const transitionStarted = Date.now();
    await evaluate('document.querySelector(".directory-frame").contentWindow.eval("parent.postMessage({type: \'portfolio-screen-ready\', entryKey: \'gallery-2\', quad: [{x:280,y:250},{x:560,y:250},{x:560,y:430},{x:280,y:430}]}, \'*\')")');
    await until('location.pathname.endsWith("/portfolio-2.html")', 8000);
    const transitionMs = Date.now() - transitionStarted;
    console.log('Disc destination transition', transitionMs, 'ms');
    assert.ok(transitionMs < 5000, 'project transition should not stall after disc insertion');
    console.log('PASS: cover, pause, resume, open, discs');
  } finally {
    ws?.close();
    browser.kill();
    server.close();
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
