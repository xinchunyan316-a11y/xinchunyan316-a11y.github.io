const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const registry = JSON.parse(fs.readFileSync(path.join(root, 'vendor', 'react-bits-lanyard.json'), 'utf8'));
let source = registry.files.find(file => file.path === 'Lanyard.jsx')?.content;
if (!source) throw new Error('React Bits Lanyard.jsx is missing from the registry snapshot.');

const replace = (from, to) => {
  if (!source.includes(from)) throw new Error(`Expected source fragment is missing: ${from.slice(0, 80)}`);
  source = source.replace(from, to);
};

replace("'use client';\n", '');
replace("import { useEffect, useRef } from 'react';\n", '');
const installedThree = fs.existsSync(path.join(root, 'node_modules', 'three', 'build', 'three.module.js'));
replace("import * as THREE from 'three';\n", installedThree
  ? "import * as THREE from 'three';\n"
  : "import * as THREE from './three/package/build/three.module.js';\n");
replace("import './Lanyard.css';\n", '');
replace('const ANCHORS = { left: 0.27, center: 0.5, right: 0.73 };', 'const ANCHORS = { left: 0.27, center: 0.5, right: 0.86 };');
replace('const cardTop = viewHeight / 2 - viewHeight * mix(0.12, 0.42, clamp(s.strapLength, 0, 1));', 'const cardTop = viewHeight / 2 - viewHeight * mix(0.12, 0.42, clamp(s.strapLength, 0, 1)) - (window.innerWidth <= 700 ? viewHeight * 0.3 : 0);');
replace('const anchorX = ((ANCHORS[s.anchor] ?? 0.5) - 0.5) * viewWidth;', "const anchorRatio = s.anchor === 'right' && window.innerWidth <= 700 ? 0.83 : (ANCHORS[s.anchor] ?? 0.5);\n      const anchorX = (anchorRatio - 0.5) * viewWidth;");
replace('const anchorY = viewHeight / 2 + 0.2;', "anchorBaseY = viewHeight / 2 + 0.2;\n      worldPerPixel = viewHeight / view.height;\n      const anchorY = anchorBaseY - document.getElementById('home').getBoundingClientRect().top * worldPerPixel;");
replace('configureSimulation(sim, layout, anchorY - hangTop);', 'configureSimulation(sim, layout, anchorBaseY - hangTop);\n      naturalRest = sim.rest;');
replace('const containerRef = useRef(null);', 'const containerRef = useRef(host);');
// Keep the photo and card body distinguishable on mobile depth buffers.
replace('camera.lookAt(0, 0, 0);', `camera.near = camera.position.z * 0.35;
      camera.far = camera.position.z * 3;
      camera.lookAt(0, 0, 0);`);
replace('const resize = () => {', `const resize = () => {
      const size = window.innerWidth <= 700 ? 0.18 : window.innerWidth <= 1000 ? 0.27 : 0.36;
      if (settingsRef.current.size !== size) {
        settingsRef.current.size = size;
        if (!sim.grab && !returning) placed = false;
      }`);
replace('container.appendChild(canvas);', `container.appendChild(canvas);
    canvas.style.pointerEvents = 'none';
    const hitTarget = document.createElement('div');
    hitTarget.className = 'lanyard-hit-target';
    container.appendChild(hitTarget);`);
replace('let press = null;', 'let press = null;\n    let anchorBaseY = 0;\n    let worldPerPixel = 1;\n    let naturalRest = 1;\n    let dragPointerY = null;\n    let returning = null;\n    let settleTime = 0;');
replace('let visible = true;', 'let visible = false;');
replace('images.strap = strap;\n          paintFaces();\n          repaintStrap();', `images.strap = strap;
          paintFaces();
          repaintStrap();
          if (front && back && strap) {
            render();
            host.dataset.lanyardTextures = 'ready';
            host.dispatchEvent(new Event('lanyard-textures-ready'));
          }`);
replace('canvas.style.touchAction = s.interactive ? \'pan-y\' : \'auto\';', "hitTarget.style.touchAction = s.interactive ? 'none' : 'auto';");
replace('const raycaster = new THREE.Raycaster();', `const syncAnchorToCover = () => {
      if (!placed) return;
      const nextY = anchorBaseY - document.getElementById('home').getBoundingClientRect().top * worldPerPixel;
      const deltaY = nextY - sim.anchor.y;
      if (Math.abs(deltaY) < 0.00001) return;
      sim.anchor.y = nextY;
      sim.nodes[0].copy(sim.anchor);
      sim.previous[0].copy(sim.anchor);
      if (!sim.grab) {
        for (let i = 1; i <= JOINTS; i++) {
          sim.nodes[i].y += deltaY;
          sim.previous[i].y += deltaY;
        }
        sim.body.position.y += deltaY;
        sim.body.previous.y += deltaY;
      }
      if (!sim.grab && !returning) start();
    };
    const onScroll = () => {
      const wasVisible = visible;
      syncAnchorToCover();
      refreshVisibility();
      // A large scroll can leave the cover in one frame. Paint the final,
      // offscreen position before pausing the WebGL loop.
      if (wasVisible && !visible) render();
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    const raycaster = new THREE.Raycaster();`);
replace('const tick = now => {', `const beginReturn = () => {
      if (returning) return;
      if (reducedMotion) {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        syncAnchorToCover();
        placeHanging(sim, layout, false);
        return;
      }
      const hang = sim.body.hang.clone().applyQuaternion(sim.body.quaternion).add(sim.body.position);
      sim.rest = Math.max(naturalRest, sim.anchor.distanceTo(hang) / JOINTS);
      for (let i = 1; i <= JOINTS; i++) {
        sim.nodes[i].lerpVectors(sim.anchor, hang, i / JOINTS);
        sim.previous[i].copy(sim.nodes[i]);
        sim.velocities[i].set(0, 0, 0);
      }
      sim.lengths.fill(sim.rest);
      returning = {
        baseRest: naturalRest,
        lastBodyY: sim.body.position.y,
        scrollBehavior: document.documentElement.style.scrollBehavior
      };
      document.documentElement.style.scrollBehavior = 'auto';
      start();
    };
    const updateReturn = dt => {
      const stretch = Math.max(0, sim.rest - returning.baseRest);
      returning.reelSpeed = Math.min(18, 3.2 + 1.8 * stretch);
      sim.rest = Math.max(returning.baseRest, sim.rest - returning.reelSpeed * dt);
      const pulledUp = Math.max(0, sim.body.position.y - returning.lastBodyY);
      let nextScroll = window.scrollY - pulledUp / worldPerPixel * 0.82;
      if (sim.rest <= returning.baseRest + 0.0001) {
        nextScroll -= Math.max(3, window.scrollY * 4 * dt);
      }
      if (nextScroll < window.scrollY) {
        window.scrollTo({ top: Math.max(0, nextScroll), left: 0, behavior: 'instant' });
        syncAnchorToCover();
      }
      returning.lastBodyY = sim.body.position.y;
      if (window.scrollY === 0 && sim.rest <= returning.baseRest + 0.0001) {
        sim.rest = returning.baseRest;
        document.documentElement.style.scrollBehavior = returning.scrollBehavior;
        returning = null;
        settleTime = 1.5;
      }
    };

    const tick = now => {`);
replace('time += dt;\n      const current = physics();', `time += dt;
      if (sim.grab && dragPointerY !== null) {
        const edge = Math.min(100, view.height * 0.15);
        const down = dragPointerY > view.height - edge;
        const up = dragPointerY < edge;
        if (down || up) {
          const depth = down ? dragPointerY - (view.height - edge) : edge - dragPointerY;
          const amount = (down ? 1 : -1) * (5 + 18 * clamp(depth / edge, 0, 1));
          const previous = document.documentElement.style.scrollBehavior;
          document.documentElement.style.scrollBehavior = 'auto';
          window.scrollBy(0, amount);
          document.documentElement.style.scrollBehavior = previous;
          syncAnchorToCover();
        }
      }
      const current = physics();
      const settling = returning
        ? clamp(1 - (sim.rest - returning.baseRest) / 1.2, 0, 1)
        : clamp(settleTime / 1.5, 0, 1);
      current.linearDrag *= 1 + 5 * settling;
      current.angularDrag *= 1 + 4 * settling;
      current.nodeDrag *= 1 + 2 * settling;
      current.twistDamping *= 1 + 2 * settling;
      settleTime = Math.max(0, settleTime - dt);`);
replace('stepSimulation(sim, dt, current, time);', 'stepSimulation(sim, dt, current, time);\n      if (returning) updateReturn(dt);');
replace('press = { x: event.clientX, y: event.clientY, time: performance.now(), point: hit.point.clone() };', 'press = { x: event.clientX, y: event.clientY, time: performance.now(), point: hit.point.clone() };\n      dragPointerY = event.clientY;');
replace('if (sim.grab) {\n        if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 6) press = null;', 'if (sim.grab) {\n        dragPointerY = event.clientY;\n        if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 6) press = null;');
replace('if (!sim.grab) return;\n      sim.grab = null;', 'if (!sim.grab) return;\n      syncAnchorToCover();\n      sim.grab = null;');
replace('sim.grab = null;\n      if (press && event.type === \'pointerup\'', "sim.grab = null;\n      dragPointerY = null;\n      if (!press) beginReturn();\n      if (press && event.type === 'pointerup'");
replace('if (!hit) return;\n      sim.grab = {', "if (!hit) return;\n      visible = true;\n      settleTime = 0;\n      if (returning) {\n        document.documentElement.style.scrollBehavior = returning.scrollBehavior;\n        returning = null;\n        sim.rest = naturalRest;\n      }\n      sim.grab = {");
replace(`const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    intersectionObserver.observe(container);`, `const coverIsNearViewport = () => {
      const rect = document.getElementById('home').getBoundingClientRect();
      return rect.bottom > -100 && rect.top < innerHeight + 100;
    };
    const refreshVisibility = () => {
      visible = !document.hidden && !host.classList.contains('is-awaiting-drop') && (coverIsNearViewport() || !!sim.grab || !!returning);
      if (visible) start();
    };`);
replace("const onVisibility = () => {\n      if (!document.hidden) start();\n    };", "const onVisibility = () => refreshVisibility();");
replace('intersectionObserver.disconnect();', '');
replace("document.removeEventListener('visibilitychange', onVisibility);", "document.removeEventListener('visibilitychange', onVisibility);\n      window.removeEventListener('scroll', onScroll);");
replace("document.addEventListener('visibilitychange', onVisibility);", `document.addEventListener('visibilitychange', onVisibility);
    const restoreFromPage = () => {
      if (!alive) return;
      if (returning) {
        document.documentElement.style.scrollBehavior = returning.scrollBehavior;
        returning = null;
      }
      sim.grab = null;
      press = null;
      dragPointerY = null;
      sim.rest = naturalRest;
      sim.lengths.fill(sim.rest);
      visible = !document.hidden && !host.classList.contains('is-awaiting-drop') && coverIsNearViewport();
      resize();
      syncAnchorToCover();
      placeHanging(sim, layout, false);
      render();
      start();
      host.classList.remove('is-restoring');
    };
    const onPageHide = () => {
      visible = false;
      cancelAnimationFrame(raf);
      raf = 0;
      host.classList.add('is-restoring');
    };
    const onPageShow = event => {
      if (event.persisted) requestAnimationFrame(() => requestAnimationFrame(restoreFromPage));
    };
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
    const onDropComplete = () => {
      syncAnchorToCover();
      refreshVisibility();
      render();
    };
    window.addEventListener('lanyard-drop-complete', onDropComplete);`);
replace('applyRef.current = apply;\n    resize();', `applyRef.current = apply;
    resize();
    refreshVisibility();`);
replace("document.removeEventListener('visibilitychange', onVisibility);\n      window.removeEventListener('scroll', onScroll);", "document.removeEventListener('visibilitychange', onVisibility);\n      window.removeEventListener('pagehide', onPageHide);\n      window.removeEventListener('pageshow', onPageShow);\n      window.removeEventListener('lanyard-drop-complete', onDropComplete);\n      window.removeEventListener('scroll', onScroll);");
replace('alive = false;\n      cancelAnimationFrame(raf);', "alive = false;\n      if (returning) document.documentElement.style.scrollBehavior = returning.scrollBehavior;\n      cancelAnimationFrame(raf);");
replace('const render = () => {', `const hitCorner = new THREE.Vector3();
    const updateHitTarget = () => {
      cardGroup.updateMatrixWorld(true);
      let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
      for (const x of [-layout.width / 2, layout.width / 2]) {
        for (const y of [-layout.height / 2, layout.height / 2]) {
          hitCorner.set(x, y, 0).applyMatrix4(cardGroup.matrixWorld).project(camera);
          const px = (hitCorner.x + 1) * view.width / 2;
          const py = (1 - hitCorner.y) * view.height / 2;
          left = Math.min(left, px);
          right = Math.max(right, px);
          top = Math.min(top, py);
          bottom = Math.max(bottom, py);
        }
      }
      hitTarget.style.left = left + 'px';
      hitTarget.style.top = top + 'px';
      hitTarget.style.width = Math.max(0, right - left) + 'px';
      hitTarget.style.height = Math.max(0, bottom - top) + 'px';
    };

    const render = () => {`);
replace('      updateBand();\n      renderer.render(scene, camera);', '      updateBand();\n      updateHitTarget();\n      renderer.render(scene, camera);');
for (const from of [
  'canvas.style.cursor', 'canvas.setPointerCapture', 'canvas.releasePointerCapture',
  'canvas.addEventListener', 'canvas.removeEventListener'
]) {
  if (!source.includes(from)) throw new Error(`Expected source fragment is missing: ${from}`);
  source = source.replaceAll(from, from.replace('canvas.', 'hitTarget.'));
}
replace('if (canvas.parentNode) canvas.parentNode.removeChild(canvas);', 'if (canvas.parentNode) canvas.parentNode.removeChild(canvas);\n      if (hitTarget.parentNode) hitTarget.parentNode.removeChild(hitTarget);');
replace('return <div ref={containerRef} className={`lanyard ${className}`.trim()} style={style} />;', 'return host;');
replace('export default Lanyard;', '');

const prelude = `
// The official React Bits component uses only useRef and useEffect.
// This fixed-content adapter lets it run in the existing buildless HTML page.
const host = document.getElementById('hero-lanyard');
const effects = [];
const useRef = current => ({ current });
const useEffect = effect => effects.push(effect);
`;
const portrait = fs.readFileSync(path.join(root, 'assets', 'xin-chunyan-portrait.png')).toString('base64');
const qr = fs.readFileSync(path.join(root, 'assets', 'xin-chunyan-wechat-qr.jpg')).toString('base64');
const mountSource = fs.readFileSync(path.join(root, 'src', 'lanyard-mount.js'), 'utf8');
if (!mountSource.includes('__PORTRAIT_DATA_URL__')) throw new Error('Card portrait placeholder is missing.');
if (!mountSource.includes('__QR_DATA_URL__')) throw new Error('Card QR placeholder is missing.');
const mount = mountSource
  .replace('__PORTRAIT_DATA_URL__', `data:image/png;base64,${portrait}`)
  .replace('__QR_DATA_URL__', `data:image/jpeg;base64,${qr}`);
const buildDir = path.join(root, '.build-lanyard');
fs.mkdirSync(buildDir, { recursive: true });
const entry = path.join(buildDir, 'entry.js');
fs.writeFileSync(entry, source + prelude + mount);

const outfile = path.join(root, 'lanyard.bundle.js');
if (installedThree) {
  require('esbuild').buildSync({ entryPoints: [entry], outfile, bundle: true, minify: true, format: 'iife', target: 'es2020' });
  console.log(`Built ${path.relative(root, outfile)}.`);
} else {
  const binary = process.env.ESBUILD_BIN || path.join(buildDir, 'esbuild', 'package', 'esbuild.exe');
  const result = spawnSync(binary, [entry, '--bundle', '--minify', '--format=iife', '--target=es2020', `--outfile=${outfile}`], { stdio: 'inherit' });
  if (result.error) throw result.error;
  process.exit(result.status ?? 1);
}
