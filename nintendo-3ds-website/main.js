/* Interactive clamshell handheld, modelled in three.js.
   The top screen shows content; the lower deck holds a DVD drive. */
(() => {
  'use strict';

  const canvas = document.getElementById('gl');
  const embedParams = new URLSearchParams(location.search);
  const EMBED = embedParams.has('embed');
  const siteOrigin = location.protocol === 'file:' ? '*' : location.origin;
  let embedHeight = Math.max(1, Number(embedParams.get('vh')) || innerHeight);
  let embedPreviewWidth = Math.max(1, Number(embedParams.get('vw')) || innerWidth);
  let embedOffset = EMBED ? Math.max(0, Number(embedParams.get('pad')) || 0) : 0;
  const displayHeight = () => EMBED ? embedHeight : innerHeight;
  const portfolioViewportWidth = () => EMBED ? embedPreviewWidth : innerWidth;
  if (EMBED && parent !== window) addEventListener('message', (event) => {
    if (event.origin !== location.origin || event.source !== parent || event.data?.type !== 'directory-layout') return;
    embedHeight = Math.max(1, Number(event.data.vh) || innerHeight);
    embedPreviewWidth = Math.max(1, Number(event.data.vw) || innerWidth);
    embedOffset = Math.max(0, Number(event.data.pad) || 0);
    document.documentElement.style.setProperty('--embed-top-space', `${embedOffset}px`);
    document.documentElement.style.setProperty('--base-vh', `${embedHeight}px`);
    document.documentElement.style.setProperty('--track-height', `${Math.round(embedHeight * 4.4 + Math.max(0, innerHeight - embedHeight))}px`);
    requestAnimationFrame(resize);
  });
  const loaded = () => { const l = document.getElementById('loading'); if (l && !l.classList.contains('done')) { l.classList.add('done'); setTimeout(() => l.remove(), 500); } }; // the 'Loading' card, shown until the console appears

  // a refresh always starts at the top, with the lid closed
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  scrollTo(0, 0);
  addEventListener('beforeunload', () => scrollTo(0, 0));
  addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]still\b/.test(location.search);
  const phone = matchMedia('(max-width: 700px) and (orientation: portrait)'); // phones get a close-up of the screens and larger type on them
  const posterLayout = EMBED && embedParams.get('layout') === 'poster';
  const stackedDiscs = () => !posterLayout && phone.matches;
  const onPhone = () => phone.matches;
  { const mq = phone, was = mq.matches, flip = () => { if (mq.matches !== was) location.reload(); }; if (mq.addEventListener) mq.addEventListener('change', flip); else if (mq.addListener) mq.addListener(flip); } // turning a phone between upright and sideways switches between the two versions of the site
  // Phones do not get the 3D console. They get what runs on it, full screen: the startup animation, the icon menu, and pages
  // you tap into, all as ordinary page elements (real text, native scrolling). ?3d on the address forces the console instead.
  const APP = phone.matches && !/[?&]3d\b/.test(location.search);
  // Notify the parent if a mobile browser reclaims the graphics context.
  let painted = false;
  if (EMBED && parent !== window) {
    canvas.addEventListener('webglcontextlost', () => {
      painted = false;
      parent.postMessage({type:'directory-unavailable'},siteOrigin);
    });
  }
  let renderer;
  try {
    if (!window.THREE) throw new Error('three.js failed to load');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (e) {
    canvas.remove(); renderer = null;
    if (EMBED && parent !== window) parent.postMessage({ type: 'directory-unavailable' }, siteOrigin);
    if (!APP) { loaded(); document.getElementById('fallback').hidden = false; return; } // (the phone version still works without WebGL: it just runs full screen, without the device around it)
  }
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* unavailable */ } },
  };
  const openUrl = (u) => window.open(u, '_blank', 'noopener');
  const FONT = '"Inter", -apple-system, "Helvetica Neue", Arial, sans-serif';

  /* ======================= content ======================= */
  const C = { about: '#7c9cff', work: '#ff7a59', projects: '#ffd166', awards: '#5ee0a0', snake: '#c58bff', contact: '#ff6fb1' };

  const SECTIONS = [
    { id: 'about', label: 'About', blurb: 'Background', color: C.about, items: [
      { label: 'Bio', kicker: 'ABOUT', title: 'Hey, I’m Petar', sub: 'Software Engineering @ University of Waterloo',
        body: ['I’m a Software Engineering student at the University of Waterloo. Right now I’m an intern on the audiences team at StackAdapt.',
          'Before that I built a metal-loss contour detection algorithm for oil and gas pipelines at Zomp, and worked on mobile games at Heseri Games.',
          'Outside of work I go to a lot of hackathons. I also co-founded one, GooseHacks, in 2023.'] },
      { label: 'Stack', kicker: 'ABOUT', title: 'Tech stack',
        body: ['Web: TypeScript, React, Ruby on Rails, GraphQL, Go, AWS', 'Games and desktop: Unity, C#, .NET, WPF, gRPC', 'Mobile and AI: React Native, Python, Firebase', 'Also: Java. I <3 Java.'], bullets: true },
    ] },
    { id: 'work', label: 'Work', blurb: 'Experience', color: C.work, items: [
      { label: 'StackAdapt', kicker: 'SEP 2026 – NOW', title: 'StackAdapt', sub: 'Software Engineering Intern', bullets: true,
        body: ['Led the launch of SFTP-based CRM audience ingestion with the Data Hub team: a pipeline that imports customer audiences into the ad platform.', 'Built an AI security auditor in Slack that scans for exposed credentials. It found 45+ client GraphQL API keys and mapped them to the affected accounts.', 'Built an internal Electron and React overlay that uses LLM APIs to guide people through complex workflows in the advertiser interface.'],
        chips: ['Rails', 'GraphQL', 'Go', 'React', 'TypeScript', 'AWS'] },
      { label: 'Zomp', kicker: 'JAN – APR 2026', title: 'Zomp', sub: 'Software Engineering Intern', bullets: true,
        body: ['Built a contour detection pipeline for metal-loss analysis streaming millions of bounding boxes across 100+ km of pipeline. 60+ analysts use it daily.', 'Added a caching layer with source-generated synchronous wrappers that made metal-loss detection 500× faster.', 'Matched features between inline inspection and laser scan data as a min-cost assignment problem, raising detection accuracy by 78%.'],
        chips: ['C#', '.NET', 'gRPC', 'WPF', 'EF Core', 'Podman'] },
      { label: 'Heseri Games', kicker: 'MAY – AUG 2025', title: 'Heseri Games', sub: 'Mobile Game Developer · game published by Voodoo', bullets: true,
        body: ['Shipped gameplay, progression and monetization features for Epic Plane Evolution, a mobile game with 15M+ downloads on iOS and Android.', 'Built offline earnings, chase-camera behaviour, ragdoll physics and rocket boosts in Unity and C#. Revenue went up 10%.', 'Wrote a stall-aware rocket boost that scales thrust by angle of attack every FixedUpdate. A/B tested at +8% day-3 retention.'],
        chips: ['Unity', 'C#', 'iOS', 'Android'] },
      { label: 'GooseHacks', kicker: 'MAY – AUG 2023', title: 'GooseHacks', sub: 'Co-founder · a 200+ person hackathon in Waterloo', bullets: true,
        body: ['Started with no budget, no brand and no sponsor contacts.', 'Raised $10K+ from Desmos, 1Password and Unity, and built the website.'],
        links: [['Website', 'https://goosehacks.netlify.app/']] },
      { label: 'UWaterloo', kicker: '2024 – 2029', title: 'University of Waterloo', sub: 'Software Engineering', bullets: true,
        body: ['President’s Scholarship of Distinction.', '$15,000 Scotiabank Software Engineering Scholarship.'] },
    ] },
    { id: 'projects', label: 'Projects', blurb: '10 projects', color: C.projects, items: [
      ['BoxHead', 'BROWSER AR', 'Say an object out loud and it finds it for you in real time, using object detection and speech recognition.', [['Devpost', 'https://devpost.com/software/boxhead'], ['GitHub', 'https://github.com/PetarIsakovic/BoxHead']]],
      ['Oyster', '1ST OVERALL · SOON HACKATHON', 'AI game-dev copilot. Sketches and prompts become game-ready 3D assets, then an agent edits the engine files and hot-reloads the scene.', [['Devpost', 'https://devpost.com/software/godmode-aerf6x'], ['GitHub', 'https://github.com/ryushen-tan/GodMode']]],
      ['Proteful', '1ST OVERALL · HACK404', 'React Native safety app. A crowdsourced live hazard map with geofenced alerts, AI risk summaries and A* routing around danger zones.', [['Devpost', 'https://devpost.com/software/temp-3m7t0b'], ['GitHub', 'https://github.com/austinjiann/Proteful']]],
      ['Beat The Clock', '1ST OVERALL · AGENT HACK @ WAYFAIR HQ', 'Turns a video of your room into a shoppable furniture board. Built in under 2 hours at Boston Tech Week.', [['LinkedIn', 'https://www.linkedin.com/posts/petar-isakovic_bostechweek-build617-activity-7466639587612794881-VPg6'], ['X', 'https://x.com/PetarIsakovic06/status/2060546107222991221']]],
      ['What The Fit', 'PHIA HACKATHON · IOS APP', 'An iOS app that watches an Instagram, TikTok or YouTube video, picks out the outfit and finds real buy links.', [['Devpost', 'https://devpost.com/software/what-the-fit'], ['GitHub', 'https://github.com/PetarIsakovic/WhatTheFIt']]],
      ['Tonalysis', 'AI COMMUNICATION COACH', 'Real-time coaching with MediaPipe, FastAPI websockets, Gemini and TwelveLabs that reads your expression, posture and delivery.', [['Devpost', 'https://devpost.com/software/tonalysis'], ['Demo', 'https://www.youtube.com/watch?v=hJl7EJ7JZRQ']]],
      ['GooseHacks', 'HACKATHON SITE', 'The website and community for the 200+ person hackathon I co-founded.', [['Website', 'https://goosehacks.netlify.app/'], ['GitHub', 'https://github.com/PetarIsakovic/GooseHacks']]],
      ['Chess AI', 'JAVA', 'A chess engine with a GUI, an object-oriented piece hierarchy, move validation and check/checkmate logic.', [['GitHub', 'https://github.com/PetarIsakovic/Chess-A.I']]],
      ['Cursed Pacman', 'JAVA · TERMINAL', 'Multithreaded terminal Pacman. Each ghost runs on its own thread.', [['GitHub', 'https://github.com/PetarIsakovic/Pacman-But-Cursed']]],
      ['Multiplayer Vibe Coding', 'CAL HACKS 13.0 · SOLO BUILD', 'A shared canvas where people build apps together with AI prompts, voice and live cursors. It can copy a public website into an editable project, and has a 3D multiplayer racing game.', [['Devpost', 'https://devpost.com/software/multiplayer-vibe-coding'], ['GitHub', 'https://github.com/PetarIsakovic/Multiplayer-Vibe-coding'], ['juntumi.com', 'https://juntumi.com']]],
    ].map(([label, kicker, text, links]) => ({ label, kicker, title: label, body: [text], links, win: kicker.startsWith('1ST') })) },
    { id: 'awards', label: 'Awards', blurb: 'Hackathons, scholarships', color: C.awards, items: [
      { label: 'Hackathons', kicker: 'AWARDS', title: 'Hackathons', bullets: true, tight: true,
        body: ['1st overall, SOON Hackathon', '1st overall, Beat The Clock Agent Hack @ Wayfair HQ', '1st overall, Hack404 (200+ hackers)', '1st place, Hackamental', 'Best beginner hack, TurtleHacks', '3rd place, Spring Hacks'] },
      { label: 'Scholarships', kicker: 'AWARDS', title: 'Scholarships', bullets: true,
        body: ['$15,000 Scotiabank Software Engineering Scholarship', 'UWaterloo President’s Scholarship of Distinction', 'Governor General’s Bronze Academic Medal', 'Carter Family Award'] },
    ] },
    { id: 'games', label: 'Games', blurb: 'Play', color: C.snake, games: true, items: (window.GAMES || []).map((g) => ({ label: g.name, game: g })) },
    { id: 'contact', label: 'Contact', blurb: 'Links', color: C.contact, items: [
      ['LinkedIn', 'linkedin.com/in/petar-isakovic', 'https://www.linkedin.com/in/petar-isakovic'],
      ['GitHub', 'github.com/PetarIsakovic', 'https://github.com/PetarIsakovic'],
      ['X', '@PetarIsakovic06', 'https://x.com/PetarIsakovic06'],
      ['Devpost', 'devpost.com/PetarIsakovic', 'https://devpost.com/PetarIsakovic'],
    ].map(([label, handle, url]) => ({ label, kicker: 'CONTACT', title: 'Contact', sub: handle, body: ['Press A or tap the button below to open ' + label + '.'], links: [[label, url]] })) },
  ];

  // which cut-out image each entry shows on the top screen
  const IMG = { Bio: 'petar', StackAdapt: 'stackadapt', Zomp: 'zomp', 'Heseri Games': 'heseri', GooseHacks: 'goose', UWaterloo: 'waterloo',
    Oyster: 'oyster', Proteful: 'proteful', 'Beat The Clock': 'four', 'What The Fit': 'phia', Tonalysis: 'ton_icon', 'Cursed Pacman': 'pac', 'Multiplayer Vibe Coding': 'mvc_icon', BoxHead: 'boxhead', 'Chess AI': 'knight', Hackathons: 'soon', Scholarships: 'waterloo',
    LinkedIn: 'linkedin', GitHub: 'github', X: 'xlogo', Devpost: 'devpost' };
  SECTIONS.forEach((s) => s.items.forEach((it) => { it.img = IMG[it.label]; }));
  SECTIONS[0].items[0].corner = true;
  SECTIONS[1].items.find((it) => it.label === 'Heseri Games').corner2 = 'voodoo'; // the game's publisher, beside the studio's logo
  SECTIONS[0].items[1].thumb = 't_java'; // Stack: a logo for its row in the list
  SECTIONS[2].items.find((it) => it.label === 'Cursed Pacman').gallery = [['pac', 112, 322, 124, 124], ['ghost_r', 244, 316, 100, 100], ['ghost_b', 352, 334, 82, 82]];
  SECTIONS[2].items.find((it) => it.label === 'What The Fit').gallery = [['phia', 482, 236, 250, 200]];
  SECTIONS[2].items.find((it) => it.label === 'What The Fit').mw = 304; // a narrower text column leaves room for the group photo
  { // product screenshots per project: [keys, tall?]. tall = phone or square shots, shown beside the text; wide ones go under it
    const SH = { Oyster: [['s_oyster1', 's_oyster2']], 'Beat The Clock': [['s_btc1', 's_btc2']], Proteful: [['s_proteful1', 's_proteful2'], 1], 'What The Fit': [['s_wtf1'], 1], Tonalysis: [['s_ton1', 's_ton2']], GooseHacks: [['s_goose1']],
      BoxHead: [['s_box1', 's_box2'], 1], 'Chess AI': [['s_chess1'], 1], 'Cursed Pacman': [['s_pac1'], 1], 'Multiplayer Vibe Coding': [['s_mvc1', 's_mvc2']] };
    SECTIONS[2].items.forEach((it) => { const v = SH[it.label]; if (v) { it.shots = v[0]; it.tall = !!v[1]; } });
  }
  SECTIONS[2].items.find((it) => it.label === 'What The Fit').body.push('Built at the Phia hackathon. I was one of 30 selected to compete, out of 1,000.');
  SECTIONS[2].items.find((it) => it.label === 'Beat The Clock').more = ['crowd', 'venue']; // event photos: only on the phone layout, which scrolls
  function padIcon(c, z) { // the Games icon: a folder of four of the actual games, like a phone's app folder
    const R = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
    const G = (window.GAMES || []).slice(0, 4), m = z * 0.1, gap = z * 0.04, cell = (z - m * 2 - gap) / 2, stub = { pic: () => null };
    c.fillStyle = '#e9edf1'; R(m * 0.4, m * 0.4, z - m * 0.8, z - m * 0.8, z * 0.2); c.fill();
    G.forEach((g, i) => {
      const x = m + (i % 2) * (cell + gap), y = m + Math.floor(i / 2) * (cell + gap);
      c.save(); R(x, y, cell, cell, cell * 0.24); c.clip(); c.fillStyle = '#fff'; c.fillRect(x, y, cell, cell);
      c.translate(x - cell * 0.06, y - cell * 0.06); try { g.icon(c, cell * 1.12, stub); } catch (err) { /* a bare tile is fine */ } c.restore();
      c.strokeStyle = 'rgba(42,45,51,.12)'; c.lineWidth = Math.max(1, z * 0.008); R(x, y, cell, cell, cell * 0.24); c.stroke();
    });
  }
  SECTIONS[2].items.find((it) => it.label === 'Oyster').rowExtra = 'soon'; // the team, at the end of the screenshot row
  SECTIONS[0].items.find((it) => it.label === 'Stack').scatter = [ // logo stickers slapped on at odd angles: [key, x, y, size, tilt]
    ['t_ts', 506, 112, 74, -0.16], ['t_react', 606, 96, 84, 0.12], ['t_aws', 708, 118, 80, -0.08],
    ['t_rails', 482, 196, 82, 0.2], ['t_graphql', 574, 186, 78, -0.22], ['t_go', 672, 200, 92, 0.1], ['t_unity', 744, 262, 76, 0.24],
    ['t_csharp', 520, 280, 80, -0.1], ['t_python', 624, 286, 84, 0.17], ['t_dotnet', 478, 356, 84, 0.14],
    ['t_firebase', 590, 370, 86, 0.08], ['t_java', 706, 372, 80, -0.15],
  ];
  SECTIONS[3].items[1].gallery = [['waterloo', 610, 168, 150, 150], ['huskies', 610, 328, 250, 170]]; // Scholarships: university and high school

  // Local text overrides power the editing workbench on desktop and phone layouts.
  const TEXT_EDITS_KEY = 'petar-portfolio-text-v1';
  const textEdits = (() => { try { return JSON.parse(store.get(TEXT_EDITS_KEY) || '{"sections":{}}'); } catch (e) { return { sections: {} }; } })();
  textEdits.sections = textEdits.sections || {};
  const ABOUT_HERO_TEXT = Object.assign({
    name: 'Petar Isakovic', subtitle: 'Software engineer in Waterloo, Ontario', internShort: 'SWE Intern',
    internTitle: 'Software Engineering Intern', internOrg: 'StackAdapt', internDate: 'Sep 2026 – now',
    degree: 'Software Engineering', school: 'University of Waterloo', schoolDate: '2024 – 2029',
  }, textEdits.sections.about && textEdits.sections.about.hero || {});
  SECTIONS.forEach((sec) => {
    const saved = textEdits.sections[sec.id]; if (!saved) return;
    if (typeof saved.label === 'string') sec.label = saved.label;
    if (typeof saved.blurb === 'string') sec.blurb = saved.blurb;
    sec.items.forEach((it, i) => {
      const edit = saved.items && saved.items[i]; if (!edit) return;
      ['label', 'title', 'kicker', 'sub'].forEach((key) => { if (typeof edit[key] === 'string') it[key] = edit[key]; });
      if (Array.isArray(edit.body)) it.body = edit.body;
      if (it.game) {
        if (typeof edit.gameName === 'string') it.game.name = edit.gameName;
        if (typeof edit.gameBlurb === 'string') it.game.blurb = edit.gameBlurb;
        if (Array.isArray(edit.gameHow)) it.game.how = edit.gameHow;
      }
    });
  });

  const editorRoot = document.getElementById('text-editor');
  if (editorRoot) {
    const sectionSelect = document.getElementById('text-editor-section'), itemSelect = document.getElementById('text-editor-item');
    const fields = document.getElementById('text-editor-fields');
    const makeField = (key, label, value, textarea = false, wide = false) => {
      const wrap = document.createElement('label'); wrap.className = 'text-editor-field' + (wide ? ' wide' : '') + (textarea ? ' tall' : '');
      const caption = document.createElement('span'); caption.textContent = label; wrap.appendChild(caption);
      const input = document.createElement(textarea ? 'textarea' : 'input'); input.id = 'text-edit-' + key;
      if (!textarea) input.type = 'text'; input.value = value == null ? '' : Array.isArray(value) ? value.join('\n') : String(value);
      wrap.appendChild(input); fields.appendChild(wrap); return input;
    };
    SECTIONS.forEach((sec) => { const option = document.createElement('option'); option.value = sec.id; option.textContent = sec.label; sectionSelect.appendChild(option); });
    const currentSection = () => SECTIONS.find((sec) => sec.id === sectionSelect.value) || SECTIONS[0];
    const fillItems = () => {
      itemSelect.replaceChildren();
      const overview = document.createElement('option'); overview.value = 'overview'; overview.textContent = '页面信息'; itemSelect.appendChild(overview);
      currentSection().items.forEach((it, i) => { const option = document.createElement('option'); option.value = String(i); option.textContent = it.game ? it.game.name : it.label; itemSelect.appendChild(option); });
      itemSelect.value = 'overview';
    };
    const renderEditorFields = () => {
      fields.replaceChildren(); const sec = currentSection();
      if (itemSelect.value === 'overview') {
        makeField('section-label', '页面名称', sec.label);
        makeField('section-blurb', '页面简介', sec.blurb, true, true);
        if (sec.id === 'about') {
          makeField('hero-name', '个人姓名', ABOUT_HERO_TEXT.name);
          makeField('hero-subtitle', '个人简介', ABOUT_HERO_TEXT.subtitle);
          makeField('hero-intern-short', '经历短名称', ABOUT_HERO_TEXT.internShort);
          makeField('hero-intern-title', '经历职位', ABOUT_HERO_TEXT.internTitle);
          makeField('hero-intern-org', '经历机构', ABOUT_HERO_TEXT.internOrg);
          makeField('hero-intern-date', '经历时间', ABOUT_HERO_TEXT.internDate);
          makeField('hero-degree', '学历专业', ABOUT_HERO_TEXT.degree);
          makeField('hero-school', '学校名称', ABOUT_HERO_TEXT.school);
          makeField('hero-school-date', '就读时间', ABOUT_HERO_TEXT.schoolDate);
        }
        if (!document.documentElement.classList.contains('app')) {
          const art = HOME_ART[SECTIONS.indexOf(sec)];
          if (art) { makeField('home-title', '主屏标题', art.title); makeField('home-summary', '主屏简介（每行一条）', art.sub.join('\n'), true, true); }
        }
        return;
      }
      const it = sec.items[Number(itemSelect.value)]; if (!it) return;
      if (it.game) {
        makeField('game-name', '游戏名称', it.game.name);
        makeField('game-blurb', '游戏简介', it.game.blurb, true, true);
        makeField('game-how', '玩法说明（每行一条）', it.game.how, true, true);
      } else {
        makeField('item-label', '列表名称', it.label);
        makeField('item-title', '标题', it.title);
        makeField('item-kicker', '小标题', it.kicker);
        makeField('item-sub', '副标题', it.sub, true, true);
        const bodyField = makeField('item-body', '正文（段落之间空一行）', it.body, true, true);
        bodyField.value = (it.body || []).join('\n\n');
      }
    };
    sectionSelect.addEventListener('change', () => { fillItems(); renderEditorFields(); });
    itemSelect.addEventListener('change', renderEditorFields);
    document.getElementById('text-editor-open').addEventListener('click', () => { editorRoot.hidden = false; fillItems(); renderEditorFields(); sectionSelect.focus(); });
    editorRoot.addEventListener('click', (event) => { if (event.target.closest('[data-editor-close]')) editorRoot.hidden = true; });
    addEventListener('keydown', (event) => { if (event.key === 'Escape' && !editorRoot.hidden) editorRoot.hidden = true; });
    document.getElementById('text-editor-save').addEventListener('click', () => {
      const sec = currentSection(), index = itemSelect.value === 'overview' ? -1 : Number(itemSelect.value);
      const target = textEdits.sections[sec.id] || (textEdits.sections[sec.id] = { items: {} }); target.items = target.items || {};
      const value = (key) => { const el = document.getElementById('text-edit-' + key); return el ? el.value.trim() : ''; };
      if (index < 0) {
        target.label = value('section-label'); target.blurb = value('section-blurb');
        if (sec.id === 'about') target.hero = {
          name: value('hero-name'), subtitle: value('hero-subtitle'), internShort: value('hero-intern-short'),
          internTitle: value('hero-intern-title'), internOrg: value('hero-intern-org'), internDate: value('hero-intern-date'),
          degree: value('hero-degree'), school: value('hero-school'), schoolDate: value('hero-school-date'),
        };
        const homeTitle = document.getElementById('text-edit-home-title'), homeSummary = document.getElementById('text-edit-home-summary');
        if (homeTitle) target.homeTitle = homeTitle.value.trim();
        if (homeSummary) target.homeSummary = homeSummary.value.split('\n').map((line) => line.trim()).filter(Boolean);
      } else {
        const it = sec.items[index], edit = target.items[index] || (target.items[index] = {});
        if (it.game) {
          edit.gameName = value('game-name'); edit.gameBlurb = value('game-blurb');
          edit.gameHow = value('game-how').split('\n').map((line) => line.trim()).filter(Boolean);
        } else {
          edit.label = value('item-label'); edit.title = value('item-title'); edit.kicker = value('item-kicker'); edit.sub = value('item-sub');
          edit.body = value('item-body').split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
        }
      }
      store.set(TEXT_EDITS_KEY, JSON.stringify(textEdits)); location.reload();
    });
    document.getElementById('text-editor-reset').addEventListener('click', () => {
      if (confirm('清除本机保存的文字并恢复默认内容？')) { try { localStorage.removeItem(TEXT_EDITS_KEY); } catch (e) { /* storage may be unavailable */ } location.reload(); }
    });
  }

  /* ======================= phone: the console's software, full screen ======================= */
  if (APP) { phoneApp(); return; }
  function phoneApp() {
    loaded();
    document.documentElement.classList.add('app'); if (renderer) document.documentElement.classList.add('dev'); // (set before the page is built, so the screen starts hidden; set later, it showed as a white box fading out)
    const ST = window.STICKERS || {};
    const h = (tag, cls, kids) => { const e = document.createElement(tag); if (cls) e.className = cls; (kids || []).forEach((k) => k && e.append(k)); return e; };
    const t = (tag, cls, text) => { const e = h(tag, cls); e.textContent = text; return e; };
    const simple = h('main', 'os', [h('div', 'os-stage', [t('div', 'os-message', '改回第一版')])]);
    const simpleBoot = h('div', 'os-boot', [h('div', '', [t('h1', '', '启动中'), h('i', 'os-line'), h('p', '', [t('span', '', 'Starting up'), h('em', '', [h('u'), h('u'), h('u')])])])]);
    simple.append(simpleBoot); document.body.append(simple);
    simple.classList.add('on');
    setTimeout(() => { simpleBoot.classList.add('done'); simple.classList.add('ready'); }, reduced ? 60 : 2900);
    setTimeout(() => simpleBoot.remove(), reduced ? 500 : 3800);
    return;
    const pic = (k, cls) => { if (!ST[k]) return null; const e = h('img', cls); e.src = ST[k]; e.alt = ''; e.draggable = false; e.loading = 'lazy'; return e; };
    const buzz = () => { try { if (navigator.vibrate) navigator.vibrate(6); } catch (e) { /* no haptics */ } };
    const btn = (cls, kids, fn) => { const b = h('button', cls, kids); b.type = 'button'; b.addEventListener('click', () => { buzz(); fn(); }); return b; };
    const clock = t('span', '', '');
    const tick = () => { clock.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }); }; tick(); setInterval(tick, 15000);
    const stage = h('div', 'os-stage');
    const os = h('main', 'os', [h('header', 'os-bar', [t('b', '', 'Petar Isakovic'), h('span', 'os-right', [clock, h('i', 'os-batt')])]), stage]);
    const boot = h('div', 'os-boot', [h('div', '', [t('h1', '', 'Petar Isakovic'), h('i', 'os-line'), h('p', '', [t('span', '', 'Starting up'), h('em', '', [h('u'), h('u'), h('u')])])])]);
    os.append(boot); document.body.append(os);
    const startBoot = () => { os.classList.add('on'); setTimeout(() => { boot.classList.add('done'); os.classList.add('ready'); }, reduced ? 60 : 2900); setTimeout(() => boot.remove(), reduced ? 500 : 3800); };

    // views slide in from the right and back out again; the phone's own back gesture works too
    const stack = [];
    function push(v) {
      const prev = stack[stack.length - 1]; v.classList.add('right'); stage.append(v); void v.offsetWidth; v.classList.remove('right');
      if (prev) prev.classList.add('left'); stack.push(v); setFoc(-1); gaming();
      if (stack.length > 1) history.pushState({ depth: stack.length }, '');
    }
    function pop() {
      if (stack.length < 2) return; const v = stack.pop(), prev = stack[stack.length - 1];
      if (v.leave) v.leave(); v.classList.add('right'); prev.classList.remove('left'); setTimeout(() => v.remove(), 380); setFoc(-1); gaming();
    }
    // while a game is open the status bar steps aside, so the game gets as much of the little screen as possible
    function gaming() { const v = stack[stack.length - 1]; os.classList.toggle('gaming', !!v && v.classList.contains('os-snakev')); }
    addEventListener('popstate', (e) => { const d = (e.state && e.state.depth) || 1; while (stack.length > d) pop(); });
    // the device's buttons drive the same screens: the D-pad moves a highlight (or scrolls a page), A opens, B goes back, START goes home
    let foc = -1;
    const cur = () => stack[stack.length - 1];
    const items = () => (cur() ? [...cur().querySelectorAll('.os-tile, .os-row')] : []);
    function setFoc(i) { foc = i; items().forEach((e, k) => e.classList.toggle('foc', k === i)); const e = items()[i]; if (e) e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    // Up Up Down Down Left Right Left Right B A Start, on the device's own buttons
    const KON = ['up', 'up', 'down', 'down', 'left', 'right', 'left', 'right', 'b', 'a', 'start']; let kp = 0, onCheat = () => {}, bursting = false, spr = null;
    function cheat() {
      onCheat();
      const tag = t('div', 'os-cheat', 'Cheat unlocked  ·  +30 lives'); os.append(tag); setTimeout(() => tag.remove(), 4200);
      if (reduced || bursting) return; bursting = true;
      const keys = Object.keys(ST).filter((k) => !k.startsWith('s_') && k !== 'photo');
      const ready = spr ? Promise.resolve(spr) : Promise.all(keys.map((k) => new Promise((res) => { const im = new Image(); im.onload = () => { const sc = 120 / Math.max(im.naturalWidth, im.naturalHeight), c = document.createElement('canvas'); c.width = Math.max(1, im.naturalWidth * sc | 0); c.height = Math.max(1, im.naturalHeight * sc | 0); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c); }; im.onerror = () => res(null); im.src = ST[k]; }))).then((l) => (spr = l.filter(Boolean)));
      ready.then((SPR) => { // stickers burst out of the device across the whole display, bounce, then fall away
        const cv = document.createElement('canvas'); cv.className = 'burst'; document.body.append(cv);
        const dpr = Math.min(1.5, devicePixelRatio || 1), W = innerWidth, H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; const c = cv.getContext('2d'), R = (a, b) => a + Math.random() * (b - a), P = [];
        for (let n = 0; n < 70; n++) { const g = SPR[n % SPR.length], an = R(0, 6.28), sp = R(300, 1300), sz = R(34, 78) / Math.max(g.width, g.height); P.push({ g, x: W / 2, y: H * 0.42, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 380, w: g.width * sz, h: g.height * sz, r: R(0, 6.3), vr: R(-7, 7), born: n < 44 ? R(0, 0.15) : R(0.5, 1.8), hits: 0 }); }
        let t0 = 0, last = 0; const LIFE = 6.5;
        (function step(now) { if (!t0) t0 = last = now; const tt = (now - t0) / 1000, dt = Math.min(0.033, (now - last) / 1000); last = now;
          if (tt > LIFE) { cv.remove(); bursting = false; return; }
          c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); const floor = tt < LIFE - 2.2;
          for (const q of P) { if (tt < q.born || q.y > H + 150) continue; q.vy += 1500 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.vr * dt; const hh = Math.max(q.w, q.h) / 2;
            if (q.x < hh && q.vx < 0) { q.x = hh; q.vx *= -0.7; } else if (q.x > W - hh && q.vx > 0) { q.x = W - hh; q.vx *= -0.7; }
            if (floor && q.y > H - hh && q.vy > 0) { q.y = H - hh; q.vy *= -(q.hits++ < 3 ? 0.55 : 0.2); q.vx *= 0.8; }
            const co = Math.cos(q.r) * dpr, si = Math.sin(q.r) * dpr; c.setTransform(co, si, -si, co, q.x * dpr, q.y * dpr); c.drawImage(q.g, -q.w / 2, -q.h / 2, q.w, q.h); }
          requestAnimationFrame(step); })(performance.now());
      });
    }
    function ctl(k) {
      if (!os.classList.contains('ready')) return;
      { if (k === KON[kp] || (kp === KON.length - 1 && k === 'a')) kp++; else kp = k === 'up' ? (kp === 2 ? 2 : 1) : 0;
        if (kp > 8) { if (kp === KON.length) { kp = 0; cheat(); } return; } }  // the B, A, Start that finish the code do not also navigate
      const v = cur(), it = items();
      if (k === 'b') { if (stack.length > 1) back(); return; }
      if (k === 'start') { if (stack.length > 1) history.go(1 - stack.length); return; }
      if (v.ctl && v.ctl(k)) return;
      if (it.length) {
        const cols = v.classList.contains('os-home') ? 2 : 1, d = { up: -cols, down: cols, left: cols > 1 ? -1 : 0, right: cols > 1 ? 1 : 0 }[k];
        if (k === 'a') { if (foc < 0) setFoc(0); else it[foc].click(); } else if (d) { if (foc < 0) setFoc(0); else { const n = foc + d, sameRow = (k !== 'left' && k !== 'right') || Math.floor(n / cols) === Math.floor(foc / cols); if (n >= 0 && n < it.length && sameRow) setFoc(n); } } // at an edge it simply stops
        return;
      }
      if (k === 'up' || k === 'down') v.scrollBy({ top: k === 'up' ? -190 : 190, behavior: 'smooth' });
      else if (k === 'left' || k === 'right') { const b = [...v.querySelectorAll('.os-pn button')].find((q) => q.textContent.includes(k === 'left' ? 'Previous' : 'Next')); if (b) b.click(); }
      else if (k === 'a') { const b = v.querySelector('.os-btn'); if (b) b.click(); }
    }
    const back = () => history.back();
    const view = (title, right, kids) => h('section', 'os-view', [h('div', 'os-head', [btn('os-back', [t('span', '', '‹'), t('b', '', 'Back')], back), t('strong', '', title), t('span', 'os-count', right || '')]), h('div', 'os-body', kids)]);

    // ---- home: the icon menu
    const ICON = ['petar', 'stackadapt', 'oyster', 'cheque', null, 'linkedin'];
    const genv = { pic: (k) => { const im = gpics[k]; return im && im.naturalWidth ? im : null; }, load: (id) => +store.get(id + '-best') || 0, save: (id, n) => store.set(id + '-best', n), touch: true, buzz };
    const gpics = {}; Object.keys(ST).forEach((k) => { const im = new Image(); im.src = ST[k]; gpics[k] = im; });
    const iconCv = (draw, px) => { const c = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1); c.width = c.height = px * d; c.className = 'os-gico'; const x = c.getContext('2d'); x.scale(d, d); const go = () => { x.clearRect(0, 0, px, px); draw(x, px); }; go(); setTimeout(go, 400); setTimeout(go, 1500); return c; }; // (redrawn once the sticker pictures have decoded)
    const snakeIcon = () => iconCv(padIcon, 96);
    const home = h('section', 'os-view os-home', [h('div', 'os-grid', SECTIONS.map((sec, n) => btn('os-tile', [h('span', 'os-ico', [ICON[n] ? pic(ICON[n]) : snakeIcon()]), t('b', '', sec.label)], () => push(section(sec))))),
      h('footer', 'os-foot', [t('p', '', 'Software Engineering, University of Waterloo'), h('nav', '', SECTIONS[5].items.map((it) => { const a = t('a', '', it.label); a.href = it.links[0][1]; a.target = '_blank'; a.rel = 'noopener'; return a; }))])]);
    push(home);

    // ---- a section: its list of entries (or the game, or the contact links)
    function section(sec) {
      if (sec.games) return view('Games', sec.items.length + ' games', [h('div', 'os-list', sec.items.map((it) =>
        btn('os-row', [h('span', 'os-th', [iconCv((c, z) => it.game.icon(c, z, genv), 46)]), h('span', 'os-rt', [t('b', '', it.label), t('small', '', it.game.blurb)]), t('span', 'os-go', '›')], () => push(gameView(it.game)))))]);
      if (sec.id === 'contact') return view('Contact', '', [h('div', 'os-links', sec.items.map((it) => btn('os-row', [h('span', 'os-th', [pic(it.img)]), h('span', 'os-rt', [t('b', '', it.label), t('small', '', it.sub)]), t('span', 'os-go', '↗')], () => openUrl(it.links[0][1]))))]);
      return view(sec.label, sec.items.length + (sec.items.length === 1 ? ' entry' : ' entries'), [h('div', 'os-list', sec.items.map((it, i) =>
        btn('os-row', [h('span', 'os-th', [pic(it.thumb || it.img) || t('em', '', it.label[0])]), h('span', 'os-rt', [t('b', '', it.label), t('small', '', (it.kicker || '').replace(/^1ST OVERALL · /, ''))]), it.win ? t('span', 'os-win', '1st') : null, t('span', 'os-go', '›')], () => push(page(sec, i)))))]);
    }

    // ---- one entry, laid out for reading
    function page(sec, i) {
      const it = sec.items[i], n = sec.items.length, kids = [];
      if (it.label === 'Bio') kids.push(pic('photo', 'os-photo'));
      else if (it.img && !it.tight) kids.push(h('div', 'os-hero', [pic(it.img), it.corner2 ? pic(it.corner2) : null]));
      if (it.kicker) kids.push(t('p', 'os-kick', it.kicker));
      kids.push(t('h2', '', it.title)); if (it.sub) kids.push(t('p', 'os-sub', it.sub));
      if (it.scatter) { // the stack: just the technologies, each logo with its name
        const NAME = { t_ts: 'TypeScript', t_react: 'React', t_aws: 'AWS', t_rails: 'Rails', t_graphql: 'GraphQL', t_go: 'Go', t_unity: 'Unity', t_csharp: 'C#', t_python: 'Python', t_dotnet: '.NET', t_firebase: 'Firebase', t_java: 'Java' };
        kids.push(h('div', 'os-stack', it.scatter.map(([k]) => h('span', '', [pic(k), t('b', '', NAME[k] || '')]))));
      } else
      kids.push(it.bullets ? h('ul', '', it.body.map((b) => t('li', '', b))) : h('div', 'os-text', it.body.map((b) => t('p', '', b))));
      if (it.chips) kids.push(h('p', 'os-chips', it.chips.map((c) => t('span', '', c))));
      if (it.shots) kids.push(h('div', 'os-shots' + (it.tall ? ' tall' : ''), it.shots.map((k) => pic(k))));
      const extra = [].concat(it.tight ? [it.img, 'cheque', 'four'] : [], it.gallery ? it.gallery.map((g) => g[0]) : [], it.more || [], it.rowExtra || []).filter((k, q, a) => k && k !== 'huskies' && a.indexOf(k) === q && !(k === it.img && !it.tight)); // (the high-school logo is left off the phone version)
      if (extra.length) kids.push(h('div', 'os-stickers', extra.map((k, q) => { const e = pic(k); if (e) e.style.transform = `rotate(${q % 2 ? 2.5 : -2.5}deg)`; return e; })));
      if (it.links) kids.push(h('div', 'os-btns', it.links.map(([l, u]) => btn('os-btn', [t('span', '', 'Open ' + l), t('i', '', '↗')], () => openUrl(u)))));
      if (n > 1) kids.push(h('div', 'os-pn', [i > 0 ? btn('', [t('small', '', '‹ Previous'), t('b', '', sec.items[i - 1].label)], () => swap(page(sec, i - 1))) : h('span'), i < n - 1 ? btn('', [t('small', '', 'Next ›'), t('b', '', sec.items[i + 1].label)], () => swap(page(sec, i + 1))) : h('span')]));
      return view(sec.label, (i + 1) + ' / ' + n, kids);
    }
    function swap(v) { const was = stack.pop(); stage.append(v); stack.push(v); was.remove(); } // previous / next replace the page in place, so Back still returns to the list

    // ---- a game, filling the screen: drag, tap or swipe on it, or use the device's buttons
    function gameView(g) {
      const cv = h('canvas', 'os-game'), c = cv.getContext('2d'), L = t('b', '', ''), R = t('span', '', ''), wrap = h('div', 'os-gwrap', [cv]);
      const v = view(g.name, '', [h('div', 'os-score', [L, R]), wrap]); v.classList.add('os-snakev', 'os-nosel');
      const inst = g.make(genv); let W = 0, H = 0, raf = 0, last = 0, hud = '', started = false;
      const size = () => { const w = Math.floor(wrap.clientWidth), hh = Math.floor(wrap.clientHeight); if (!w || !hh || (w === W && hh === H)) return; const d = Math.min(2, devicePixelRatio || 1); W = w; H = hh; cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px'; c.setTransform(d, 0, 0, d, 0, 0); inst.resize(W, H); };
      const loop = (now) => { raf = requestAnimationFrame(loop); size(); if (!W) return; if (!started) { started = true; inst.reset(); inst.key('a'); if (inst.release) inst.release('a'); last = now; } const dt = Math.min(0.05, (now - last) / 1000); last = now;
        inst.step(dt); inst.draw(c, now / 1000); const hh = inst.hud(); if (hh.join('|') !== hud) { hud = hh.join('|'); L.textContent = hh[0]; R.textContent = hh[1]; } };
      raf = requestAnimationFrame(loop); v.leave = () => cancelAnimationFrame(raf);
      const at = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
      let sw = null; const fingers = new Set(); let prim = null; // several fingers at once: the first one steers, an extra tap is just another 'down'
      v.addEventListener('pointerdown', (e) => { if (e.target.closest('.os-head')) return; fingers.add(e.pointerId); if (prim === null) { prim = e.pointerId; sw = { x: e.clientX, y: e.clientY }; } inst.pointer('down', ...at(e)); });
      v.addEventListener('pointermove', (e) => { if (!sw || e.pointerId !== prim) return; if (inst.swipe) { const dx = e.clientX - sw.x, dy = e.clientY - sw.y; if (Math.max(Math.abs(dx), Math.abs(dy)) > 18) { inst.key(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); sw.x = e.clientX; sw.y = e.clientY; } } else inst.pointer('move', ...at(e)); });
      const end = (e) => { // only the last finger off the screen counts as letting go
        if (!fingers.delete(e.pointerId)) return;
        if (fingers.size) { if (e.pointerId === prim) { prim = fingers.values().next().value; sw = { x: e.clientX, y: e.clientY }; } return; }
        if (sw) inst.pointer('up', ...at(e)); sw = null; prim = null;
      };
      v.addEventListener('pointerup', end); v.addEventListener('pointercancel', (e) => { fingers.delete(e.pointerId); if (fingers.size) return; sw = null; prim = null; if (inst.release) inst.release('ptr'); });
      v.ctl = (k) => inst.key(k); v.release = (k) => { if (inst.release) inst.release(k); };
      return v;
    }

    // ---- the device: a pocket handheld modelled in 3D and built to the phone's own proportions, so it fills the display.
    // Its screen is the page above (real text, native scrolling); its buttons are real and drive it. It arrives showing its
    // sticker-covered back, turns round, and powers on. Swipe across the body, or press SELECT, to flip it over again.
    if (!renderer) { os.classList.add('full'); startBoot(); return; }
    document.documentElement.classList.add('dev');
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.outputEncoding = THREE.sRGBEncoding;
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 1, 600), HALF = Math.PI / 2;
    { const pm = new THREE.PMREMGenerator(renderer), env = new THREE.Scene(); env.background = new THREE.Color(0x2c3036);
      const panel = (w, hh, x, y, z, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
      panel(34, 16, 0, 26, 10, 0xffffff); panel(18, 34, -28, 4, 12, 0xcfe6ee); panel(18, 34, 28, 0, 10, 0xfff0d8); panel(44, 12, 0, -24, 12, 0x4c5660);
      scene.environment = pm.fromScene(env, 0.05).texture; pm.dispose(); }
    scene.add(new THREE.HemisphereLight(0xffffff, 0x90a0b0, 0.5)); { const dl = new THREE.DirectionalLight(0xffffff, 0.7); dl.position.set(-8, 14, 20); scene.add(dl); }
    const mat = (hex, r, m, extra) => { const mt = new THREE.MeshStandardMaterial(Object.assign({ color: hex, roughness: r, metalness: m }, extra || {})); mt.color.convertSRGBToLinear(); return mt; };
    const flatM = (hex) => new THREE.MeshBasicMaterial({ color: hex });
    const BODY = mat(0xcbc9c1, 0.55, 0.04, { envMapIntensity: 0.7 }), DARK = mat(0x2a2c31, 0.5, 0.1), GLASS = mat(0x5c606d, 0.45, 0.1, { envMapIntensity: 0.6 }), SOFT = mat(0x8a8d95, 0.75, 0.02), INSET = mat(0xb9b7af, 0.6, 0.03), BERRY = mat(0x9a1f56, 0.45, 0.08), NAVY = '#2c3080'; // the classic palette: warm grey shell, slate screen lens, berry buttons, navy print
    const BW = 10, BH = Math.max(15, Math.min(24, BW * (innerHeight * 0.955) / (innerWidth * 0.93))), BT = 1.7; // as tall as the phone allows
    const dev = new THREE.Group(); scene.add(dev);
    const rrect = (w, hh, r, rbr) => { const sh = new THREE.Shape(), x = -w / 2, y = -hh / 2, R = rbr === undefined ? r : rbr; // rounded rectangle; the bottom-right corner can be rounder, as on the classic handhelds
      sh.moveTo(x + r, y); sh.lineTo(x + w - R, y); sh.quadraticCurveTo(x + w, y, x + w, y + R); sh.lineTo(x + w, y + hh - r); sh.quadraticCurveTo(x + w, y + hh, x + w - r, y + hh); sh.lineTo(x + r, y + hh); sh.quadraticCurveTo(x, y + hh, x, y + hh - r); sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y); return sh; };
    const put = (geo, m, x, y, z, par) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); (par || dev).add(o); return o; };
    { const g = new THREE.ExtrudeGeometry(rrect(BW - 0.5, BH - 0.5, 0.8, 2.2), { depth: BT - 0.5, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.25, bevelSegments: 8, curveSegments: 24 }); g.center(); put(g, BODY, 0, 0, 0); }
    const FZ = BT / 2, SHt = BH * 0.585, bezTop = BH / 2 - 0.62, bezBot = bezTop - SHt;
    put(new THREE.ShapeGeometry(rrect(BW - 1.25, SHt, 0.55, 1.5), 16), GLASS, 0, (bezTop + bezBot) / 2, FZ + 0.012);                 // the dark glass round the screen
    const SX = BW / 2 - 1.12, sTop = bezTop - 0.5, sBot = bezBot + 0.6;                                                            // the screen itself (the page is laid exactly over this)
    put(new THREE.PlaneGeometry(SX * 2, sTop - sBot), flatM(0x000000), 0, (sTop + sBot) / 2, FZ + 0.016);
    const label = (text, px, w, color, weight) => { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64; const x = cv.getContext('2d'); x.fillStyle = color; x.font = `${weight || 600} ${px}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; let cx = 256 - (text.length - 1) * 2; x.fillText(text, 256, 34); const tx = new THREE.CanvasTexture(cv); tx.encoding = THREE.sRGBEncoding; tx.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(w, w / 8), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })); };
    { // the lens: two thin stripes across its top, a small power light on its left edge
      const nm = label('PETAR ISAKOVIC', 46, 5.6, NAVY, 800); nm.position.set(-BW / 2 + 3.5, bezBot - 0.52, FZ + 0.02); dev.add(nm);                 // the name, printed on the shell under the lens
      put(new THREE.PlaneGeometry(BW - 1.6, 0.045), flatM(0xa3a199), 0, BH / 2 - 0.3, FZ + 0.014);                                                   // the groove across the top
      for (const gx of [-BW / 2 + 1.5, BW / 2 - 1.5]) put(new THREE.PlaneGeometry(0.045, 0.3), flatM(0xa3a199), gx, BH / 2 - 0.16, FZ + 0.014); }
    const led = put(new THREE.CircleGeometry(0.1, 16), flatM(0x3a1512), -SX - 0.25, (sTop + sBot) / 2 + 1.2, FZ + 0.02); led.visible = false; // (no power light on the lens: on a phone it just read as a stray dot)
    // controls
    const CZ = bezBot + BH / 2, cy = bezBot - CZ * 0.47, buttons = [];
    const key = (mesh, k, hit) => { mesh.userData = { k, z0: mesh.position.z, p: 0 }; buttons.push(mesh); if (hit) { hit.userData = { k, proxy: mesh }; hits.push(hit); } else hits.push(mesh); return mesh; };
    const hits = [];
    { const DX = -2.35, L = 3.1, Wd = 1.02; // D-pad: one cross, four directions
      put(new THREE.CircleGeometry(L / 2 + 0.28, 40), INSET, DX, cy, FZ + 0.012);
      const cross = new THREE.Group(); cross.position.set(DX, cy, FZ + 0.2); dev.add(cross);
      const bx = (w, hh) => { const g = new THREE.ExtrudeGeometry(rrect(w, hh, 0.16), { depth: 0.34, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3 }); g.center(); return g; };
      put(bx(L, Wd), DARK, 0, 0, 0, cross); put(bx(Wd, L), DARK, 0, 0, 0, cross); put(new THREE.CircleGeometry(0.26, 20), mat(0x1a1d22, 0.6, 0.1), 0, 0, 0.24, cross);
      cross.userData = { z0: cross.position.z, p: 0, tilt: [0, 0] }; buttons.push(cross);
      [['up', 0, 1], ['down', 0, -1], ['left', -1, 0], ['right', 1, 0]].forEach(([k, ax, ay]) => { const hm = put(new THREE.PlaneGeometry(1.25, 1.25), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), DX + ax * 1.08, cy + ay * 1.08, FZ + 0.45); hm.userData = { k, proxy: cross, dir: [ax, ay] }; hits.push(hm); }); }
    { const ax = 3.05, ay = cy + 0.5, bxp = 1.25, byp = cy - 0.45; // A and B, set on a slanted pad
      const pad = put(new THREE.ShapeGeometry(rrect(4.3, 2.05, 1.02), 20), INSET, (ax + bxp) / 2, (ay + byp) / 2, FZ + 0.012); pad.rotation.z = Math.atan2(ay - byp, ax - bxp);
      [['a', ax, ay, 'A'], ['b', bxp, byp, 'B']].forEach(([k, x, y, ch]) => { const g = new THREE.CylinderGeometry(0.8, 0.84, 0.42, 36); g.rotateX(HALF); key(put(g, BERRY, x, y, FZ + 0.2), k);
        const l = label(ch, 56, 3.4, NAVY, 800); l.position.set(x + 0.62, y - 1.12, FZ + 0.02); l.rotation.z = Math.atan2(ay - byp, ax - bxp); dev.add(l); }); } // lettered on the shell, below each button
    [['select', -1.15, 'SELECT'], ['start', 1.15, 'START']].forEach(([k, x, text]) => { // the two rubber keys
      const y = -BH / 2 + CZ * 0.17, g = new THREE.ExtrudeGeometry(rrect(1.45, 0.42, 0.21), { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3 }); g.center();
      const b = key(put(g, SOFT, x, y, FZ + 0.1), k); b.rotation.z = 0.42; const big = put(new THREE.PlaneGeometry(2.2, 1.5), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), x, y - 0.1, FZ + 0.4); big.userData = { k, proxy: b }; hits.push(big);
      const l = label(text, 56, 2.5, NAVY, 800); l.position.set(x + 0.22, y - 0.62, FZ + 0.02); l.rotation.z = 0.42; dev.add(l); });
    for (let n = 0; n < 6; n++) { const sl = put(new THREE.ShapeGeometry(rrect(0.2, 1.3, 0.1), 6), mat(0x9f9d95, 0.7, 0.02), BW / 2 - 2.7 + n * 0.36, -BH / 2 + 1.5 + n * 0.16, FZ + 0.012); sl.rotation.z = -0.5; } // speaker
    // back: the stickers
    { // laid out in rows once every picture has loaded and its shape is known: each row is scaled to fit the width, so nothing overlaps
      const ROWS = [['stackadapt', 'heseri', 'voodoo'], ['mlh', 'waterloo', 'ggb'], ['mic', 'soon'], ['cheque', 'four'], ['knight', 'goose', 'proteful', 'zomp'], ['oyster', 'boxhead']].map((r) => r.filter((k) => ST[k])).filter((r) => r.length);
      const load = (k) => new Promise((res) => { const im = new Image(); im.onload = () => res([k, im]); im.onerror = () => res([k, null]); im.src = ST[k]; });
      Promise.all(ROWS.flat().map(load)).then((list) => {
        const IM = Object.fromEntries(list), GAP = 0.42, availW = BW - 1.9, rowH = (BH - 2.2) / ROWS.length - GAP;
        ROWS.forEach((row, r) => {
          const ims = row.map((k) => IM[k]).filter(Boolean), asp = ims.reduce((q, im) => q + im.naturalWidth / im.naturalHeight, 0);
          const hh = Math.min(rowH, (availW - GAP * (ims.length - 1)) / asp), total = asp * hh + GAP * (ims.length - 1), y = BH / 2 - 1.1 - rowH / 2 - r * (rowH + GAP);
          let x = -total / 2;
          ims.forEach((im, n) => { const w = hh * im.naturalWidth / im.naturalHeight, tx = new THREE.Texture(im); tx.encoding = THREE.sRGBEncoding; tx.anisotropy = 8; tx.needsUpdate = true;
            const m = put(new THREE.PlaneGeometry(w * 0.94, hh * 0.94), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }), -(x + w / 2), y, -FZ - 0.012); m.rotation.y = Math.PI; m.rotation.z = ((r + n) % 2 ? 1 : -1) * 0.035; x += w + GAP; });
        });
      }); }
    // camera and the page's place on the screen
    const v3 = new THREE.Vector3(); let base = [0, 0, 1, 1];
    function fit() {
      const w = innerWidth, hh = innerHeight; renderer.setSize(w, hh, false); cam.aspect = w / hh;
      const tan = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), d = Math.max((BH / 0.955 / 2) / tan, (BW / 0.93 / 2) / (tan * cam.aspect));
      cam.position.set(0, 0, d + FZ); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      const px = (x, y) => { v3.set(x, y, FZ + 0.016).project(cam); return [(v3.x * 0.5 + 0.5) * w, (-v3.y * 0.5 + 0.5) * hh]; };
      const [l, tp] = px(-SX, sTop), [r, bt] = px(SX, sBot);
      Object.assign(os.style, { left: l + 'px', top: tp + 'px', width: (r - l) + 'px', height: (bt - tp) + 'px' }); base = [l, tp, r - l, bt - tp];
    }
    addEventListener('resize', fit); fit();
    window.__pocket = { at(k) { const o = hits.find((q) => q.userData.k === k); dev.updateWorldMatrix(true, true); o.getWorldPosition(v3).project(cam); return [(v3.x * 0.5 + 0.5) * innerWidth, (-v3.y * 0.5 + 0.5) * innerHeight]; } }; // where a button is on the page (for tests)
    // turning it over, pressing its buttons
    let rot = Math.PI * 3, rotT = 0, landed = false, landT = 0, drag = null, intro = 0;
    onCheat = () => { rot = Math.PI * 4; rotT = 0; }; // the cheat spins the device twice
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    const pickAt = (e) => { ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam); return ray.intersectObjects(hits, false)[0]; };
    const press = (ud) => { buzz(); const b = ud.proxy || null; if (b) { b.userData.p = 1; if (ud.dir) b.userData.tilt = ud.dir; } if (ud.k === 'select') { rotT = Math.abs(rotT) < 0.1 ? Math.PI : 0; return; } ctl(ud.k); };
    // a long press must not start the browser's own gestures (text selection, the callout menu), which stall the page while the finger is down
    canvas.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('selectstart', (e) => e.preventDefault());
    // each finger on a button is tracked on its own, so you can hold a direction and tap A at the same time
    const holds = new Map();
    const letGo = (id) => { const hd = holds.get(id); if (!hd) return; holds.delete(id); clearTimeout(hd.t); clearInterval(hd.t); const v = cur(); if (v && v.release) v.release(hd.k); };
    const release = (e) => { if (e && e.pointerId !== undefined) letGo(e.pointerId); else [...holds.keys()].forEach(letGo); };
    canvas.addEventListener('pointerdown', (e) => {
      if (!landed) return;
      const front = Math.abs(rot) < 0.2, hit = front ? pickAt(e) : null;
      if (hit) { const ud = hit.object.userData, o = hit.object; if (!ud.proxy) o.userData.p = 1; letGo(e.pointerId); press(ud);
        const hd = { k: ud.k, t: 0 }; holds.set(e.pointerId, hd);
        if (ud.dir) hd.t = setTimeout(() => { hd.t = setInterval(() => { ud.proxy.userData.p = 1; ctl(ud.k); }, 140); }, 380); // holding a direction repeats it
        return; }
      drag = { x: e.clientX, r: rot, moved: false, dx: 0 }; try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* fine */ }
    });
    canvas.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x; drag.dx = dx; if (Math.abs(dx) > 6) drag.moved = true; if (drag.moved) rot = rotT = drag.r + dx * (Math.PI / (innerWidth * 0.55)); });
    const up = (e) => { release(e); if (!drag) return; const d = drag; drag = null; if (!d.moved) { if (Math.abs(rot) > 0.5) rotT = 0; return; } const turns = Math.round(d.r / Math.PI) + (Math.abs(d.dx) > 34 ? Math.sign(d.dx) : 0); rotT = turns * Math.PI; if (Math.abs(turns) % 2 === 0) { rot -= rotT; rotT = 0; } };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); addEventListener('pointerup', release); addEventListener('pointercancel', release); addEventListener('blur', () => release());
    let lastT = performance.now(), flat = true;
    const CORN = [[-SX, sTop], [SX, sTop], [SX, sBot], [-SX, sBot]];
    (function loop(now) {
      requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      if (!landed) { // arrival: it comes up from below, back first, and turns to face you
        // it is thrown in from far off, tumbling so the stickers on its back flash past, overshoots a little as it arrives, and lands
        intro = Math.min(1, intro + dt / (reduced ? 0.01 : 2.1)); const e = 1 - Math.pow(1 - intro, 3), q = intro - 1, back = 1 + 2.70158 * q * q * q + 1.70158 * q * q;
        rot = Math.PI * 3 * (1 - e); dev.rotation.x = 1.1 * (1 - e) * Math.cos(intro * 5); dev.rotation.z = -0.5 * (1 - e);
        dev.position.set(BW * 0.9 * (1 - e) * (1 - e), -BH * 0.55 * (1 - e) * (1 - e), 0); dev.scale.setScalar(0.16 + 0.84 * back);
        if (intro >= 1) { landed = true; landT = now; rot = rotT = 0; dev.position.set(0, 0, 0); dev.scale.setScalar(1); dev.rotation.x = 0; dev.rotation.z = 0; led.material.color.setHex(0xff4b3a); startBoot(); }
      } else if (!drag) rot += (rotT - rot) * (1 - Math.exp(-dt * 9));
      dev.rotation.y = rot;
      if (landed && !reduced) { const w = (now - landT) / 1000; dev.rotation.x = w < 1.4 ? Math.sin(w * 19) * Math.exp(-w * 4.5) * 0.085 : 0; dev.position.y = w < 1.4 ? -Math.abs(Math.sin(w * 9.5)) * Math.exp(-w * 5) * 0.5 : 0; } // the landing: a short, settling rock
      const facing = landed && Math.abs(rot) < 0.035; if (os.classList.contains('face') !== facing) os.classList.toggle('face', facing);
      { // the page stays glued to the screen as the device turns: it is warped onto the screen's four corners, and hidden once the device shows its back
        const vis = landed && Math.cos(rot) > 0.04; if (os.classList.contains('vis') !== vis) os.classList.toggle('vis', vis);
        const still = Math.abs(rot) < 0.002 && dev.rotation.x === 0 && dev.position.y === 0;
        if (still || !vis) { if (!flat) { os.style.transform = ''; flat = true; } }
        else { dev.updateMatrixWorld(true); const P = CORN.map(([x, y]) => { v3.set(x, y, FZ + 0.016).applyMatrix4(dev.matrixWorld).project(cam); return [(v3.x * 0.5 + 0.5) * innerWidth - base[0], (-v3.y * 0.5 + 0.5) * innerHeight - base[1]]; });
          const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = P, dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, den = dx1 * dy2 - dx2 * dy1;
          if (Math.abs(den) > 1e-6) { const g = (dx3 * dy2 - dx2 * dy3) / den, hq = (dx1 * dy3 - dx3 * dy1) / den, W = base[2], H = base[3];
            os.style.transform = `matrix3d(${(x1 - x0 + g * x1) / W},${(y1 - y0 + g * y1) / W},0,${g / W},${(x3 - x0 + hq * x3) / H},${(y3 - y0 + hq * y3) / H},0,${hq / H},0,0,1,0,${x0},${y0},0,1)`; flat = false; } } }
      for (const b of buttons) { const u = b.userData; if (u.p > 0.002) { u.p *= Math.exp(-dt * 11); b.position.z = u.z0 - 0.13 * u.p; if (u.tilt) { b.rotation.x = -u.tilt[1] * 0.12 * u.p; b.rotation.y = u.tilt[0] * 0.12 * u.p; } } }
      renderer.render(scene, cam);
    })(lastT);
  }

  /* ======================= screens (2D canvases used as textures) ======================= */
  const TW = 800, TH = 480, BW = 640, BH = 480;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const topCv = mk(TW, TH), botCv = mk(BW, BH);
  let tc = topCv.getContext('2d'); const bc = botCv.getContext('2d');
  const topTex = new THREE.CanvasTexture(topCv), botTex = new THREE.CanvasTexture(botCv);
  [topTex, botTex].forEach((t) => { t.encoding = THREE.sRGBEncoding; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); const mips = !phone.matches; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = mips; }); // (phones show the screens close to full size, and building mipmaps on every update is costly there) // mipmaps: the screens are usually drawn smaller than their canvases

  const S = { sec: null, i: 0, home: 0, booted: false, changed: 0, hot: '', play: null };
  let regions = []; // tappable areas used by the phone layout and game-pad drawing

  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function font(c, weight, size) { c.font = `${weight} ${size}px ${FONT}`; }
  function wrap(c, text, maxW) {
    const out = []; let line = '';
    for (const w of text.split(' ')) {
      const t = line ? line + ' ' + w : w;
      if (c.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
    }
    if (line) out.push(line);
    return out;
  }
  function spaced(c, text, x, y, gap) { // letter-spaced caps
    for (const ch of text) { c.fillText(ch, x, y); x += c.measureText(ch).width + gap; }
    return x;
  }
  const clock = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

  // Screen look: a light system UI, like a handheld's own menus. White tiles, hairlines, dark text, one teal highlight.
  const INK = '#2a2d33', MUTE = '#7a808a', SOFT = '#4a4f57', LINE = '#d6dae0', TILE = '#ffffff', ACC = '#1aa3b3', TINT = '#e3f4f6';
  const PICS = Object.create(null);
  Object.keys(window.STICKERS || {}).forEach((k) => { PICS[k] = null; });
  const pic = (k) => {
    if (!k || !Object.prototype.hasOwnProperty.call(PICS, k)) return null;
    if (!PICS[k]) {
      const im = new Image();
      PICS[k] = im;
      im.onload = () => redraw();
      im.src = window.STICKERS[k];
    }
    return PICS[k].naturalWidth ? PICS[k] : null;
  };

  // Layered top-screen rendering keeps the artwork ready for the pop-out card animation.
  let pass = -1;
  const mainTc = tc, popCx = [mk(TW, TH), mk(TW, TH)].map((c) => c.getContext('2d'));
  const popTex = popCx.map((c) => { const x = new THREE.CanvasTexture(c.canvas); x.encoding = THREE.sRGBEncoding; x.anisotropy = renderer.capabilities.getMaxAnisotropy(); return x; });
  const shCx = mk(TW, TH).getContext('2d');
  const sheetOf = (z) => (z < 0.25 ? 0 : z < 1.2 ? 1 : 2);
  const shift = [[0, 0], [0, 0], [0, 0]]; // how far each sheet's drawing slides against the background (the pointer parallax), in screen pixels
  const layer = (z) => { const on = pass < 0 || sheetOf(z) === pass, sh = pass > 0 ? shift[pass] : shift[0]; tc.setTransform(1, 0, 0, 1, on ? sh[0] : 1e5, on ? sh[1] : 0); };

  function backdrop(c, W, H) {
    c.globalAlpha = 1;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f8f9fb'); g.addColorStop(1, '#e3e6eb');
    c.fillStyle = g; c.fillRect(-24, 0, W + 48, H);
  }
  function bar(c, W, left, right) { // the strip along the top of each screen
    c.textBaseline = 'alphabetic';
    c.fillStyle = '#f2f4f7'; c.fillRect(0, 0, W, 42); c.fillStyle = LINE; c.fillRect(0, 42, W, 1.5);
    c.textAlign = 'left'; c.fillStyle = INK; font(c, 500, 15.5); c.fillText(left, 20, 27);
    c.textAlign = 'right'; c.fillStyle = MUTE; font(c, 400, 14.5); c.fillText(right, W - 20, 27);
    c.textAlign = 'left';
  }
  function status(title) {
    const d = new Date().toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
    bar(tc, TW - 38, title, d + '   ' + clock());
    tc.fillStyle = '#f2f4f7'; tc.fillRect(TW - 38, 0, 38, 42); tc.fillStyle = LINE; tc.fillRect(TW - 38, 42, 38, 1.5);
    tc.strokeStyle = MUTE; tc.lineWidth = 1.5; rr(tc, TW - 46, 15, 24, 12, 3); tc.stroke();
    tc.fillStyle = MUTE; tc.fillRect(TW - 43, 18, 14, 6); tc.fillRect(TW - 21, 19, 2.5, 4);
  }
  function topFrame(color, title) { backdrop(tc, TW, TH); status(title); }
  // Shrinking a big image to icon size in one step skips most of its pixels and looks rough. Halve it in steps instead
  // (cached per image), then draw from the copy closest to the size needed.
  const MIPS = new Map();
  function mip(im, w) {
    let lv = MIPS.get(im); if (!lv) { lv = [im]; MIPS.set(im, lv); }
    let i = 0, cw = im.naturalWidth || im.width;
    while (cw / 2 >= w && cw > 16) {
      i++; cw /= 2;
      if (!lv[i]) {
        const pv = lv[i - 1], cv = mk(Math.max(1, Math.round((pv.naturalWidth || pv.width) / 2)), Math.max(1, Math.round((pv.naturalHeight || pv.height) / 2))), x = cv.getContext('2d');
        x.imageSmoothingQuality = 'high'; x.drawImage(pv, 0, 0, cv.width, cv.height); lv[i] = cv;
      }
    }
    return lv[i];
  }
  // With 3D on, each sticker on the nearest sheet becomes its own solid object, so blit() records it (picture, place, size, turn)
  // instead of painting it, and paints its silhouette into the shadow source.
  const grabbed = []; let grab = false; const shSrc = mk(TW, TH).getContext('2d');
  const blit = (c, im, src, x, y, w, h) => {
    if (grab && c === popCx[1]) { const m = c.getTransform(); if (m.e > 5e4) return; // (not on this sheet)
      const px = x + w / 2, py = y + h / 2, sx = Math.hypot(m.a, m.b);
      grabbed.push({ im, X: m.a * px + m.c * py + m.e, Y: m.b * px + m.d * py + m.f, w: w * sx, h: h * sx, rot: Math.atan2(m.b, m.a), a: c.globalAlpha });
      shSrc.setTransform(m); shSrc.globalAlpha = c.globalAlpha; shSrc.drawImage(src, x, y, w, h); return; }
    c.drawImage(src, x, y, w, h);
  };
  const fitPic = (c, im, cx, cy, w, h) => { if (!im) return; const s = Math.min(w / im.naturalWidth, h / im.naturalHeight), dw = im.naturalWidth * s, dh = im.naturalHeight * s; c.imageSmoothingQuality = 'high'; blit(c, im, mip(im, dw), cx - dw / 2, cy - dh / 2, dw, dh); };
  function drawPic(im, cx, cy, bw, bh, t, a, shadow) {
    const s = Math.min(bw / im.naturalWidth, bh / im.naturalHeight) * (0.92 + 0.08 * a);
    const w = im.naturalWidth * s, h = im.naturalHeight * s;
    tc.save(); tc.globalAlpha = a;
    if (shadow) { tc.fillStyle = 'rgba(0,0,0,.13)'; tc.beginPath(); tc.ellipse(cx, cy + bh / 2 + 10, w * 0.34, 7, 0, 0, 7); tc.fill(); }
    tc.translate(cx, cy + Math.sin(t * 1.4) * (shadow ? 3 : 1.5));
    tc.imageSmoothingQuality = 'high'; blit(tc, im, mip(im, w), -w / 2, -h / 2, w, h);
    tc.restore();
  }
  const hint = (label) => { // "A  Open ..." along the bottom of the top screen
    tc.fillStyle = LINE; tc.fillRect(44, onPhone() ? 410 : 418, TW - 88, 1.5);
    if (onPhone()) { tc.fillStyle = INK; tc.beginPath(); tc.arc(60, 444, 16, 0, 7); tc.fill(); tc.fillStyle = '#fff'; font(tc, 600, 19); tc.textAlign = 'center'; tc.fillText('A', 60, 451); tc.textAlign = 'left'; tc.fillStyle = MUTE; font(tc, 400, 23); tc.fillText(label, 88, 452); return; }
    tc.fillStyle = INK; tc.beginPath(); tc.arc(55, 446, 11, 0, 7); tc.fill();
    tc.fillStyle = '#fff'; font(tc, 600, 13); tc.textAlign = 'center'; tc.fillText('A', 55, 451); tc.textAlign = 'left';
    tc.fillStyle = MUTE; font(tc, 400, 15); tc.fillText(label, 76, 451);
  };

  function heroTop(t, a) { // About: photo, name, and a plain list of where he is now
    layer(-1); backdrop(tc, TW, TH); layer(0); status('About');
    layer(1.0);
    const PX = 44, PY = 84, PW = 200, PH = 252, ph = pic('photo');
    if (solid() && ph) { const sh = ph.naturalHeight / 1.04, sw = sh * PW / PH, c = roundPic(ph, (ph.naturalWidth - sw) / 2, (ph.naturalHeight - sh) * 0.3, sw, sh, PW, PH, 10, false); layer(1.4); tc.save(); tc.globalAlpha = a; blit(tc, c, c, PX, PY, PW, PH); tc.restore(); layer(1.0); }
    else { tc.save(); rr(tc, PX, PY, PW, PH, 10); tc.clip(); tc.fillStyle = '#dfe3e8'; tc.fillRect(PX, PY, PW, PH);
    if (ph) { const sh = ph.naturalHeight / 1.04, sw = sh * PW / PH; tc.globalAlpha = a; tc.drawImage(ph, (ph.naturalWidth - sw) / 2, (ph.naturalHeight - sh) * 0.3, sw, sh, PX, PY, PW, PH); tc.globalAlpha = 1; }
    tc.restore(); }
    layer(0.5); const X = 272 + (1 - a) * 14; tc.globalAlpha = a;
    if (onPhone()) { // phone: fewer, larger lines
      tc.fillStyle = INK; font(tc, 600, 50); tc.fillText(ABOUT_HERO_TEXT.name, X - 2, 134);
      tc.fillStyle = MUTE; font(tc, 400, 23); tc.fillText(ABOUT_HERO_TEXT.subtitle, X, 168);
      [['stackadapt', ABOUT_HERO_TEXT.internShort, ABOUT_HERO_TEXT.internOrg + ' · ' + ABOUT_HERO_TEXT.internDate], ['waterloo', ABOUT_HERO_TEXT.degree, ABOUT_HERO_TEXT.school + ' · ' + ABOUT_HERO_TEXT.schoolDate]].forEach(([k, l1, l2], i) => {
        const y = 196 + i * 96;
        tc.fillStyle = LINE; tc.fillRect(X, y, 756 - X, 1.5);
        fitPic(tc, pic(k), X + 28, y + 48, 54, 54);
        tc.fillStyle = INK; font(tc, 600, 27); tc.fillText(l1, X + 70, y + 42);
        tc.fillStyle = MUTE; font(tc, 400, 21); tc.fillText(l2, X + 70, y + 72);
      });
      tc.globalAlpha = 1; layer(0); hint('Open About'); return;
    }
    tc.fillStyle = INK; font(tc, 600, 40); tc.fillText(ABOUT_HERO_TEXT.name, X - 1, 128);
    tc.fillStyle = MUTE; font(tc, 400, 16.5); tc.fillText(ABOUT_HERO_TEXT.subtitle, X, 156);
    [['stackadapt', ABOUT_HERO_TEXT.internTitle, ABOUT_HERO_TEXT.internOrg, ABOUT_HERO_TEXT.internDate], ['waterloo', ABOUT_HERO_TEXT.degree, ABOUT_HERO_TEXT.school, ABOUT_HERO_TEXT.schoolDate]].forEach(([k, l1, l2, when], i) => {
      const y = 184 + i * 70;
      tc.fillStyle = LINE; tc.fillRect(X, y, 756 - X, 1.5);
      fitPic(tc, pic(k), X + 20, y + 34, 38, 38);
      tc.fillStyle = INK; font(tc, 600, 17); tc.fillText(l1, X + 52, y + 30);
      tc.fillStyle = MUTE; font(tc, 400, 14.5); tc.fillText(l2, X + 52, y + 50);
      tc.textAlign = 'right'; font(tc, 400, 14); tc.fillText(when, 756, y + 30); tc.textAlign = 'left';
    });
    tc.globalAlpha = 1; layer(0);
    hint('Open About');
  }

  // Home works like a console menu: the icon you are on decides what the top screen shows.
  const HOME_ICON = ['petar', 'stackadapt', 'oyster', 'cheque', null, 'linkedin'];
  const HOME_ART = [
    null, // About uses the profile screen
    { title: 'Work', sub: ['Three internships: StackAdapt, Zomp', 'and Heseri Games.'], pics: [['stackadapt', 498, 142, 116, -0.1], ['voodoo', 640, 118, 84, 0.1], ['waterloo', 734, 208, 90, -0.07], ['zomp', 566, 262, 94, 0.08], ['heseri', 668, 348, 186, -0.05], ['goose', 462, 338, 94, 0.1]] },
    { title: 'Projects', sub: ['Ten projects. Three of them took', 'first place at hackathons.'], pics: [['oyster', 528, 150, 178, -0.06], ['boxhead', 706, 152, 118, 0.08], ['proteful', 470, 312, 90, 0.1], ['knight', 578, 332, 82, -0.09], ['pac', 676, 300, 84, 0.08], ['mvc_icon', 744, 362, 68, -0.1]] },
    { title: 'Awards', sub: ['Four first-place hackathon finishes', 'and four scholarships.'], pics: [['soon', 594, 148, 280, -0.04], ['cheque', 506, 322, 188, 0.05], ['four', 682, 316, 148, -0.06]] },
    { title: 'Games', sub: ['Twelve games: Goose Kart, Pinball,', 'Goose Quest, Honk Arena and more.'], games: true },
    { title: 'Contact', sub: ['LinkedIn, GitHub, X and Devpost.'], pics: [['linkedin', 492, 172, 110, -0.08], ['github', 632, 132, 102, 0.07], ['xlogo', 566, 312, 96, 0.06], ['devpost', 712, 272, 106, -0.06]] },
  ];
  HOME_ART.forEach((art, i) => {
    const saved = textEdits.sections[SECTIONS[i].id]; if (!art || !saved) return;
    if (typeof saved.homeTitle === 'string') art.title = saved.homeTitle;
    if (Array.isArray(saved.homeSummary)) art.sub = saved.homeSummary;
  });
  function drawHomeTop(t, a) {
    const art = HOME_ART[S.home];
    if (!art) { heroTop(t, a); return; }
    layer(-1); backdrop(tc, TW, TH); layer(0); status(art.title);
    layer(1.4);
    (art.pics || []).forEach(([k, cx, cy, w, rot], i) => {
      const im = pic(k); if (!im) return;
      const on = Math.max(0, Math.min(1, a * 1.8 - i * 0.12)); // they land one after another
      tc.save(); tc.translate(cx, cy); tc.rotate((rot || 0) + Math.sin(t * 0.8 + i * 1.3) * 0.012); tc.scale(1 + 0.2 * (1 - on), 1 + 0.2 * (1 - on));
      tc.shadowColor = 'rgba(30,40,55,.2)'; tc.shadowBlur = 10; tc.shadowOffsetY = 4;
      drawPic(im, 0, 0, w, w, t + i * 1.7, on, false); tc.restore();
    });
    if (art.games) { // every game as a die-cut sticker, scattered and tilted, dropping in one after another
      const SPOT = [[468, 112, 96, -0.14], [572, 96, 84, 0.1], [668, 118, 100, -0.06], [758, 100, 74, 0.16], [452, 222, 82, 0.12], [552, 210, 104, -0.08],
        [660, 228, 86, 0.14], [752, 212, 80, -0.12], [478, 330, 88, -0.04], [580, 322, 80, 0.12], [676, 338, 96, -0.1], [762, 318, 72, 0.08]];
      (window.GAMES || []).slice(0, SPOT.length).forEach((g, i) => {
        const [x, y, z, r] = SPOT[i], on = Math.max(0, Math.min(1, a * 2.2 - i * 0.07)), drop = (1 - on) * (1 - on) * 40, sway = Math.sin(t * 0.9 + i * 1.7);
        tc.save(); tc.translate(x, y - drop + sway * 2); tc.rotate(r + sway * 0.02 + (1 - on) * 0.3); tc.scale(1.15 - 0.15 * on, 1.15 - 0.15 * on); tc.globalAlpha = on;
        tc.shadowColor = 'rgba(30,40,55,.22)'; tc.shadowBlur = 14; tc.shadowOffsetY = 6; const sp = stickerPic(g, i % 3 === 1); blit(tc, sp, sp, -z / 2, -z / 2, z, z); tc.restore(); });
    }
    if (art.snake) { // a small game board, with a snake doing laps and eating the apple
      const CS = 22, NX = 13, NY = 12, BX = 756 - NX * CS, BY = 100;
      tc.save(); tc.globalAlpha = a;
      tc.shadowColor = 'rgba(30,40,55,.14)'; tc.shadowBlur = 18; tc.shadowOffsetY = 5;
      tc.fillStyle = TILE; rr(tc, BX - 8, BY - 8, NX * CS + 16, NY * CS + 16, 12); tc.fill();
      tc.shadowColor = 'transparent';
      rr(tc, BX, BY, NX * CS, NY * CS, 6); tc.clip();
      tc.fillStyle = '#f3f5f8'; tc.fillRect(BX, BY, NX * CS, NY * CS);
      tc.fillStyle = '#e9ecf1';
      for (let x = 0; x < NX; x++) for (let y = 0; y < NY; y++) if ((x + y) % 2) tc.fillRect(BX + x * CS, BY + y * CS, CS, CS);
      const path = []; // a closed loop of cells around the board
      for (let x = 2; x <= 10; x++) path.push([x, 2]);
      for (let y = 3; y <= 9; y++) path.push([10, y]);
      for (let x = 9; x >= 2; x--) path.push([x, 9]);
      for (let y = 8; y >= 3; y--) path.push([2, y]);
      const L = path.length, head = Math.floor(t * 7) % L, apple = path[(Math.floor(head / 10) * 10 + 9) % L];
      const cell = (c, pad, r, col) => { tc.fillStyle = col; rr(tc, BX + c[0] * CS + pad, BY + c[1] * CS + pad, CS - pad * 2, CS - pad * 2, r); tc.fill(); };
      if (apple !== path[head]) cell(apple, 4, 4, '#e0584d');
      for (let i = 6; i >= 0; i--) cell(path[(head - i + L) % L], 1.5, 4, i ? ACC : '#0e7f8d');
      tc.restore();
    }
    layer(0.6); const X = 44 + (1 - a) * 14; tc.globalAlpha = a;
    if (onPhone()) {
      tc.fillStyle = INK; font(tc, 600, 62); tc.fillText(art.title, X - 3, 170);
      tc.fillStyle = MUTE; font(tc, 400, 26); wrap(tc, art.sub.join(' '), 400).forEach((s, i) => tc.fillText(s, X, 218 + i * 36));
    } else {
    tc.fillStyle = INK; font(tc, 600, 46); tc.fillText(art.title, X - 2, 180);
    tc.fillStyle = MUTE; font(tc, 400, 18.5); art.sub.forEach((s, i) => tc.fillText(s, X, 218 + i * 27));
    }
    tc.globalAlpha = 1; layer(0);
    hint('Open ' + art.title);
  }

  // With 3D on, a photo or screenshot is drawn once into its own rounded picture, so it can stand up as a solid tile like the stickers
  const roundPics = new Map();
  function roundPic(src, sx, sy, sw, sh, w, h, r, edge) {
    const key = w.toFixed(0) + 'x' + h.toFixed(0); let e = roundPics.get(src); if (e && e.key === key) return e.c;
    const c = mk(Math.round(w * 2), Math.round(h * 2)), x = c.getContext('2d'); x.scale(2, 2); rr(x, 0, 0, w, h, r); x.save(); x.clip(); x.fillStyle = '#dfe3e8'; x.fillRect(0, 0, w, h);
    x.imageSmoothingQuality = 'high'; x.drawImage(src, sx, sy, sw, sh, 0, 0, w, h); x.restore();
    if (edge) { x.strokeStyle = 'rgba(42,45,51,.22)'; x.lineWidth = 1.2; rr(x, 0.6, 0.6, w - 1.2, h - 1.2, r); x.stroke(); }
    c.naturalWidth = c.width; c.naturalHeight = c.height; roundPics.set(src, { key, c }); return c;
  }
  const solid = () => popped && pass >= 0;
  function shotFrame(g, x, y, w, h, a) { // a screenshot in a thin rounded frame
    if (solid()) { const c = roundPic(g, 0, 0, g.naturalWidth, g.naturalHeight, w, h, 9, true); layer(1.4); tc.save(); tc.globalAlpha = a; blit(tc, c, c, x, y, w, h); tc.restore(); layer(0.9); return; }
    tc.save(); tc.globalAlpha = a;
    tc.shadowColor = 'rgba(30,40,55,.2)'; tc.shadowBlur = 14; tc.shadowOffsetY = 4; tc.fillStyle = '#fff'; rr(tc, x, y, w, h, 9); tc.fill();
    tc.shadowColor = 'transparent'; rr(tc, x, y, w, h, 9); tc.clip(); tc.imageSmoothingQuality = 'high'; tc.drawImage(mip(g, w), x, y, w, h); tc.restore();
    tc.save(); tc.globalAlpha = a; tc.strokeStyle = 'rgba(42,45,51,.22)'; tc.lineWidth = 1.2; rr(tc, x, y, w, h, 9); tc.stroke(); tc.restore();
  }
  // Phone: the same page set in much larger type. It runs longer than the screen, so it scrolls (drag the top screen).
  let padScroll = 0, padMax = 0, padKey = '';
  function phoneCard(it, sec, t, a) {
    tc.setTransform(1, 0, 0, 1, 0, 0); backdrop(tc, TW, TH); status(sec.label);
    const kk = sec.id + '|' + S.i; if (kk !== padKey) { padKey = kk; padScroll = 0; }
    const X = 36, W = TW - 72 - 12, multi = it.gallery || it.tight, im = multi ? null : pic(it.img), IW = im ? 112 : 0;
    tc.save(); tc.beginPath(); tc.rect(0, 43.5, TW, TH - 43.5); tc.clip(); tc.translate(0, -padScroll); tc.globalAlpha = a;
    let y = 94;
    font(tc, 600, 19); tc.fillStyle = MUTE; spaced(tc, it.kicker || '', X, y, 1.6);
    if (im) fitPic(tc, im, X + W - 50, 124, 100, 100);
    if (im && pic(it.corner2)) fitPic(tc, pic(it.corner2), X + W - 50, 60 + 124 + 14, 64, 64);
    let size = 52; font(tc, 600, size);
    while (tc.measureText(it.title).width > W - IW && size > 32) { size -= 2; font(tc, 600, size); }
    y += 56; tc.fillStyle = INK; tc.fillText(it.title, X - 1, y);
    if (it.sub) { font(tc, 400, 24); tc.fillStyle = MUTE; wrap(tc, it.sub, W - IW).forEach((ln) => { y += 33; tc.fillText(ln, X, y); }); }
    y += 52; font(tc, 400, 27);
    for (const p of it.body) {
      if (it.bullets) { tc.fillStyle = MUTE; tc.beginPath(); tc.arc(X + 7, y - 9, 4.5, 0, 7); tc.fill(); }
      tc.fillStyle = SOFT;
      wrap(tc, p, W - (it.bullets ? 30 : 0)).forEach((ln) => { tc.fillText(ln, X + (it.bullets ? 30 : 0), y); y += 38; });
      y += it.bullets ? 12 : 18;
    }
    if (it.chips) { tc.fillStyle = LINE; tc.fillRect(X, y - 22, W, 1.5); font(tc, 500, 21); tc.fillStyle = MUTE; wrap(tc, it.chips.join('  ·  '), W).forEach((ln) => { y += 16; tc.fillText(ln, X, y); y += 16; }); y += 22; }
    if (it.scatter) { // the logo stickers, in loose rows
      const per = 5, cw = W / per;
      it.scatter.forEach(([k, , , , rot], n) => { const g = pic(k); if (!g) return; tc.save(); tc.translate(X + cw * (n % per + 0.5), y + 40 + Math.floor(n / per) * 112 + (n % 2 ? 8 : -6)); tc.rotate(rot); tc.shadowColor = 'rgba(30,40,55,.22)'; tc.shadowBlur = 9; tc.shadowOffsetY = 3; fitPic(tc, g, 0, 0, 96, 96); tc.restore(); });
      y += Math.ceil(it.scatter.length / per) * 112 + 16;
    }
    if (multi) { // the photos, side by side under the text
      const ks = it.gallery ? it.gallery.map((g) => g[0]) : [it.img, 'cheque', 'four'], cw = W / ks.length;
      ks.forEach((k, n) => { const g = pic(k); if (g) fitPic(tc, g, X + cw * (n + 0.5), y + 84, cw - 16, 180); });
      y += 196;
    }
    (it.more || []).concat(it.rowExtra || []).forEach((k) => { const g = pic(k); if (!g) return; const h = Math.min(300, W * g.naturalHeight / g.naturalWidth); fitPic(tc, g, X + W / 2, y + h / 2, W, h); y += h + 22; });
    if (it.shots) { // screenshots: wide ones stacked full width, phone ones side by side
      const ims = it.shots.map(pic).filter(Boolean);
      if (it.tall) { const w = Math.min(300, (W - 16 * (ims.length - 1)) / ims.length); let mh = 0; ims.forEach((g, n) => { const h = w * g.naturalHeight / g.naturalWidth; shotFrame(g, X + n * (w + 16), y, w, h, a); mh = Math.max(mh, h); }); y += mh + 34; }
      else ims.forEach((g) => { const h = W * g.naturalHeight / g.naturalWidth; shotFrame(g, X, y, W, h, a); y += h + 20; });
      y += 14;
    }
    if (it.links) { font(tc, 400, 22); tc.fillStyle = MUTE; tc.fillText('Press A to open this link.', X, y + 6); y += 34; }
    tc.restore(); tc.globalAlpha = 1;
    padMax = Math.max(0, y + 10 - TH); padScroll = Math.min(padScroll, padMax);
    if (padMax > 0) {
      const tr = TH - 60, th = Math.max(46, tr * TH / (TH + padMax));
      tc.fillStyle = 'rgba(42,45,51,.28)'; rr(tc, TW - 13, 52 + (tr - th) * (padScroll / padMax), 6, th, 3); tc.fill();
      if (padScroll < padMax - 4) { // more below
        const g = tc.createLinearGradient(0, TH - 70, 0, TH); g.addColorStop(0, 'rgba(232,235,239,0)'); g.addColorStop(1, 'rgba(232,235,239,1)');
        tc.fillStyle = g; tc.fillRect(0, TH - 70, TW - 20, 70);
        tc.strokeStyle = MUTE; tc.lineWidth = 3; tc.lineCap = 'round'; tc.beginPath(); const by = TH - 22 + Math.sin(t * 3) * 3; tc.moveTo(TW / 2 - 12, by - 6); tc.lineTo(TW / 2, by + 5); tc.lineTo(TW / 2 + 12, by - 6); tc.stroke();
      }
    }
  }
  // each game's icon on its white tile, drawn once into a small picture (so with 3D on it becomes a solid block like the stickers)
  const iconPics = {};
  function iconPic(g) {
    let e = iconPics[g.id]; const now = performance.now();
    if (!e) e = iconPics[g.id] = { c: mk(240, 240), at: -1e9, n: 0 };
    if (e.n < 6 && now - e.at > 700) { e.at = now; e.n++; const x = e.c.getContext('2d'); x.clearRect(0, 0, 240, 240); x.fillStyle = TILE; rr(x, 0, 0, 240, 240, 38); x.fill(); x.save(); x.translate(24, 24); g.icon(x, 192, genv); x.restore(); const tx = picTex.get(e.c); if (tx) tx.needsUpdate = true; } // (redrawn a few times while the sticker pictures finish loading)
    e.c.naturalWidth = 240; e.c.naturalHeight = 240; return e.c;
  }
  const stickerPics = {};
  function stickerPic(g, peel) {
    const key = g.id + (peel ? 'p' : ''); let e = stickerPics[key]; const now = performance.now();
    if (!e) e = stickerPics[key] = { c: mk(260, 260), at: -1e9, n: 0 };
    if (e.n < 6 && now - e.at > 700) { e.at = now; e.n++; const x = e.c.getContext('2d'), Z = 260, R = 52; x.clearRect(0, 0, Z, Z);
      x.save(); if (peel) { x.beginPath(); x.moveTo(0, 0); x.lineTo(Z, 0); x.lineTo(Z, Z - 58); x.lineTo(Z - 58, Z); x.lineTo(0, Z); x.closePath(); x.clip(); } // the peeled corner is cut away...
      x.fillStyle = '#fff'; rr(x, 0, 0, Z, Z, R); x.fill(); x.strokeStyle = 'rgba(42,45,51,.08)'; x.lineWidth = 2; rr(x, 1, 1, Z - 2, Z - 2, R); x.stroke();
      x.save(); rr(x, 16, 16, Z - 32, Z - 32, R - 14); x.clip(); x.fillStyle = TILE; x.fillRect(16, 16, Z - 32, Z - 32); x.translate(28, 28); g.icon(x, Z - 56, genv); x.restore();
      x.save(); rr(x, 16, 16, Z - 32, Z - 32, R - 14); x.clip(); const gl = x.createLinearGradient(0, 0, Z, Z); gl.addColorStop(0.0, 'rgba(255,255,255,0)'); gl.addColorStop(0.42, 'rgba(255,255,255,0)'); gl.addColorStop(0.5, 'rgba(255,255,255,.32)'); gl.addColorStop(0.58, 'rgba(255,255,255,0)'); x.fillStyle = gl; x.fillRect(0, 0, Z, Z); x.restore(); // a glossy streak
      x.restore();
      if (peel) { const pg = x.createLinearGradient(Z - 58, Z - 58, Z - 29, Z - 29); pg.addColorStop(0, '#d9dde3'); pg.addColorStop(1, '#ffffff'); // ...and folded back over itself
        x.fillStyle = 'rgba(0,0,0,.12)'; x.beginPath(); x.moveTo(Z, Z - 58); x.lineTo(Z - 58, Z); x.lineTo(Z - 64, Z - 64); x.closePath(); x.fill();
        x.fillStyle = pg; x.beginPath(); x.moveTo(Z, Z - 58); x.lineTo(Z - 58, Z); x.lineTo(Z - 60, Z - 60); x.closePath(); x.fill(); }
      const tx = picTex.get(e.c); if (tx) tx.needsUpdate = true; }
    e.c.naturalWidth = 260; e.c.naturalHeight = 260; return e.c;
  }
  function gameCard(g, t, a) { // the Games menu: what the highlighted game is and how to play it
    layer(-1); backdrop(tc, TW, TH); layer(0); status('Games');
    layer(1.4); const z = 230; tc.save(); tc.translate(600, 230 + Math.sin(t * 1.2) * 3); tc.rotate(-0.04); tc.globalAlpha = a;
    tc.shadowColor = 'rgba(30,40,55,.18)'; tc.shadowBlur = 18; tc.shadowOffsetY = 6; const ic = iconPic(g); blit(tc, ic, ic, -z / 2, -z / 2, z, z); tc.restore();
    layer(0.6); const X = 44 + (1 - a) * 14; tc.globalAlpha = a;
    font(tc, 600, 12.5); tc.fillStyle = MUTE; spaced(tc, 'GAME', X, 96, 1.2);
    tc.fillStyle = INK; font(tc, 600, 44); tc.fillText(g.name, X - 2, 146);
    tc.fillStyle = SOFT; font(tc, 400, 19); const bl = wrap(tc, g.blurb, 400); bl.forEach((ln, i) => tc.fillText(ln, X, 186 + i * 27));
    let y = 186 + (bl.length - 1) * 27 + 42; // everything stays left of the icon, which starts at x 485
    font(tc, 400, 16.5); tc.fillStyle = MUTE; g.how.forEach((ln) => { tc.beginPath(); tc.arc(X + 5, y - 6, 3, 0, 7); tc.fill(); wrap(tc, ln, 395).forEach((l2, j) => tc.fillText(l2, X + 20, y + j * 22)); y += wrap(tc, ln, 395).length * 22 + 8; });
    const b = +store.get(g.id + '-best') || 0; if (b) { tc.fillStyle = ACC; font(tc, 600, 16); tc.fillText((g.best ? g.best(b) : 'Best: ' + b), X, Math.min(398, y + 14)); }
    tc.globalAlpha = 1; layer(0); hint('Play ' + g.name);
  }
  function playTop(t) { // a game running on the top screen, under the status bar
    backdrop(tc, TW, TH); status(S.play.g.name);
    tc.save(); tc.beginPath(); tc.rect(0, 44, TW, TH - 44); tc.clip(); tc.translate(0, 44); S.play.inst.draw(tc, t); tc.restore(); tc.textAlign = 'left'; tc.textBaseline = 'alphabetic'; tc.globalAlpha = 1;
  }
  function drawCard(it, sec, t, a) {
    if (it.game) { gameCard(it.game, t, a); return; }
    if (onPhone() && !it.stats) { phoneCard(it, sec, t, a); return; }
    padMax = 0;
    layer(-1); backdrop(tc, TW, TH); layer(0); status(sec.label); layer(0.5);
    const row = it.shots && !it.tall, col = it.shots && it.tall; // product screenshots: a row under the text, or (phone screenshots) a column beside it
    const im = pic(it.img), wide = im && (it.tight || it.gallery), corner = im && !wide && (it.bullets || it.corner || row), side = im && !wide && !corner && !col;
    const X = 44 + (1 - a) * 14, FULL = TW - 88;
    tc.globalAlpha = a;
    if (it.stats) {
      it.stats.forEach(([n, l], i) => {
        const x = X + (i % 2) * 360, y = 150 + Math.floor(i / 2) * 160;
        tc.fillStyle = INK; font(tc, 600, 54); tc.fillText(n.replace('×', ''), x - 2, y);
        tc.fillStyle = MUTE; font(tc, 400, 16);
        wrap(tc, l, 310).forEach((ln, k) => tc.fillText(ln, x, y + 28 + k * 21));
      });
      tc.globalAlpha = 1; layer(0); return;
    }
    let y = row ? 84 : 90;
    font(tc, 600, 12.5); tc.fillStyle = MUTE; spaced(tc, it.kicker || '', X, y, 1.2);
    const TWD = side || col ? 400 : corner ? FULL - 130 : FULL, MW = it.mw ? it.mw : side ? 400 : col ? 390 : wide ? 380 : it.scatter ? 392 : corner && row ? FULL - 120 : FULL;
    let size = row ? 36 : 40; font(tc, 600, size);
    while (tc.measureText(it.title).width > TWD && size > 26) { size -= 2; font(tc, 600, size); }
    y += row ? 40 : 46; tc.fillStyle = INK; tc.fillText(it.title, X - 1, y);
    if (it.sub) { y += 28; font(tc, 400, 17); tc.fillStyle = MUTE; tc.fillText(it.sub, X, y); }
    y += it.tight ? 34 : row ? 36 : 42;
    const fs = it.bullets ? 18.5 : 20, lh = it.bullets ? 27 : 30;
    font(tc, 400, fs);
    for (const p of it.body) {
      const lines = wrap(tc, p, MW - (it.bullets ? 22 : 0));
      if (it.bullets) { tc.fillStyle = MUTE; tc.beginPath(); tc.arc(X + 5, y - 6, 3, 0, 7); tc.fill(); }
      tc.fillStyle = SOFT;
      lines.forEach((ln) => { tc.fillText(ln, X + (it.bullets ? 22 : 0), y); y += lh; });
      y += it.bullets ? (it.tight ? 2 : 6) : 10;
    }
    tc.globalAlpha = 1;
    layer(1.4);
    if (it.scatter) it.scatter.forEach(([k, x, y, sz, rot], n) => { // stickers pop on one after another, each at its own angle
      const g = pic(k); if (!g) return;
      const on = Math.max(0, Math.min(1, a * 2.2 - n * 0.09)), pop = 1 + 0.25 * (1 - on);
      tc.save(); tc.globalAlpha = on; layer(1.0 + (n % 3) * 0.35);
      tc.translate(x, y + Math.sin(t * 1.2 + n * 1.3) * 1.5); tc.rotate(rot + Math.sin(t * 0.9 + n) * 0.012); tc.scale(pop, pop);
      tc.shadowColor = 'rgba(30,40,55,.22)'; tc.shadowBlur = 9; tc.shadowOffsetY = 3;
      fitPic(tc, g, 0, 0, sz, sz); tc.restore();
    });
    layer(1.4);
    if (side) drawPic(im, 624, 232, 250, 250, t, a, true);
    if (corner) drawPic(im, TW - 44 - 50, 112, 100, 100, t, a, false);
    if (corner && pic(it.corner2)) drawPic(pic(it.corner2), TW - 44 - 100 - 46, 112, 60, 60, t + 1.7, a, false);
    if (wide && it.gallery) { it.gallery.forEach(([k, cx, cy, w, h], i) => { const g = pic(k); if (g) drawPic(g, cx, cy, w, h, t + i * 1.7, a, false); }); }
    else if (wide) { // a short list on the left, the team photos beside it
      drawPic(im, 604, 176, 300, 170, t, a, false);
      const p2 = pic('cheque'), p3 = pic('four');
      if (p2) drawPic(p2, 534, 330, 180, 150, t + 1.7, a, false);
      if (p3) drawPic(p3, 690, 334, 140, 140, t + 3.1, a, false);
    }
    if (it.shots) {
      const ims = it.shots.map(pic).filter(Boolean); layer(0.9);
      if (row) { // as tall as fits: the space under the text, and the row's total width (leaving room for a sticker at the end, if any)
        const ex = pic(it.rowExtra), asp = ims.reduce((q, g) => q + g.naturalWidth / g.naturalHeight, 0);
        const top = y - 14, h = Math.min(190, 404 - top, (FULL - 14 * (ims.length - 1) - (ex ? 240 : 0)) / asp); let x = 44;
        ims.forEach((g) => { const w = g.naturalWidth * h / g.naturalHeight; shotFrame(g, x, top, w, h, a); x += w + 14; });
        if (ex) { layer(1.4); drawPic(ex, (x + 756) / 2, top + h / 2, 756 - x, h + 16, t, a, false); }
      }
      else { let x = 756; ims.slice().reverse().forEach((g) => { const w = g.naturalWidth * 300 / g.naturalHeight; x -= w; shotFrame(g, x, 84, w, 300, a); x -= 14; });
        if (im && !wide && y < 322) { layer(1.4); drawPic(im, 134, (y + 396) / 2, 180, 392 - y, t, a, false); } }
    }
    layer(0);
    if (it.chips || it.links) { tc.fillStyle = LINE; tc.fillRect(44, 418, FULL, 1.5); }
    if (it.chips) { font(tc, 400, 14.5); tc.fillStyle = MUTE; tc.fillText(it.chips.join('  ·  '), 44, 451); }
    if (it.links) {
      const label = 'Open ' + it.links[0][0]; font(tc, 400, 15);
      const w = tc.measureText(label).width;
      tc.fillStyle = MUTE; tc.textAlign = 'right'; tc.fillText(label, TW - 44, 451); tc.textAlign = 'left';
      tc.fillStyle = INK; tc.beginPath(); tc.arc(TW - 44 - w - 20, 446, 11, 0, 7); tc.fill();
      tc.fillStyle = '#fff'; font(tc, 600, 13); tc.textAlign = 'center'; tc.fillText('A', TW - 44 - w - 20, 451); tc.textAlign = 'left';
    }
  }

  // power-on sequence: both screens come up white, the wordmark fades in, then it cuts to the home screen
  const BOOT = 1.5;
  const isBooting = () => !reduced && S.booted && performance.now() / 1000 - S.bootAt < BOOT;
  const ramp = (u, a, b) => Math.max(0, Math.min(1, (u - a) / (b - a)));
  function bootScreen(c, W, H, u, top) {
    u *= 2.6 / BOOT; // (the steps below were timed for a 2.6 s sequence; this plays them faster)
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    c.globalAlpha = ramp(u, 0.05, 0.4); c.fillStyle = '#f3f4f6'; c.fillRect(0, 0, W, H);
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    if (top) {
      const k = ramp(u, 0.45, 1.0), e = 1 - Math.pow(1 - k, 3);
      c.globalAlpha = e; c.fillStyle = INK; font(c, 600, 50);
      c.fillText('启动中', W / 2, H / 2 + 6 + (1 - e) * 12);
      c.fillStyle = ACC; c.fillRect(W / 2 - 130 * ramp(u, 0.8, 1.4), H / 2 + 28, 260 * ramp(u, 0.8, 1.4), 3);
    } else {
      c.globalAlpha = ramp(u, 0.7, 1.1); c.fillStyle = MUTE; font(c, 400, 18);
      c.fillText('Starting up', W / 2, H / 2 - 4);
      for (let i = 0; i < 3; i++) { c.globalAlpha = ramp(u, 0.7, 1.1) * (0.25 + 0.75 * Math.max(0, Math.sin(u * 5 - i * 0.9))); c.fillStyle = ACC; c.beginPath(); c.arc(W / 2 - 16 + i * 16, H / 2 + 26, 4, 0, 7); c.fill(); }
    }
    c.globalAlpha = ramp(u, 2.2, 2.55); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    c.globalAlpha = 1; c.textAlign = 'left';
  }

  function toast(text) { S.toast = { text, until: performance.now() / 1000 + 2.4 }; if (reduced) setTimeout(drawTop, 2500); drawTop(); }
  const music = { on: false, title: '', by: '', p: 0 }; // what the headphone jack is playing, shown in the top screen's bar
  function paintSecret(t) { // the Konami code: every sticker rains down the top screen
    const u = performance.now() / 1000 - secret.at;
    if (u < 0 || u > SECRET_FOR || !S.booted || isBooting()) return;
    const fade = reduced ? 1 : Math.min(1, u / 0.3) * Math.min(1, (SECRET_FOR - u) / 0.6);
    tc.setTransform(1, 0, 0, 1, 0, 0); tc.globalAlpha = fade * 0.9; tc.fillStyle = '#12343b'; tc.fillRect(0, 0, TW, TH);
    if (reduced) { // no page-wide burst in reduced motion, so the screen shows a still scatter instead
      const ks = Object.keys(PICS).filter((k) => !k.startsWith('s_') && k !== 'photo' && pic(k));
      for (let n = 0; n < 24; n++) { tc.save(); tc.translate(30 + (n * 173) % 740, 40 + (n * 97) % 420); tc.rotate(n); fitPic(tc, pic(ks[n % ks.length]), 0, 0, 74, 74); tc.restore(); }
    }
    tc.globalAlpha = fade; tc.textAlign = 'center';
    tc.fillStyle = 'rgba(18,52,59,.82)'; rr(tc, TW / 2 - 210, 176, 420, 128, 18); tc.fill();
    tc.fillStyle = '#fff'; font(tc, 700, 40); tc.fillText('Cheat unlocked', TW / 2, 236);
    tc.fillStyle = '#9fe3ea'; font(tc, 500, 19); tc.fillText('↑ ↑ ↓ ↓ ← → ← → B A Start   ·   +30 lives', TW / 2, 274);
    tc.textAlign = 'left'; tc.globalAlpha = 1;
  }
  function paintTop(t, a) {
    paintBody(t, a);
  }
  function paintBody(t, a) {
    if (portfolioTransition.active) {
      const warmup = portfolioTransition.warmup;
      if (portfolioTransition.phase === 'settling') drawPortfolioLoading(t);
      else drawPortfolioArtwork(warmup);
      return;
    }
    if (isBooting()) { bootScreen(tc, TW, TH, t - S.bootAt, true); return; }
    tc.setTransform(1, 0, 0, 1, 0, 0); tc.globalAlpha = 1; tc.textAlign = 'center'; tc.textBaseline = 'middle';
    if (!S.booted) { tc.fillStyle = '#000'; tc.fillRect(0, 0, TW, TH); }
    else {
      backdrop(tc, TW, TH); tc.fillStyle = INK; font(tc, 600, 46);
      tc.fillText('拖入光盘，查看作品', TW / 2, TH / 2);
    }
    tc.textAlign = 'left'; tc.textBaseline = 'alphabetic'; tc.globalAlpha = 1;
  }
  function drawPortfolioLoading(t) {
    const elapsed = reduced ? 0 : Math.max(0, t - portfolioTransition.startedAt / 1000);
    const cx = TW / 2 + Math.sin(elapsed * 1.85) * 38;
    const cy = TH / 2 - 10 + Math.sin(elapsed * 2.4) * 5;
    const pulse = 0.82 + Math.sin(elapsed * 3.1) * 0.18;
    tc.setTransform(1, 0, 0, 1, 0, 0);
    tc.globalAlpha = 1;
    tc.fillStyle = '#010107';
    tc.fillRect(0, 0, TW, TH);
    tc.save();
    tc.globalCompositeOperation = 'screen';

    // A narrow pink-violet light breathes across the black loading screen.
    tc.save();
    tc.translate(cx, cy);
    tc.scale(1, .26);
    const bloom = tc.createRadialGradient(0, 0, 0, 0, 0, 245);
    bloom.addColorStop(0, `rgba(235,42,159,${0.34 * pulse})`);
    bloom.addColorStop(.38, `rgba(117,34,180,${0.24 * pulse})`);
    bloom.addColorStop(1, 'rgba(35,2,33,0)');
    tc.fillStyle = bloom;
    tc.beginPath(); tc.arc(0, 0, 245, 0, Math.PI * 2); tc.fill();
    tc.restore();

    const ray = tc.createLinearGradient(TW / 2 - 215, 0, TW / 2 + 215, 0);
    ray.addColorStop(0, 'rgba(90,27,155,0)');
    ray.addColorStop(.3, `rgba(210,45,166,${0.42 * pulse})`);
    ray.addColorStop(.5, `rgba(255,113,204,${0.9 * pulse})`);
    ray.addColorStop(.72, `rgba(158,62,225,${0.44 * pulse})`);
    ray.addColorStop(1, 'rgba(94,28,135,0)');
    tc.fillStyle = ray;
    tc.fillRect(TW / 2 - 215, cy - 2, 430, 4);

    const core = tc.createLinearGradient(cx - 115, 0, cx + 115, 0);
    core.addColorStop(0, 'rgba(128,56,200,0)');
    core.addColorStop(.28, `rgba(255,90,198,${0.72 * pulse})`);
    core.addColorStop(.52, `rgba(255,238,249,${pulse})`);
    core.addColorStop(.75, `rgba(221,73,240,${0.95 * pulse})`);
    core.addColorStop(1, 'rgba(91,24,170,0)');
    tc.beginPath();
    tc.moveTo(cx - 115, cy + 1);
    tc.quadraticCurveTo(cx - 8, cy - 14 - 7 * Math.sin(elapsed * 2), cx + 115, cy + 1);
    tc.strokeStyle = core;
    tc.lineWidth = 10;
    tc.lineCap = 'round';
    tc.shadowColor = '#f04ba9';
    tc.shadowBlur = 28;
    tc.stroke();
    tc.shadowBlur = 0;
    tc.lineWidth = 2.5;
    tc.stroke();

    tc.beginPath();
    tc.arc(TW / 2, cy - 19, 48, elapsed * 1.6 - .7, elapsed * 1.6 + Math.PI * 1.05);
    tc.strokeStyle = 'rgba(191,78,170,.3)';
    tc.lineWidth = 2;
    tc.stroke();
    tc.restore();
    tc.textAlign = 'center'; tc.textBaseline = 'middle';
    tc.fillStyle = '#9b7c96'; font(tc, 500, 16);
    tc.fillText('Loading...', TW / 2, cy + 39);
    tc.textAlign = 'left'; tc.textBaseline = 'alphabetic';
  }
  function drawPortfolioArtwork(warmup) {
    tc.setTransform(1, 0, 0, 1, 0, 0); tc.globalAlpha = 1;
    tc.fillStyle = '#faf9f6'; tc.fillRect(0, 0, TW, TH);
    const image = warmup?.artwork;
    if (image?.naturalWidth) {
      const sourceHeight = Math.min(image.naturalHeight, image.naturalWidth * TH / TW);
      const sourceWidth = sourceHeight * TW / TH;
      tc.drawImage(image, (image.naturalWidth - sourceWidth) / 2, 0, sourceWidth, sourceHeight, 0, 0, TW, TH);
    } else {
      tc.fillStyle = '#e94a9d'; tc.fillRect(0, 0, TW, 8);
      tc.textAlign = 'center'; tc.textBaseline = 'middle';
      tc.fillStyle = '#29242b'; font(tc, 700, 46); tc.fillText(warmup?.entry.label || '作品集', TW / 2, TH / 2);
      tc.textAlign = 'left'; tc.textBaseline = 'alphabetic';
    }
  }
  let popped = false; const rise = [{ v: 0, s: 0, k: 70 }, { v: 0, s: 0, k: 42 }]; // each sheet springs up for the pop-out card animation
  const look = { x: 0, y: 0, tx: 0, ty: 0 }; // the pointer anywhere on the page, -1..1
  addEventListener('pointermove', (e) => { look.tx = (e.clientX / innerWidth) * 2 - 1; look.ty = ((e.clientY - embedOffset) / displayHeight()) * 2 - 1; });
  function drawTop() {
    const t = reduced ? 0 : performance.now() / 1000;
    pass = -1; tc = mainTc; tc.setTransform(1, 0, 0, 1, 0, 0); paintTop(t, 1);
    topTex.needsUpdate = true;
  }

  function tile(x, y, w, h, on, color, fn) { // a white tile with a soft drop shadow; teal ring when selected
    rr(bc, x, y + 2, w, h, 12); bc.fillStyle = 'rgba(0,0,0,.07)'; bc.fill();
    const hv = !on && fn && S.hot === x + ',' + y; // the pointer is over it: a lighter version of the selected look
    rr(bc, x, y, w, h, 12); bc.fillStyle = on || hv ? TINT : TILE; bc.fill();
    bc.lineWidth = on ? 2.5 : hv ? 1.5 : 1; bc.strokeStyle = on || hv ? ACC : LINE; bc.stroke();
    if (fn) regions.push({ x, y, w, h, fn });
  }

  function drawBottom() {
    regions = [];
    bc.textBaseline = 'alphabetic'; bc.textAlign = 'left';
    if (!S.booted) { bc.fillStyle = '#000'; bc.fillRect(0, 0, BW, BH); botTex.needsUpdate = true; return; }
    if (isBooting()) { bootScreen(bc, BW, BH, performance.now() / 1000 - S.bootAt, false); botTex.needsUpdate = true; return; }
    backdrop(bc, BW, BH);

    if (!S.sec) { // home: a grid of icons
      const cur = SECTIONS[S.home];
      bar(bc, BW, cur.label, cur.blurb);
      const w = 190, h = 196, gx = 15, gy = 14;
      SECTIONS.forEach((s, i) => {
        const x = 20 + (i % 3) * (w + gx), y = 56 + Math.floor(i / 3) * (h + gy), on = i === S.home;
        tile(x, y, w, h, on, null, () => enter(i)); regions[regions.length - 1].home = i;
        const im = pic(HOME_ICON[i]), cx = x + w / 2, cy = y + 84;
        if (im) fitPic(bc, im, cx, cy, 126, 108);
        else { bc.save(); bc.translate(cx - 66, cy - 66); padIcon(bc, 132); bc.restore(); }
        bc.textAlign = 'center'; bc.fillStyle = INK; font(bc, on ? 600 : 500, onPhone() ? 25 : 17.5); bc.fillText(s.label, cx, y + h - (onPhone() ? 18 : 22)); bc.textAlign = 'left';
      });
      botTex.needsUpdate = true;
      return;
    }

    const sec = S.sec;
    bar(bc, BW, '', sec.label);
    regions.push({ x: 0, y: 0, w: 150, h: 48, fn: S.play ? stopGame : goHome });
    if (S.hot === '0,0') { rr(bc, 8, 8, 92, 32, 9); bc.fillStyle = TINT; bc.fill(); }
    bc.fillStyle = ACC; font(bc, 500, onPhone() ? 23 : 16); bc.fillText('‹  Back', 20, onPhone() ? 31 : 28);

    if (S.play) { gamePad(); botTex.needsUpdate = true; return; }

    const n = sec.items.length, cols = n > 5 ? 2 : 1, rows = Math.ceil(n / cols);
    sec.cols = cols;
    const links = sec.items[S.i].links;
    const top = 56, bottom = links || sec.games ? 398 : 464, gap = 8;
    const h = Math.min(62, (bottom - top - gap * (rows - 1)) / rows);
    const w = (BW - 40 - gap * (cols - 1)) / cols;
    sec.items.forEach((it, i) => {
      const x = 20 + (i % cols) * (w + gap), y = top + Math.floor(i / cols) * (h + gap), on = i === S.i;
      tile(x, y, w, h, on, null, () => { if (it.game && S.i === i) { startGame(i); return; } S.i = i; redraw(); }); // a game: click once to pick it, again to play
      const th = pic(it.thumb || it.img); let tx = x + 18;
      if (it.game) { const z = Math.min(44, h - 10); bc.save(); bc.translate(x + 32 - z / 2, y + h / 2 - z / 2); it.game.icon(bc, z, genv); bc.restore(); tx = x + 62; }
      else if (th) { fitPic(bc, th, x + 32, y + h / 2, 40, Math.min(40, h - 14)); tx = x + 62; }
      bc.fillStyle = INK; font(bc, on ? 600 : 500, onPhone() ? (cols > 1 ? 21 : 26) : h < 56 ? 17 : 18.5);
      bc.fillText(it.label, tx, y + h / 2 + 6.5);
      if (it.win) { bc.textAlign = 'right'; font(bc, 500, 12.5); bc.fillStyle = MUTE; bc.fillText('1st', x + w - 14, y + h / 2 + 5); bc.textAlign = 'left'; }
    });
    if (links) {
      const lw = (BW - 40 - gap * (links.length - 1)) / links.length;
      links.forEach(([label, url], i) => {
        const x = 20 + i * (lw + gap);
        rr(bc, x, 412, lw, 50, 12); const hv = S.hot === x + ',406';
        if (i === 0) { bc.fillStyle = hv ? '#128a98' : ACC; bc.fill(); } else { bc.fillStyle = hv ? TINT : TILE; bc.fill(); bc.lineWidth = hv ? 1.5 : 1; bc.strokeStyle = hv ? ACC : LINE; bc.stroke(); }
        regions.push({ x, y: 406, w: lw, h: 62, fn: () => openUrl(url) });
        bc.fillStyle = i === 0 ? '#fff' : INK; font(bc, 600, onPhone() ? 23 : 16.5); bc.textAlign = 'center';
        bc.fillText('Open ' + label, x + lw / 2, 443); bc.textAlign = 'left';
      });
    }
    if (sec.games && sec.items[S.i]) { // a big Play button for the picked game
      const x = 20, bw = BW - 40, hv = S.hot === x + ',406';
      rr(bc, x, 412, bw, 50, 12); bc.fillStyle = hv ? '#128a98' : ACC; bc.fill();
      regions.push({ x, y: 406, w: bw, h: 62, fn: () => startGame(S.i) });
      const label = 'Play ' + sec.items[S.i].label; font(bc, 600, onPhone() ? 23 : 17); const tw = bc.measureText(label).width, cx = BW / 2 - (tw + 22) / 2;
      bc.fillStyle = '#fff'; bc.beginPath(); bc.moveTo(cx, 427); bc.lineTo(cx + 13, 437); bc.lineTo(cx, 447); bc.closePath(); bc.fill();
      bc.fillText(label, cx + 22, 443.5);
    }
    botTex.needsUpdate = true;
  }
  function redraw() { S.changed = performance.now() / 1000; drawTop(); drawBottom(); }

  /* ======================= games (games.js; they play on the top screen) ======================= */
  const genv = { pic: (k) => pic(k), load: (id) => +store.get(id + '-best') || 0, save: (id, n) => store.set(id + '-best', n), touch: matchMedia('(pointer: coarse)').matches, buzz: () => {} };
  function startGame(i) { const g = S.sec.items[i].game, inst = g.make(genv); inst.resize(TW, TH - 44); inst.reset(); inst.key('a'); if (inst.release) inst.release('a'); S.play = { g, inst, hud: '' }; redraw(); } // straight into the game: the menu card already said how to play
  function stopGame() { S.play = null; redraw(); }
  function gamePad() { // companion controls used by the phone layout; the 3D console uses its physical buttons
    const [l, r] = S.play.inst.hud(); S.play.hud = l + '|' + r;
    bc.fillStyle = INK; font(bc, 700, 34); bc.fillText(l, 28, 120); bc.fillStyle = MUTE; font(bc, 500, 17); bc.fillText(r, 30, 150);
    const cx = 450, cy = 262, z = 84;
    [['up', 0, -1, '▲'], ['down', 0, 1, '▼'], ['left', -1, 0, '◀'], ['right', 1, 0, '▶']].forEach(([k, dx, dy, gl]) => {
      const x = cx + dx * (z + 8) - z / 2, y = cy + dy * (z + 8) - z / 2;
      tile(x, y, z, z, false, null, () => key(k)); regions[regions.length - 1].k = k;
      bc.fillStyle = INK; font(bc, 500, 24); bc.textAlign = 'center'; bc.fillText(gl, x + z / 2, y + z / 2 + 9); bc.textAlign = 'left';
    });
    tile(60, 300, 120, 120, false, null, () => key('a')); regions[regions.length - 1].k = 'a'; bc.fillStyle = '#e0584d'; bc.beginPath(); bc.arc(120, 360, 34, 0, 7); bc.fill();
    bc.fillStyle = '#fff'; font(bc, 700, 26); bc.textAlign = 'center'; bc.fillText('A', 120, 369); bc.textAlign = 'left';
  }
  function gamePtr(type, uv) { if (S.play && uv) S.play.inst.pointer(type, uv.x * TW, (1 - uv.y) * TH - 44); }

  /* ======================= navigation ======================= */
  function enter(i) {
    S.home = i; S.sec = SECTIONS[i]; S.i = 0; S.play = null;
    redraw();
  }
  function goHome() {
    S.play = null; S.sec = null; redraw();
  }
  // Up Up Down Down Left Right Left Right B A Start
  const KONAMI = ['up', 'up', 'down', 'down', 'left', 'right', 'left', 'right', 'b', 'a', 'start'];
  const secret = { at: -1e9 }, SECRET_FOR = 6.5;
  function secretOn() {
    secret.at = performance.now() / 1000;
    goal.yaw += Math.PI * 2;                       // the console does a full spin
    if (reduced) { drawTop(); setTimeout(drawTop, SECRET_FOR * 1000 + 50); }
    else { document.body.classList.remove('flash'); void document.body.offsetWidth; document.body.classList.add('flash'); burst(); }
  }
  // The whole page joins in: stickers blast out of the console in every direction, bounce off the edges of the window
  // and the floor, a second wave rains from the top, then they all fall away.
  let bursting = false, sprites = null;
  // Each sticker is drawn once into a small canvas ahead of time; the animation then only moves those small pictures around.
  function makeSprites() {
    if (sprites) return sprites;
    const ks = Object.keys(PICS).filter((k) => !k.startsWith('s_') && k !== 'photo' && pic(k));
    sprites = ks.map((k) => {
      const g = pic(k), sc = 150 / Math.max(g.naturalWidth, g.naturalHeight), cv = mk(Math.max(1, Math.round(g.naturalWidth * sc)), Math.max(1, Math.round(g.naturalHeight * sc)));
      const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(mip(g, cv.width), 0, 0, cv.width, cv.height); return cv;
    });
    return sprites;
  }
  addEventListener('load', () => (window.requestIdleCallback || setTimeout)(() => { if (!sprites) makeSprites(); }, { timeout: 4000 }));
  function burst() {
    if (bursting) return;
    const SP = makeSprites();
    if (!SP.length) return;
    bursting = true;
    const cv = document.createElement('canvas'); cv.className = 'burst'; document.body.appendChild(cv);
    const dpr = Math.min(1.5, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const c = cv.getContext('2d'); c.imageSmoothingQuality = 'low';
    const R = (a, b) => a + Math.random() * (b - a), many = W < 700 ? 0.5 : 1, P = [];
    const add = (x, y, vx, vy, born) => { const g = SP[P.length % SP.length], s = R(46, 112) * (W < 700 ? 0.7 : 1) / Math.max(g.width, g.height); P.push({ g, x, y, vx, vy, born, w: g.width * s, h: g.height * s, r: R(0, 6.3), vr: R(-7, 7), hits: 0 }); };
    for (let n = 0; n < 64 * many; n++) { const an = R(0, Math.PI * 2), sp = R(380, 1750); add(W / 2 + R(-40, 40), H * 0.5 + R(-40, 40), Math.cos(an) * sp, Math.sin(an) * sp - 420, R(0, 0.18)); } // the blast
    for (let n = 0; n < 40 * many; n++) add(R(0, W), R(-260, -60), R(-90, 90), R(80, 420), R(0.7, 2.6));                                                                          // the rain
    for (let n = 0; n < 2; n++) for (let q = 0; q < 14 * many; q++) { const an = (n ? Math.PI : 0) + R(-0.9, -0.2) * (n ? -1 : 1); add(n ? W + 40 : -40, H * 0.82, Math.cos(an) * R(700, 1500), -Math.abs(Math.sin(an)) * R(900, 1700), R(1.5, 1.9)); } // two side cannons
    const LIFE = 8.2; let t0 = 0, last = 0;
    function step(now) {
      if (!t0) { t0 = last = now; }
      const t = (now - t0) / 1000, dt = Math.min(0.033, (now - last) / 1000); last = now;
      if (t > LIFE || !cv.isConnected) { cv.remove(); bursting = false; return; }
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
      const floor = t < LIFE - 2.4; // near the end the floor opens and everything drops out
      for (const p of P) {
        if (t < p.born || p.y > H + 200) continue;
        p.vy += 1500 * dt; p.vx *= 1 - 0.25 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        const h = Math.max(p.w, p.h) / 2;
        if (p.x < h && p.vx < 0) { p.x = h; p.vx *= -0.7; p.vr *= -0.6; } else if (p.x > W - h && p.vx > 0) { p.x = W - h; p.vx *= -0.7; p.vr *= -0.6; }
        if (floor && p.y > H - h && p.vy > 0) { p.y = H - h; p.vy *= -(p.hits < 3 ? 0.55 : 0.2); p.vx *= 0.8; p.vr *= 0.6; p.hits++; }
        if (p.y < -h * 2) continue;
        const pop = Math.min(1, (t - p.born) / 0.18) * dpr, co = Math.cos(p.r) * pop, si = Math.sin(p.r) * pop;
        c.setTransform(co, si, -si, co, p.x * dpr, p.y * dpr); c.drawImage(p.g, -p.w / 2, -p.h / 2, p.w, p.h);
      }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  let kp = 0; // how much of the code has been entered so far
  function key(k, code) { // code: which physical button it was, when that differs from what it does (START acts as A)
    if (openness() < 0.9) return;   // closed: buttons do nothing. Only scrolling opens the lid.
    {
      const c = code || k, last = kp === KONAMI.length - 1;
      if (c === KONAMI[kp] || (last && (c === 'a' || c === 'select'))) kp++;   // the last press can be START, SELECT, HOME or Enter
      else kp = c === 'up' ? (kp === 2 ? 2 : 1) : 0;
      if (kp > 8) { // the B, A, Start that finish the code: they do not also go back, open a page or follow a link
        if (kp === KONAMI.length) { kp = 0; secretOn(); }
        return;
      }
    }
    if (k === 'power') { scrollClosed(); return; }   // power button shuts the console
    if (isBooting()) return;
    if (S.play && k !== 'start' && k !== 'x') { if (k === 'b') stopGame(); else S.play.inst.key(k); return; } // a game takes every button but B (back to the menu) and HOME
    const was = S.home + '|' + S.i; // only redraw (and replay the slide-in) when the selection really changes
    if (k === 'l' || k === 'r') { // shoulder buttons step through whatever is on screen
      const d = k === 'r' ? 1 : -1;
      if (!S.sec) S.home = (S.home + d + SECTIONS.length) % SECTIONS.length;
      else if (S.sec.items.length) S.i = (S.i + d + S.sec.items.length) % S.sec.items.length;
      if (was !== S.home + '|' + S.i) redraw();
      return;
    }
    if (k === 'y') return; // Y does nothing; only the power button (or scrolling up) closes the lid
    if (k === 'start' || k === 'x') { if (S.sec || S.home !== 0) { S.home = 0; goHome(); } return; } // HOME: back to the first screen
    const mv = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[k];
    if (!S.sec) {
      if (mv) { const n = S.home + mv[0] + mv[1] * 3; if (n >= 0 && n < SECTIONS.length && !(mv[0] && Math.floor(n / 3) !== Math.floor(S.home / 3))) S.home = n; }
      else if (k === 'a') return enter(S.home);
    } else {
      const cols = S.sec.cols || 1, n = S.sec.items.length;
      if (mv && n) { const t = S.i + mv[0] + mv[1] * cols; if (t >= 0 && t < n && !(mv[0] && (cols === 1 || Math.floor(t / cols) !== Math.floor(S.i / cols)))) S.i = t; }
      else if (k === 'a') { const it = S.sec.items[S.i]; if (it && it.game) return startGame(S.i); if (it && it.links) openUrl(it.links[0][1]); return; }
      else if (k === 'b') return goHome();
    }
    if (was !== S.home + '|' + S.i) redraw();
  }

  /* ======================= the 3D model ======================= */
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.outputEncoding = THREE.sRGBEncoding;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 400);
  const rig = new THREE.Group();     // rotates (orbit)
  const device = new THREE.Group();  // offset so the open device is centred on the rig
  device.position.set(0, -4.3, 2.1);
  rig.add(device); scene.add(rig);

  // studio reflections: a few soft boxes baked into an environment map
  (() => {
    const env = new THREE.Scene(); env.background = new THREE.Color(0x040405);
    const soft = (w, h, x, y, z, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
    soft(34, 14, 0, 26, 8, 2.6); soft(10, 26, -28, 8, 6, 1.3); soft(10, 26, 28, 10, -4, 1.0); soft(44, 6, 0, 6, -30, 0.7);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.05).texture; pm.dispose();
  })();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x0a0a0e, 0.35));
  const keyL = new THREE.DirectionalLight(0xffffff, 0.8); keyL.position.set(8, 18, 14); scene.add(keyL);
  const rimL = new THREE.DirectionalLight(0xdfe6ff, 0.7); rimL.position.set(-14, 8, -14); scene.add(rimL);
  const warmL = new THREE.DirectionalLight(0xffffff, 0.3); warmL.position.set(16, 4, -10); scene.add(warmL);

  const M = {
    body: new THREE.MeshStandardMaterial({ color: 0xdd397d, roughness: 0.36, metalness: 0.55, envMapIntensity: 1.0 }),   // pink upper shell and deck
    tray: new THREE.MeshStandardMaterial({ color: 0xdd397d, roughness: 0.3, metalness: 0.4, envMapIntensity: 1.0 }),    // pink lower shell
    shell: new THREE.MeshStandardMaterial({ color: 0xdd397d, roughness: 0.22, metalness: 0.6, envMapIntensity: 1.2 }),   // glossy pink lid
    panel: new THREE.MeshStandardMaterial({ color: 0x692b52, roughness: 0.42, metalness: 0.35 }),                         // plum lower drive surround
    drive: new THREE.MeshStandardMaterial({ color: 0x252a2f, roughness: 0.4, metalness: 0.24 }),                         // matte optical-drive tray
    bayBlack: new THREE.MeshStandardMaterial({ color: 0x080a0c, roughness: 0.62, metalness: 0.12 }),                    // black recessed drive floor
    aluminum: new THREE.MeshStandardMaterial({ color: 0xa8afb4, roughness: 0.48, metalness: 0.38 }),                    // brushed optical-well interior
    key: new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.42, metalness: 0.4 }),                          // black buttons
    btn: new THREE.MeshStandardMaterial({ color: 0x171b1f, roughness: 0.45, metalness: 0.45 }),                           // black shoulder buttons
    gloss: new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.08, metalness: 0.4, envMapIntensity: 1.0 }),   // black glass
    dark: new THREE.MeshStandardMaterial({ color: 0x094450, roughness: 0.55 }),                                          // recesses
    lens: new THREE.MeshStandardMaterial({ color: 0x0c1220, roughness: 0.05, metalness: 0.9, envMapIntensity: 1.6 }),
    accent: new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.35, metalness: 0.7 }),
    controlKey: new THREE.MeshStandardMaterial({ color: 0x932454, roughness: 0.42, metalness: 0.25 }),                    // deep pink controls on the deck
    controlAccent: new THREE.MeshStandardMaterial({ color: 0x9f245c, roughness: 0.35, metalness: 0.35 }),                 // deep pink control caps contrast with the shell
    controlRim: new THREE.MeshStandardMaterial({ color: 0xd597b5, roughness: 0.35, metalness: 0.35 }),                    // lighter pink ring around the circle button
    hit: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),                              // invisible touch target
  };
  // hex colours above are authored in sRGB; r128 treats them as linear unless converted
  Object.values(M).forEach((m) => { if (m === M.hit) return; m.color.convertSRGBToLinear(); if (m.emissive) m.emissive.convertSRGBToLinear(); });
  function roundRect(w, d, r) {
    const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
    s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  function slab(w, d, h, r, b = 0.16) { // rounded box lying flat: w along X, d along Z, h along Y
    const g = new THREE.ExtrudeGeometry(roundRect(w - 2 * b, d - 2 * b, r), { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 6, curveSegments: 24 });
    g.center(); g.rotateX(Math.PI / 2);
    return g;
  }
  const flat = (w, d, r, up) => { const g = new THREE.ShapeGeometry(roundRect(w, d, r), 16); g.rotateX(up ? -Math.PI / 2 : Math.PI / 2); return g; };
  const add = (parent, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };

  const BW3 = 15.6, BD = 8.8, BH3 = 1.15, LH = 0.7, TOP = BH3;
  const tickers = [];      // extra per-frame updates
  const props = [];   // meshes with userData.act: ports, slots, switches
  const slides = [];  // meshes that slide between two positions
  const prop = (m, act) => { m.userData.act = act; props.push(m); return m; };
  const slide = (m, dx, dy, dz) => { m.userData.s = { base: m.position.clone(), d: new THREE.Vector3(dx, dy, dz), cur: 0, tgt: 0 }; slides.push(m); return m; };
  const flip = (m) => (m.userData.s.tgt = m.userData.s.tgt ? 0 : 1);
  const tap = (m) => { m.userData.s.tgt = 1; setTimeout(() => { m.userData.s.tgt = 0; }, 160); };
  const buttons = []; // meshes with userData.key
  const solids = [];  // everything that blocks a ray
  const xView = { u: 0 }; // 0 = assembled, 1 = taken apart (the exploded view)

  // ---- base half: lighter lower tray under a metallic deck, squared-off corners
  const CR = 0.55;
  solids.push(add(device, slab(BW3, BD, 0.62, CR, 0.1), M.tray, 0, 0.31, 0));
  solids.push(add(device, slab(BW3 - 0.08, BD - 0.08, 0.6, CR, 0.1), M.body, 0, TOP - 0.3, 0));
  // Raised surround with a true circular opening so the optical well sits inside the shell.
  { const surround = new THREE.Shape();
    surround.moveTo(-4.13, -3.9); surround.lineTo(4.13, -3.9); surround.quadraticCurveTo(4.35, -3.9, 4.35, -3.68);
    surround.lineTo(4.35, 3.83); surround.quadraticCurveTo(4.35, 4.05, 4.13, 4.05); surround.lineTo(-4.13, 4.05);
    surround.quadraticCurveTo(-4.35, 4.05, -4.35, 3.83); surround.lineTo(-4.35, -3.68); surround.quadraticCurveTo(-4.35, -3.9, -4.13, -3.9);
    const opening = new THREE.Path(); opening.absarc(0, 0.45, 3.35, 0, Math.PI * 2, true); surround.holes.push(opening);
    const surroundGeo = new THREE.ExtrudeGeometry(surround, { depth: 0.1, bevelEnabled: false, curveSegments: 64 });
    surroundGeo.rotateX(-Math.PI / 2); solids.push(add(device, surroundGeo, M.panel, 0, TOP - 0.02, 0)); }
  const PT = TOP + 0.082;
  // Round optical-drive well inspired by a portable DVD player's flip-up lid.
  const dvdTray = new THREE.Group(); device.add(dvdTray);
  const wellBaseGeo = new THREE.RingGeometry(3.13, 3.3, 96); wellBaseGeo.rotateX(-Math.PI / 2);
  add(dvdTray, wellBaseGeo, M.aluminum, 0, TOP + 0.06, -0.45);
  const wellGeo = new THREE.CircleGeometry(3.13, 96); wellGeo.rotateX(-Math.PI / 2);
  const wellFloorMaterial = new THREE.MeshBasicMaterial({ color: 0x080a0c, transparent: false, side: THREE.DoubleSide });
  const wellFloor = add(dvdTray, wellGeo, wellFloorMaterial, 0, TOP + 0.004, -0.45);
  const wellWallGeo = new THREE.CylinderGeometry(3.13, 3.13, 0.056, 96, 1, true);
  const wellWallMaterial = M.bayBlack.clone(); wellWallMaterial.side = THREE.DoubleSide;
  add(dvdTray, wellWallGeo, wellWallMaterial, 0, TOP + 0.032, -0.45);
  // The raised silver ring and dark inner wall keep the recessed floor visible above the solid deck.
  // Static center clamp only; its shallow raised hub stays below the closed cover.
  add(dvdTray, new THREE.CylinderGeometry(0.52, 0.52, 0.018, 48), M.drive, 0, TOP + 0.012, -0.45);
  add(dvdTray, new THREE.CylinderGeometry(0.37, 0.37, 0.012, 48), M.accent, 0, TOP + 0.018, -0.45);
  add(dvdTray, new THREE.CylinderGeometry(0.24, 0.24, 0.014, 40), M.dark, 0, TOP + 0.02, -0.45);
  add(dvdTray, new THREE.CylinderGeometry(0.13, 0.13, 0.026, 32), M.accent, 0, TOP + 0.043, -0.45);
  [0, 120, 240].forEach((deg) => {
    const a = THREE.MathUtils.degToRad(deg), x = Math.cos(a) * 0.23, z = -0.45 + Math.sin(a) * 0.23;
    const clip = add(dvdTray, new THREE.BoxGeometry(0.32, 0.008, 0.075), M.aluminum, x, TOP + 0.025, z);
    clip.rotation.y = -a;
  });
  // The selected page image itself is projected over the optical well, preserving its full-color source artwork.
  prop(wellFloor, () => {
    if (!discInteraction.placed || dvdCoverPivot.rotation.x > -0.65) return;
    discInteraction.placed = false;
    discInteraction.dockedAt = 0;
    if (discInteraction.selected) discInteraction.selected.classList.remove('is-docked');
    discInteraction.selected = null;
    dvdCoverTarget = 1;
  });

  // The circular lid lifts from a pair of rear hinges; the left thumb button also opens and closes it.
  let dvdCoverTarget = 0;
  const toggleDvdCover = () => {
    dvdCoverTarget = dvdCoverTarget > 0.5 ? 0 : 1;
    toast(dvdCoverTarget ? 'Disc lid opened' : 'Disc lid closed');
  };
  const dvdCoverPivot = new THREE.Group(); device.add(dvdCoverPivot);
  dvdCoverPivot.position.set(0, PT - 0.022, -3.77);
  const coverDisk = prop(add(dvdCoverPivot, new THREE.CylinderGeometry(3.32, 3.32, 0.04, 96), M.body, 0, 0, 3.32), toggleDvdCover);
  const coverInsetGeo = new THREE.CircleGeometry(3.13, 96); coverInsetGeo.rotateX(-Math.PI / 2);
  add(dvdCoverPivot, coverInsetGeo, M.body, 0, 0.021, 3.32);
  const coverRimGeo = new THREE.RingGeometry(3.15, 3.3, 96); coverRimGeo.rotateX(-Math.PI / 2);
  add(dvdCoverPivot, coverRimGeo, M.shell, 0, 0.022, 3.32);
  function button(geo, mat, x, z, k, h, y) {
    const m = add(device, geo, mat, x, (y === undefined ? TOP : y) + h / 2, z);
    m.userData = { key: k, y0: m.position.y, press: 0 };
    buttons.push(m);
    return m;
  }
  const decal = (cv, w, d, x, y, z) => { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); return add(device, g, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }), x, y, z); };
  // Reuse the former circle pad as a press-to-toggle optical-cover button.
  const PAD = { x: -5.85, z: -1.95 };
  add(device, new THREE.CylinderGeometry(1.14, 1.14, 0.05, 48), M.controlRim, PAD.x, TOP + 0.012, PAD.z);
  const padM = slide(prop(add(device, new THREE.CylinderGeometry(0.74, 0.8, 0.1, 48), M.controlKey, PAD.x, TOP + 0.055, PAD.z), () => {}), 0, -0.045, 0);
  padM.userData.act = () => { toggleDvdCover(); tap(padM); };
  // d-pad: pink cross with white tick marks
  const arm = new THREE.BoxGeometry(0.7, 0.2, 0.7), tick = new THREE.BoxGeometry(0.3, 0.012, 0.06), tickM = new THREE.MeshBasicMaterial({ color: 0xffffff });
  add(device, arm, M.controlAccent, -5.85, TOP + 0.1, 1.6);
  [['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]].forEach(([k, dx, dz]) => {
    const b = button(arm, M.controlAccent, -5.85 + dx * 0.7, 1.6 + dz * 0.7, k, 0.2);
    const t = new THREE.Mesh(tick, tickM); t.position.y = 0.107; if (dz) t.rotation.y = Math.PI / 2; b.add(t);
  });
  // face buttons: pink caps, white letters
  const cap = new THREE.CylinderGeometry(0.41, 0.44, 0.2, 36);
  [['a', 0.8, 0, 'A'], ['b', 0, 0.8, 'B'], ['x', 0, -0.8, 'X'], ['y', -0.8, 0, 'Y']].forEach(([k, dx, dz, letter]) => {
    const b = button(cap, M.controlAccent, 6.25 + dx, 0.15 + dz, k, 0.2);
    const lc = mk(64, 64), lx = lc.getContext('2d');
    lx.fillStyle = '#ffffff'; lx.font = `500 38px ${FONT}`; lx.textAlign = 'center'; lx.textBaseline = 'middle'; lx.fillText(letter, 32, 35);
    const lg = new THREE.PlaneGeometry(0.6, 0.6); lg.rotateX(-Math.PI / 2);
    const lm = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(lc), transparent: true, depthWrite: false }));
    lm.position.y = 0.104; b.add(lm);
  });
  // The old SELECT / HOME / START lettering strip has been removed; keyboard controls remain available.
  { // power button with its icon and label
    button(slab(0.74, 0.74, 0.12, 0.16, 0.03), M.controlKey, 5.25, 3.55, 'power', 0.12, TOP - 0.01); // press to shut the lid
    const c = mk(256, 64), x = c.getContext('2d');
    x.strokeStyle = x.fillStyle = '#ffffff'; x.lineWidth = 5; x.lineCap = 'round';
    // the icon sits at canvas x = 39, which is the middle of the button under it (the decal is wider than the button)
    x.beginPath(); x.arc(39, 34, 14, -Math.PI / 2 + 0.75, -Math.PI / 2 - 0.75 + Math.PI * 2); x.stroke();
    x.beginPath(); x.moveTo(39, 15); x.lineTo(39, 32); x.stroke();
    x.font = `600 25px ${FONT}`; x.fillText('POWER', 96, 42);
    decal(c, 2.3, 0.575, 6.05, TOP + 0.114, 3.55);
  }

  // ---- ports, switches and printed labels around the edges
  {
    const FZ = BD / 2, SX = BW3 / 2, HALF = Math.PI / 2, INK = '#d3ecf0';
    const blk = new THREE.MeshStandardMaterial({ color: 0x040506, roughness: 0.3, metalness: 0.4 });
    const box = (w, h, d, mat, x, y, z) => add(device, new THREE.BoxGeometry(w, h, d), mat, x, y, z);
    const wall = (cv, w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false })); m.position.set(x, y, z); m.rotation.y = ry; device.add(m); return m; };
    const text = (t, px) => { const c = mk(px, 64), x = c.getContext('2d'); x.fillStyle = INK; x.font = `600 30px ${FONT}`; x.textAlign = 'center'; x.fillText(t, px / 2, 43); return c; };
    const icon = (draw) => { const c = mk(64, 64), x = c.getContext('2d'); x.strokeStyle = x.fillStyle = INK; x.lineWidth = 5; x.lineCap = 'round'; draw(x); return c; };

    // front: headphone jack, two status LEDs with their icons, strap notches
    const jack = new THREE.CylinderGeometry(0.25, 0.25, 0.08, 36); jack.rotateX(HALF);
    // Headphone jack: click to plug in and play a piece of music, click again to unplug.
    // It plays through YouTube's own embedded player, shown as a small card, so the recording stays on its official upload.
    const TRACKS = [
      { id: 'Xd1qKLxp_HA', title: 'Valse des Adieux', by: 'Claudio Constantini' },
      { id: 'afIIY1elpBM', title: 'The Swan', by: 'Saint-Saëns · Yo-Yo Ma, Kathryn Stott', start: 3 },
      { id: 'noW9fM9vgJs', title: 'Cello Suite No. 1', by: 'Bach · Yo-Yo Ma' },
      { id: 'AhsLh1iQ_qo', title: 'Clair de lune', by: 'Debussy · Seong-Jin Cho' },
      { id: 'Wk7RrtEGDyo', title: 'Mia & Sebastian’s Theme', by: 'La La Land · Justin Hurwitz' },
    ];
    let trackN = 0;
    const cue = () => ({ videoId: TRACKS[trackN].id, startSeconds: TRACKS[trackN].start || 0 }); // `start` skips a track's quiet lead-in, in seconds
    // The player on the page is a small spinning disc with the track's cover on it, previous/next either side and the title under it.
    const showTrack = () => {
      const T = TRACKS[trackN]; music.title = T.title; music.by = T.by; music.p = 0;
      if (npEl) {
        npEl.querySelector('.np-disc').style.backgroundImage = 'url(https://i.ytimg.com/vi/' + T.id + '/mqdefault.jpg)';
        npEl.querySelector('.np-t').textContent = T.title; npEl.querySelector('.np-by').textContent = T.by;
      }
      drawTop();
    };
    const skip = (d) => { trackN = (trackN + d + TRACKS.length) % TRACKS.length; showTrack(); if (yt && yt.loadVideoById) yt.loadVideoById(cue()); };
    const plugG = new THREE.CylinderGeometry(0.1, 0.1, 0.5, 20); plugG.rotateX(HALF);
    const plug = add(device, plugG, new THREE.MeshStandardMaterial({ color: 0xc9ced4, roughness: 0.3, metalness: 0.8 }), 0, 0.36, FZ + 0.25);
    { const g = new THREE.CylinderGeometry(0.17, 0.2, 0.7, 20); g.rotateX(HALF); const grip = new THREE.Mesh(g, blk); grip.position.z = 0.55; plug.add(grip); // the plug's grip
      const path = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0.85), new THREE.Vector3(0, -0.1, 1.5), new THREE.Vector3(0.5, -0.9, 2.4), new THREE.Vector3(1.8, -2.4, 3.0), new THREE.Vector3(4.5, -5, 3.2), new THREE.Vector3(9, -9, 3.2), new THREE.Vector3(20, -18, 3.2), new THREE.Vector3(40, -34, 3.2)]); // long enough to always run off the page
      plug.add(new THREE.Mesh(new THREE.TubeGeometry(path, 96, 0.055, 10, false), blk)); }                                   // and its cable, trailing off the page
    slide(plug, 0.6, -0.5, 5.5); plug.userData.s.cur = plug.userData.s.tgt = 1; plug.visible = false; // starts unplugged, off to the front
    let yt = null, npEl = null, lastVol = -1, fadeT = 0, discA = 0, discT = 0;
    const dtDisc = () => { const n = performance.now(), d = Math.min(100, n - (discT || n)); discT = n; return d * 0.05; };
    const stopMusic = () => { plug.userData.s.tgt = 1; music.on = false; music.p = 0; if (yt && yt.destroy) yt.destroy(); yt = null; if (npEl) { npEl.remove(); npEl = null; } drawTop(); };
    const startMusic = () => {
      plug.userData.s.tgt = 0; plug.visible = true; music.on = true;
      music.paused = true;
      npEl = document.createElement('aside'); npEl.className = 'np paused';
      npEl.innerHTML = '<div class="np-row"><button data-d="-1" aria-label="Previous track"><svg viewBox="0 0 24 24"><path d="M6 5h2.4v14H6zM20 5v14L9.5 12z"/></svg></button>' +
        '<button class="np-disc" data-pp aria-label="Pause or play"></button>' +
        '<button data-d="1" aria-label="Next track"><svg viewBox="0 0 24 24"><path d="M15.600 5H18v14h-2.400zM4 5v14l10.500-7z"/></svg></button></div>' +
        '<p><span class="np-t"></span><span class="np-by"></span></p><button class="np-x" aria-label="Stop the music">Unplug</button><div class="np-yt"><div id="np-player"></div></div>';
      npEl.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
        if (b.dataset.d) skip(+b.dataset.d);
        else if (b.dataset.pp !== undefined) { if (yt && yt.getPlayerState) (yt.getPlayerState() === 1 ? yt.pauseVideo() : yt.playVideo()); }
        else stopMusic();
      }));
      document.body.appendChild(npEl); showTrack();
      const onState = (e) => {
        if (e.data === 0) { skip(1); return; }
        music.paused = e.data !== 1; discT = 0;
        if (npEl) npEl.classList.toggle('paused', music.paused);
      };
      const onErr = () => { if (npEl) npEl.querySelector('.np-by').textContent = location.protocol === 'file:' ? 'Needs the site served over http to play' : 'Could not load this track'; };
      const make = () => {
        if (!npEl) return;
        lastVol = -1; fadeT = performance.now();
        yt = new YT.Player('np-player', { width: 200, height: 200, videoId: TRACKS[trackN].id,
          playerVars: { autoplay: 1, playsinline: 1, rel: 0, controls: 0, disablekb: 1, fs: 0, iv_load_policy: 3 },
          events: { onReady: (e) => e.target.loadVideoById(cue()), onStateChange: onState, onError: onErr } });
      };
      if (window.YT && YT.Player) make();
      else { const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { if (prev) prev(); make(); };
        if (!document.getElementById('yt-api')) { const sc = document.createElement('script'); sc.id = 'yt-api'; sc.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(sc); } }
    };
    prop(add(device, jack, blk, 0, 0.36, FZ + 0.005), () => (music.on ? stopMusic() : startMusic()));
    prop(plug, stopMusic);
    tickers.push(() => {
      if (!music.on && plug.userData.s.cur > 0.97) plug.visible = false; // fully pulled out
      if (yt && yt.getDuration) { const d = yt.getDuration(); music.p = d ? yt.getCurrentTime() / d : 0; }
      if (npEl && !music.paused) { discA = (discA + dtDisc()) % 360; npEl.querySelector('.np-disc').style.transform = 'rotate(' + discA.toFixed(2) + 'deg)'; }
    });
    tickers.push(() => { // the volume slider on the left side sets the music's volume ("+" is toward the back)
      if (!yt || !yt.setVolume) return;
      const f = Math.min(1, (performance.now() - fadeT) / 3000), v = Math.round(100 * (1 - (vol.position.z - VZ[0]) / (VZ[1] - VZ[0])) * f * f); // starts silent and fades up, so plugging in never blasts anyone
      if (v !== lastVol) { lastVol = v; yt.setVolume(Math.max(0, Math.min(100, v))); }
    });
    add(device, new THREE.RingGeometry(0.12, 0.2, 32), M.accent, 0, 0.36, FZ + 0.047);
    add(device, new THREE.CircleGeometry(0.12, 24), new THREE.MeshBasicMaterial({ color: 0x000000 }), 0, 0.36, FZ + 0.048);
    box(0.2, 0.15, 0.05, new THREE.MeshBasicMaterial({ color: 0x69d7ff }), 3.9, 0.87, FZ - 0.045);   // power LED, lit
    const chargeLed = box(0.2, 0.15, 0.05, blk, 5.4, 0.87, FZ - 0.045);                               // charge LED, off until you plug in
    const amber = new THREE.MeshBasicMaterial({ color: 0xffa530 });
    wall(icon((x) => { x.beginPath(); x.arc(32, 35, 15, -HALF + 0.75, -HALF - 0.75 + Math.PI * 2); x.stroke(); x.beginPath(); x.moveTo(32, 14); x.lineTo(32, 33); x.stroke(); }), 0.36, 0.36, 3.9, 0.3, FZ + 0.004, 0);
    wall(icon((x) => { x.fillRect(22, 24, 20, 18); x.fillRect(25, 10, 4, 15); x.fillRect(35, 10, 4, 15); x.fillRect(30, 40, 4, 16); }), 0.36, 0.36, 5.4, 0.3, FZ + 0.004, 0);
    { // strap holes at the front corners: drawn as real openings, with the inside walls and floor of the hole visible in shadow
      const hc = mk(144, 60), hx = hc.getContext('2d');
      hx.fillStyle = '#03090b'; hx.fillRect(0, 0, 144, 60);                                                          // the dark back of the hole
      const fl = hx.createLinearGradient(0, 34, 0, 60); fl.addColorStop(0, '#0a3a45'); fl.addColorStop(1, '#1b7f93'); // its floor, catching a little light toward the opening
      hx.fillStyle = fl; hx.beginPath(); hx.moveTo(0, 60); hx.lineTo(22, 34); hx.lineTo(122, 34); hx.lineTo(144, 60); hx.closePath(); hx.fill();
      hx.fillStyle = '#0b3640'; hx.beginPath(); hx.moveTo(0, 0); hx.lineTo(22, 12); hx.lineTo(22, 34); hx.lineTo(0, 60); hx.closePath(); hx.fill();     // left wall
      hx.fillStyle = '#082a32'; hx.beginPath(); hx.moveTo(144, 0); hx.lineTo(122, 12); hx.lineTo(122, 34); hx.lineTo(144, 60); hx.closePath(); hx.fill(); // right wall
      hx.fillStyle = '#051c22'; hx.beginPath(); hx.moveTo(0, 0); hx.lineTo(144, 0); hx.lineTo(122, 12); hx.lineTo(22, 12); hx.closePath(); hx.fill();     // ceiling, in shadow
      hx.strokeStyle = 'rgba(160,235,245,.55)'; hx.lineWidth = 2; hx.strokeRect(1, 1, 142, 58);                       // the lit lip of the opening
      const hm = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(hc) });
      add(device, new THREE.PlaneGeometry(0.4, 0.17), hm, -7.0, 0.72, FZ + 0.004);                                     // both front holes rest on the seam between the two halves of the base
      add(device, new THREE.PlaneGeometry(0.4, 0.17), hm, 7.0, 0.72, FZ + 0.004);
      { const sideHole = add(device, new THREE.PlaneGeometry(0.4, 0.17), hm, SX + 0.004, 0.72, FZ - 0.75); sideHole.rotation.y = HALF; } // and its other opening, round the corner on the right side: a strap threads in one and out the other
    }  // the right-hand one sits lower: its bottom edge rests on the seam between the two halves of the base

    // left side: volume slider and a continuous shell panel
    box(0.05, 0.13, 1.3, blk, -SX + 0.045, 0.87, -1.7);
    // volume: grab the knob (or anywhere on the groove) and slide it. "+" is toward the back, as printed.
    const VZ = [-2.15, -1.25];
    const ridge = (m, out) => { for (const rz of [-0.11, 0, 0.11]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.035), M.dark); r.position.set(out * 0.04, 0, rz); m.add(r); } return m; }; // three grip ridges across a slider knob
    const vol = ridge(box(0.09, 0.2, 0.36, M.key, -SX + 0.03, 0.87, -1.7), -1); vol.position.z = VZ[0] + 0.7 * (VZ[1] - VZ[0]); // starts at 30%
    const vPlane = new THREE.Plane(), vN = new THREE.Vector3(), vP = new THREE.Vector3(), vHit = new THREE.Vector3();
    const volDrag = (e) => {
      const r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      device.updateWorldMatrix(true, false);
      vP.set(-SX, 0.87, -1.7); device.localToWorld(vP);
      vN.set(-1, 0, 0).transformDirection(device.matrixWorld);
      vPlane.setFromNormalAndCoplanarPoint(vN, vP);
      if (!ray.ray.intersectPlane(vPlane, vHit)) return;
      device.worldToLocal(vHit);
      vol.position.z = THREE.MathUtils.clamp(vHit.z, VZ[0], VZ[1]);
      toast('Volume ' + Math.round(((VZ[1] - vol.position.z) / (VZ[1] - VZ[0])) * 100) + '%');
    };
    prop(vol, () => {}).userData.drag = volDrag;
    prop(box(0.14, 0.36, 1.6, M.hit, -SX, 0.87, -1.7), () => {}).userData.drag = volDrag;
    wall(text('+   VOLUME   −', 320), 1.6, 0.32, -SX - 0.004, 0.3, -1.7, -HALF);
    // A flush shell panel closes the former SD card opening beside the volume slider.
    box(0.055, 0.5, 2.5, M.tray, -SX + 0.012, 0.32, 1.6);

    // right side: decorative wireless switch
    box(0.05, 0.13, 1.0, blk, SX - 0.045, 0.87, -1.7);
    ridge(box(0.09, 0.2, 0.32, M.key, SX - 0.03, 0.87, -1.9), 1);
    box(0.05, 0.1, 0.1, blk, SX - 0.02, 0.87, -2.62); // small wireless light
    { const wc = mk(360, 64), wx = wc.getContext('2d'); wx.fillStyle = '#e6d48a'; wx.font = `600 30px ${FONT}`; wx.textAlign = 'left'; wx.fillText('WIRELESS', 20, 43); // printed in pale yellow, with the Wi-Fi mark after it
      wx.strokeStyle = '#e6d48a'; wx.lineWidth = 4.5; wx.lineCap = 'round'; for (const r of [11, 21, 31]) { wx.beginPath(); wx.arc(331, 50, r, -Math.PI * 0.75, -Math.PI * 0.25); wx.stroke(); } wx.beginPath(); wx.arc(331, 50, 4.5, 0, 7); wx.fill(); // the Wi-Fi mark: a dot with three arcs fanning up from it
      wall(wc, 1.7, 0.3, SX + 0.004, 0.3, -1.85, HALF); }

    // back (seen from behind, left to right): R button, charging port, stylus, infrared window, strap hole, L button
    const BZ = -FZ, silver = new THREE.MeshStandardMaterial({ color: 0xa9b0b8, roughness: 0.35, metalness: 0.7 });
    const grey = new THREE.MeshStandardMaterial({ color: 0x3b4046, roughness: 0.5, metalness: 0.4 });
    const stripM = new THREE.MeshStandardMaterial({ color: 0x76736f, roughness: 0.36, metalness: 0.9 }); stripM.color.convertSRGBToLinear(); // dark, slightly warm gunmetal back plate
    box(10.9, 0.64, 0.06, stripM, 0, 0.29, BZ);                         // the back face of the metal plate, between the two bumpers
    box(10.9, 0.04, 0.08, blk, 0, 0.61, BZ);                            // shadow line under the hinge
    const gold = new THREE.MeshStandardMaterial({ color: 0xc9a44a, roughness: 0.35, metalness: 0.8 }); gold.color.convertSRGBToLinear();
    // right-hand end (next to R): strap hole, then the charging port between its two cradle contacts. All of them are
    // rounded openings in the upper part of the plate, each with a bright bevelled edge; the rating is stamped below the port.
    const bevM = new THREE.MeshStandardMaterial({ color: 0xb4b1ab, roughness: 0.28, metalness: 0.9 }); bevM.color.convertSRGBToLinear();
    const holeM = new THREE.MeshBasicMaterial({ color: 0x08090a });
    const flatB = (w, h, r, mat, x, y, dz) => add(device, new THREE.ShapeGeometry(roundRect(w, h, r), 10).rotateY(Math.PI), mat, x, y, BZ - dz); // a flat rounded shape on the back face
    const hole = (w, h, r, x, y) => { flatB(w + 0.07, h + 0.07, r + 0.03, bevM, x, y, 0.032); return flatB(w, h, r, holeM, x, y, 0.034); };
    const HY = 0.41; // the row of openings sits high on the plate
    for (const hx of [5.02, -5.02]) hole(0.3, 0.19, 0.07, hx, HY);                                                             // strap holes, one at each end
    for (const gx of [4.5, 3.24]) { hole(0.3, 0.25, 0.07, gx, HY); flatB(0.2, 0.15, 0.03, gold, gx, HY - 0.03, 0.036); }          // the two gold cradle contacts, sitting low in their holes
    { const port = hole(0.9, 0.33, 0.12, 3.87, HY);                                                                               // charging port: a wide rounded opening with the metal tongue inside
      prop(port, () => { const on = chargeLed.material !== amber; chargeLed.material = on ? amber : blk; toast(on ? 'Charging' : 'Unplugged'); });
      flatB(0.52, 0.07, 0.02, stripM, 3.87, HY + 0.02, 0.036); flatB(0.66, 0.04, 0.02, grey, 3.87, HY - 0.09, 0.036); }
    { const tc2 = mk(300, 64), tx3 = tc2.getContext('2d'); tx3.fillStyle = 'rgba(18,18,18,.82)'; tx3.font = `600 34px ${FONT}`; tx3.textAlign = 'center'; tx3.fillText('4.6V ⎓ IN', 150, 44);
      wall(tc2, 0.86, 0.184, 3.87, 0.12, BZ - 0.034, Math.PI); }
    // A continuous underside band closes the former game-card opening.
    { const sh = new THREE.Shape();
      sh.moveTo(-5.45, 0); sh.lineTo(5.45, 0); sh.lineTo(5.45, 0.95); sh.lineTo(-5.45, 0.95); sh.closePath();
      const bandG = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }); bandG.rotateX(HALF);
      add(device, bandG, stripM, 0, 0, BZ);
      box(10.7, 0.018, 0.025, grey, 0, -0.04, BZ + 0.92);
      for (const x of [-4.8, 4.8]) add(device, new THREE.CylinderGeometry(0.075, 0.075, 0.012, 20), bevM, x, -0.057, BZ + 0.52);
    }
    const sty = new THREE.CylinderGeometry(0.2, 0.2, 0.09, 28); sty.rotateX(HALF);
    { // stylus hole: an arch-shaped opening cut into the plate, rounded at the top, carrying on round the fold
      const as = new THREE.Shape(); as.moveTo(-0.23, -0.378); as.lineTo(-0.23, -0.1); as.absarc(0, -0.1, 0.23, Math.PI, 0, true); as.lineTo(0.23, -0.378); as.closePath(); // open right down to the fold
      add(device, new THREE.ShapeGeometry(as, 24).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: 0x050607 }), -2.65, 0.31, BZ - 0.034); // cut straight into the plate: no frame, no raised block
      const stepM = new THREE.MeshStandardMaterial({ color: 0x4f4d4a, roughness: 0.4, metalness: 0.85 }); stepM.color.convertSRGBToLinear();
      const rimL0 = new THREE.MeshStandardMaterial({ color: 0xa9a6a0, roughness: 0.3, metalness: 0.9 }); rimL0.color.convertSRGBToLinear();
      { const dn = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.02, 0.46), new THREE.MeshBasicMaterial({ color: 0x050607 })); dn.position.set(-2.65, -0.042, BZ + 0.185); device.add(dn); } // the same hole carrying on round the fold, seen from underneath
      box(0.46, 0.02, 0.06, stepM, -2.65, -0.045, BZ + 0.385);                                           // the step at its inner end
    }
    const rod = new THREE.CylinderGeometry(0.11, 0.09, 3.2, 20); rod.rotateX(HALF);
    const stylus = slide(add(device, rod, silver, -2.65, 0.31, BZ + 1.62), 0, 0, -1.5); // stowed, only its cap shows, flush with the back
    const cap = new THREE.CylinderGeometry(0.15, 0.15, 0.1, 24); cap.rotateX(HALF);
    { const capM = new THREE.Mesh(cap, blk); capM.position.z = -1.6; stylus.add(capM); }                // the black grip cap on the end you pull
    prop(stylus, () => toast(flip(stylus) ? 'Stylus out. A mouse works on the display too.' : 'Stylus stowed'));
    box(1.0, 0.32, 0.03, M.gloss, -3.95, 0.31, BZ - 0.035); // decorative infrared window, by L
    const bump = M.tray; // the bumpers are the lighter, glossier teal of the lower shell
    { // underside: screws along the back edge, a wordmark, small print, a serial label, the battery cover seam, rubber feet
      const c = mk(1520, 840), x = c.getContext('2d'), INKP = 'rgba(214,240,244,.92)';
      x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = 3; rr(x, 34, 118, 1452, 690, 26); x.stroke();
      x.fillStyle = INKP; x.textAlign = 'center';
      x.strokeStyle = INKP; x.lineWidth = 2.5; rr(x, 747, 132, 26, 24, 3); x.stroke(); x.beginPath(); x.moveTo(753, 132); x.lineTo(753, 124); x.lineTo(767, 124); x.lineTo(767, 132); x.stroke();
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = INKP; x.font = `700 80px ${FONT}`; x.fillText('作品集', 760, 463);
      // serial label. The stripes are a real Code 128 barcode: a scanner reads a hidden message, not the serial printed under it.
      rr(x, 560, 700, 400, 70, 6); x.fillStyle = '#f2f3f5'; x.fill();
      let coded = false;
      if (window.JsBarcode) { try { const bcv = mk(10, 10); window.JsBarcode(bcv, 'I <3 JAVA', { format: 'CODE128', displayValue: false, width: 2, height: 30, margin: 0, background: '#f2f3f5', lineColor: '#2a2d33' });
        x.imageSmoothingEnabled = false; x.drawImage(bcv, Math.round(760 - bcv.width / 2), 710); x.imageSmoothingEnabled = true; coded = true; } catch (err) { /* fall back to plain stripes */ } } // centred, with clear space either side: scanners need that margin
      if (!coded) { x.fillStyle = '#2a2d33'; for (let q = 0; q < 46; q++) x.fillRect(578 + q * 7.9, 710, q % 3 ? 3 : 5, 30); }
      x.fillStyle = 'rgba(0,0,0,.45)'; [[70, 776], [1450, 776]].forEach(([fx, fy]) => { rr(x, fx - 26, fy - 10, 52, 20, 8); x.fill(); });
      const g = new THREE.PlaneGeometry(15.2, 8.4); g.rotateX(HALF); g.rotateY(Math.PI); // faces down, top of the print toward the hinge
      // The back cover is its own part, held on by four screws. Click each screw to take it out; with all four out the
      // console separates into the shell, midframe and back cover.
      const plate = new THREE.Group(); device.add(plate);
      const plateM = new THREE.Mesh(slab(15.3, 7.6, 0.07, 0.5, 0.02), M.tray); plateM.position.set(0, -0.04, 0.35); plate.add(plateM); solids.push(plateM);
      const dec = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); dec.position.y = -0.079; plate.add(dec);
      { const cv2 = mk(1530, 760), q = cv2.getContext('2d'); q.fillStyle = '#9aa1a9'; rr(q, 20, 20, 1490, 720, 44); q.fill(); // inside of the cover: a grey steel plate with ribs and a foil patch
        q.strokeStyle = 'rgba(0,0,0,.2)'; q.lineWidth = 4; for (let n = 0; n < 9; n++) { q.beginPath(); q.moveTo(80 + n * 170, 60); q.lineTo(80 + n * 170, 700); q.stroke(); } for (let n = 0; n < 4; n++) { q.beginPath(); q.moveTo(60, 120 + n * 170); q.lineTo(1470, 120 + n * 170); q.stroke(); }
        q.fillStyle = '#3b4046'; q.fillRect(820, 250, 560, 330); q.fillStyle = '#c9ced4'; q.font = `600 20px ui-monospace, Menlo, monospace`; q.fillText('BATTERY BAY   PI-BATT-003', 846, 290); q.fillText('COVER  PC+ABS  1.2t   STEEL 0.4t', 90, 100);
        [[60, 60], [1470, 60], [60, 700], [1470, 700]].forEach(([a, b]) => { q.fillStyle = '#c9a44a'; q.beginPath(); q.arc(a, b, 16, 0, 7); q.fill(); q.fillStyle = '#23262b'; q.beginPath(); q.arc(a, b, 7, 0, 7); q.fill(); });
        const ug = new THREE.PlaneGeometry(15.3, 7.6); ug.rotateX(-HALF); const tx2 = new THREE.CanvasTexture(cv2); tx2.encoding = THREE.sRGBEncoding; const um = new THREE.Mesh(ug, new THREE.MeshBasicMaterial({ map: tx2, transparent: true })); um.position.set(0, -0.004, 0.35); plate.add(um); }
      const down = (w, d) => { const pg = new THREE.PlaneGeometry(w, d); pg.rotateX(HALF); pg.rotateY(Math.PI); return pg; }; // a flat face looking down, print reading the same way as the cover
      { // the inside of the shell, seen once the cover is off: moulded ribs, screw bosses, and a bay marked out for every part
        const cv2 = mk(1460, 700), q = cv2.getContext('2d'), X = (wx) => (0.5 - wx / 14.6) * 1460, Z = (wz) => ((wz - 0.35) / 7.0 + 0.5) * 700, SC = 100;
        const bay = (x0, z0, x1, z1, label, fill) => { const a = Math.min(X(x0), X(x1)), b = Math.min(Z(z0), Z(z1)), w = Math.abs(X(x1) - X(x0)), h = Math.abs(Z(z1) - Z(z0)); if (fill) { q.fillStyle = fill; q.fillRect(a, b, w, h); } q.strokeStyle = 'rgba(190,200,210,.55)'; q.lineWidth = 2; q.strokeRect(a, b, w, h); q.strokeStyle = 'rgba(0,0,0,.5)'; q.strokeRect(a + 3, b + 3, w - 6, h - 6); if (label) { q.fillStyle = 'rgba(200,210,220,.8)'; q.font = '600 13px ui-monospace, Menlo, monospace'; q.fillText(label, a + 10, b + 20); } };
        q.fillStyle = '#1d2025'; q.fillRect(0, 0, 1460, 700);
        q.strokeStyle = 'rgba(255,255,255,.055)'; q.lineWidth = 2; for (let n = 0; n < 60; n++) { q.beginPath(); q.moveTo(n * 26, 0); q.lineTo(n * 26, 700); q.stroke(); } for (let n = 0; n < 28; n++) { q.beginPath(); q.moveTo(0, n * 26); q.lineTo(1460, n * 26); q.stroke(); } // rib grid
        q.strokeStyle = 'rgba(120,130,140,.9)'; q.lineWidth = 6; q.strokeRect(8, 8, 1444, 684);                                                            // the shell's inner lip
        bay(-4.1, -3.1, 4.1, 2.65, 'DVD DRIVE BAY  8.2 x 6.2', '#15171b');
        bay(0.3, -0.75, 6.3, 2.75, 'BATT BAY  PI-BATT-003', '#22262c');
        bay(-2.35, -3.1, 2.35, -1.0, 'SLOT-1', '#2a2e35');
        q.strokeStyle = 'rgba(190,200,210,.55)'; q.lineWidth = 2;
        q.beginPath(); q.arc(X(-5.85), Z(-0.6), 1.05 * SC, 0, 7); q.stroke(); q.beginPath(); q.arc(X(-5.85), Z(-0.6), 0.75 * SC, 0, 7); q.stroke();               // circle pad well
        { const c = 0.4 * SC, L = 1.15 * SC, x0 = X(-5.85), z0 = Z(2.0); q.beginPath(); [[-c, -L], [c, -L], [c, -c], [L, -c], [L, c], [c, c], [c, L], [-c, L], [-c, c], [-L, c], [-L, -c], [-c, -c]].forEach(([a, b], n) => (n ? q.lineTo(x0 + a, z0 + b) : q.moveTo(x0 + a, z0 + b))); q.closePath(); q.stroke(); } // D-pad well
        [[0.8, 0], [0, 0.8], [0, -0.8], [-0.8, 0]].forEach(([ax, az]) => { q.beginPath(); q.arc(X(6.25 + ax), Z(0.15 + az), 0.5 * SC, 0, 7); q.stroke(); q.beginPath(); q.arc(X(6.25 + ax), Z(0.15 + az), 0.2 * SC, 0, 7); q.stroke(); });
        [-2.4, 0, 2.4].forEach((bx3) => q.strokeRect(X(bx3 + 0.9), Z(2.95), 1.8 * SC, 0.5 * SC));
        [[-7.0, -2.9], [7.0, -2.9], [-7.0, 3.6], [7.0, 3.6], [-4.6, -2.9], [4.6, -2.9], [6.5, -3.0], [4.3, -3.0], [-4.3, -3.0], [-6.5, -3.0], [0, 3.6]].forEach(([bx3, bz3]) => { q.fillStyle = '#3a3f46'; q.beginPath(); q.arc(X(bx3), Z(bz3), 20, 0, 7); q.fill(); q.fillStyle = '#c9a44a'; q.beginPath(); q.arc(X(bx3), Z(bz3), 12, 0, 7); q.fill(); q.fillStyle = '#0c0e10'; q.beginPath(); q.arc(X(bx3), Z(bz3), 5, 0, 7); q.fill(); }); // bosses with brass inserts
        q.fillStyle = 'rgba(200,210,220,.8)'; q.font = '600 13px ui-monospace, Menlo, monospace';
        q.fillText('PI-CTR-UPR   >PC+ABS<   CAV 2   2026-11', 960, 676); q.fillText('EMI COAT  Cu/Ni', 40, 676); q.fillText('CPAD', X(-5.85) - 18, Z(-0.6) + 4); q.fillText('DPAD', X(-5.85) - 18, Z(2.0) + 4); q.fillText('A B X Y', X(6.25) - 30, Z(0.15) + 4);
        for (let n = 0; n < 2; n++) { const cx = 60 + n * 70, cy = 60; q.strokeStyle = 'rgba(200,210,220,.7)'; q.lineWidth = 1.5; q.beginPath(); q.arc(cx, cy, 24, 0, 7); q.stroke(); for (let k = 0; k < 12; k++) { const an = k * Math.PI / 6; q.beginPath(); q.moveTo(cx + Math.cos(an) * 18, cy + Math.sin(an) * 18); q.lineTo(cx + Math.cos(an) * 24, cy + Math.sin(an) * 24); q.stroke(); } q.beginPath(); q.moveTo(cx, cy); q.lineTo(cx + 12, cy - 10); q.stroke(); } // mould date clocks
        const tx2 = new THREE.CanvasTexture(cv2); tx2.encoding = THREE.sRGBEncoding; tx2.anisotropy = renderer.capabilities.getMaxAnisotropy();
        add(device, down(14.6, 7.0), new THREE.MeshBasicMaterial({ map: tx2 }), 0, -0.003, 0.35); }
      // ---- what is inside. All of it sits hidden in the shell until the cover comes off.
      const std = (c, r, m) => { const mt = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }); mt.color.convertSRGBToLinear(); return mt; };
      const steel = std(0xb9c0c8, 0.34, 0.9), chipM = std(0x15181c, 0.5, 0.2), rubber = std(0xd9dde2, 0.8, 0);
      const part = (x, y, z) => { const gp = new THREE.Group(); gp.position.set(x, y, z); device.add(gp); gp.userData.y0 = y; return gp; };
      const put = (gp, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); gp.add(m); solids.push(m); return m; };
      const face = (gp, w, d, cvs, y, x, z) => { const tx = new THREE.CanvasTexture(cvs); tx.encoding = THREE.sRGBEncoding; tx.anisotropy = renderer.capabilities.getMaxAnisotropy(); const m = new THREE.Mesh(down(w, d), new THREE.MeshBasicMaterial({ map: tx, transparent: true })); m.position.set(x || 0, y, z || 0); gp.add(m); return tx; };
      const mono = (c2, w, sz) => { c2.font = `${w} ${sz}px ui-monospace, "SF Mono", Menlo, monospace`; };
      // the same, for the side of a part that faces up (seen when you look at the stack from above)
      const faceUp = (gp, w, d, cvs, y, x, z) => { const tx = new THREE.CanvasTexture(cvs); tx.encoding = THREE.sRGBEncoding; tx.anisotropy = renderer.capabilities.getMaxAnisotropy(); const ug = new THREE.PlaneGeometry(w, d); ug.rotateX(-HALF); const m = new THREE.Mesh(ug, new THREE.MeshBasicMaterial({ map: tx, transparent: true })); m.position.set(x || 0, y, z || 0); gp.add(m); return tx; };

      // 3. midframe: the black plastic frame everything mounts to, with openings for the screen, pad and buttons
      const shield = part(0, 0.86, 0);
      { const sh = new THREE.Shape(); const W2 = 7.4, D2 = 4.1; sh.moveTo(-W2 + 0.4, -D2); sh.lineTo(W2 - 0.4, -D2); sh.quadraticCurveTo(W2, -D2, W2, -D2 + 0.4); sh.lineTo(W2, D2 - 0.4); sh.quadraticCurveTo(W2, D2, W2 - 0.4, D2); sh.lineTo(-W2 + 0.4, D2); sh.quadraticCurveTo(-W2, D2, -W2, D2 - 0.4); sh.lineTo(-W2, -D2 + 0.4); sh.quadraticCurveTo(-W2, -D2, -W2 + 0.4, -D2);
        const hole = (pts) => { const h = new THREE.Path(); pts.forEach(([a, b], n) => (n ? h.lineTo(a, b) : h.moveTo(a, b))); h.closePath(); sh.holes.push(h); };
        const circ = (cx, cz, r) => { const h = new THREE.Path(); h.absarc(cx, cz, r, 0, Math.PI * 2, true); sh.holes.push(h); };
        hole([[-3.9, -3.45], [3.9, -3.45], [3.9, 2.45], [-3.9, 2.45]]);                                                             // DVD tray opening
        circ(-5.85, -0.6, 1.02);                                                                                                    // circle pad
        { const c = 0.36, L = 1.08, x0 = -5.85, z0 = 2.0; hole([[x0 - c, z0 - L], [x0 + c, z0 - L], [x0 + c, z0 - c], [x0 + L, z0 - c], [x0 + L, z0 + c], [x0 + c, z0 + c], [x0 + c, z0 + L], [x0 - c, z0 + L], [x0 - c, z0 + c], [x0 - L, z0 + c], [x0 - L, z0 - c], [x0 - c, z0 - c]]); } // D-pad
        [[0.8, 0], [0, 0.8], [0, -0.8], [-0.8, 0]].forEach(([ax, az]) => circ(6.25 + ax, 0.15 + az, 0.5));                      // A B X Y
        [-2.4, 0, 2.4].forEach((bx3) => hole([[bx3 - 0.85, 3.0], [bx3 + 0.85, 3.0], [bx3 + 0.85, 3.4], [bx3 - 0.85, 3.4]]));          // SELECT HOME START
        circ(5.25, 3.55, 0.3);                                                                                                      // power
        const fg = new THREE.ExtrudeGeometry(sh, { depth: 0.24, bevelEnabled: false, curveSegments: 20 }); fg.rotateX(HALF); fg.translate(0, 0.12, 0);
        put(shield, fg, std(0x191b1f, 0.72, 0.05), 0, 0, 0);
        [1, -1].forEach((side) => { // side: 1 = the face that looks down, -1 = up
          const cv2 = mk(1480, 820), q = cv2.getContext('2d'), X = (wx) => (0.5 - side * wx / 14.8) * 1480, Z = (wz) => (wz / 8.2 + 0.5) * 820;
          q.strokeStyle = 'rgba(255,255,255,.16)'; q.lineWidth = 3;
          [[-7.2, -3.9, -4.2, -3.9], [-7.2, 3.9, 7.2, 3.9], [4.2, -3.9, 7.2, -3.9], [-7.2, -3.9, -7.2, 3.9], [7.2, -3.9, 7.2, 3.9], [-4.4, -3.6, -4.4, 2.7], [4.4, -3.6, 4.4, 2.7], [-4.4, 2.7, 4.4, 2.7]].forEach(([a, b, c2, d]) => { q.beginPath(); q.moveTo(X(a), Z(b)); q.lineTo(X(c2), Z(d)); q.stroke(); }); // ribs
          q.lineWidth = 2; q.beginPath(); q.arc(X(-5.85), Z(-0.6), 118, 0, 7); q.stroke(); [[0.8, 0], [0, 0.8], [0, -0.8], [-0.8, 0]].forEach(([ax, az]) => { q.beginPath(); q.arc(X(6.25 + ax), Z(0.15 + az), 62, 0, 7); q.stroke(); });
          for (let n = 0; n < 14; n++) { q.fillStyle = 'rgba(255,255,255,.2)'; q.fillRect(X(-4.2 + n * 0.62) - 14, Z(-3.82), 28, 10); }                                 // snap-fit clips along the hinge edge
          q.fillStyle = 'rgba(215,220,226,.82)'; q.font = '600 14px ui-monospace, Menlo, monospace';
          q.fillText(side > 0 ? 'PI-CTR-MID  >ABS-GF20<  CAV 1' : 'PI-CTR-MID  TOP', X(side > 0 ? 7.0 : -7.0), Z(3.72)); q.fillText('CPAD', X(side > 0 ? -5.4 : -6.3), Z(0.72)); q.fillText('DPAD', X(side > 0 ? -5.4 : -6.3), Z(3.42)); q.fillText('ABXY', X(side > 0 ? 6.3 : 5.4), Z(1.9)); q.fillText('DVD BAY  7.8 x 5.9', X(side > 0 ? 3.7 : -3.7), Z(-3.6));
          (side > 0 ? face : faceUp)(shield, 14.8, 8.2, cv2, side > 0 ? -0.125 : 0.125);
        });
        for (const [rx, rz] of [[-7.0, -3.7], [7.0, -3.7], [-7.0, 3.7], [7.0, 3.7], [-4.6, -3.7], [4.6, -3.7]]) put(shield, new THREE.CylinderGeometry(0.16, 0.16, 0.34, 14), std(0xc9a44a, 0.35, 0.8), rx, 0, rz); } // brass screw bosses

      // 4. mainboard: an L-shaped board that wraps round the battery bay. U1 to U10 are the stack.
      const pcb = part(0, 0.72, 0.35);
      const b2w = (bx3, by3) => [-(bx3 / 1400 - 0.5) * 14, (by3 / 680 - 0.5) * 6.8];                   // board pixel -> position on the board
      { const sh = new THREE.Shape(); [[-7, -3.4], [7, -3.4], [7, -1.0], [0.2, -1.0], [0.2, 3.4], [-7, 3.4]].forEach(([a, b], n) => (n ? sh.lineTo(a, b) : sh.moveTo(a, b))); sh.closePath();
        const bg2 = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }); bg2.rotateX(HALF); bg2.translate(0, 0.04, 0); put(pcb, bg2, std(0x1e8f52, 0.55, 0.05), 0, 0, 0); }
      const pcv = mk(1400, 680), px = pcv.getContext('2d'), pcbTex = face(pcb, 14.0, 6.8, pcv, -0.045);
      { const cv2 = mk(1400, 680), q = cv2.getContext('2d'); q.fillStyle = '#1e8f52'; q.fillRect(0, 0, 1400, 240); q.fillRect(0, 240, 714, 440); // top side (mirrored outline: the bay is on the right from above)
        q.save(); q.beginPath(); q.rect(0, 0, 1400, 240); q.rect(0, 240, 714, 440); q.clip();
        q.strokeStyle = 'rgba(210,245,190,.34)'; q.lineWidth = 2.2; for (let n = 0; n < 14; n++) { q.beginPath(); q.moveTo(20 + n * 10, 660); q.lineTo(20 + n * 10, 40 + n * 13); q.lineTo(1380, 40 + n * 13); q.stroke(); }
        q.fillStyle = 'rgba(210,245,190,.55)'; for (let n = 0; n < 150; n++) { q.beginPath(); q.arc(20 + (n * 89) % 1360, 20 + (n * 67) % 640, 3.2, 0, 7); q.fill(); }
        [[90, 330, 250, 150, 'CN1  DVD'], [400, 300, 250, 130, 'CN2  SPINDLE'], [90, 520, 300, 110, 'CN3  INPUT'], [760, 60, 300, 130, 'CN4  CARD'], [1120, 60, 220, 130, 'CN5  LID']].forEach(([a, b, w, h, t2]) => { q.fillStyle = '#e8e3d4'; q.fillRect(a, b, w, h); q.fillStyle = '#d9b450'; for (let n = 0; n < Math.floor(w / 14) - 1; n++) q.fillRect(a + 8 + n * 14, b + h - 26, 7, 20); q.fillStyle = '#2b3036'; mono(q, 700, 15); q.fillText(t2, a + 10, b + 24); });
        [[460, 80], [620, 80], [460, 500], [600, 560]].forEach(([a, b], n) => { q.fillStyle = '#15181c'; q.fillRect(a, b, 110, 110); q.fillStyle = '#aeb5bd'; mono(q, 600, 13); q.fillText('IC' + (n + 1), a + 10, b + 24); });
        q.fillStyle = 'rgba(240,250,240,.92)'; mono(q, 600, 14); q.fillText('PI-MB-2026 REV4  TOP', 40, 664); for (let n = 0; n < 12; n++) q.fillText('TP' + (n + 1), 60 + n * 52, 236);
        q.fillStyle = '#c9a44a'; for (let n = 0; n < 12; n++) { q.beginPath(); q.arc(72 + n * 52, 212, 7, 0, 7); q.fill(); }
        q.restore(); faceUp(pcb, 14.0, 6.8, cv2, 0.085);
        put(pcb, new THREE.BoxGeometry(2.3, 0.2, 1.5), steel, -4.4, 0.18, -2.4); put(pcb, new THREE.BoxGeometry(1.7, 0.2, 1.3), steel, 2.9, 0.18, -2.4); put(pcb, new THREE.BoxGeometry(1.2, 0.18, 1.2), chipM, -1.2, 0.17, 1.8); } // shield cans and one more IC on top
      const CHIPS = [['t_ts', 'TypeScript'], ['t_react', 'React'], ['t_rails', 'Rails'], ['t_graphql', 'GraphQL'], ['t_go', 'Go'], ['t_aws', 'AWS'], ['t_unity', 'Unity'], ['t_csharp', 'C#'], ['t_python', 'Python'], ['t_java', 'Java']];
      const chipAt = (n) => (n < 6 ? [130 + n * 205, 128] : [800 + ((n - 6) % 2) * 190, 345 + Math.floor((n - 6) / 2) * 200]);
      const chipFaces = CHIPS.map(([k, name], n) => {
        const [bx3, by3] = chipAt(n), [wx2, wz2] = b2w(bx3, by3);
        put(pcb, new THREE.BoxGeometry(1.25, 0.17, 1.25), chipM, wx2, -0.125, wz2);
        const cv2 = mk(150, 150); return { cv2, k, name, n, tx: face(pcb, 1.25, 1.25, cv2, -0.213, wx2, wz2) };
      });
      { const capM = std(0xb08d57, 0.45, 0.4), canM = std(0x2a2f36, 0.4, 0.5);                           // passives: capacitors, inductors, a crystal, two shield cans
        for (let n = 0; n < 15; n++) { const [wx2, wz2] = b2w(60 + n * 44, 224); put(pcb, new THREE.CylinderGeometry(0.09, 0.09, 0.2, 12), capM, wx2, -0.14, wz2); }
        for (let n = 0; n < 9; n++) { const [wx2, wz2] = b2w(712, 270 + n * 44); put(pcb, new THREE.CylinderGeometry(0.09, 0.09, 0.2, 12), capM, wx2, -0.14, wz2); }
        for (let n = 0; n < 4; n++) { const [wx2, wz2] = b2w(1290 + (n % 2) * 62, 90 + Math.floor(n / 2) * 76); put(pcb, new THREE.BoxGeometry(0.4, 0.2, 0.4), canM, wx2, -0.14, wz2); }
        { const [wx2, wz2] = b2w(905, 646); put(pcb, new THREE.BoxGeometry(0.7, 0.14, 0.3), steel, wx2, -0.11, wz2); } }
      function drawBoard() {
        px.clearRect(0, 0, 1400, 680); px.fillStyle = '#1e8f52'; px.fillRect(0, 0, 1400, 240); px.fillRect(680, 240, 720, 440);
        px.save(); px.beginPath(); px.rect(0, 0, 1400, 240); px.rect(680, 240, 720, 440); px.clip();
        px.strokeStyle = 'rgba(210,245,190,.34)'; px.lineWidth = 2.2; // traces
        for (let q = 0; q < 9; q++) { px.beginPath(); px.moveTo(20, 50 + q * 22); px.lineTo(1380 - q * 12, 50 + q * 22); px.lineTo(1380 - q * 12, 660 - q * 9); px.stroke(); }
        for (let n = 0; n < 10; n++) { const [cx, cy] = chipAt(n); for (let q = -3; q <= 3; q++) { px.beginPath(); px.moveTo(cx + q * 14, cy); px.lineTo(cx + q * 14, cy + 96 + q * 3); px.lineTo(cx + q * 14 + (n % 2 ? 50 : -50), cy + 96 + q * 3); px.stroke(); } }
        px.fillStyle = 'rgba(210,245,190,.55)'; for (let q = 0; q < 140; q++) { px.beginPath(); px.arc(20 + (q * 97) % 1360, 20 + (q * 61) % 640, 3.2, 0, 7); px.fill(); } // vias
        px.fillStyle = '#d9b450'; for (let q = 0; q < 40; q++) px.fillRect(180 + q * 26, 6, 15, 26);                                                                        // edge connector
        [[30, 30], [1370, 30], [30, 210], [710, 650], [1370, 650]].forEach(([hx, hy]) => { px.fillStyle = '#c9a44a'; px.beginPath(); px.arc(hx, hy, 18, 0, 7); px.fill(); px.fillStyle = '#04100b'; px.beginPath(); px.arc(hx, hy, 8, 0, 7); px.fill(); });
        px.fillStyle = 'rgba(240,250,240,.92)'; mono(px, 600, 14);                                                                                                         // silkscreen
        CHIPS.forEach(([, name], n) => { const [cx, cy] = chipAt(n); px.fillText('U' + (n + 1) + ' ' + name.toUpperCase(), cx - 62, cy - 70); px.strokeStyle = 'rgba(240,250,240,.7)'; px.lineWidth = 1.5; px.strokeRect(cx - 68, cy - 66, 136, 132); });
        px.fillText('PI-MB-2026 REV4  6L FR-4', 730, 664); for (let n = 0; n < 15; n++) px.fillText('C' + (n + 1), 50 + n * 44, 206);
        px.strokeStyle = 'rgba(240,250,240,.7)'; px.strokeRect(1150, 258, 232, 196); px.strokeRect(1150, 468, 232, 196); px.fillText('J5 WLAN', 1156, 252); px.fillText('J4 SD', 1156, 462);
        px.restore(); pcbTex.needsUpdate = true;
        chipFaces.forEach((cf) => { const q = cf.cv2.getContext('2d'); q.fillStyle = '#15181c'; q.fillRect(0, 0, 150, 150); const g2 = pic(cf.k); if (g2) fitPic(q, g2, 75, 64, 88, 88); q.fillStyle = '#aeb5bd'; mono(q, 600, 13); q.textAlign = 'center'; q.fillText('U' + (cf.n + 1) + ' ' + cf.name.toUpperCase(), 75, 136); q.beginPath(); q.arc(14, 14, 5, 0, 7); q.fill(); cf.tx.needsUpdate = true; });
      }
      // 5. wireless daughterboard, 6. SD reader: both plug into the mainboard
      const wl = new THREE.Group(), sdr = new THREE.Group(); { const [wx2, wz2] = b2w(1266, 356), [sx3, sz3] = b2w(1266, 566); wl.position.set(wx2, -0.1, wz2); sdr.position.set(sx3, -0.1, sz3); pcb.add(wl); pcb.add(sdr); }
      put(wl, new THREE.BoxGeometry(2.2, 0.06, 1.8), std(0x1d4e89, 0.6, 0), 0, 0, 0); put(wl, new THREE.BoxGeometry(1.1, 0.16, 0.9), steel, 0.4, -0.1, 0.3);
      { const cv2 = mk(240, 260), q = cv2.getContext('2d'); q.fillStyle = '#1d4e89'; q.fillRect(0, 0, 240, 260); q.strokeStyle = '#d9b450'; q.lineWidth = 5; q.beginPath(); for (let n = 0; n < 7; n++) { q.lineTo(20 + n * 30, 22); q.lineTo(20 + n * 30, 62); q.lineTo(35 + n * 30, 62); q.lineTo(35 + n * 30, 22); } q.stroke();
        q.fillStyle = '#dfe8f5'; mono(q, 600, 14); q.fillText('WLAN  2.4GHz', 14, 92); q.fillText('802.11 b/g', 14, 110); q.fillText('ANT1', 180, 92); face(wl, 2.2, 1.8, cv2, -0.035); }
      put(sdr, new THREE.BoxGeometry(2.2, 0.22, 1.8), steel, 0, -0.1, 0);
      { const cv2 = mk(240, 270), q = cv2.getContext('2d'); q.fillStyle = '#b3bac2'; q.fillRect(0, 0, 240, 270); q.strokeStyle = '#6d747c'; q.lineWidth = 3; q.strokeRect(14, 14, 212, 242); q.strokeRect(30, 150, 180, 90);
        q.fillStyle = '#3d4249'; mono(q, 700, 16); q.fillText('J4  SD', 30, 50); mono(q, 500, 13); q.fillText('PUSH-PUSH', 30, 72); q.fillText('10 PROJECTS', 30, 92); q.fillStyle = '#d9b450'; for (let n = 0; n < 9; n++) q.fillRect(36 + n * 19, 120, 11, 22); face(sdr, 2.2, 1.8, cv2, -0.215); }
      // 7. card reader and the input modules that sit under the buttons
      const inp = part(0, 0.5, 0);
      put(inp, new THREE.BoxGeometry(4.7, 0.28, 3.5), steel, 0, 0, -2.3);
      { const cv2 = mk(470, 350), q = cv2.getContext('2d'); q.fillStyle = '#b3bac2'; q.fillRect(0, 0, 470, 350); q.strokeStyle = '#6d747c'; q.lineWidth = 3; q.strokeRect(16, 16, 438, 318); for (let n = 0; n < 5; n++) q.strokeRect(50 + n * 78, 200, 50, 110);
        q.fillStyle = '#3d4249'; mono(q, 700, 20); q.fillText('SLOT-1  CARD READER', 40, 62); mono(q, 500, 15); q.fillText('17P  DETECT SW  EJECT SPRING', 40, 90); q.fillText('LOADED: PORTFOLIO', 40, 112); q.fillStyle = '#d9b450'; for (let n = 0; n < 17; n++) q.fillRect(44 + n * 23, 140, 13, 34); face(inp, 4.7, 3.5, cv2, -0.145, 0, -2.3); faceUp(inp, 4.7, 3.5, cv2, 0.145, 0, -2.3); }
      put(inp, new THREE.CylinderGeometry(0.95, 0.95, 0.26, 32), chipM, -5.85, 0, -0.6); put(inp, new THREE.CylinderGeometry(0.3, 0.3, 0.2, 20), steel, -5.85, -0.2, -0.6); put(inp, new THREE.BoxGeometry(1.3, 0.05, 2.3), std(0x0f5a3c, 0.6, 0), -5.85, 0.12, -0.6); // circle pad module
      put(inp, new THREE.BoxGeometry(2.0, 0.14, 0.62), chipM, -5.85, 0, 2.0); put(inp, new THREE.BoxGeometry(0.62, 0.14, 2.0), chipM, -5.85, 0, 2.0);                                                                                                      // D-pad membrane
      [[0.8, 0], [0, 0.8], [0, -0.8], [-0.8, 0]].forEach(([ax, az]) => put(inp, new THREE.CylinderGeometry(0.42, 0.46, 0.12, 24), rubber, 6.25 + ax, 0, 0.15 + az));                                                                                    // A B X Y domes
      put(inp, new THREE.BoxGeometry(6.9, 0.07, 0.56), rubber, 0, 0, 3.2);                                                                                                                                                                                 // SELECT HOME START strip
      // 8. battery
      const batt = part(3.3, 0.3, 1.0);
      put(batt, slab(5.8, 3.5, 0.46, 0.18, 0.05), std(0x2b3036, 0.5, 0.3), 0, 0, 0);
      { const cv2 = mk(580, 350), q = cv2.getContext('2d'); q.fillStyle = '#e9ecef'; rr(q, 24, 24, 532, 302, 14); q.fill();
        q.fillStyle = '#23262b'; mono(q, 700, 34); q.fillText('Li-ion  PI-BATT-003', 48, 86); mono(q, 500, 21); q.fillStyle = '#4c535b';
        ['3.7 V   1300 mAh   4.8 Wh', '1S1P  prismatic  PCM on board', 'Charge 4.2 V CC/CV  0 to 45 C', 'Recharged at hackathons.'].forEach((l, n) => q.fillText(l, 48, 132 + n * 34));
        q.fillStyle = '#c9a44a'; for (let n = 0; n < 3; n++) q.fillRect(430 + n * 36, 262, 24, 46); q.fillStyle = '#23262b'; mono(q, 600, 15); q.fillText('+    T    -', 428, 252); face(batt, 5.8, 3.5, cv2, -0.236);
        const cv3 = mk(580, 350), q3 = cv3.getContext('2d'); q3.fillStyle = '#f0c419'; rr(q3, 24, 24, 532, 110, 10); q3.fill(); q3.fillStyle = '#23262b'; mono(q3, 700, 24); q3.fillText('CAUTION', 48, 68); mono(q3, 500, 17); q3.fillText('Do not puncture, crush or heat above 60 C.', 48, 100);
        q3.fillStyle = 'rgba(233,236,239,.85)'; mono(q3, 500, 19); ['PI-BATT-003   Li-ion', 'Cell: 1S1P  3.7 V nominal', 'Made for one console only.'].forEach((l, n) => q3.fillText(l, 48, 190 + n * 34)); faceUp(batt, 5.8, 3.5, cv3, 0.236); }
      // Interior layers 3–7 stay inside the shell when it is taken apart.
      pcb.visible = false;
      inp.visible = false;
      batt.visible = false;
      // screws
      const screws = [[6.5, -3.1], [4.3, -3.1], [-4.3, -3.1], [-6.5, -3.1]].map(([sx2, sz2]) => {
        const sg = new THREE.Group(); sg.position.set(sx2, -0.08, sz2); device.add(sg);
        const head = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.07, 24), silver); sg.add(head);
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.7, 12), silver); shaft.position.y = 0.38; sg.add(shaft);
        for (const r of [0, HALF]) { const sl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.05), grey); sl.position.y = -0.03; sl.rotation.y = r; sg.add(sl); } // the cross slot
        const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.3, 12), M.hit); sg.add(hit); // a bigger target than the head
        const st = { g: sg, u: 0, t: 0, x: sx2, z: sz2 };
        const act = () => { if (xT) { reassemble(); return; } st.t = st.t ? 0 : 1; const left = screws.filter((q) => !q.t).length; toast(st.t ? (left ? left + (left > 1 ? ' screws' : ' screw') + ' to go' : 'Opening it up') : 'Screw back in'); };
        prop(head, act); prop(hit, act);
        return st;
      });
      let xT = 0; // exploded-view target
      const xp = document.createElement('aside'); xp.className = 'xp'; xp.hidden = true;
      const PARTS = [
        [1, 'Upper shell', 'Polycarbonate. D-pad, A/B/X/Y, circle pad, three system keys.'],
        [2, 'Midframe', 'Glass-filled ABS. Locates the DVD bay, circle pad and every button; brass inserts take the screws.'],
        [8, 'Back cover', 'Held by four Phillips #00 screws, M1.7 × 5.'],
      ];
      xp.innerHTML = PARTS.map(([number]) => `<i class="xp-dot">${number}</i>`).join('') + '<div class="xp-key"><p>Exploded view</p><ol>' + PARTS.map(([number, name]) => `<li data-number="${number}"><b>${name}</b></li>`).join('') + '</ol><p class="xp-desc"></p><button>Put it back together</button></div>';
      document.body.appendChild(xp);
      const dots = [...xp.querySelectorAll('.xp-dot')], rows = [...xp.querySelectorAll('li')], desc = xp.querySelector('.xp-desc');
      // the key lists the part names; pick one (from the list or its dot) to read its details
      const choose = (n) => { rows.forEach((r, k) => r.classList.toggle('on', k === n)); dots.forEach((d, k) => d.classList.toggle('on', k === n)); desc.textContent = n < 0 ? 'Pick a part to read about it.' : PARTS[n][2]; };
      rows.forEach((r, n) => { r.addEventListener('click', () => choose(n)); r.addEventListener('mouseenter', () => choose(n)); });
      dots.forEach((d, n) => d.addEventListener('click', () => choose(n)));
      choose(-1);
      const anchors = [[device, 6.4, 0.6, 3.6], [shield, 7.1, 0, 3.6], [plate, 6.9, -0.05, 3.9]].map(([par, ax, ay, az]) => { const o = new THREE.Object3D(); o.position.set(ax, ay, az); par.add(o); return o; });
      function reassemble() { xT = 0; screws.forEach((q) => { q.t = 0; }); toast('Back together'); }
      xp.querySelector('button').addEventListener('click', reassemble);
      const ez = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }, pv = new THREE.Vector3();
      const DROP = [[shield, 4.7]];
      tickers.push((dt) => {
        for (const q of screws) { q.u += (q.t - q.u) * (1 - Math.exp(-dt * 5)); if (Math.abs(q.t - q.u) < 0.002) q.u = q.t; }
        if (!xT && screws.every((q) => q.t && q.u > 0.94)) { // the last screw is out
          xT = 1; drawBoard();
          goal.yaw = Math.round(goal.yaw / (Math.PI * 2)) * Math.PI * 2 + 0.62; goal.pitch = -1.5; // turn it to show the layers from the side and below
        }
        const was = xView.u;
        xView.u += (xT - xView.u) * (1 - Math.exp(-dt * (reduced ? 60 : 2.2))); if (Math.abs(xT - xView.u) < 0.002) xView.u = xT;
        const u = xView.u, a1 = ez(u * 1.7);
        plate.position.y = -13.6 * a1;                                                         // the back cover separates below the midframe
        DROP.forEach(([gp, d], n) => { gp.visible = u > 0.001; gp.position.y = gp.userData.y0 - d * ez(u * 1.7 - 0.5 + n * 0.1); }); // nothing inside is drawn while it is assembled
        screws.forEach((q, n) => { q.g.position.set(q.x, -0.08 - q.u * 1.0 - 14.4 * a1, q.z); q.g.rotation.y = q.u * Math.PI * 7 + n; }); // unscrew: turn and back out; once apart they hang below their holes
        xp.hidden = u < 0.5;
        if (!xp.hidden) {
          xp.style.opacity = Math.min(1, (u - 0.5) * 4);
          anchors.forEach((o, n) => { o.getWorldPosition(pv).project(camera); dots[n].style.transform = `translate(${((pv.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${(embedOffset + (-pv.y * 0.5 + 0.5) * displayHeight()).toFixed(1)}px)`; });
        }
        if (was !== u && reduced) drawTop();
      });
    }
    for (const sx of [-1, 1]) { // shoulder bumpers wrap the back corners
      const sh = slide(add(device, slab(2.3, 1.0, 0.48, 0.22, 0.08), bump, sx * 6.42, 0.35, BZ + 0.1), 0, 0, 0.12);
      prop(sh, () => { tap(sh); key(sx < 0 ? 'l' : 'r'); });
      { // white camera and L/R marks stay legible on the pink shoulder bumpers
        const lc3 = mk(176, 64), lq3 = lc3.getContext('2d'), ENG2 = 'rgba(255,255,255,.96)', R = sx > 0, ix = R ? 46 : 130, tx4 = R ? 122 : 50;
        lq3.fillStyle = ENG2; rr(lq3, ix - 26, 22, 52, 32, 6); lq3.fill(); lq3.fillRect(ix - 12, 15, 22, 9);            // camera body and its top bump
        lq3.globalCompositeOperation = 'destination-out'; lq3.beginPath(); lq3.arc(ix, 38, 10, 0, 7); lq3.fill(); lq3.globalCompositeOperation = 'source-over';
        lq3.beginPath(); lq3.arc(ix, 38, 5, 0, 7); lq3.fill();                                                          // lens
        lq3.font = `800 46px ${FONT}`; lq3.textAlign = 'center'; lq3.fillText(R ? 'R' : 'L', tx4, 55);
        const lab = wall(lc3, 1.1, 0.4, sx * 6.42, 0.35, BZ - 0.406, Math.PI); if (lab) sh.attach(lab); }  // it sits on the bumper, so it moves in with it
    }
  }

  // ---- hinge + lid
  const HR = 0.55, HZ = -BD / 2 + 0.05;
  const lid = new THREE.Group(); lid.position.set(0, TOP + 0.02, HZ); device.add(lid);
  const barrel = (len) => { const g = new THREE.CylinderGeometry(HR, HR, len, 40); g.rotateZ(Math.PI / 2); return g; };
  for (const sx of [-1, 1]) {
    solids.push(add(device, barrel(1.3), M.body, sx * 7.1, TOP + 0.02, HZ));                                        // base knuckles
    add(device, new THREE.CircleGeometry(HR * 0.6, 28).rotateY(sx * Math.PI / 2), M.dark, sx * 7.765, TOP + 0.02, HZ);
  }
  solids.push(add(lid, barrel(12.8), M.body, 0, 0, 0));                                                             // lid barrel
  const LD = BD - 0.45, LZ = BD / 2 + 0.15;
  const lidShell = add(lid, slab(BW3, LD, LH, CR, 0.1), M.shell, 0, LH / 2 - 0.02, LZ);
  solids.push(lidShell);
  const discOccluders = [lidShell];
  // outer camera pair, near the edge away from the hinge
  // Two separate lenses set straight into the lid, well apart (they are a stereo pair), with a tiny light just past the right one.
  { const snap = () => { document.body.classList.remove('flash'); void document.body.offsetWidth; document.body.classList.add('flash'); }; // a lens takes a 'photo'
    const CZ = BD - 0.95, up = (g) => g.rotateX(-Math.PI / 2), B2 = (c) => new THREE.MeshBasicMaterial({ color: c });
    for (const cx of [-1.75, 1.75]) {
      prop(add(lid, up(new THREE.CircleGeometry(0.3, 36)), B2(0x06080a), cx, LH - 0.014, CZ), snap);       // the dark surround, flush with the lid
      add(lid, up(new THREE.RingGeometry(0.27, 0.3, 36)), B2(0x0d2f38), cx, LH - 0.013, CZ);              // a thin shadowed lip where it meets the shell
      add(lid, up(new THREE.CircleGeometry(0.2, 32)), M.lens, cx, LH - 0.012, CZ);                        // the glass
      add(lid, up(new THREE.RingGeometry(0.105, 0.125, 28)), B2(0x1a2433), cx, LH - 0.011, CZ);           // the lens barrel inside
      add(lid, up(new THREE.CircleGeometry(0.05, 16)), B2(0x000000), cx, LH - 0.011, CZ);
      add(lid, up(new THREE.CircleGeometry(0.028, 12)), B2(0x2c3a58), cx - 0.07, LH - 0.01, CZ - 0.07);   // a small glint
    }
    add(lid, up(new THREE.CircleGeometry(0.07, 16)), B2(0x06363f), 2.75, LH - 0.013, CZ); }                // the camera light, to the right of the right lens
  // inside of the lid: black glass, wide screen, five-hole speakers and camera
  add(lid, flat(15.0, LD - 0.7, 0.3, false), M.gloss, 0, -0.026, LZ + 0.05); // restore the original black screen bezel
  const topGeo = new THREE.PlaneGeometry(10.9, 6.54); topGeo.rotateX(Math.PI / 2);
  const topMat = new THREE.MeshBasicMaterial({ map: topTex });
  const topScreen = add(lid, topGeo, topMat, 0, -0.032, LZ - 0.05);
  const SLICES = [1, 1]; // (single layers: stacked slices made the letters shimmer)
  const STK = 28, tiles = [], picTex = new Map(), unitG = new THREE.PlaneGeometry(1, 1).rotateX(Math.PI / 2);
  const texOf = (im) => { let x = picTex.get(im); if (!x) { x = new THREE.Texture(im); x.encoding = THREE.sRGBEncoding; x.anisotropy = 8; x.needsUpdate = true; picTex.set(im, x); } return x; };
  const tileBody = new THREE.MeshBasicMaterial({ color: 0xdcdfe4 }), blockG = new Map();
  const blockOf = (w, h) => { const key = (w * 20 | 0) + 'x' + (h * 20 | 0); let g = blockG.get(key); if (!g) { const W2 = Math.max(0.05, (w * 20 | 0) / 20), H2 = Math.max(0.05, (h * 20 | 0) / 20), r = Math.min(W2, H2) * 0.16, sh = new THREE.Shape(), x = -W2 / 2, y = -H2 / 2;
      sh.moveTo(x + r, y); sh.lineTo(x + W2 - r, y); sh.quadraticCurveTo(x + W2, y, x + W2, y + r); sh.lineTo(x + W2, y + H2 - r); sh.quadraticCurveTo(x + W2, y + H2, x + W2 - r, y + H2); sh.lineTo(x + r, y + H2); sh.quadraticCurveTo(x, y + H2, x, y + H2 - r); sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y);
      g = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false, curveSegments: 10 }); g.rotateX(Math.PI / 2); blockG.set(key, g); } return g; }; // depth 1, scaled to the tile's thickness
  // A sticker with a transparent background stands up as its own outline, not a box: its silhouette is traced, extruded,
  // and the sides take the colour of the sticker's edge at each point. (Photos and screenshots stay rounded boxes.)
  const outlineG = new Map();
  function outlineOf(im) {
    if (outlineG.has(im)) return outlineG.get(im);
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    let geo = null;
    try {
      const R = 128, iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k = R / Math.max(iw, ih), mw = Math.max(8, Math.round(iw * k)), mh = Math.max(8, Math.round(ih * k)), P = 4, W = mw + P * 2, H = mh + P * 2;
      const cv = mk(W, H), x = cv.getContext('2d'); x.drawImage(im, P, P, mw, mh); const px = x.getImageData(0, 0, W, H).data;
      let on = 0; const m = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) if (px[i * 4 + 3] > 100) { m[i] = 1; on++; }
      if (on && on < mw * mh * 0.88) { // clearly not a rectangle
        const grow = (a) => { const b = new Uint8Array(a); for (let y = 1; y < H - 1; y++) for (let xx = 1; xx < W - 1; xx++) { const i = y * W + xx; if (!a[i] && (a[i - 1] || a[i + 1] || a[i - W] || a[i + W])) b[i] = 1; } return b; };
        let g = grow(grow(m)); // a little wider than the art, so small gaps close and the rim hides nothing
        const lab = new Int32Array(W * H), sizes = [0]; let best = 0; // keep the biggest piece
        for (let i = 0; i < W * H; i++) if (g[i] && !lab[i]) { const id = sizes.length, st = [i]; lab[i] = id; let n = 0; while (st.length) { const j = st.pop(); n++; for (const d of [1, -1, W, -W]) { const q = j + d; if (q >= 0 && q < W * H && g[q] && !lab[q]) { lab[q] = id; st.push(q); } } } sizes.push(n); if (n > sizes[best]) best = id; }
        const at = (xx, y) => xx >= 0 && y >= 0 && xx < W && y < H && lab[y * W + xx] === best;
        const N8 = [[-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1]];
        let s0 = 0; while (lab[s0] !== best) s0++;
        const sx = s0 % W, sy = (s0 / W) | 0; let cx = sx, cy = sy, bd = 0; const pts = [];
        for (let step = 0; step < W * H * 2; step++) { // walk round the outside edge
          pts.push([cx, cy]); let moved = false;
          for (let i = 1; i <= 8; i++) { const kk = (bd + i) % 8, nx = cx + N8[kk][0], ny = cy + N8[kk][1];
            if (at(nx, ny)) { const pk = (kk + 7) % 8, bx = cx + N8[pk][0] - nx, by = cy + N8[pk][1] - ny; cx = nx; cy = ny; bd = N8.findIndex((o) => o[0] === bx && o[1] === by); moved = true; break; } }
          if (!moved || (cx === sx && cy === sy)) break;
        }
        const simp = (a, eps) => { if (a.length < 3) return a; let di = 0, dm = 0; const [x1, y1] = a[0], [x2, y2] = a[a.length - 1], L = Math.hypot(x2 - x1, y2 - y1) || 1;
          for (let i = 1; i < a.length - 1; i++) { const d = Math.abs((x2 - x1) * (y1 - a[i][1]) - (x1 - a[i][0]) * (y2 - y1)) / L; if (d > dm) { dm = d; di = i; } }
          return dm > eps ? simp(a.slice(0, di + 1), eps).slice(0, -1).concat(simp(a.slice(di), eps)) : [a[0], a[a.length - 1]]; };
        const half = pts.length >> 1, loop = pts.length > 12 ? simp(pts.slice(0, half + 1), 0.6).slice(0, -1).concat(simp(pts.slice(half), 0.6).slice(0, -1)) : [];
        if (loop.length > 5) {
          const U = (xx, y) => [(xx + 0.5 - P) / mw - 0.5, 0.5 - (y + 0.5 - P) / mh];
          const sh = new THREE.Shape(); loop.forEach(([xx, y], i) => { const [u, v] = U(xx, y); if (i) sh.lineTo(u, v); else sh.moveTo(u, v); });
          geo = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }); geo.rotateX(Math.PI / 2);
          // the edge colours: spread each opaque pixel's colour outward a few steps, then read it under every vertex
          const col = new Float32Array(W * H * 3), has = new Uint8Array(W * H);
          let core = m; // look past the sticker's white die-cut border: take colours from a few pixels in, then spread them out to the edge
          for (let e = 0; e < 7; e++) { const nx2 = new Uint8Array(core); for (let i = W; i < W * H - W; i++) if (core[i] && !(core[i - 1] && core[i + 1] && core[i - W] && core[i + W])) nx2[i] = 0; let left = 0; for (let i = 0; i < W * H; i++) left += nx2[i]; if (left < on * 0.15) break; core = nx2; }
          for (let i = 0; i < W * H; i++) if (core[i]) { has[i] = 1; col[i * 3] = px[i * 4]; col[i * 3 + 1] = px[i * 4 + 1]; col[i * 3 + 2] = px[i * 4 + 2]; }
          for (let pass = 0; pass < 16; pass++) { const add = []; for (let i = 0; i < W * H; i++) if (!has[i]) for (const d of [1, -1, W, -W]) { const q = i + d; if (q >= 0 && q < W * H && has[q]) { add.push([i, q]); break; } } add.forEach(([i, q]) => { has[i] = 1; col[i * 3] = col[q * 3]; col[i * 3 + 1] = col[q * 3 + 1]; col[i * 3 + 2] = col[q * 3 + 2]; }); }
          const pos = geo.attributes.position, nor = geo.attributes.normal, out = new Float32Array(pos.count * 3), c3 = new THREE.Color();
          for (let i = 0; i < pos.count; i++) {
            const u = pos.getX(i), v = pos.getZ(i), ix = clamp(Math.round((u + 0.5) * mw + P - 0.5), 0, W - 1), iy = clamp(Math.round((0.5 - v) * mh + P - 0.5), 0, H - 1), j = iy * W + ix;
            const ny = nor.getY(i), shade = Math.abs(ny) > 0.5 ? 1 : 0.74 + 0.2 * (nor.getZ(i) * 0.8 - nor.getX(i) * 0.6); // sides lit from the upper left
            c3.setRGB(col[j * 3] / 255 * shade, col[j * 3 + 1] / 255 * shade, col[j * 3 + 2] / 255 * shade).convertSRGBToLinear(); out[i * 3] = c3.r; out[i * 3 + 1] = c3.g; out[i * 3 + 2] = c3.b;
          }
          geo.setAttribute('color', new THREE.BufferAttribute(out, 3));
        }
      }
    } catch (err) { geo = null; }
    outlineG.set(im, geo); return geo;
  }
  const tileAt = (n) => { if (tiles[n]) return tiles[n]; const outer = new THREE.Group(), inner = new THREE.Group(); outer.add(inner); lid.add(outer);
    const body = new THREE.Mesh(blockOf(1, 1), tileBody.clone()); inner.add(body);
    const cut = new THREE.Mesh(blockOf(1, 1), new THREE.MeshBasicMaterial({ vertexColors: true })); cut.visible = false; inner.add(cut);
    const face = new THREE.Mesh(unitG, new THREE.MeshBasicMaterial({ transparent: true })); inner.add(face);
    return (tiles[n] = { outer, inner, body, cut, face, im: null, key: '', og: null }); };
  const popSheets = popTex.map((tx, i) => Array.from({ length: SLICES[i] }, (_, k) => { const m = add(lid, topGeo, new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, alphaTest: 0.04, side: THREE.DoubleSide }), 0, -0.032, LZ - 0.05); m.renderOrder = 5 + i * 40 + k; m.visible = false; m.userData.shade = 1; return m; }));
  const dot = new THREE.CircleGeometry(0.07, 14).rotateX(Math.PI / 2), dotM = new THREE.MeshBasicMaterial({ color: 0x2b2e36 });
  for (const sx of [-1, 1]) for (const [dx, dz] of [[0, 0], [0.26, 0], [-0.26, 0], [0, 0.26], [0, -0.26]]) add(lid, dot, dotM, sx * 6.5 + dx, -0.03, LZ - 0.05 + dz);
  { // the inner camera, centred above the top screen: a rim, the lens, its pupil and a small glint. Click it to take a 'photo'.
    const cz = LZ - 0.05 + 3.27 + 0.33, B = (c) => new THREE.MeshBasicMaterial({ color: c });
    add(lid, new THREE.RingGeometry(0.15, 0.185, 32).rotateX(Math.PI / 2), B(0x08090a), 0, -0.03, cz);
    const lensM = add(lid, new THREE.CircleGeometry(0.15, 32).rotateX(Math.PI / 2), B(0x020305), 0, -0.03, cz);
    add(lid, new THREE.CircleGeometry(0.075, 24).rotateX(Math.PI / 2), B(0x000000), 0, -0.031, cz);
    add(lid, new THREE.CircleGeometry(0.022, 12).rotateX(Math.PI / 2), B(0x0b101e), -0.05, -0.032, cz + 0.05);
    prop(lensM, () => { document.body.classList.remove('flash'); void document.body.offsetWidth; document.body.classList.add('flash'); toast('Say cheese'); });
  }
  // ---- replacement decals on the outer shell. Their positions are randomized once per visit.
  const STICKER_SOURCES = [
    { key: 'photoshop', aspect: 1466 / 1502 },
    { key: 'x', aspect: 1 },
    { key: 'sailboat', aspect: 1 },
    { key: 'illustrator', aspect: 1417 / 1466 },
    { key: 'openai', aspect: 1 },
    { key: 'aiMark', aspect: 1 },
    { key: 'figma', aspect: 1215 / 1221 },
    { key: 'afterEffects', aspect: 1466 / 1502 },
    { key: 'terminalCloud', aspect: 1 },
    { key: 'starburst', aspect: 1179 / 1116 },
  ];
  const OUTER_DECALS = window.OUTER_DECALS || {};
  const shuffledStickers = STICKER_SOURCES.slice();
  for (let i = shuffledStickers.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffledStickers[i], shuffledStickers[j]] = [shuffledStickers[j], shuffledStickers[i]];
  }
  const placedStickers = [];
  const stickerFits = (candidate) => {
    const { x, z, ex, ez } = candidate;
    if (x - ex < -7.45 || x + ex > 7.45 || z - ez < 0.45 || z + ez > 8.25) return false;
    // Keep the two small camera lenses clear near the lower edge of the lid.
    if (Math.abs(x) - ex < 1.3 && z + ez > 6.75) return false;
    return placedStickers.every((other) => Math.abs(x - other.x) >= ex + other.ex + 0.14
      || Math.abs(z - other.z) >= ez + other.ez + 0.14);
  };
  const STICKER_DEFS = shuffledStickers.map((source) => {
    const r = (Math.random() - 0.5) * 0.34;
    let w = 1.08 + Math.random() * 0.5;
    let placement = null;
    for (let scalePass = 0; scalePass < 5 && !placement; scalePass++, w *= 0.88) {
      for (let attempt = 0; attempt < 1600 && !placement; attempt++) {
        const x = -6.85 + Math.random() * 13.7;
        const z = 0.9 + Math.random() * 6.9;
        const h = w * source.aspect;
        const ex = (w * Math.abs(Math.cos(r)) + h * Math.abs(Math.sin(r))) / 2;
        const ez = (w * Math.abs(Math.sin(r)) + h * Math.abs(Math.cos(r))) / 2;
        const candidate = { x, z, w, r, ex, ez };
        if (stickerFits(candidate)) placement = candidate;
      }
    }
    if (!placement) {
      const w = 0.72, h = w * source.aspect;
      const fallback = { w, r: 0, ex: w / 2, ez: h / 2 };
      for (let row = 0; row < 6 && !placement; row++) {
        for (let col = 0; col < 10 && !placement; col++) {
          const candidate = { ...fallback, x: -6.7 + col * 1.48, z: 0.9 + row * 1.25 };
          if (stickerFits(candidate)) placement = candidate;
        }
      }
    }
    if (!placement) placement = { x: -6.7 + placedStickers.length * 1.48, z: 0.9, w: 0.55, r: 0, ex: 0.28, ez: 0.28 };
    placedStickers.push(placement);
    return { ...source, ...placement };
  });
  STICKER_DEFS.forEach((d, i) => {
    const tex = new THREE.Texture(); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, visible: false });
    const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, mat); m.renderOrder = 2 + i;
    m.position.set(d.x, LH - 0.012 + i * 0.003, d.z); m.rotation.y = d.r; lid.add(m);
    const setImg = (img, w, h) => { tex.image = img; tex.needsUpdate = true; m.scale.set(d.w, 1, d.w * h / w); mat.visible = true; };
    const im = new Image(); im.onload = () => setImg(im, im.width, im.height);
    im.onerror = () => console.error('Unable to load outer-shell sticker:', d.key);
    if (OUTER_DECALS[d.key]) im.src = OUTER_DECALS[d.key];
  });

  // soft contact shadow
  const sc = mk(256, 256), sx2 = sc.getContext('2d');
  const sg = sx2.createRadialGradient(128, 128, 10, 128, 128, 128);
  sg.addColorStop(0, 'rgba(174,129,151,.24)');
  sg.addColorStop(0.58, 'rgba(207,172,189,.10)');
  sg.addColorStop(1, 'rgba(207,172,189,0)');
  sx2.fillStyle = sg; sx2.fillRect(0, 0, 256, 256);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(26, 17).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.position.set(0, -1.4, 0); device.add(shadow);

  /* ======================= animation + interaction ======================= */
  const OPEN = THREE.MathUtils.degToRad(112);
  let lidAngle = 0, lidTarget = 0;
  const openness = () => lidAngle / OPEN; // 0 closed .. 1 open
  // Phone browsers slide their toolbars in and out while you scroll, which changes the window's height mid-gesture. Sizing anything
  // from that makes the picture stretch and then jump. So the canvas keeps one fixed height (the smallest the window gets), and
  // scroll progress is measured against the tallest, neither of which moves while you scroll.
  const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:100lvh;visibility:hidden;pointer-events:none'; document.body.appendChild(probe);
  const tallH = () => Math.max(probe.offsetHeight || 0, innerHeight);
  const scrollMax = () => Math.max(1, document.documentElement.scrollHeight - tallH());
  const forceP = new URLSearchParams(location.search).get('p'); // ?p=0..1 pins the lid, for testing
  const homeSpan = () => phone.matches || EMBED ? 0 : tallH();
  const scrollP = () => forceP !== null ? +forceP : THREE.MathUtils.clamp((scrollY - homeSpan()) / Math.max(1, scrollMax() - homeSpan()), 0, 1);
  let reportedOpen = null, openRequestUntil = 0;
  function reportDirectoryState(open) {
    if (!EMBED || parent === window || reportedOpen === open) return;
    reportedOpen = open;
    parent.postMessage({ type: 'directory-state', open }, siteOrigin);
  }
  function scrollOpen() {
    openRequestUntil = performance.now() + 1200;
    reportDirectoryState(true);
    scrollTo({ top: scrollMax(), behavior: reduced ? 'auto' : 'smooth' });
  }
  let openingFromParent = false;
  { const cue = document.querySelector('.scrollcue'); if (cue) cue.addEventListener('click', () => scrollOpen()); }
  if (EMBED) {
    const caption = document.querySelector('.scrollcue .cue-d');
    if (caption) caption.textContent = '滚动或点击打开电脑';
  }
  if (EMBED && parent !== window) addEventListener('message', (event) => {
    if (event.origin !== location.origin || event.source !== parent || event.data?.type !== 'directory-open' || openingFromParent) return;
    openingFromParent = true;
    scrollOpen();
    setTimeout(() => { openingFromParent = false; }, 1400);
  });
  function scrollClosed() {
    openRequestUntil = 0;
    if (!discExitActive && discTravel > 0) { discExitActive = true; exitOrbitStep = easedOrbitStep; }
    wheelOrbitStep = null;
    orbitWheelRemainder = 0;
    scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  }
  const POS_CLOSED = new THREE.Vector3(0, -1.0, 0.2), POS_OPEN = new THREE.Vector3(0, -4.3, 2.1);
  const introEl = document.getElementById('intro');
  const discLoop = document.getElementById('disc-loop');
  const discItems = discLoop ? Array.from(discLoop.querySelectorAll('.disc-item')) : [];
  const discInteraction = { selected: null, dragging: false, placed: false, bayVisible: false, x: 0, y: 0, proximity: 0, dock: 0, dockX: 0, dockY: 0, dropRadius: 0, dockedAt: 0 };
  const pixelPortfolioHref = (page) => EMBED && embedParams.has('pixel') ? `${page}?from=pixel` : page;
  const portfolioRoutes = {
    gallery: { href: pixelPortfolioHref('portfolio.html'), image: 'assets/portfolio/4-1.webp', label: '蚂蚁摄影' },
    'gallery-2': { href: pixelPortfolioHref('portfolio-2.html'), image: 'assets/portfolio-2/1-display.jpg?v=1', label: '叮咚买菜' },
    'gallery-3': { href: pixelPortfolioHref('portfolio-3.html'), image: 'assets/portfolio-3/1.webp', label: '票星球' },
  };
  const portfolioTransition = { active: false, phase: 'idle', route: '', entryKey: '', warmup: null, startedAt: 0, artworkAt: 0, screenStartedAt: 0, zoomStartedAt: 0, alignedAt: 0, startQuad: null, freezeLidAngle: null, freezeRigPose: null, navigating: false };
  const transitionRoot = document.getElementById('portfolio-transition');
  const transitionPlane = document.getElementById('portfolio-transition-plane');
  let transitionPage = document.getElementById('portfolio-transition-page');
  let transitionWarmup = null;
  const updateWarmupReady = (warmup) => {
    warmup.pageReady = warmup.previewReady && warmup.artReady;
  };
  addEventListener('message', (event) => {
    if (event.origin !== location.origin || !transitionWarmup || event.data?.type !== 'portfolio-preview-ready') return;
    if (EMBED && parent !== window) {
      if (event.origin !== location.origin || event.source !== parent || event.data.entryKey !== transitionWarmup.entryKey) return;
    } else if (event.source !== transitionPage.contentWindow || event.data.href !== new URL(transitionWarmup.entry.href, location.href).href) return;
    transitionWarmup.previewReady = true;
    updateWarmupReady(transitionWarmup);
  });
  function preparePortfolioTransition(entryKey) {
    const entry = portfolioRoutes[entryKey];
    if (!entry || !transitionPlane) return null;
    if (transitionWarmup && transitionWarmup.entryKey === entryKey) return transitionWarmup;
    const warmup = { entryKey, entry, previewReady: false, artReady: false, pageReady: false, artwork: null };
    transitionWarmup = warmup;
    const artwork = new Image();
    artwork.src = entry.image;
    artwork.decode().catch(() => {}).then(() => {
      warmup.artwork = artwork.naturalWidth ? artwork : null;
      warmup.artReady = true;
      updateWarmupReady(warmup);
    });
    if (EMBED && parent !== window) {
      // The parent already preloads the full-size destination. Do not load a
      // second, invisible copy inside the computer iframe.
      parent.postMessage({ type: 'portfolio-warmup', entryKey }, siteOrigin);
      return warmup;
    }
    // Keep the iframe's layout viewport identical to the eventual top-level page.
    transitionPlane.style.width = `${portfolioViewportWidth()}px`;
    transitionPlane.style.height = `${displayHeight()}px`;
    const page = document.createElement('iframe');
    page.id = 'portfolio-transition-page';
    page.className = 'portfolio-transition-page';
    page.title = '作品集预览';
    page.tabIndex = -1;
    page.setAttribute('aria-hidden', 'true');
    page.src = entry.href;
    transitionPage.replaceWith(page);
    transitionPage = page;
    return warmup;
  }
  function beginPortfolioTransition(entryKey) {
    const warmup = preparePortfolioTransition(entryKey);
    if (!warmup || portfolioTransition.active) return false;
    portfolioTransition.active = true;
    portfolioTransition.phase = 'settling';
    portfolioTransition.route = warmup.entry.href;
    portfolioTransition.entryKey = warmup.entryKey;
    portfolioTransition.warmup = warmup;
    portfolioTransition.startedAt = performance.now();
    portfolioTransition.artworkAt = 0;
    portfolioTransition.screenStartedAt = 0;
    portfolioTransition.zoomStartedAt = 0;
    portfolioTransition.alignedAt = 0;
    portfolioTransition.startQuad = null;
    portfolioTransition.freezeLidAngle = null;
    portfolioTransition.freezeRigPose = null;
    portfolioTransition.navigating = false;
    document.documentElement.classList.add('portfolio-transitioning');
    document.body.classList.add('portfolio-transitioning');
    drawTop();
    return true;
  }
  function navigateToPortfolio() {
    if (portfolioTransition.navigating) return;
    portfolioTransition.navigating = true;
    if (EMBED && parent !== window) parent.postMessage({ type: 'portfolio-navigate', entryKey: portfolioTransition.entryKey }, siteOrigin);
    else window.location.assign(portfolioTransition.route);
  }
  const discScatter = discItems.map((_, i) => ({ x: Math.cos(i * 2.4) * (110 + i % 4 * 42), y: Math.sin(i * 2.4) * (100 + i % 3 * 52) }));
  const discDockWorld = new THREE.Vector3(0, TOP + 0.034, -0.45);
  const discDockScreen = new THREE.Vector3();
  const discDockX1 = new THREE.Vector3(), discDockX2 = new THREE.Vector3(), discDockZ1 = new THREE.Vector3(), discDockZ2 = new THREE.Vector3();
  const discQuadWorld = Array.from({ length: 4 }, () => new THREE.Vector3());
  const discQuadScreen = Array.from({ length: 4 }, () => new THREE.Vector3());
  const portfolioScreenLocal = [
    new THREE.Vector3(-5.45, 0, 3.27), new THREE.Vector3(5.45, 0, 3.27),
    new THREE.Vector3(5.45, 0, -3.27), new THREE.Vector3(-5.45, 0, -3.27),
  ];
  const portfolioScreenWorld = portfolioScreenLocal.map(() => new THREE.Vector3());
  function projectPortfolioScreen() {
    topScreen.updateWorldMatrix(true, false);
    const viewport = canvas.getBoundingClientRect();
    return portfolioScreenLocal.map((corner, i) => {
      const point = portfolioScreenWorld[i].copy(corner).applyMatrix4(topScreen.matrixWorld).project(camera);
      return { x: viewport.left + (point.x * 0.5 + 0.5) * viewport.width, y: viewport.top + (-point.y * 0.5 + 0.5) * viewport.height, z: point.z };
    });
  }
  function updatePortfolioTransition(now, screenQuad) {
    if (!portfolioTransition.active || portfolioTransition.navigating) return;
    const warmup = portfolioTransition.warmup;
    const screenVisible = screenQuad && screenQuad.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y) && point.z >= -1 && point.z <= 1);
    if (portfolioTransition.phase === 'settling') {
      // Show the destination only after the optical cover has seated completely.
      if (dvdCoverPivot.rotation.x !== 0) return;
      // If preview loading is blocked, the destination remains reachable directly.
      if (now - portfolioTransition.startedAt > 15000) {
        navigateToPortfolio();
        return;
      }
      if (!screenVisible || !warmup.pageReady) return;
      portfolioTransition.phase = 'artwork';
      portfolioTransition.artworkAt = now;
      drawTop();
      return;
    }
    if (portfolioTransition.phase === 'artwork') {
      if (!screenVisible || now - portfolioTransition.artworkAt < (reduced ? 120 : 420)) return;
      portfolioTransition.startQuad = screenQuad.map(({ x, y }) => ({ x, y }));
      portfolioTransition.screenStartedAt = now;
      portfolioTransition.freezeLidAngle = lidAngle;
      portfolioTransition.freezeRigPose = { position: rig.position.clone(), rotation: rig.rotation.clone(), scale: rig.scale.clone() };
      portfolioTransition.phase = 'screen';
      if (EMBED && parent !== window) {
        parent.postMessage({
          type: 'portfolio-screen-ready',
          entryKey: portfolioTransition.entryKey,
          quad: portfolioTransition.startQuad,
          previewWidth: portfolioViewportWidth(),
          previewHeight: displayHeight(),
        }, siteOrigin);
      }
    }
    if (EMBED && parent !== window) {
      if (portfolioTransition.phase === 'screen' && now - portfolioTransition.screenStartedAt >= 7000) navigateToPortfolio();
      return;
    }
    const width = Math.max(1, portfolioViewportWidth()), height = Math.max(1, displayHeight());
    transitionPlane.style.width = `${width}px`;
    transitionPlane.style.height = `${height}px`;
    if (portfolioTransition.phase === 'aligned') {
      // The same live page is already full-size. Allow it to paint before navigation.
      if (now - portfolioTransition.alignedAt >= 160) {
        navigateToPortfolio();
      }
      return;
    }
    if (EMBED && parent !== window && portfolioTransition.phase === 'screen' && now - portfolioTransition.screenStartedAt >= 12000) {
      // Keep the screen visible while the parent animates the page. If it cannot,
      // still let the visitor reach the project.
      navigateToPortfolio();
      return;
    }
    if (!(EMBED && parent !== window) && portfolioTransition.phase === 'screen' && now - portfolioTransition.screenStartedAt >= 700) {
      portfolioTransition.phase = 'zoom';
      portfolioTransition.zoomStartedAt = now;
    }
    const progress = portfolioTransition.phase === 'screen' ? 0 : THREE.MathUtils.clamp((now - portfolioTransition.zoomStartedAt) / 1700, 0, 1);
    const eased = progress * progress * (3 - 2 * progress);
    const viewportQuad = [{ x: 0, y: 0 }, { x: width, y: 0 }, { x: width, y: height }, { x: 0, y: height }];
    const quad = viewportQuad.map((point, i) => ({
      x: portfolioTransition.startQuad[i].x + (point.x - portfolioTransition.startQuad[i].x) * eased,
      y: portfolioTransition.startQuad[i].y + (point.y - portfolioTransition.startQuad[i].y) * eased,
    }));
    const matrix = discPerspectiveMatrix(width, height, quad);
    // CSS transforms are relative to the canvas box, which starts below the
    // embedded cover. Convert both quads from frame coordinates to canvas coordinates.
    const canvasX = canvas.offsetLeft, canvasY = canvas.offsetTop;
    const inCanvas = ({ x, y }) => ({ x: x - canvasX, y: y - canvasY });
    const consoleMatrix = discPerspectiveMatrix(width, height, quad.map(inCanvas), portfolioTransition.startQuad.map(inCanvas));
    if (!matrix || !consoleMatrix) { transitionRoot.classList.remove('is-active'); return; }
    // Warp the entire rendered console from its screen corners to the same
    // interpolated quad as the page, keeping the chassis and screen in sync.
    canvas.style.transform = progress === 0 ? 'none' : consoleMatrix;
    transitionPlane.style.transform = matrix;
    transitionPlane.style.opacity = String(THREE.MathUtils.clamp((now - portfolioTransition.screenStartedAt) / 140, 0, 1));
    transitionRoot.classList.add('is-active');
    if (progress >= 1) {
      // Identity transform gives the preview the exact destination geometry.
      transitionPlane.style.transform = 'none';
      transitionPlane.style.opacity = '1';
      transitionPlane.style.willChange = 'auto';
      canvas.style.transform = consoleMatrix;
      canvas.style.willChange = 'auto';
      document.body.classList.add('portfolio-aligned');
      portfolioTransition.phase = 'aligned';
      portfolioTransition.alignedAt = now;
    }
  }
  const discVisibilityRay = new THREE.Raycaster(), discVisibilityTarget = new THREE.Vector3(), discVisibilityNormal = new THREE.Vector3(), discVisibilityDirection = new THREE.Vector3();
  function discPerspectiveMatrix(width, height, quad, sourceQuad = null) {
    const source = sourceQuad
      ? sourceQuad.map(({ x, y }) => [x, y])
      : [[0, 0], [width, 0], [width, height], [0, height]];
    const rows = [];
    for (let i = 0; i < 4; i++) {
      const [u, v] = source[i], { x, y } = quad[i];
      rows.push([u, v, 1, 0, 0, 0, -x * u, -x * v, x]);
      rows.push([0, 0, 0, u, v, 1, -y * u, -y * v, y]);
    }
    for (let col = 0; col < 8; col++) {
      let pivot = col;
      for (let row = col + 1; row < 8; row++) if (Math.abs(rows[row][col]) > Math.abs(rows[pivot][col])) pivot = row;
      if (Math.abs(rows[pivot][col]) < 1e-8) return '';
      [rows[col], rows[pivot]] = [rows[pivot], rows[col]];
      const divisor = rows[col][col];
      for (let k = col; k < 9; k++) rows[col][k] /= divisor;
      for (let row = 0; row < 8; row++) if (row !== col) {
        const factor = rows[row][col];
        for (let k = col; k < 9; k++) rows[row][k] -= factor * rows[col][k];
      }
    }
    const [a, b, c, d, e, f, g, h] = rows.map((row) => row[8]);
    return `matrix3d(${a},${d},0,${g},${b},${e},0,${h},0,0,1,0,${c},${f},0,1)`;
  }
  const discMaskId = 'drive-disc-cover-mask';
  const svgNs = 'http://www.w3.org/2000/svg';
  const discMaskSvg = document.createElementNS(svgNs, 'svg');
  discMaskSvg.setAttribute('aria-hidden', 'true');
  discMaskSvg.style.cssText = 'position:fixed;left:-2px;top:-2px;width:1px;height:1px;overflow:hidden;pointer-events:none';
  const discMaskDefs = document.createElementNS(svgNs, 'defs');
  const discCoverMask = document.createElementNS(svgNs, 'mask');
  discCoverMask.setAttribute('id', discMaskId);
  discCoverMask.setAttribute('maskUnits', 'userSpaceOnUse');
  discCoverMask.setAttribute('maskContentUnits', 'userSpaceOnUse');
  discCoverMask.setAttribute('mask-type', 'luminance');
  const discMaskBackground = document.createElementNS(svgNs, 'rect');
  discMaskBackground.setAttribute('fill', 'white');
  const discMaskCoverPath = document.createElementNS(svgNs, 'path');
  discMaskCoverPath.setAttribute('fill', 'black');
  discCoverMask.append(discMaskBackground, discMaskCoverPath);
  discMaskDefs.appendChild(discCoverMask);
  discMaskSvg.appendChild(discMaskDefs);
  document.body.appendChild(discMaskSvg);
  const discMaskGrid = 72;
  const discMaskWorld = new THREE.Vector3(), discMaskDirection = new THREE.Vector3(), discMaskHit = new THREE.Vector3(), discMaskLocal = new THREE.Vector3();
  const discCoverCenter = new THREE.Vector3(), discCoverNormal = new THREE.Vector3(), discCoverToCamera = new THREE.Vector3();
  const discCoverPlane = new THREE.Plane();
  function updateDiscCoverMask(disc, width, height, radius, discY, discZ) {
    discCoverToCamera.copy(camera.position);
    discCoverCenter.set(0, 0, 3.32).applyMatrix4(dvdCoverPivot.matrixWorld);
    discCoverNormal.set(0, 1, 0).transformDirection(dvdCoverPivot.matrixWorld);
    const faceSide = discCoverNormal.dot(discCoverToCamera.sub(discCoverCenter)) >= 0 ? 1 : -1;
    discCoverNormal.multiplyScalar(faceSide);
    discCoverCenter.set(0, 0.02 * faceSide, 3.32).applyMatrix4(dvdCoverPivot.matrixWorld);
    discCoverPlane.setFromNormalAndCoplanarPoint(discCoverNormal, discCoverCenter);
    discCoverMask.setAttribute('x', '0');
    discCoverMask.setAttribute('y', '0');
    discCoverMask.setAttribute('width', String(width));
    discCoverMask.setAttribute('height', String(height));
    discMaskBackground.setAttribute('width', String(width));
    discMaskBackground.setAttribute('height', String(height));

    const cellWorld = radius * 2 / discMaskGrid, cellWidth = width / discMaskGrid, cellHeight = height / discMaskGrid;
    let path = '';
    for (let row = 0; row < discMaskGrid; row++) {
      const zOffset = -radius + (row + 0.5) * cellWorld;
      let runStart = -1;
      for (let col = 0; col <= discMaskGrid; col++) {
        let covered = false;
        if (col < discMaskGrid) {
          const x = -radius + (col + 0.5) * cellWorld;
          if (x * x + zOffset * zOffset <= radius * radius) {
            discMaskWorld.set(x, discY, discZ + zOffset).applyMatrix4(device.matrixWorld);
            discMaskDirection.copy(discMaskWorld).sub(camera.position);
            const discDistance = discMaskDirection.length();
            if (discDistance > 1e-5) {
              discMaskDirection.multiplyScalar(1 / discDistance);
              const denominator = discCoverNormal.dot(discMaskDirection);
              if (Math.abs(denominator) > 1e-7) {
                const coverDistance = discCoverNormal.dot(discCoverCenter.clone().sub(camera.position)) / denominator;
                if (coverDistance > 0.025 && coverDistance < discDistance - 0.012) {
                  discMaskHit.copy(camera.position).addScaledVector(discMaskDirection, coverDistance);
                  discMaskLocal.copy(discMaskHit);
                  dvdCoverPivot.worldToLocal(discMaskLocal);
                  const coverX = discMaskLocal.x, coverZ = discMaskLocal.z - 3.32;
                  covered = Math.abs(discMaskLocal.y) < 0.045 && coverX * coverX + coverZ * coverZ <= 3.32 * 3.32;
                }
              }
            }
          }
        }
        if (covered && runStart < 0) runStart = col;
        if (!covered && runStart >= 0) {
          const x = runStart * cellWidth, y = row * cellHeight, w = (col - runStart) * cellWidth;
          path += `M${x} ${y}h${w}v${cellHeight}h-${w}z`;
          runStart = -1;
        }
      }
    }
    discMaskCoverPath.setAttribute('d', path);
    disc.style.mask = `url(#${discMaskId})`;
    disc.style.webkitMask = `url(#${discMaskId})`;
    disc.style.maskRepeat = 'no-repeat';
    disc.style.webkitMaskRepeat = 'no-repeat';
  }
  const discDropRay = new THREE.Raycaster(), discDropNdc = new THREE.Vector2(), discDropCenter = new THREE.Vector3();
  const discDropNormal = new THREE.Vector3(), discDropPoint = new THREE.Vector3(), discDropLocal = new THREE.Vector3();
  const discDropPlane = new THREE.Plane();
  let lastDiscActionAt = performance.now();
  addEventListener('pointerdown', () => { lastDiscActionAt = performance.now(); }, { passive: true });
  function pointerIsOverDriveWell(e) {
    const screenDistance = Math.hypot(e.clientX - discInteraction.dockX, e.clientY - discInteraction.dockY);
    const hitRadius = Math.max(e.pointerType === 'touch' ? 26 : 0, discInteraction.dropRadius * 1.12);
    const projectedHit = discInteraction.dropRadius > 0 && screenDistance <= hitRadius;
    discDropNdc.set(e.clientX / innerWidth * 2 - 1, 1 - (e.clientY - embedOffset) / displayHeight() * 2);
    discDropRay.setFromCamera(discDropNdc, camera);
    dvdTray.updateWorldMatrix(true, false);
      discDropCenter.set(0, TOP + 0.034, -0.45).applyMatrix4(dvdTray.matrixWorld);
    discDropNormal.set(0, 1, 0).transformDirection(dvdTray.matrixWorld);
    discDropPlane.setFromNormalAndCoplanarPoint(discDropNormal, discDropCenter);
    if (!discDropRay.ray.intersectPlane(discDropPlane, discDropPoint)) return projectedHit;
    discDropLocal.copy(discDropPoint);
    dvdTray.worldToLocal(discDropLocal);
    const dz = discDropLocal.z + 0.45;
    return discDropLocal.x * discDropLocal.x + dz * dz <= 3.13 * 3.13 || projectedHit;
  }
  const setDiscDrag = (e, disc) => {
    if (e.button !== 0 || !e.isPrimary || portfolioTransition.active) return;
    lastDiscActionAt = performance.now();
    if (discInteraction.placed && discInteraction.selected === disc) {
      e.preventDefault();
      e.stopPropagation();
      if (dvdCoverPivot.rotation.x < -0.65) {
        discInteraction.placed = false;
        discInteraction.dockedAt = 0;
        discInteraction.selected = null;
        dvdCoverTarget = 1;
      }
      return;
    }
    if (discInteraction.placed || discInteraction.dragging) return;
    e.preventDefault();
    e.stopPropagation();
    const route = portfolioRoutes[disc.dataset.portfolioEntry];
    if (route) preparePortfolioTransition(disc.dataset.portfolioEntry);
    discInteraction.selected = disc;
    discInteraction.pointerId = e.pointerId;
    discInteraction.dragging = true;
    disc.classList.remove('is-docked');
    discInteraction.x = e.clientX;
    discInteraction.y = e.clientY;
    discInteraction.proximity = 0;
    disc.classList.add('is-dragging');
    try { disc.setPointerCapture(e.pointerId); } catch (_) { /* window listeners retain the gesture */ }
    document.body.classList.add('disc-dragging');
  };
  discItems.forEach((disc) => {
    disc.draggable = false;
    disc.addEventListener('pointerdown', (e) => setDiscDrag(e, disc));
  });
  addEventListener('pointermove', (e) => {
    if (!discInteraction.dragging || e.pointerId !== discInteraction.pointerId) return;
    discInteraction.x = e.clientX;
    discInteraction.y = e.clientY;
  }, { passive: true });
  const finishDiscDrag = (e) => {
    if (!discInteraction.dragging) return;
    if (e.pointerId !== undefined && e.pointerId !== discInteraction.pointerId) return;
    discInteraction.pointerId = null;
    lastDiscActionAt = performance.now();
    if (e.type === 'pointerup' && pointerIsOverDriveWell(e)) {
      discInteraction.placed = true;
      discInteraction.dockedAt = performance.now();
      // Keep the bay open for the disc's docking motion; the transition then closes it.
      dvdCoverTarget = 1;
      discInteraction.dragging = false;
      if (discInteraction.selected) discInteraction.selected.classList.remove('is-dragging');
      const entryKey = discInteraction.selected ? discInteraction.selected.dataset.portfolioEntry : '';
      const route = portfolioRoutes[entryKey];
      if (route) beginPortfolioTransition(entryKey);
    } else {
      discInteraction.dragging = false;
      if (discInteraction.selected) discInteraction.selected.classList.remove('is-dragging');
      discInteraction.selected = null;
      discInteraction.dock = 0;
      dvdCoverTarget = 0;
    }
    document.body.classList.remove('disc-dragging');
  };
  discItems.forEach((disc) => {
    disc.addEventListener('pointerup', finishDiscDrag);
    disc.addEventListener('pointercancel', finishDiscDrag);
    disc.addEventListener('lostpointercapture', finishDiscDrag);
  });
  addEventListener('pointerup', finishDiscDrag);
  addEventListener('pointercancel', finishDiscDrag);
  addEventListener('blur', finishDiscDrag);
  addEventListener('pagehide', finishDiscDrag);
  document.addEventListener('visibilitychange', e => { if (document.hidden) finishDiscDrag(e); });
  let discReveal = 0, discTravel = 0, discExitActive = false, exitOrbitStep = 0;
  const discHover = discItems.map(() => 0);
  let wheelOrbitStep = null, orbitWheelRemainder = 0, easedOrbitStep = 0;
  let autoOrbitStep = 0, autoMotionBlend = 0;
  let leftCloseWheelLocked = false;
  const closeFromWheel = () => {
    if (leftCloseWheelLocked) return;
    leftCloseWheelLocked = true;
    scrollClosed();
    const startedAt = performance.now();
    const releaseCloseLock = () => {
      if (performance.now() - startedAt < 1400) requestAnimationFrame(releaseCloseLock);
      else leftCloseWheelLocked = false;
    };
    requestAnimationFrame(releaseCloseLock);
  };
  const orbitFromWheel = (delta) => {
    orbitWheelRemainder += delta;
    const steps = Math.trunc(orbitWheelRemainder / 88);
    if (steps) {
      if (wheelOrbitStep === null) wheelOrbitStep = 0;
      wheelOrbitStep += steps;
      orbitWheelRemainder -= steps * 88;
    }
  };
  if (EMBED && parent !== window) addEventListener('message', (event) => {
    if (event.origin !== location.origin || event.source !== parent || event.data?.type !== 'directory-up-action') return;
    if (event.data.mode === 'close' || discTravel < 0.999) closeFromWheel();
    else if (event.data.mode === 'orbit') orbitFromWheel(Number(event.data.delta) || 0);
  });
  addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.metaKey) return;
    const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    if (leftCloseWheelLocked) { e.preventDefault(); return; }
    if (discTravel > 0) lastDiscActionAt = performance.now();
    if (EMBED && parent !== window && scrollP() < 0.01 && !portfolioTransition.active && !discInteraction.dragging) {
      e.preventDefault();
      if (!openingFromParent) parent.postMessage({ type: 'directory-wheel', delta }, siteOrigin);
      return;
    }
    if (EMBED && parent !== window && delta < 0 && !portfolioTransition.active && !discInteraction.dragging && !discInteraction.placed) {
      e.preventDefault();
      parent.postMessage({ type: 'directory-up-wheel', delta, side: e.clientX < innerWidth * 0.5 ? 'console' : 'discs' }, siteOrigin);
      return;
    }
    if (e.clientX < innerWidth * 0.5) {
      // Upward scrolling can close the console; downward scrolling continues
      // through the directory instead of closing it.
      if (delta < 0 && discTravel > 0 && !portfolioTransition.active && !discInteraction.placed) {
        e.preventDefault();
        closeFromWheel();
      }
      return;
    }
    // Let the original scroll-driven orbit finish bringing the discs into view.
    // After they are fully visible, only the right-hand half advances the carousel.
    if (discTravel < 0.999 || discExitActive || portfolioTransition.active || discInteraction.placed) return;
    e.preventDefault();
    orbitFromWheel(delta);
  }, { passive: false, capture: true });
  const base = { yaw: 0, pitch: 0 };          // resting pose
  const orbit = { yaw: 0, pitch: 0 };          // current
  const goal = { yaw: 0, pitch: 0 };
  const hover = { x: 0, y: 0 };
  let dist = 40;

  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, aspect = w / h; // the canvas's own, steady size
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    const half = 9.6; // half-extent that must stay in view
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    dist = Math.max(half / tan, 8.4 / (tan * aspect)); // fit height, or width on narrow screens
    const el = THREE.MathUtils.degToRad(50);
    camera.position.set(0, Math.sin(el) * dist, Math.cos(el) * dist);
    camera.lookAt(0, 0, 0);
    distFar = dist; distNear = Math.max(half / tan, 5.75 / (tan * aspect)); // near: the top screen spans the phone's width
    camera.clearViewOffset(); zoomed = -1; zoom();
    camera.updateProjectionMatrix();
  }
  // phones: as the lid opens the camera moves in until the top screen fills the width, so its text is large enough to read
  let distFar = 40, distNear = 40, zoomed = -1;
  const EL = THREE.MathUtils.degToRad(50);
  function zoom() {
    const u = stackedDiscs() ? THREE.MathUtils.smoothstep(openness(), 0.15, 1) : 0;
    if (u === zoomed) return;
    zoomed = u; dist = distFar + (distNear - distFar) * u;
    camera.position.set(0, Math.sin(EL) * dist, Math.cos(EL) * dist);
  }
  addEventListener('resize', resize); resize();

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects([topScreen, ...buttons, ...props, ...solids], false)[0];
    if (!hit) return null;
    if (hit.object === topScreen) return { body: true, top: true, uv: hit.uv };
    if (hit.object.userData.key) return { button: hit.object };
    if (hit.object.userData.act) return { prop: hit.object, uv: hit.uv };
    return { body: true };
  }
  let lastHover = null; // a prop that reacts to the pointer being over it
  let padDrag = null;
  // a touch that starts on a scrollable top screen scrolls that page, not the document (which would move the lid)
  // Touch: a finger on the console only takes hold of it once the page has been scrolled all the way open and has come to rest.
  // Until then every swipe is a scroll, so opening the lid (and the swipes people add once it is open) never tumble the console.
  let lastScrollT = -1e9; addEventListener('scroll', () => { lastScrollT = performance.now(); }, { passive: true });
  // Phones: the page only ever rests fully closed or fully open. Let go part-way and it carries on in the direction you were
  // going (a short swipe is enough), so there is no half-open state where a touch could mean either thing.
  { let dirS = 0, lastY = scrollY, fingers = 0, settleT = 0;
    const settle = () => { clearTimeout(settleT); settleT = setTimeout(() => {
      if (!phone.matches || fingers > 0 || forceP !== null) return;
      const pr = scrollP(); if (pr <= 0.004 || pr >= 0.996) return;
      const open = dirS > 0 ? pr > 0.07 : dirS < 0 ? pr > 0.93 : pr > 0.5;
      scrollTo({ top: open ? scrollMax() : 0, behavior: reduced ? 'auto' : 'smooth' });
    }, 90); };
    addEventListener('scroll', () => { const y = scrollY; if (y !== lastY) dirS = y > lastY ? 1 : -1; lastY = y; settle(); }, { passive: true });
    addEventListener('touchstart', () => { fingers++; clearTimeout(settleT); }, { passive: true });
    const up = () => { fingers = Math.max(0, fingers - 1); settle(); };
    addEventListener('touchend', up, { passive: true }); addEventListener('touchcancel', up, { passive: true }); }
  const touchReady = () => openness() > 0.9 && scrollP() > 0.985 && performance.now() - lastScrollT > 450;
  addEventListener('touchend', () => { if (performance.now() - lastScrollT < 450 || !touchReady()) lastScrollT = performance.now(); }, { passive: true }); // a run of quick swipes counts as one scroll, even after the page has hit the end
  canvas.addEventListener('touchstart', (e) => {
    if (!touchReady()) { lastScrollT = performance.now(); return; }
    if (S.play) { e.preventDefault(); return; }                                    // in Snake a swipe steers, so it must not scroll the page
    const p = pick(e.touches[0]);
    if (p) e.preventDefault();                               // open: a finger on the console turns it (or scrolls a long page on its top screen); only the background scrolls the page
  }, { passive: false });
  let swipe = null; // Snake on a touch screen: swipe anywhere to turn
  let drag = null, dragFn = null, dragEndFn = null; // dragFn: a part being slid (e.g. the volume knob)
  canvas.addEventListener('pointerdown', (e) => {
    const p = pick(e);
    if (p && p.top && S.play && openness() > 0.9 && e.pointerType !== 'touch') { gamePtr('down', p.uv); return; }
    if (p && p.region && p.region.k && S.play && openness() > 0.9) { padHeld = p.region.k; key(padHeld); return; } // the arrows under a game: pressed while held down // click the top screen to play (Bricks, Match, Whack...)
    if (p && p.top && padMax > 0 && openness() > 0.9) { padDrag = { y: e.clientY, s: padScroll }; canvas.setPointerCapture(e.pointerId); return; } // phone: drag the top screen to scroll its page
    if (p && p.button) { p.button.userData.press = 1; key(p.button.userData.key, p.button.userData.code); return; }
    if (p && p.prop && p.prop.userData.drag) { dragFn = p.prop.userData.drag; dragEndFn = p.prop.userData.dragEnd || null; dragFn(e); canvas.setPointerCapture(e.pointerId); canvas.classList.add('grabbing'); return; }
    if (p && p.prop) { p.prop.userData.act(p.uv); return; }
    if (e.pointerType === 'touch' && S.play && touchReady()) { // a finger down during Snake starts a swipe, wherever it lands
      swipe = { x: e.clientX, y: e.clientY, moved: false, region: p && p.region, top: !!(p && p.top), uv: p && p.uv };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* not capturable */ } return;
    }
    if (!p) return; // only a press that lands on the console can grab and turn it
    if (e.pointerType === 'touch' && !touchReady()) return; // touch: this swipe is scrolling the page, not turning the console
    drag = { x: e.clientX, y: e.clientY, yaw: goal.yaw, pitch: goal.pitch, moved: false, region: p && p.region };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    hover.x = (e.clientX / innerWidth) * 2 - 1; hover.y = ((e.clientY - embedOffset) / displayHeight()) * 2 - 1;
    if (padDrag) { // screen pixels per CSS pixel, from how big the top screen is drawn
      const per = TW / (10.9 * displayHeight() / (2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))));
      padScroll = Math.max(0, Math.min(padMax, padDrag.s - (e.clientY - padDrag.y) * per)); if (reduced) drawTop(); return;
    }
    if (swipe) { // turn as soon as the finger has travelled far enough, then measure the next turn from there
      const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 22) { key(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); swipe.x = e.clientX; swipe.y = e.clientY; swipe.moved = true; }
      return;
    }
    if (dragFn) { dragFn(e); return; }
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 7) { drag.moved = true; canvas.classList.add('grabbing'); }
      if (drag.moved) {
        const sp = Math.max(0.006, 4.4 / innerWidth); // on a narrow screen each pixel turns it further: a swipe across a phone is about two-thirds of a turn
        const nowT = performance.now(); if (nowT - (drag.t || 0) > 40) { drag.px = drag.lx; drag.py = drag.ly; drag.pt = drag.t; drag.lx = e.clientX; drag.ly = e.clientY; drag.t = nowT; } drag.sp = sp; // remember the last stretch of the drag, for the flick on release
        goal.yaw = drag.yaw + dx * sp; // spin it all the way round to see the back
        goal.pitch = drag.pitch + dy * sp * 0.6; // free: flip it over to read the underside
      }
      return;
    }
    const p = pick(e);
    const inGame = !!(p && (p.top || p.screen) && S.play && openness() > 0.9); // over a game being played: an ordinary cursor, not the grab hand
    canvas.classList.toggle('grab', !!p && !inGame); canvas.classList.toggle('ingame', inGame);
    { const hv = p && p.prop && p.prop.userData.hover ? p.prop : null; if (lastHover && lastHover !== hv) lastHover.userData.hover(null); if (hv) hv.userData.hover(p.uv); lastHover = hv; }
    if (!p) { hover.x = 0; hover.y = 0; } // off the console: no tilt either
    if (p && p.region && p.region.home !== undefined && !S.sec && S.home !== p.region.home && !isBooting()) { S.home = p.region.home; redraw(); }
    setHot(p && p.region && openness() > 0.9 ? p.region.x + ',' + p.region.y : '');
    if (p && p.top && S.play) gamePtr('move', p.uv);
    canvas.classList.toggle('point', !!(p && (p.button || p.region || p.prop)));
  });
  function setHot(h) { if (S.hot !== h && S.booted && !isBooting()) { S.hot = h; drawBottom(); } } // refresh the phone companion controls when a button is hovered
  canvas.addEventListener('pointerleave', () => setHot(''));
  let padHeld = null;
  const endDrag = (e) => {
    if (S.play && S.play.inst.release) { S.play.inst.release('ptr'); if (padHeld) S.play.inst.release(padHeld); } padHeld = null;
    if (swipe) { // no travel means it was a tap: press whatever is under it, or restart after a game over
      const w = swipe; swipe = null; try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* already released */ }
      if (!w.moved) { if (w.region) w.region.fn(); else if (w.top) gamePtr('down', w.uv); else key('a'); }
      return;
    }
    if (padDrag) { padDrag = null; try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* already released */ } return; }
    if (dragFn) { if (dragEndFn) dragEndFn(); dragFn = null; dragEndFn = null; canvas.classList.remove('grabbing'); try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* already released */ } return; }
    if (!drag) return;
    if (drag.moved && drag.pt && e.clientX !== undefined) { // a flick keeps turning a little after the finger lifts
      const dtm = Math.max(16, performance.now() - drag.pt), vx = (e.clientX - drag.px) / dtm, vy = (e.clientY - drag.py) / dtm, lim = (v) => Math.max(-1.6, Math.min(1.6, v));
      if (Math.hypot(vx, vy) > 0.25) { goal.yaw += lim(vx * 160 * drag.sp); goal.pitch += lim(vy * 160 * drag.sp * 0.6); }
    }
    if (!drag.moved) {
      if (openness() < 0.1) scrollOpen(); // closed: a click on it opens it
      else if (drag.region) drag.region.fn();
    }
    drag = null; canvas.classList.remove('grabbing');
    try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* already released */ }
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', () => { if (drag) { goal.yaw = drag.yaw; goal.pitch = drag.pitch; } swipe = null; padDrag = null; // (a touch the browser took over as a scroll must not leave the console turned)
    if (dragEndFn) dragEndFn(); dragFn = null; dragEndFn = null; drag = null; canvas.classList.remove('grabbing'); });

  const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', a: 'a', b: 'b', x: 'x', y: 'y', Enter: 'a', ' ': 'a', Escape: 'b', Backspace: 'b', h: 'start', q: 'l', e: 'r' }; // the letters A, B, X, Y press the buttons with those letters
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest && e.target.closest('a')) return;
    if (openness() < 0.9) return; // closed: keys do nothing, the page just scrolls
    const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (!k) return;
    e.preventDefault();
    const b = buttons.find((m) => m.userData.key === k && !m.userData.code); // A presses the A button, not SELECT or START
    if (b) b.userData.press = 1;
    key(k);
  });
  const letGo = (k) => { if (S.play && S.play.inst.release) S.play.inst.release(k); }; // a game that steers while a button is held (Goose Kart) hears it let go
  addEventListener('keyup', (e) => { const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k) letGo(k); });
  addEventListener('blur', () => letGo('all'));

  /* ======================= boot + loop ======================= */
  const t0 = performance.now();
  redraw();
  if (document.fonts && document.fonts.load) {
    Promise.all([400, 500, 600, 700, 800].map((w) => document.fonts.load(`${w} 20px "Inter"`))).then(redraw, () => {});
  }
  setInterval(() => { if (S.booted && !S.play) drawTop(); }, 30000);

  let last = t0, topDrawn = 0, ent = reduced ? 1 : 0, entT = -1;
  if (!reduced) canvas.style.opacity = 0; else loaded();
  let frameActive = !EMBED || parent === window;
  let frameId = 0;
  const requestFrame = () => {
    if (!frameActive || document.hidden || frameId) return;
    last = performance.now();
    frameId = requestAnimationFrame(frame);
  };
  if (EMBED && parent !== window) addEventListener('message', (event) => {
    if (event.origin !== location.origin || event.source !== parent || event.data?.type !== 'directory-render-state') return;
    frameActive = event.data.active === true;
    if (frameActive) requestFrame();
    else if (frameId) { cancelAnimationFrame(frameId); frameId = 0; }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && frameId) { cancelAnimationFrame(frameId); frameId = 0; }
    else requestFrame();
  });
  function frame(now) {
    frameId = 0;
    if (!frameActive || document.hidden) return;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; // rAF time can precede t0
    const t = Math.max(0, (now - t0) / 1000);
    const k = 1 - Math.exp(-dt * 5);
    const pageProgress = scrollP();

    lidTarget = portfolioTransition.active ? OPEN : OPEN * THREE.MathUtils.smoothstep(pageProgress, 0.04, 0.9); // the scrollbar is the hinge; a disc transfer pins it open
    if (!reduced && !portfolioTransition.active && pageProgress < 0.001 && !drag && ent >= 1) { const w = (t - 3.2) % 4.5; if (t > 3.2 && w < 1.1) lidTarget += Math.sin(w / 1.1 * Math.PI) * 0.16; } // closed and untouched: the lid lifts a crack every few seconds
    lidAngle = portfolioTransition.freezeLidAngle !== null ? portfolioTransition.freezeLidAngle : reduced ? lidTarget : lidAngle + (lidTarget - lidAngle) * (1 - Math.exp(-dt * 8));
    const o = openness();
    if (EMBED) reportDirectoryState(portfolioTransition.active || now < openRequestUntil || pageProgress > 0.01 || o > 0.12 || discTravel > 0.01);
    if (o < 0.6 && !portfolioTransition.active) dvdCoverTarget = 0; // stow the optical cover before the main lid shuts over it
    if (portfolioTransition.active) dvdCoverTarget = !reduced && now - portfolioTransition.startedAt < 380 ? 1 : 0;
    const coverSpeed = o < 0.6 ? 16 : 8;
    dvdCoverPivot.rotation.x += (dvdCoverTarget * -1.25 - dvdCoverPivot.rotation.x) * (reduced ? 1 : 1 - Math.exp(-dt * coverSpeed));
    if (dvdCoverTarget === 0 && Math.abs(dvdCoverPivot.rotation.x) < 0.008) dvdCoverPivot.rotation.x = 0;
    const sceneProgress = THREE.MathUtils.smoothstep(pageProgress, 0.015, 0.72);
    discReveal += (pageProgress - discReveal) * (reduced ? 1 : 1 - Math.exp(-dt * 4.5));
    discTravel = THREE.MathUtils.smoothstep(discReveal, 0.06, 0.74);
    if (discTravel === 0 && pageProgress < 0.06) {
      discExitActive = false;
      exitOrbitStep = 0;
      wheelOrbitStep = null;
      orbitWheelRemainder = 0;
      easedOrbitStep = 0;
      autoOrbitStep = 0;
      autoMotionBlend = 0;
    }
    if (discLoop) discLoop.style.opacity = discInteraction.placed || discTravel > 0 ? '1' : '0';
    const discWidth = posterLayout && innerWidth <= 1000 ? innerWidth * .33 : stackedDiscs() ? Math.min(112, innerWidth * 0.27) : Math.min(500, Math.max(130, innerWidth * 0.35));
    const orbitRadius = Math.min(innerWidth * 0.5, Math.max(displayHeight() * 0.72, (discWidth + 40) / (2 * Math.sin(Math.PI / 8))));
    const orbitX = stackedDiscs() ? innerWidth * 0.5 : innerWidth * 1.14;
    const orbitY = (stackedDiscs() ? displayHeight() * 0.83 : displayHeight() * 0.5) + embedOffset;
    const hoveringDisc = discItems.some((disc) => disc.matches(':hover'));
    const autoIdle = EMBED && !reduced && discTravel > 0 && !discExitActive && !portfolioTransition.active && !discInteraction.selected && !discInteraction.placed && !drag && !hoveringDisc && document.visibilityState === 'visible' && now - lastDiscActionAt > 120;
    autoMotionBlend += ((autoIdle ? 1 : 0) - autoMotionBlend) * (1 - Math.exp(-dt * 12));
    if (autoIdle) autoOrbitStep += dt * 0.13 * autoMotionBlend;
    const orbitStepTarget = (wheelOrbitStep === null ? 0 : wheelOrbitStep) + autoOrbitStep;
    easedOrbitStep += (orbitStepTarget - easedOrbitStep) * (reduced ? 1 : 1 - Math.exp(-dt * 9));
    const orbitStep = easedOrbitStep;
    discItems.forEach((disc, i) => {
      const hoverTarget = !discInteraction.dragging && !discInteraction.placed && disc.matches(':hover') ? 1 : 0;
      discHover[i] += (hoverTarget - discHover[i]) * (reduced ? 1 : 1 - Math.exp(-dt * 14));
      disc.style.visibility = '';
      if (discInteraction.placed) {
        const selectedOnWell = discInteraction.selected === disc;
        disc.style.display = selectedOnWell ? 'block' : 'none';
        disc.style.pointerEvents = 'none';
        if (selectedOnWell) {
          disc.classList.toggle('is-docked', performance.now() - discInteraction.dockedAt < 380);
          disc.style.opacity = discInteraction.bayVisible ? '1' : '0';
          disc.style.visibility = discInteraction.bayVisible ? 'visible' : 'hidden';
          disc.style.zIndex = '4';
          disc.style.transformOrigin = '0 0';
          disc.style.filter = 'none';
        }
        return;
      }
      if (discInteraction.selected === disc && discInteraction.dragging) {
        disc.classList.remove('scattering');
        disc.style.transformOrigin = '';
        disc.style.filter = '';
        disc.style.display = 'block';
        disc.style.pointerEvents = 'auto';
        disc.style.opacity = '1';
        disc.style.zIndex = '4';
        const bayFitScale = Math.min(1.06, discInteraction.dropRadius * 2 / discWidth);
        const dragScale = 1.06 + (bayFitScale - 1.06) * THREE.MathUtils.smoothstep(discInteraction.proximity, 0.02, 0.9);
        disc.style.transform = `translate3d(${discInteraction.x}px, ${discInteraction.y}px, 0) translate(-50%, -50%) scale(${dragScale})`;
        return;
      }
      if (discInteraction.selected) {
        const scatter = discScatter[i];
        disc.classList.add('scattering');
        disc.style.display = 'block';
        disc.style.pointerEvents = 'none';
        disc.style.opacity = '0';
        disc.style.zIndex = '1';
        disc.style.transform = `translate3d(${orbitX + scatter.x}px, ${orbitY + scatter.y}px, 0) translate(-50%, -50%) scale(.72)`;
        return;
      }
      disc.classList.remove('scattering');
      disc.style.transformOrigin = '';
      disc.style.filter = '';
      disc.style.opacity = '';
      disc.style.zIndex = '';
      let relative;
      let loopRelative = ((i - orbitStep) % discItems.length + discItems.length) % discItems.length;
      if (loopRelative >= discItems.length - 1) loopRelative -= discItems.length;
      if (discExitActive) {
        // Continue each visible disc along the orbit it occupied when the
        // console started closing, instead of swapping in a new disc.
        let start = ((i - exitOrbitStep) % discItems.length + discItems.length) % discItems.length;
        if (start >= discItems.length - 1) start -= discItems.length;
        relative = start >= -1 && start < 3 ? start + (start < 0 ? -3 : 3) * (1 - discTravel) : 4;
      } else if (discTravel < 0.999) {
        // Keep the original entrance path moving as soon as its first disc appears.
        relative = i < 3 ? i + 3 * (1 - discTravel) - orbitStep : discTravel > 0.7 ? loopRelative : 4;
      } else {
        relative = loopRelative;
      }
      if (relative < -1 || relative >= 3 || discTravel === 0) { disc.style.display = 'none'; disc.style.pointerEvents = 'none'; return; }
      disc.style.display = 'block';
      disc.style.pointerEvents = 'auto';
      const angle = THREE.MathUtils.degToRad(225 - relative * 45);
      const x = stackedDiscs() ? innerWidth * (relative + 0.5) / 3 : orbitX + Math.cos(angle) * orbitRadius;
      const y = stackedDiscs() ? orbitY : orbitY + Math.sin(angle) * orbitRadius;
      const breath = 1 + autoMotionBlend * 0.014 * Math.sin(t * 1.4 + i * 0.7);
      const drift = autoMotionBlend * 5 * Math.sin(t * 1.1 + i * 0.6);
      const hoverLift = reduced ? 0 : discHover[i] * (9 + 2.5 * Math.sin(t * 2.5 + i));
      disc.style.transform = `translate3d(${x}px, ${y + drift - hoverLift}px, 0) translate(-50%, -50%) scale(${breath + (reduced ? 0 : discHover[i] * 0.035)})`;
    });
    if (S.booted && o < 0.25) { // shut: power down, so the next open starts from scratch with the boot sequence
      S.play = null;
      S.booted = false; S.sec = null; S.home = 0; S.i = 0; redraw();
      goal.yaw = Math.round(goal.yaw / (Math.PI * 2)) * Math.PI * 2; goal.pitch = Math.round(goal.pitch / (Math.PI * 2)) * Math.PI * 2; // and it faces front again, however it had been turned
    }
    if (!S.booted && o > 0.7) { S.booted = true; S.bootAt = reduced ? -1e9 : performance.now() / 1000; redraw(); if (!reduced) { S.changed = S.bootAt + BOOT; setTimeout(() => { drawTop(); drawBottom(); }, BOOT * 1000 + 40); } }
    document.body.classList.toggle('open', o > 0.9);
    document.body.classList.toggle('moved', pageProgress > 0.01 || o > 0.3);
    if (introEl) introEl.style.opacity = Math.max(0, 1 - o * 2.5);
    lid.rotation.x = -lidAngle;
    zoom();
    const lit = THREE.MathUtils.smoothstep(lidAngle, 0.5, 1.5);
    topMat.color.setScalar(lit);
    { const up = popped ? THREE.MathUtils.smoothstep(lidAngle, 1.3, 1.85) : 0; // the floating sheets only stand off the glass once the lid is well open
      // looking through a window: as the pointer moves across the page (standing in for your head), the near sheets slide against the
      // background the other way, further the nearer they float. The console itself stays still.
      const kk = 1 - Math.exp(-dt * 7); look.x += (look.tx - look.x) * kk; look.y += (look.ty - look.y) * kk;
      rise.forEach((r) => { const goal = popped ? 1 : 0; r.s += ((goal - r.v) * r.k - r.s * 2 * Math.sqrt(r.k) * 0.62) * dt; r.v += r.s * dt; if (reduced) { r.v = goal; r.s = 0; } if (Math.abs(r.v) < 0.002 && !goal) { r.v = 0; r.s = 0; } });
      popSheets.forEach((stack, i) => { const rv = Math.max(0, rise[i].v) * up, top = (i ? 2.2 : 1.1) * rv;
        stack.forEach((m) => { const d = top; m.visible = popped; m.position.y = -0.032 - Math.max(0.004, d); const f = 1 - d / Math.max(10, dist); m.scale.set(f, 1, f); m.material.color.setScalar(lit * m.userData.shade); }); });
      // the stickers: solid tiles standing off the glass, each leaning and turning a little so their sides catch the eye even head-on
      const rv = Math.max(0, rise[1].v) * up, tt = now / 1000;
      grabbed.forEach((g, n) => { const T = tileAt(n), top = 2.6 * rv, thick = 0.55 * rv, f = 1 - top / Math.max(10, dist), w = g.w / TW * 10.9 * f, hh = g.h / TH * 6.54 * f;
        if (T.im !== g.im) { T.im = g.im; T.face.material.map = texOf(g.im); T.face.material.needsUpdate = true; T.og = outlineOf(g.im); if (T.og) T.cut.geometry = T.og; }
        const key = (w * 20 | 0) + 'x' + (hh * 20 | 0); if (T.key !== key) { T.key = key; T.body.geometry = blockOf(w, hh); }
        T.outer.visible = popped; T.outer.position.set((g.X / TW - 0.5) * 10.9 * f, -0.032 - Math.max(0.004, top - thick), LZ - 0.05 + (0.5 - g.Y / TH) * 6.54 * f);
        T.outer.rotation.set(((n % 3) - 1) * 0.07 * rv, 0, ((n % 2) ? 0.08 : -0.08) * rv); T.inner.rotation.y = -g.rot; // a slight fixed lean, so the sides show; no constant wobble
        T.body.scale.set(1, Math.max(0.001, thick), 1); T.body.material.color.setHex(0xdcdfe4).multiplyScalar(lit); T.body.material.opacity = g.a; T.body.material.transparent = g.a < 0.99;
        T.body.visible = !T.og; T.cut.visible = !!T.og;
        if (T.og) { T.cut.scale.set(w, Math.max(0.001, thick), hh); T.cut.material.color.setScalar(lit); T.cut.material.opacity = g.a; T.cut.material.transparent = g.a < 0.99; }
        T.face.scale.set(w * (T.og ? 1 : 1.02), 1, hh * (T.og ? 1 : 1.02)); T.face.position.y = -thick - 0.006; T.face.material.opacity = g.a; T.face.material.color.setScalar(lit); });
      for (let n = grabbed.length; n < tiles.length; n++) tiles[n].outer.visible = false; }
    if (S.play && S.booted) { S.play.inst.step(dt); drawTop(); const hh = S.play.inst.hud().join('|'); if (hh !== S.play.hud) drawBottom(); }
    else if (!reduced && S.booted && lit > 0.05) { // the top screen is alive
      // Upload the screen every frame only while its content changes. A static screen refreshes once a second on every device.
      const nowS = now / 1000, live = performance.now() / 1000 - S.changed < 1.0 || isBooting() || music.on || padDrag || (S.toast && performance.now() / 1000 < S.toast.until) || performance.now() / 1000 - secret.at < SECRET_FOR + 0.2;
      const loadingProject = portfolioTransition.active && portfolioTransition.phase === 'settling';
      if (loadingProject ? nowS - topDrawn > 1 / 24 : live || nowS - topDrawn > 1) { drawTop(); topDrawn = nowS; }
    }
    if (isBooting()) drawBottom();

    const px = drag ? 0 : hover.x * 0.07, py = drag ? 0 : hover.y * 0.04;
    const kf = drag ? 1 - Math.exp(-dt * 16) : k; // while a finger or the mouse is turning it, it follows closely; let go and it eases
    if (!portfolioTransition.active) {
      orbit.yaw += (goal.yaw + px - orbit.yaw) * (reduced ? 1 : kf);
      orbit.pitch += (goal.pitch + py - orbit.pitch) * (reduced ? 1 : kf);
    }
    // closed: tipped toward the camera so the stickers read; open: upright
    // arrival: on load it rises up from below the page, turning a full circle (so the stickers on the lid flash past), overshoots a touch, and settles
    if (ent < 1) { if (entT < 0) { entT = now; loaded(); } ent = Math.min(1, (now - entT) / 1700); canvas.style.opacity = Math.min(1, ent * 4); if (ent >= 1) canvas.style.opacity = ''; }
    const eo = 1 - Math.pow(1 - ent, 3), eq = ent - 1, eb = 1 + 2.2 * eq * eq * eq + 1.2 * eq * eq; // ease-out, and ease-out with a small overshoot
    rig.rotation.set(orbit.pitch + (1 - o) * 0.3 + 0.7 * (1 - eo) * (1 - eo), orbit.yaw - (1 - o) * 0.38 - Math.PI * 2 * (1 - eo), -0.35 * (1 - eo) * (1 - eo));
    device.position.lerpVectors(POS_CLOSED, POS_OPEN, o);
    device.position.y += 6.6 * xView.u;                                       // exploded: the parts drop below, so the shell rides up to keep the stack in view
    rig.position.y = reduced ? 0 : Math.sin(t * 1.1) * 0.12 - 9 * (1 - eo) * (1 - eo);
    const s = 0.45 + 0.55 * eb;
    // Leave a visible margin around the closed lid inside the fixed-height canvas.
    rig.scale.setScalar(s * (1 + (1 - o) * (innerWidth <= 1000 && !posterLayout ? -0.2 : -0.05)) * (1 - 0.36 * xView.u) * (1 - 0.42 * sceneProgress));
    rig.scale.multiplyScalar(1 + 0.24 * discInteraction.dock);
    rig.position.x = (stackedDiscs() ? 0 : -2.6 * xView.u - 5.5 * sceneProgress) * (1 - discInteraction.dock); // bring the console back to the middle while loading a disc
    if (portfolioTransition.freezeRigPose) {
      rig.position.copy(portfolioTransition.freezeRigPose.position);
      rig.rotation.copy(portfolioTransition.freezeRigPose.rotation);
      rig.scale.copy(portfolioTransition.freezeRigPose.scale);
    }
    camera.updateMatrixWorld(true);
    device.updateWorldMatrix(true, false);
    lidShell.updateWorldMatrix(true, false);
    coverDisk.updateWorldMatrix(true, false);
    discVisibilityTarget.copy(discDockWorld).applyMatrix4(device.matrixWorld);
    discDockScreen.copy(discVisibilityTarget).project(camera);
    const bayInView = discDockScreen.z >= -1 && discDockScreen.z <= 1;
    discVisibilityNormal.set(0, 1, 0).transformDirection(device.matrixWorld);
    discVisibilityDirection.copy(camera.position).sub(discVisibilityTarget).normalize();
    const bayFacesCamera = discVisibilityNormal.dot(discVisibilityDirection) > 0.025;
    const discRadius = 3.13 * 0.94, discY = TOP + 0.034, discZ = -0.45;
    const discCorners = [
      [-discRadius, discY, discZ - discRadius], [discRadius, discY, discZ - discRadius],
      [discRadius, discY, discZ + discRadius], [-discRadius, discY, discZ + discRadius],
    ];
    discCorners.forEach(([x, y, z], i) => {
      discQuadWorld[i].set(x, y, z).applyMatrix4(device.matrixWorld);
      discQuadScreen[i].copy(discQuadWorld[i]).project(camera);
    });
    const quadInView = discQuadScreen.every((point) => point.z >= -1 && point.z <= 1 && Number.isFinite(point.x) && Number.isFinite(point.y));
    const bayViewDistance = camera.position.distanceTo(discVisibilityTarget);
    discVisibilityRay.set(camera.position, discVisibilityDirection.negate());
    discVisibilityRay.near = 0.025;
    discVisibilityRay.far = Math.max(0.026, bayViewDistance - 0.045);
    const bayOccluded = !!discInteraction.selected && discVisibilityRay.intersectObjects(discOccluders, false).length > 0;
    const driveCoverOpen = dvdCoverPivot.rotation.x < -0.65;
    discInteraction.bayVisible = bayInView && quadInView && bayFacesCamera && !bayOccluded && driveCoverOpen;
    if (discInteraction.placed && discInteraction.selected) {
      const disc = discInteraction.selected, width = discWidth, height = discWidth;
      const quad = discQuadScreen.map((point) => ({ x: (point.x * 0.5 + 0.5) * innerWidth, y: embedOffset + (-point.y * 0.5 + 0.5) * displayHeight() }));
      const matrix = discPerspectiveMatrix(width, height, quad);
      const visible = discInteraction.bayVisible && !!matrix;
      disc.style.transform = matrix;
      disc.style.opacity = visible ? '1' : '0';
      disc.style.visibility = visible ? 'visible' : 'hidden';
    }
    const dockX = (discDockScreen.x * 0.5 + 0.5) * innerWidth;
    const dockY = embedOffset + (-discDockScreen.y * 0.5 + 0.5) * displayHeight();
    discDockX1.set(-3.13, TOP + 0.034, -0.45).applyMatrix4(device.matrixWorld).project(camera);
    discDockX2.set(3.13, TOP + 0.034, -0.45).applyMatrix4(device.matrixWorld).project(camera);
    discDockZ1.set(0, TOP + 0.034, -3.58).applyMatrix4(device.matrixWorld).project(camera);
    discDockZ2.set(0, TOP + 0.034, 2.68).applyMatrix4(device.matrixWorld).project(camera);
    const projectX = (v) => v.x * innerWidth * 0.5, projectY = (v) => v.y * displayHeight() * 0.5;
    const bayDiameterX = Math.hypot(projectX(discDockX2) - projectX(discDockX1), projectY(discDockX2) - projectY(discDockX1));
    const bayDiameterZ = Math.hypot(projectX(discDockZ2) - projectX(discDockZ1), projectY(discDockZ2) - projectY(discDockZ1));
    discInteraction.dockX = dockX;
    discInteraction.dockY = dockY;
    discInteraction.dropRadius = Math.min(bayDiameterX, bayDiameterZ) * 0.46;
    const dockDistance = Math.hypot(discInteraction.x - dockX, discInteraction.y - dockY);
    const dockTarget = discInteraction.placed ? 1 : discInteraction.dragging ? 1 - THREE.MathUtils.smoothstep(dockDistance, Math.min(120, innerWidth * .1), Math.min(innerWidth, displayHeight()) * 0.58) : 0;
    discInteraction.proximity = discInteraction.dragging ? THREE.MathUtils.clamp(1 - dockDistance / Math.max(1, discInteraction.dropRadius), 0, 1) : 0;
    discInteraction.dock += (dockTarget - discInteraction.dock) * (reduced ? 1 : 1 - Math.exp(-dt * 5.5));
    if (discInteraction.dragging) dvdCoverTarget = discInteraction.dock > 0.12 ? 1 : 0;
    if (portfolioTransition.active) updatePortfolioTransition(now, projectPortfolioScreen());
    for (const f of tickers) f(dt, t);
    for (const m of slides) { const s = m.userData.s; s.cur += (s.tgt - s.cur) * (1 - Math.exp(-dt * 11)); m.position.copy(s.base).addScaledVector(s.d, s.cur); }
    for (const b of buttons) {
      const u = b.userData;
      if (u.press > 0.001) { u.press *= Math.exp(-dt * 12); b.position.y = u.y0 - 0.09 * u.press; }
    }
    renderer.render(scene, camera);
    if (!painted && EMBED && parent !== window && !renderer.getContext().isContextLost()) {
      painted = true;
      parent.postMessage({type:'directory-painted'},siteOrigin);
    }
    frameId = requestAnimationFrame(frame);
  }
  requestFrame();
  if (EMBED && parent !== window) parent.postMessage({ type: 'directory-render-ready' }, siteOrigin);

  // small hook so the page can be driven from the console / tests
  window.__handheld = { hot: () => S.hot, key, enter, goHome, goal, burst, scrollOpen, props, isRendering: () => !!frameId, debugDrive: () => ({ x: discInteraction.dockX, y: discInteraction.dockY, radius: discInteraction.dropRadius, proximity: discInteraction.proximity, dragging: discInteraction.dragging, placed: discInteraction.placed, phase: portfolioTransition.phase, pageReady: portfolioTransition.warmup?.pageReady || false }) };
})();

