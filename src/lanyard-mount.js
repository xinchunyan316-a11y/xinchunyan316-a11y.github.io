// The card artwork is kept as inline SVG so it also loads from file:// pages.
const svgUrl = svg => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

const frontImage = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1125" viewBox="0 0 800 1125">
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="0.82" y2="1"><stop stop-color="#4d3040"/><stop offset=".54" stop-color="#272028"/><stop offset="1" stop-color="#17151b"/></linearGradient>
  <linearGradient id="photo-tint" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#190d19" stop-opacity=".08"/></linearGradient>
  <clipPath id="photo-clip"><rect x="150" y="185" width="500" height="480" rx="28"/></clipPath>
</defs>
<rect width="800" height="1125" fill="url(#bg)"/>
<rect x="44" y="42" width="712" height="1040" rx="31" fill="none" stroke="#cdb4c4" stroke-width="4"/>
<path d="M62 61h676" stroke="#f14b9b" stroke-width="14"/>
<text x="82" y="145" fill="#fff" font-family="Arial,sans-serif" font-size="31" font-weight="800" letter-spacing="5">XIN CHUNYAN</text>
<text x="712" y="145" fill="#f78abc" font-family="Arial,sans-serif" font-size="29" text-anchor="end">© 2026</text>
<g clip-path="url(#photo-clip)">
  <image href="__PORTRAIT_DATA_URL__" x="150" y="185" width="500" height="480" preserveAspectRatio="xMidYMid slice"/>
  <rect x="150" y="185" width="500" height="480" fill="url(#photo-tint)"/>
</g>
<rect x="150" y="185" width="500" height="480" rx="28" fill="none" stroke="#f35aa3" stroke-width="4"/>
<text x="147" y="807" fill="#ec2d86" font-family="'Microsoft YaHei','Noto Sans CJK SC',Arial,sans-serif" font-size="108" font-weight="900" letter-spacing="-4">信春燕</text>
<text x="139" y="797" fill="#fff" stroke="#1b111c" stroke-width="3" paint-order="stroke fill" font-family="'Microsoft YaHei','Noto Sans CJK SC',Arial,sans-serif" font-size="108" font-weight="900" letter-spacing="-4">信春燕</text>
<path d="M145 838h445" stroke="#f34b9b" stroke-width="5"/>
<g font-family="'Microsoft YaHei','Noto Sans CJK SC',Arial,sans-serif">
  <text x="148" y="901" fill="#f5b0d0" font-size="34">学校</text>
  <text x="650" y="901" fill="#f6edf3" font-size="30" text-anchor="end" font-family="KaiTi,'STKaiti','Microsoft YaHei',serif">福州大学（211）</text>
  <path d="M148 926h502" stroke="#87536f" stroke-width="2"/>
  <text x="148" y="968" fill="#f5b0d0" font-size="34">专业</text>
  <text x="650" y="968" fill="#f6edf3" font-size="30" text-anchor="end" font-family="KaiTi,'STKaiti','Microsoft YaHei',serif">数字媒体艺术</text>
  <path d="M148 991h502" stroke="#87536f" stroke-width="2"/>
  <text x="148" y="1034" fill="#f5b0d0" font-size="34">毕业时间</text>
  <text x="650" y="1034" fill="#f6edf3" font-size="30" text-anchor="end" font-family="KaiTi,'STKaiti','Microsoft YaHei',serif">28年本科毕业</text>
  <path d="M148 1057h502" stroke="#87536f" stroke-width="2"/>
</g>
</svg>`);

const backImage = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1125" viewBox="0 0 800 1125">
<defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f474af"/><stop offset=".55" stop-color="#e84a99"/><stop offset="1" stop-color="#ac2c75"/></linearGradient></defs>
<rect width="800" height="1125" fill="url(#b)"/>
<rect x="43" y="42" width="714" height="1040" rx="31" fill="none" stroke="#ffe2ef" stroke-width="4"/>
<text x="82" y="145" fill="#281721" font-family="Arial,sans-serif" font-size="30" font-weight="800" letter-spacing="4">XIN CHUNYAN / 2026</text>
<image href="__QR_DATA_URL__" x="480" y="158" width="250" height="250"/>
<g font-family="'Microsoft YaHei','Noto Sans CJK SC',Arial,sans-serif">
  <text x="82" y="300" fill="#fff" font-size="61" font-weight="900">实习经历</text>
  <path d="M82 322h260" stroke="#fff" stroke-width="5"/>
  <text x="82" y="399" fill="#fff" font-size="39" font-weight="800">易车公司</text>
  <text x="82" y="447" fill="#ffe3ef" font-size="31">设计助理　2025.12—2026.03</text>
  <text x="82" y="566" fill="#fff" font-size="61" font-weight="900">项目经历</text>
  <path d="M82 588h260" stroke="#fff" stroke-width="5"/>
  <text x="82" y="665" fill="#fff" font-size="37" font-weight="800">蚂蚁摄影APP界面改版设计</text>
  <text x="82" y="712" fill="#ffe3ef" font-size="30">UI×UX设计师　2026.09—2026.11</text>
  <text x="82" y="794" fill="#fff" font-size="37" font-weight="800">叮咚买菜APP运营活动设计</text>
  <text x="82" y="841" fill="#ffe3ef" font-size="30">视觉设计师　2026.07—2026.08</text>
  <text x="82" y="923" fill="#fff" font-size="37" font-weight="800">票星球APP界面改版设计</text>
  <text x="82" y="970" fill="#ffe3ef" font-size="30">UI设计师　2025.07—2025.09</text>
</g>
</svg>`);

const strapImage = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="120" viewBox="0 0 1200 120">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#c62978"/><stop offset=".18" stop-color="#f45aa5"/><stop offset=".5" stop-color="#ff94c2"/><stop offset=".82" stop-color="#e13a8e"/><stop offset="1" stop-color="#a72166"/></linearGradient></defs>
<rect width="1200" height="120" fill="url(#s)"/>
<path d="M0 7h1200M0 113h1200" stroke="#fcd8e9" stroke-width="3" opacity=".8"/>
<g fill="#1b0e18" font-family="Arial,sans-serif" font-size="52" font-weight="900" letter-spacing="5"><text x="48" y="78">XIN CHUNYAN ✳</text><text x="635" y="78">XIN CHUNYAN ✳</text></g>
</svg>`);

if (host) {
  Lanyard({
    frontImage,
    backImage,
    strapImage,
    imageFit: 'cover',
    cardColor: '#120e15',
    orientation: 'portrait',
    finish: 'glossy',
    cornerRadius: 0.3,
    size: window.innerWidth <= 700 ? 0.18 : window.innerWidth <= 1000 ? 0.27 : 0.36,
    anchor: 'right',
    strapLength: 0.48,
    strapColor: '#f45aa5',
    strapWidth: 0.65,
    metal: 'silver',
    gravity: 1,
    damping: 0.5,
    elasticity: 0.5,
    breeze: 0.38,
    interactive: true,
    intro: false
  });
  effects.forEach(effect => effect());
  if (host.querySelector('canvas')) {
    const showArtwork = () => host.classList.add('is-ready');
    if (host.dataset.lanyardTextures === 'ready') showArtwork();
    else host.addEventListener('lanyard-textures-ready', showArtwork, { once: true });
  }
  else {
    const fallback = host.querySelector('.lanyard-fallback');
    const followCover = () => { fallback.style.translate = `0 ${document.getElementById('home').getBoundingClientRect().top}px`; };
    window.addEventListener('scroll', followCover, { passive: true });
    followCover();
  }
}
