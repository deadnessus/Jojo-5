// Desenho 3D do jogo (usa a biblioteca Three.js, que fica em vendor/three.min.js).
// Aqui só se desenha: as regras do jogo ficam em jogo.js.
// Todas as texturas e modelos são feitos pelo próprio código.
'use strict';
window.Mundo3D = (() => {
  const T = window.THREE;
  const ALTURA = 1.5;
  let fovBase = 72;     // altura das paredes
  const OLHO = 0.62;      // altura dos olhos do jogador

  // ------------------------------------------------------------------ Renderizador
  const cv = document.getElementById('tela');
  const ren = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  ren.setPixelRatio(1);
  // Gráficos: 'realista' (imagem nítida, sombras do sol, cores de cinema) ou 'leve' (pixelado, rápido)
  let qualidade = 'realista';
  try { qualidade = localStorage.getItem('cidade-graficos') || 'realista'; } catch (e) { qualidade = 'realista'; }
  ren.shadowMap.type = T.PCFSoftShadowMap;
  const todasTexturas = [];
  const celular = matchMedia('(pointer: coarse)').matches;
  ren.autoClear = false;
  ren.info.autoReset = false;
  const cena = new T.Scene();
  const cam = new T.PerspectiveCamera(72, 1, 0.04, 70);
  cam.rotation.order = 'YXZ';
  const cenaArma = new T.Scene();
  const camArma = new T.PerspectiveCamera(60, 1, 0.01, 5);
  cenaArma.add(new T.AmbientLight(0xffe0c0, 2.2));
  const solArma = new T.DirectionalLight(0xffd0a0, 2.4); solArma.position.set(-1, 2, 2); cenaArma.add(solArma);

  let estiloQ2 = false; // vídeo de abertura no estilo dos jogos 3D antigos (pixels grandes)
  function redimensionar() {
    const real = qualidade === 'realista' && !estiloQ2;
    // leve: resolução baixa de propósito (visual pixelado, rápido no celular); realista: resolução da tela
    const esc = estiloQ2 ? Math.min(1, 230 / Math.min(innerHeight, innerWidth * 1.2)) : real ? 1 : Math.min(1, 440 / Math.min(innerHeight, innerWidth * 1.2));
    const w = Math.max(160, Math.round(innerWidth * esc)), h = Math.max(120, Math.round(innerHeight * esc));
    ren.setPixelRatio(real && !celular ? Math.min(window.devicePixelRatio || 1, 1.5) : 1);
    ren.setSize(w, h, false);
    cv.style.imageRendering = real ? 'auto' : 'pixelated';
    const a = w / h;
    fovBase = a < 1 ? 88 : 72;
    cam.aspect = a; cam.fov = fovBase; cam.updateProjectionMatrix();
    camArma.aspect = a; camArma.fov = a < 1 ? 80 : 60; camArma.updateProjectionMatrix();
  }

  // ------------------------------------------------------------------ Utilidades de desenho
  let semente = 7;
  const rnd = () => { semente = (semente * 16807) % 2147483647; return (semente - 1) / 2147483646; };
  const cor = (c, d = 0, a = 1) => `rgba(${Math.max(0, Math.min(255, c[0] + d)) | 0},${Math.max(0, Math.min(255, c[1] + d)) | 0},${Math.max(0, Math.min(255, c[2] + d)) | 0},${a})`;
  const TS = 64;
  function tela(w, h, desenhar, granulado = 0) {
    const k = w <= 64 && h <= 128 ? 4 : w <= 128 && h <= 128 ? 2 : 1; // texturas pequenas ganham mais detalhe
    const c = document.createElement('canvas'); c.width = w * k; c.height = h * k;
    const g = c.getContext('2d'); g.scale(k, k); desenhar(g, w, h);
    if (granulado) {
      // manchas de sujeira e desgaste
      for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(20,12,4,${0.04 + rnd() * 0.07})`; g.beginPath(); g.arc(rnd() * w, rnd() * h, 3 + rnd() * 10, 0, Math.PI * 2); g.fill(); }
      // pontinhos e manchinhas finas (pedra e terra de verdade são cheias de detalhe)
      for (let i = 0; i < w * h * 0.06; i++) { g.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${rnd() * 0.18})` : `rgba(255,245,220,${rnd() * 0.12})`; g.fillRect(rnd() * w, rnd() * h, 0.5 + rnd() * 1.5, 0.5 + rnd()); }
      g.setTransform(1, 0, 0, 1, 0, 0);
      w *= k; h *= k;
      const d = g.getImageData(0, 0, w, h);
      for (let i = 0; i < d.data.length; i += 4) {
        if (d.data[i + 3] === 0) continue;
        const n = (rnd() - 0.5) * granulado;
        d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n;
      }
      g.putImageData(d, 0, 0);
    }
    return c;
  }
  function textura(c, rx = 1, ry = 1, suave = false) {
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.magFilter = suave || qualidade === 'realista' ? T.LinearFilter : T.NearestFilter;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.anisotropy = qualidade === 'realista' ? Math.min(8, ren.capabilities.getMaxAnisotropy()) : 1;
    t.userData.suave = suave;
    todasTexturas.push(t);
    return t;
  }
  function circulo(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  function linha(g, x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
  function tijolos(g, base, rejunte, altLinha, cols) {
    g.fillStyle = cor(rejunte); g.fillRect(0, 0, TS, TS);
    const lw = TS / cols;
    for (let r = 0; r < TS / altLinha; r++) {
      const off = (r % 2) * lw / 2;
      for (let c = -1; c <= cols; c++) {
        const x = c * lw + off, y = r * altLinha;
        g.fillStyle = cor(base, (rnd() - 0.5) * 34); g.fillRect(x + 1, y + 1, lw - 2, altLinha - 2);
        g.fillStyle = 'rgba(255,240,200,0.14)'; g.fillRect(x + 1, y + 1, lw - 2, 1);
        g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x + 1, y + altLinha - 2, lw - 2, 1);
      }
    }
  }
  function rachaduras(g, n) {
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1;
    for (let i = 0; i < n; i++) {
      let x = rnd() * TS, y = rnd() * TS; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 4; k++) { x += (rnd() - 0.5) * 12; y += rnd() * 8; g.lineTo(x, y); }
      g.stroke();
    }
  }

  // ------------------------------------------------------------------ Texturas
  const telas = {};
  telas[1] = tela(TS, TS, g => {
    tijolos(g, [156, 126, 86], [64, 52, 34], 16, 2); rachaduras(g, 3);
    for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(${50 + rnd() * 30},${96 + rnd() * 40},${30 + rnd() * 20},0.55)`; circulo(g, rnd() * TS, rnd() * TS, 2 + rnd() * 5); }
    g.strokeStyle = 'rgba(46,96,30,0.85)'; g.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) { let x = rnd() * TS, y = 0; g.beginPath(); g.moveTo(x, y); while (y < 30 + rnd() * 30) { y += 4; x += (rnd() - 0.5) * 4; g.lineTo(x, y); } g.stroke(); }
  }, 26);
  telas[2] = tela(TS, TS, g => {
    tijolos(g, [128, 112, 86], [52, 50, 36], 16, 2);
    for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(${50 + rnd() * 30},${100 + rnd() * 50},${30 + rnd() * 20},0.65)`; circulo(g, rnd() * TS, rnd() * TS * 0.7, 2 + rnd() * 6); }
    g.strokeStyle = 'rgba(60,120,40,0.7)'; g.lineWidth = 2;
    for (let i = 0; i < 5; i++) { const x = rnd() * TS; linha(g, x, 0, x + (rnd() - 0.5) * 6, 20 + rnd() * 40); }
  }, 26);
  telas[3] = tela(TS, TS, g => {
    g.fillStyle = cor([70, 56, 38]); g.fillRect(0, 0, TS, TS);
    const simbolos = [
      (x, y) => { g.beginPath(); g.ellipse(x, y, 9, 5, 0, 0, Math.PI * 2); g.stroke(); circulo(g, x, y, 2.5); linha(g, x - 2, y + 5, x - 5, y + 11); },
      (x, y) => { g.beginPath(); g.ellipse(x, y - 6, 4, 5, 0, 0, Math.PI * 2); g.stroke(); linha(g, x, y - 1, x, y + 12); linha(g, x - 7, y + 2, x + 7, y + 2); },
      (x, y) => { g.beginPath(); g.moveTo(x - 9, y + 6); g.quadraticCurveTo(x - 2, y - 10, x + 6, y - 3); g.lineTo(x + 10, y - 2); g.stroke(); linha(g, x - 2, y + 2, x - 2, y + 10); linha(g, x + 2, y + 2, x + 3, y + 10); },
      (x, y) => { for (let k = 0; k < 3; k++) { g.beginPath(); for (let i = 0; i <= 18; i++) g.lineTo(x - 9 + i, y - 6 + k * 6 + Math.sin(i * 0.9) * 2); g.stroke(); } },
    ];
    let s = 0;
    for (let by = 0; by < 2; by++) for (let bx = 0; bx < 2; bx++) {
      const x = bx * 32, y = by * 32;
      g.fillStyle = cor([176, 146, 100], (rnd() - 0.5) * 24); g.fillRect(x + 1, y + 1, 30, 30);
      g.fillStyle = 'rgba(255,240,200,0.18)'; g.fillRect(x + 1, y + 1, 30, 2);
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x + 1, y + 29, 30, 2);
      g.strokeStyle = 'rgba(70,40,15,0.85)'; g.fillStyle = 'rgba(70,40,15,0.85)'; g.lineWidth = 2;
      simbolos[(s++ + by) % 4](x + 16, y + 16);
    }
    rachaduras(g, 2);
  }, 22);
  telas[4] = tela(TS, TS, g => {
    tijolos(g, [214, 168, 52], [110, 74, 18], 32, 2);
    g.fillStyle = 'rgba(255,255,220,0.5)';
    for (let i = 0; i < 6; i++) g.fillRect(rnd() * TS, rnd() * TS, 2, 2);
    g.strokeStyle = 'rgba(120,20,20,0.8)'; g.lineWidth = 3; linha(g, 0, 32, 64, 32);
    g.fillStyle = '#2a6ab0'; for (let x = 4; x < 64; x += 16) circulo(g, x + 4, 32, 3);
  }, 20);
  const porta = g => {
    g.fillStyle = cor([60, 36, 16]); g.fillRect(0, 0, TS, TS);
    for (let i = 0; i < 4; i++) { g.fillStyle = cor([118, 76, 38], (rnd() - 0.5) * 30); g.fillRect(i * 16 + 1, 0, 14, TS); }
    g.fillStyle = cor([96, 96, 104]); g.fillRect(0, 9, TS, 6); g.fillRect(0, 49, TS, 6);
    g.fillStyle = cor([40, 40, 44]); for (let x = 4; x < 64; x += 10) { g.fillRect(x, 11, 2, 2); g.fillRect(x, 51, 2, 2); }
    g.fillStyle = cor([70, 56, 38]); g.fillRect(0, 0, 3, TS); g.fillRect(61, 0, 3, TS);
  };
  telas[5] = tela(TS, TS, porta, 22);
  telas[6] = tela(TS, TS, g => {
    porta(g);
    g.fillStyle = '#e0b030'; g.fillRect(22, 22, 20, 22); g.strokeStyle = '#7a5208'; g.lineWidth = 2; g.strokeRect(22, 22, 20, 22);
    g.fillStyle = '#100800'; circulo(g, 32, 30, 3); g.fillRect(31, 30, 3, 9);
  }, 16);
  telas[7] = tela(TS, TS, g => {
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 34);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, '#7ff0ff'); gr.addColorStop(0.6, '#2a6aff'); gr.addColorStop(1, '#2a0a60');
    g.fillStyle = gr; g.fillRect(0, 0, TS, TS);
    g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 2;
    for (let k = 0; k < 3; k++) { g.beginPath(); for (let i = 0; i < 40; i++) { const a = i * 0.32 + k * 2.1, r = i * 0.8; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.stroke(); }
  }, 10);
  telas[8] = tela(TS, TS, g => {
    tijolos(g, [150, 122, 84], [64, 50, 34], 16, 2);
    g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(40,20,5,0.85)'; g.fillText('?', 33, 35);
    g.fillStyle = '#e8b830'; g.fillText('?', 32, 33);
  }, 18);
  const telaTufo = tela(32, 32, g => {
    for (let i = 0; i < 16; i++) {
      const x = 4 + rnd() * 24, alt = 12 + rnd() * 18, curva = (rnd() - 0.5) * 10;
      g.strokeStyle = cor([60 + rnd() * 40, 110 + rnd() * 50, 30 + rnd() * 20]); g.lineWidth = 1.2 + rnd();
      g.beginPath(); g.moveTo(x, 32); g.quadraticCurveTo(x + curva * 0.3, 32 - alt * 0.6, x + curva, 32 - alt); g.stroke();
    }
  });
  const telasChao = {
    caverna: tela(TS, TS, g => {
      g.fillStyle = cor([44, 46, 52]); g.fillRect(0, 0, TS, TS);
      for (let i = 0; i < 9; i++) { g.fillStyle = cor([70, 72, 80], (rnd() - 0.5) * 24); g.beginPath(); const x = rnd() * TS, y = rnd() * TS; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; g.lineTo(x + Math.cos(a) * (6 + rnd() * 8), y + Math.sin(a) * (6 + rnd() * 8)); } g.fill(); }
      for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(80,150,200,0.25)'; g.fillRect(rnd() * TS, rnd() * TS, 1, 1); }
      rachaduras(g, 5);
    }, 22),
    grama: tela(TS, TS, g => {
      g.fillStyle = cor([62, 92, 36]); g.fillRect(0, 0, TS, TS);
      for (let i = 0; i < 14; i++) { g.fillStyle = cor([70 + rnd() * 30, 100 + rnd() * 30, 36 + rnd() * 16], 0, 0.6); circulo(g, rnd() * TS, rnd() * TS, 4 + rnd() * 9); }
      for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(110,84,50,0.45)'; circulo(g, rnd() * TS, rnd() * TS, 2 + rnd() * 4); }
      for (let i = 0; i < 260; i++) {
        const x = rnd() * TS, y = rnd() * TS;
        g.strokeStyle = cor([60 + rnd() * 60, 100 + rnd() * 70, 30 + rnd() * 30], 0, 0.9); g.lineWidth = 0.7;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 2, y - 2 - rnd() * 3); g.stroke();
      }
    }, 22),
    areia: tela(TS, TS, g => {
      g.fillStyle = cor([96, 74, 48]); g.fillRect(0, 0, TS, TS);
      for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = cor([150, 118, 78], (rnd() - 0.5) * 30); g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); }
      g.fillStyle = 'rgba(210,180,120,0.5)'; for (let i = 0; i < 40; i++) g.fillRect(rnd() * TS, rnd() * TS, 1 + rnd() * 3, 1);
      rachaduras(g, 4);
    }, 30),
    templo: tela(TS, TS, g => {
      g.fillStyle = cor([40, 34, 28]); g.fillRect(0, 0, TS, TS);
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = cor([92, 80, 66], (rnd() - 0.5) * 26); g.fillRect(x * 16 + 1, y * 16 + 1, 14, 14); }
      rachaduras(g, 3);
    }, 24),
    camara: tela(TS, TS, g => {
      g.fillStyle = cor([150, 110, 30]); g.fillRect(0, 0, TS, TS);
      for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = cor([66, 52, 40], (rnd() - 0.5) * 20); g.fillRect(x * 32 + 2, y * 32 + 2, 28, 28); }
      g.fillStyle = 'rgba(200,40,40,0.7)'; for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) circulo(g, x * 32 + 16, y * 32 + 16, 4);
    }, 22),
  };
  const telaTeto = tela(TS, TS, g => {
    g.fillStyle = cor([30, 24, 18]); g.fillRect(0, 0, TS, TS);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = cor([66, 56, 44], (rnd() - 0.5) * 20); g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); }
    rachaduras(g, 4);
  }, 22);
  // Céu do entardecer (uma volta completa), com pirâmides e morros no horizonte
  const telaCeu = tela(1024, 512, g => {
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#3a5a70'); gr.addColorStop(0.5, '#7a98a0'); gr.addColorStop(0.85, '#b8c8b4'); gr.addColorStop(1, '#d8e0c8');
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
    g.fillStyle = '#70866c'; g.fillRect(0, 256, 1024, 256);
    g.fillStyle = 'rgba(255,255,230,0.9)';
    for (let i = 0; i < 260; i++) g.fillRect(rnd() * 1024, rnd() * 150, 1 + (rnd() < 0.15), 1);
    const sol = g.createRadialGradient(700, 240, 2, 700, 240, 40);
    sol.addColorStop(0, 'rgba(255,250,225,0.9)'); sol.addColorStop(0.4, 'rgba(255,240,200,0.45)'); sol.addColorStop(1, 'rgba(255,230,190,0)');
    g.fillStyle = sol; circulo(g, 700, 240, 40);
    g.fillStyle = '#5a7058';
    g.beginPath(); g.moveTo(0, 262);
    for (let x = 0; x <= 1024; x += 8) g.lineTo(x, 256 - 6 - Math.sin(x * 0.03) * 4 - Math.sin(x * 0.012) * 6);
    g.lineTo(1024, 262); g.fill();
    g.fillStyle = '#4e6450';
    for (const [x, s] of [[120, 26], [170, 16], [480, 22], [860, 30], [905, 18]]) { g.beginPath(); g.moveTo(x - s, 258); g.lineTo(x, 256 - s); g.lineTo(x + s, 258); g.fill(); }
  });
  const telaMadeira = tela(32, 32, g => {
    for (let i = 0; i < 4; i++) { g.fillStyle = cor([112, 70, 34], (rnd() - 0.5) * 30); g.fillRect(0, i * 8, 32, 7); g.fillStyle = 'rgba(40,20,5,0.8)'; g.fillRect(0, i * 8 + 7, 32, 1); }
    g.strokeStyle = 'rgba(60,30,10,0.4)'; for (let i = 0; i < 10; i++) linha(g, rnd() * 32, rnd() * 32, rnd() * 32, rnd() * 32);
  }, 20);
  const telaSombra = tela(64, 64, g => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  });
  // símbolos das alavancas e do mural
  function simbolo(g, nome, x, y, r, corS) {
    g.strokeStyle = corS; g.fillStyle = corS; g.lineWidth = r * 0.18; g.lineCap = 'round';
    if (nome === 'sol') { circulo(g, x, y, r * 0.45); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; linha(g, x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95); } }
    if (nome === 'cobra') { g.beginPath(); for (let i = 0; i <= 20; i++) { const t = i / 20; g.lineTo(x - r * 0.8 + t * r * 1.5, y + Math.sin(t * Math.PI * 2.2) * r * 0.35); } g.stroke(); circulo(g, x + r * 0.75, y - r * 0.05, r * 0.18); }
    if (nome === 'olho') { g.beginPath(); g.ellipse(x, y, r * 0.85, r * 0.45, 0, 0, Math.PI * 2); g.stroke(); circulo(g, x, y, r * 0.22); linha(g, x - r * 0.2, y + r * 0.45, x - r * 0.45, y + r * 0.9); }
    if (nome === 'ankh') { g.beginPath(); g.ellipse(x, y - r * 0.45, r * 0.3, r * 0.38, 0, 0, Math.PI * 2); g.stroke(); linha(g, x, y - r * 0.05, x, y + r * 0.9); linha(g, x - r * 0.55, y + r * 0.1, x + r * 0.55, y + r * 0.1); }
  }
  const telaSimbolo = nome => tela(TS, TS, g => {
    g.fillStyle = cor([120, 104, 84]); g.fillRect(0, 0, TS, TS);
    g.fillStyle = cor([150, 130, 100]); g.fillRect(4, 4, 56, 56);
    simbolo(g, nome, 32, 32, 22, '#e8b830');
  }, 16);
  const telaMural = seq => tela(128, 64, g => {
    g.fillStyle = cor([170, 140, 96]); g.fillRect(0, 0, 128, 64);
    g.fillStyle = cor([120, 30, 20]); g.fillRect(0, 0, 128, 6); g.fillRect(0, 58, 128, 6);
    seq.forEach((nome, i) => {
      const x = 16 + i * 32;
      g.fillStyle = 'rgba(60,30,10,0.25)'; g.fillRect(x - 13, 14, 26, 36);
      simbolo(g, nome, x, 28, 11, '#2a1606');
      g.fillStyle = '#2a1606'; g.font = 'bold 10px sans-serif'; g.textAlign = 'center'; g.fillText(String(i + 1), x, 48);
      if (i < seq.length - 1) { g.strokeStyle = '#7a1a10'; g.lineWidth = 2; linha(g, x + 11, 28, x + 20, 28); linha(g, x + 17, 25, x + 20, 28); linha(g, x + 17, 31, x + 20, 28); }
    });
  }, 14);
  const telaPiramide = tela(TS, TS, g => {
    tijolos(g, [170, 150, 112], [92, 82, 58], 32, 2); rachaduras(g, 4);
    for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(${40 + rnd() * 30},${90 + rnd() * 50},${30 + rnd() * 20},${0.4 + rnd() * 0.35})`; circulo(g, rnd() * TS, rnd() * TS * 0.5, 3 + rnd() * 8); }
  }, 24);
  const telaCasca = tela(16, 32, g => { g.fillStyle = cor([84, 60, 40]); g.fillRect(0, 0, 16, 32); g.strokeStyle = 'rgba(30,20,10,0.6)'; for (let i = 0; i < 6; i++) linha(g, rnd() * 16, 0, rnd() * 16, 32); }, 18);
  const telaRocha = tela(32, 64, g => { g.fillStyle = cor([110, 112, 100]); g.fillRect(0, 0, 32, 64); for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(${40 + rnd() * 30},${90 + rnd() * 40},${30},0.5)`; circulo(g, rnd() * 32, rnd() * 64, 2 + rnd() * 5); } rachaduras(g, 5); }, 24);
  const telaEntrada = tela(TS, TS, g => {
    g.fillStyle = cor([186, 150, 96]); g.fillRect(0, 0, TS, TS);
    const gr = g.createLinearGradient(0, 14, 0, 64); gr.addColorStop(0, '#050302'); gr.addColorStop(1, '#1a0e06');
    g.fillStyle = gr; g.fillRect(14, 14, 36, 50);
    g.fillStyle = cor([120, 30, 20]); g.fillRect(8, 6, 48, 6);
    g.fillStyle = '#e8b830'; for (let x = 10; x < 56; x += 8) g.fillRect(x, 8, 4, 2);
    g.strokeStyle = 'rgba(80,140,255,0.5)'; g.lineWidth = 1; g.strokeRect(15, 15, 34, 48);
  }, 14);
  const telaSarcofago = tela(TS, TS * 2, g => {
    g.fillStyle = '#c89a30'; g.fillRect(0, 0, TS, TS * 2);
    g.fillStyle = '#2050a0'; for (let y = 44; y < 120; y += 8) g.fillRect(4, y, 56, 4);
    g.fillStyle = '#e8c060'; g.beginPath(); g.ellipse(32, 24, 16, 20, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#2050a0'; g.fillRect(12, 8, 6, 34); g.fillRect(46, 8, 6, 34);
    g.fillStyle = '#100800'; g.fillRect(24, 20, 6, 3); g.fillRect(34, 20, 6, 3); g.fillRect(28, 32, 8, 2);
    g.fillStyle = '#7a1a10'; g.fillRect(20, 50, 24, 10);
    g.strokeStyle = '#e8b830'; g.lineWidth = 2; for (let x = 22; x < 44; x += 5) linha(g, x, 52, x, 58);
  }, 14);
  const telaBuracos = tela(TS, TS, g => {
    g.fillStyle = cor([70, 62, 54]); g.fillRect(0, 0, TS, TS);
    g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 2; g.strokeRect(2, 2, 60, 60);
    g.fillStyle = '#0a0604'; for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) circulo(g, 14 + i * 18, 14 + k * 18, 4);
  }, 14);
  const telaPlaca = tela(TS, TS, g => {
    g.fillStyle = cor([150, 132, 104]); g.fillRect(0, 0, TS, TS);
    g.strokeStyle = 'rgba(40,24,10,0.6)'; g.lineWidth = 3; g.strokeRect(3, 3, 58, 58);
    g.strokeStyle = 'rgba(40,24,10,0.45)'; g.lineWidth = 2; linha(g, 14, 14, 50, 50); linha(g, 50, 14, 14, 50);
  }, 18);
  const telaPortao = tela(TS, TS * 2, g => {
    g.fillStyle = cor([50, 30, 14]); g.fillRect(0, 0, TS, TS * 2);
    for (let i = 0; i < 4; i++) { g.fillStyle = cor([104, 68, 34], (rnd() - 0.5) * 26); g.fillRect(i * 16 + 1, 0, 14, TS * 2); }
    g.fillStyle = cor([70, 72, 80]); for (const y of [14, 60, 106]) g.fillRect(0, y, TS, 8);
    g.fillStyle = cor([30, 30, 34]); for (const y of [18, 64, 110]) for (let x = 4; x < 64; x += 10) circulo(g, x, y, 1.6);
    g.strokeStyle = '#c89a30'; g.lineWidth = 3; g.beginPath(); g.arc(54, 84, 6, 0, Math.PI * 2); g.stroke();
  }, 20);
  const telaVigaPortao = tela(TS * 2, 32, g => {
    g.fillStyle = cor([150, 128, 92]); g.fillRect(0, 0, 128, 32);
    g.fillStyle = cor([110, 40, 24]); g.fillRect(0, 0, 128, 4); g.fillRect(0, 28, 128, 4);
    simbolo(g, 'sol', 64, 16, 11, '#e8b830');
    for (const x of [24, 104]) simbolo(g, 'olho', x, 16, 9, '#3a2410');
    for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(50,100,30,0.5)'; circulo(g, rnd() * 128, rnd() * 32, 2 + rnd() * 4); }
  }, 18);
  const telaInscricao = tela(TS, TS * 2, g => {
    g.fillStyle = cor([186, 160, 116]); g.fillRect(0, 0, TS, TS * 2);
    g.strokeStyle = cor([110, 40, 24]); g.lineWidth = 3; g.strokeRect(4, 4, 56, 120);
    const nomes = ['sol', 'cobra', 'olho', 'ankh'];
    for (let lin = 0; lin < 5; lin++) for (let col = 0; col < 3; col++) simbolo(g, nomes[(lin * 3 + col) % 4], 14 + col * 18, 18 + lin * 18, 6, 'rgba(60,30,10,0.85)');
    g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#7a1a10'; g.fillText('?', 32, 118);
  }, 16);
  const telaBuraco = tela(TS, TS, g => {
    // degraus descendo para o escuro
    for (let i = 0; i < 8; i++) { const v = 90 - i * 12; g.fillStyle = `rgb(${v},${v * 0.85},${v * 0.65})`; g.fillRect(0, i * 8, TS, 8); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, i * 8 + 6, TS, 2); }
    const gr = g.createLinearGradient(0, 0, 0, TS); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.95)'); g.fillStyle = gr; g.fillRect(0, 0, TS, TS);
  });
  const telaSubida = tela(TS, TS * 2, g => {
    // escada de madeira subindo para a luz lá em cima
    g.fillStyle = '#120a04'; g.fillRect(0, 0, TS, 128);
    for (let i = 0; i < 12; i++) {
      const y = 128 - (i + 1) * 10, luz = 0.45 + i * 0.07;
      g.fillStyle = cor([Math.min(255, 150 * luz + 30), Math.min(255, 96 * luz + 18), Math.min(255, 50 * luz + 8)], (rnd() - 0.5) * 16);
      g.fillRect(8, y + 1, 48, 8);                                   // tábua do degrau
      g.strokeStyle = 'rgba(50,25,8,0.55)'; g.lineWidth = 0.6;       // veios da madeira
      for (let k = 0; k < 3; k++) { const vy = y + 2.5 + k * 2 + rnd(); g.beginPath(); g.moveTo(8, vy); for (let xx = 8; xx <= 56; xx += 6) g.lineTo(xx, vy + Math.sin(xx * 0.3 + i) * 0.7); g.stroke(); }
      g.fillStyle = 'rgba(255,220,160,0.25)'; g.fillRect(8, y + 1, 48, 1);   // borda clara da tábua
      g.fillStyle = '#2a1608'; g.fillRect(8, y + 8, 48, 2);                  // sombra embaixo
      g.fillStyle = '#1a1008'; g.fillRect(13, y + 4, 1.5, 1.5); g.fillRect(49, y + 4, 1.5, 1.5); // pregos
    }
    const gr = g.createLinearGradient(0, 0, 0, 55); gr.addColorStop(0, 'rgba(255,250,225,1)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, TS, 55);
    // laterais de madeira (as vigas da escada)
    for (const x0 of [0, 56]) { g.fillStyle = cor([96, 58, 26]); g.fillRect(x0, 0, 8, 128); g.strokeStyle = 'rgba(40,20,6,0.6)'; g.lineWidth = 0.8; for (let k = 0; k < 3; k++) linha(g, x0 + 2 + k * 2, 0, x0 + 2.5 + k * 2, 128); }
  });
  const telaFaixas = tela(32, 32, g => {
    g.fillStyle = '#d8a828'; g.fillRect(0, 0, 32, 32);
    g.fillStyle = '#2050a0'; for (let y = 0; y < 32; y += 8) g.fillRect(0, y, 32, 4);
  });
  const telaAtadura = tela(TS, TS, g => {
    g.fillStyle = cor([196, 180, 136]); g.fillRect(0, 0, TS, TS);
    for (let y = -64; y < 128; y += 7) {
      g.fillStyle = cor([150, 128, 88], (rnd() - 0.5) * 20); g.save(); g.translate(0, y); g.rotate(-0.25 + (rnd() - 0.5) * 0.15); g.fillRect(-10, 0, 90, 2); g.restore();
    }
    for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(90,70,40,0.35)'; circulo(g, rnd() * TS, rnd() * TS, 2 + rnd() * 4); }
  }, 20);
  const telaOsso = tela(16, 16, g => { g.fillStyle = '#e6dcc0'; g.fillRect(0, 0, 16, 16); g.fillStyle = 'rgba(120,100,70,0.35)'; for (let i = 0; i < 8; i++) g.fillRect(rnd() * 16, rnd() * 16, 2, 1); }, 18);
  function telaPedra(marca, corMarca) {
    return tela(TS, TS * 2, g => {
      g.fillStyle = cor([104, 94, 84]); g.fillRect(0, 0, TS, TS * 2);
      g.strokeStyle = 'rgba(30,20,10,0.5)'; g.lineWidth = 2;
      for (let y = 84; y < 120; y += 8) linha(g, 12, y, 52, y);
      g.font = 'bold 48px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(20,10,0,0.8)'; g.fillText(marca, 34, 44);
      g.fillStyle = corMarca; g.fillText(marca, 32, 42);
      rachaduras(g, 3);
    }, 20);
  }
  const telaBrilho = tela(64, 64, g => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  });
  const telaChama = tela(32, 64, g => {
    const gr = g.createRadialGradient(16, 44, 1, 16, 40, 22);
    gr.addColorStop(0, 'rgba(255,255,220,1)'); gr.addColorStop(0.3, 'rgba(255,200,60,0.95)'); gr.addColorStop(0.7, 'rgba(255,90,10,0.6)'); gr.addColorStop(1, 'rgba(255,40,0,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(16, 2); g.quadraticCurveTo(32, 40, 16, 62); g.quadraticCurveTo(0, 40, 16, 2); g.fill();
  });

  // ------------------------------------------------------------------ Materiais compartilhados
  const texParede = {};
  for (const k of [1, 2, 3, 4, 5, 6, 7, 8]) texParede[k] = textura(telas[k]);
  const matParede = {};
  for (const k of [1, 2, 3, 4, 5, 6, 8]) matParede[k] = new T.MeshLambertMaterial({ map: texParede[k], vertexColors: k !== 5 && k !== 6 });
  // relevo: a própria textura vira "altura" (o rejunte fica fundo, os tijolos saltam)
  const relevo = (m, k = 1) => { if (m && m.map) { m.bumpMap = m.map; m.bumpScale = k; } return m; };
  for (const k in matParede) if (k !== '7') relevo(matParede[k], 2.5);
  matParede[7] = new T.MeshBasicMaterial({ map: texParede[7] });
  const texBrilho = textura(telaBrilho, 1, 1, true);
  const texChama = textura(telaChama, 1, 1, true);
  const texChamaQ = textura(tela(64, 64, g => { g.translate(16, 0); g.drawImage(telaChama, 0, 0, 32, 64); }), 1, 1, true);
  const brilho = (cor, tam, opac = 0.9) => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: texBrilho, color: cor, transparent: true, opacity: opac, blending: T.AdditiveBlending, depthWrite: false }));
    s.scale.set(tam, tam, 1); return s;
  };
  const OURO = new T.MeshLambertMaterial({ color: 0xe8b830, emissive: 0x5a3a00 });
  const AZUL = new T.MeshLambertMaterial({ color: 0x2050a0, emissive: 0x081830 });
  const VERMELHO = new T.MeshLambertMaterial({ color: 0xd02020, emissive: 0x500000 });
  const MADEIRA = new T.MeshLambertMaterial({ color: 0x7a4a1c });
  const METAL = new T.MeshLambertMaterial({ color: 0xc8ccd4, emissive: 0x202428 });
  const PRETO = new T.MeshBasicMaterial({ color: 0x0a0604 });
  const PELE = new T.MeshLambertMaterial({ color: 0xc88a5a });
  const ACO = new T.MeshLambertMaterial({ color: 0x3a3c42, emissive: 0x08090a });
  const CABO = new T.MeshLambertMaterial({ color: 0x4a2c18 });
  const matMadeira = new T.MeshLambertMaterial({ map: textura(telaMadeira) });
  const matSarcofago = new T.MeshLambertMaterial({ map: textura(telaSarcofago), emissive: 0x1a1000 });
  const matEntrada = new T.MeshLambertMaterial({ map: textura(telaEntrada), emissive: 0x050510 });
  const matBuracos = new T.MeshLambertMaterial({ map: textura(telaBuracos) });
  const matPlaca = new T.MeshLambertMaterial({ map: textura(telaPlaca) });
  const matFerro = new T.MeshLambertMaterial({ color: 0x55565e, emissive: 0x0a0a0c });
  const matsSimbolo = {}; for (const n of ['sol', 'cobra', 'olho', 'ankh']) matsSimbolo[n] = new T.MeshLambertMaterial({ map: textura(telaSimbolo(n)) });
  const matPedraLisa = new T.MeshLambertMaterial({ color: 0x8a7a66 });
  const telaArenito = tela(32, 32, g => {
    g.fillStyle = cor([214, 188, 140]); g.fillRect(0, 0, 32, 32);
    for (let i = 0; i < 40; i++) { g.fillStyle = cor([190, 160, 112], (rnd() - 0.5) * 30, 0.5); g.fillRect(rnd() * 32, rnd() * 32, 1 + rnd() * 4, 1); }
    rachaduras(g, 1);
  }, 14);
  const matEstatua = relevo(new T.MeshLambertMaterial({ map: textura(telaArenito, 1, 1), emissive: 0x2a2014 }), 1.2);
  const matRochaCaverna = relevo(new T.MeshLambertMaterial({ map: textura(telaRocha, 1, 1), color: 0x9098a8 }), 3);
  const matInscricao = relevo(new T.MeshLambertMaterial({ map: textura(telaInscricao), emissive: 0x1a1006 }), 1.5);
  const matCristal = new T.MeshLambertMaterial({ color: 0x80e8ff, emissive: 0x2a90c0 });
  const matCristalRoxo = new T.MeshLambertMaterial({ color: 0xd0a0ff, emissive: 0x6a30a0 });
  const matOlhoEstatua = new T.MeshBasicMaterial({ color: 0xffb030 });
  const matBuraco = new T.MeshBasicMaterial({ map: textura(telaBuraco, 1, 1, true) });
  const matSubida = new T.MeshBasicMaterial({ map: textura(telaSubida, 1, 1, true) });
  const matSombra = new T.MeshBasicMaterial({ map: textura(telaSombra, 1, 1, true), transparent: true, depthWrite: false });
  const geoSombra = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const sombra = (tam) => { const m = new T.Mesh(geoSombra, matSombra); m.scale.set(tam, 1, tam); m.position.y = 0.012; m.renderOrder = 1; return m; };
  const matOsso = new T.MeshLambertMaterial({ map: textura(telaOsso) });
  const matAtadura = new T.MeshLambertMaterial({ map: textura(telaAtadura) });
  const matFaixas = new T.MeshLambertMaterial({ map: textura(telaFaixas), emissive: 0x201000 });
  const matPedra = new T.MeshLambertMaterial({ map: textura(telaPedra('?', '#ffd040')), emissive: 0x100800 });
  const matPedraUsada = new T.MeshLambertMaterial({ map: textura(telaPedra('✓', '#60d040')) });

  // Formas reaproveitadas
  const formas = {};
  const forma = (k, f) => formas[k] || (formas[k] = f());
  const caixa = (w, h, d) => forma(`c${w},${h},${d}`, () => new T.BoxGeometry(w, h, d));
  const bola = (r, s = 10) => forma(`b${r},${s}`, () => new T.SphereGeometry(r, s, Math.max(6, s - 2)));
  const tubo = (r1, r2, h, s = 8) => forma(`t${r1},${r2},${h},${s}`, () => new T.CylinderGeometry(r1, r2, h, s));
  function peca(geo, mat, x = 0, y = 0, z = 0, pai = null) {
    const m = new T.Mesh(geo, mat); m.position.set(x, y, z);
    if (pai) pai.add(m);
    return m;
  }
  // caixa de parede com a textura repetida na altura
  const geoAltura = alt => forma('parede' + alt, () => {
    const g = new T.BoxGeometry(1, alt, 1);
    const uv = g.attributes.uv;
    for (let f = 0; f < 6; f++) {
      if (f === 2 || f === 3) continue;
      for (let i = 0; i < 4; i++) uv.setY(f * 4 + i, uv.getY(f * 4 + i) * alt);
    }
    const pos = g.attributes.position, cores = [];
    for (let i = 0; i < pos.count; i++) { const v = pos.getY(i) < 0 ? 0.55 : 1; cores.push(v, v, v); }
    g.setAttribute('color', new T.Float32BufferAttribute(cores, 3));
    return g;
  });
  const geoParede = geoAltura(ALTURA);
  const ALTURA_TEMPLO = 3.3; // na cidade, o templo é mais alto que as casas

  // ------------------------------------------------------------------ Modelos dos monstros
  function esqueleto() {
    const g = new T.Group(), corpo = new T.Group(); g.add(corpo);
    const cab = new T.Group(); cab.position.set(0, 0.86, 0); corpo.add(cab);
    const cranio = peca(bola(0.11, 12), matOsso, 0, 0, 0, cab); cranio.scale.set(1, 1.05, 1.05);
    peca(caixa(0.15, 0.05, 0.11), matOsso, 0, -0.09, 0.02, cab);
    for (const s of [-1, 1]) {
      peca(bola(0.03, 6), PRETO, s * 0.042, 0.01, 0.09, cab);
      peca(bola(0.013, 6), new T.MeshBasicMaterial({ color: 0xff3010 }), s * 0.042, 0.01, 0.112, cab);
    }
    peca(caixa(0.04, 0.34, 0.04), matOsso, 0, 0.58, -0.03, corpo);
    for (let i = 0; i < 4; i++) peca(caixa(0.24 - i * 0.025, 0.025, 0.13), matOsso, 0, 0.71 - i * 0.055, 0.0, corpo);
    peca(caixa(0.32, 0.035, 0.05), matOsso, 0, 0.76, -0.01, corpo);
    peca(caixa(0.2, 0.06, 0.1), matOsso, 0, 0.43, 0, corpo);
    const bracos = [], pernas = [];
    for (const s of [-1, 1]) {
      const b = new T.Group(); b.position.set(s * 0.16, 0.75, 0); corpo.add(b);
      peca(caixa(0.035, 0.24, 0.035), matOsso, 0, -0.12, 0, b);
      peca(caixa(0.03, 0.22, 0.03), matOsso, 0, -0.34, 0.02, b);
      if (s === 1) {
        peca(caixa(0.02, 0.05, 0.44), METAL, 0, -0.46, 0.2, b);
        peca(caixa(0.1, 0.03, 0.03), OURO, 0, -0.46, 0.0, b);
      }
      bracos.push(b);
      const p = new T.Group(); p.position.set(s * 0.075, 0.42, 0); corpo.add(p);
      peca(caixa(0.045, 0.22, 0.045), matOsso, 0, -0.11, 0, p);
      peca(caixa(0.04, 0.2, 0.04), matOsso, 0, -0.31, 0, p);
      peca(caixa(0.06, 0.03, 0.1), matOsso, 0, -0.41, 0.03, p);
      pernas.push(p);
    }
    return { g, corpo, bracos, pernas, cab, tipo: 'esq' };
  }
  function mumia(farao) {
    const g = new T.Group(), corpo = new T.Group(); g.add(corpo);
    peca(caixa(0.34, 0.42, 0.22), matAtadura, 0, 0.63, 0, corpo);
    const cab = new T.Group(); cab.position.set(0, 0.96, 0); corpo.add(cab);
    peca(caixa(0.22, 0.24, 0.22), matAtadura, 0, 0, 0, cab);
    const olhoMat = new T.MeshBasicMaterial({ color: farao ? 0xff3020 : 0x8aff50 });
    for (const s of [-1, 1]) { peca(caixa(0.06, 0.03, 0.01), PRETO, s * 0.05, 0.02, 0.112, cab); peca(caixa(0.03, 0.02, 0.01), olhoMat, s * 0.05, 0.02, 0.118, cab); }
    if (farao) {
      peca(caixa(0.3, 0.12, 0.27), matFaixas, 0, 0.1, -0.01, cab);
      for (const s of [-1, 1]) peca(caixa(0.06, 0.3, 0.06), matFaixas, s * 0.14, -0.1, 0.06, cab);
      peca(caixa(0.06, 0.18, 0.04), matFaixas, 0, -0.18, 0.12, cab);
      peca(caixa(0.4, 0.07, 0.25), OURO, 0, 0.82, 0, corpo);
      peca(caixa(0.36, 0.05, 0.23), AZUL, 0, 0.77, 0, corpo);
    }
    const bracos = [], pernas = [];
    for (const s of [-1, 1]) {
      const b = new T.Group(); b.position.set(s * 0.22, 0.79, 0); b.rotation.x = -Math.PI / 2; corpo.add(b);
      peca(caixa(0.1, 0.4, 0.1), matAtadura, 0, -0.2, 0, b);
      bracos.push(b);
      const p = new T.Group(); p.position.set(s * 0.09, 0.42, 0); corpo.add(p);
      peca(caixa(0.12, 0.42, 0.12), matAtadura, 0, -0.21, 0, p);
      pernas.push(p);
    }
    peca(caixa(0.05, 0.3, 0.02), matAtadura, 0.12, 0.35, -0.1, corpo).rotation.z = 0.2;
    return { g, corpo, bracos, pernas, cab, tipo: farao ? 'far' : 'mum' };
  }
  function criarMonstro(m) {
    const mod = m.tipo === 'esq' ? esqueleto() : mumia(m.tipo === 'far');
    mod.g.scale.setScalar(m.escala);
    // cada monstro tem os próprios materiais (para piscar quando leva um golpe e para sumir aos poucos)
    mod.mats = [];
    mod.g.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); mod.mats.push(o.material); } });
    if (m.tipo === 'far') { mod.luz = brilho(0xff4020, 0.9, 0.35); mod.luz.position.set(0, 1.0, 0); mod.g.add(mod.luz); }
    mod.sombra = sombra(0.7); mod.g.add(mod.sombra);
    return mod;
  }

  // ------------------------------------------------------------------ Modelos dos objetos
  const modelosItem = {
    idolo: g => { peca(caixa(0.22, 0.04, 0.22), OURO, 0, -0.14, 0, g); peca(tubo(0.06, 0.1, 0.22), OURO, 0, 0, 0, g); peca(bola(0.065), OURO, 0, 0.17, 0, g); for (const s of [-1, 1]) peca(caixa(0.02, 0.02, 0.01), PRETO, s * 0.025, 0.18, 0.06, g); },
    escaravelho: g => { const c = peca(bola(0.1), new T.MeshLambertMaterial({ color: 0x1aa08a, emissive: 0x053028 }), 0, 0, 0, g); c.scale.set(1, 0.55, 1.3); peca(bola(0.05), OURO, 0, 0.01, 0.13, g); for (const s of [-1, 1]) for (const z of [-0.06, 0, 0.06]) peca(caixa(0.12, 0.012, 0.012), OURO, s * 0.1, -0.03, z, g); peca(caixa(0.008, 0.06, 0.2), OURO, 0, 0.03, -0.01, g); },
    amuleto: g => { peca(forma('toro1', () => new T.TorusGeometry(0.11, 0.022, 6, 18)), OURO, 0, 0, 0, g); peca(bola(0.05), VERMELHO, 0, 0, 0, g); },
    mascara: g => { const f = peca(tubo(0.13, 0.08, 0.28, 8), OURO, 0, 0, 0, g); f.scale.z = 0.45; for (const y of [-0.08, -0.02, 0.04, 0.1]) for (const s of [-1, 1]) peca(caixa(0.05, 0.025, 0.06), AZUL, s * 0.13, y, -0.01, g); for (const s of [-1, 1]) peca(caixa(0.05, 0.02, 0.02), PRETO, s * 0.045, 0.05, 0.055, g); },
    cetro: g => { peca(tubo(0.02, 0.02, 0.5), OURO, 0, 0, 0, g); for (let y = -0.2; y < 0.2; y += 0.08) peca(tubo(0.025, 0.025, 0.02), AZUL, 0, y, 0, g); const t = peca(forma('toro2', () => new T.TorusGeometry(0.05, 0.015, 6, 12, Math.PI * 1.4)), OURO, 0.03, 0.27, 0, g); t.rotation.z = 0.5; },
    olho: g => { const o = peca(bola(0.11), new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0x303030 }), 0, 0, 0, g); o.scale.set(1.4, 0.75, 0.4); peca(bola(0.045), AZUL, 0, 0, 0.035, g); peca(caixa(0.025, 0.12, 0.025), OURO, -0.07, -0.13, 0, g); peca(caixa(0.1, 0.025, 0.025), OURO, 0.07, -0.09, 0, g); peca(caixa(0.3, 0.02, 0.03), OURO, 0, 0.1, 0, g); },
    coroa: g => { peca(forma('coroa', () => new T.CylinderGeometry(0.14, 0.12, 0.12, 12, 1, true)), OURO, 0, 0, 0, g).material = OURO.clone(); g.children[0].material.side = T.DoubleSide; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; peca(forma('cone', () => new T.ConeGeometry(0.03, 0.09, 6)), OURO, Math.cos(a) * 0.13, 0.1, Math.sin(a) * 0.13, g); } peca(bola(0.03), VERMELHO, 0, 0, 0.14, g); peca(bola(0.025), AZUL, 0.1, 0, 0.1, g); peca(bola(0.025), AZUL, -0.1, 0, 0.1, g); },
    pistola: g => { peca(caixa(0.05, 0.07, 0.26), ACO, 0, 0.05, 0, g); peca(tubo(0.014, 0.014, 0.08, 8), ACO, 0, 0.05, 0.16, g).rotation.x = Math.PI / 2; const c = peca(caixa(0.045, 0.14, 0.07), CABO, 0, -0.04, -0.08, g); c.rotation.x = -0.3; },
    balas: g => { peca(caixa(0.2, 0.12, 0.14), new T.MeshLambertMaterial({ color: 0x4a5a2a }), 0, 0, 0, g); peca(caixa(0.21, 0.03, 0.15), new T.MeshLambertMaterial({ color: 0xd8b040 }), 0, 0.02, 0, g); },
    arco: g => { const a = peca(forma('arco', () => new T.TorusGeometry(0.22, 0.016, 6, 16, Math.PI)), MADEIRA, 0, 0, 0, g); a.rotation.z = -Math.PI / 2; peca(tubo(0.004, 0.004, 0.44, 4), new T.MeshBasicMaterial({ color: 0xeeeeee }), 0, 0, 0, g); },
    cajado: g => { peca(tubo(0.022, 0.022, 0.6), MADEIRA, 0, -0.05, 0, g); peca(caixa(0.1, 0.03, 0.03), OURO, 0, 0.24, 0, g); peca(bola(0.06), new T.MeshBasicMaterial({ color: 0xffc030 }), 0, 0.31, 0, g); const b = brilho(0xff8020, 0.45); b.position.y = 0.31; g.add(b); },
    pocao: g => { peca(bola(0.1), VERMELHO, 0, -0.05, 0, g); peca(tubo(0.035, 0.035, 0.1), new T.MeshLambertMaterial({ color: 0xffd0c0 }), 0, 0.08, 0, g); peca(tubo(0.04, 0.04, 0.04), MADEIRA, 0, 0.14, 0, g); },
    // uma flecha só (a que você atirou e errou): de pé no modelo, o jogo deita no chão
    flecha: g => {
      peca(tubo(0.008, 0.008, 0.5, 5), MADEIRA, 0, 0, 0, g);
      peca(forma('ponta', () => new T.ConeGeometry(0.02, 0.06, 4)), METAL, 0, 0.28, 0, g);
      for (const r of [0, Math.PI / 2]) { const pena = peca(caixa(0.002, 0.07, 0.03), new T.MeshLambertMaterial({ color: 0xc02020 }), 0, -0.2, 0, g); pena.rotation.y = r; }
    },
    flechas: g => { for (const x of [-0.05, 0, 0.05]) { const f = new T.Group(); f.position.x = x; f.rotation.z = x * 2; g.add(f); peca(tubo(0.008, 0.008, 0.42, 4), MADEIRA, 0, 0, 0, f); peca(forma('ponta', () => new T.ConeGeometry(0.02, 0.06, 4)), METAL, 0, 0.23, 0, f); } peca(caixa(0.16, 0.04, 0.04), new T.MeshLambertMaterial({ color: 0x5a3010 }), 0, -0.08, 0, g); },
    cristais: g => { const mat = new T.MeshLambertMaterial({ color: 0xffb020, emissive: 0x804000 }); for (const [x, s] of [[-0.07, 0.06], [0, 0.09], [0.07, 0.05]]) { const c = peca(forma('oct' + s, () => new T.OctahedronGeometry(s)), mat, x, 0, 0, g); c.scale.y = 1.8; } },
    chave: g => { const r = peca(forma('toro3', () => new T.TorusGeometry(0.06, 0.016, 6, 14)), OURO, -0.12, 0, 0, g); peca(caixa(0.2, 0.025, 0.025), OURO, 0.04, 0, 0, g); peca(caixa(0.02, 0.06, 0.025), OURO, 0.12, -0.03, 0, g); peca(caixa(0.02, 0.05, 0.025), OURO, 0.07, -0.025, 0, g); },
  };
  // ------------------------------------------------------------------ Artefatos com cara de reais
  // ouro polido, pedras (lápis-lazúli, turquesa, cornalina) e pedras preciosas brilhando
  const OURO_R = new T.MeshPhongMaterial({ color: 0xd8a830, specular: 0xfff0b0, shininess: 90, emissive: 0x3a2400 });
  const OURO_V = new T.MeshPhongMaterial({ color: 0xa07a28, specular: 0xb09050, shininess: 30, emissive: 0x1a1000 }); // ouro velho
  const LAPIS = new T.MeshPhongMaterial({ color: 0x1c3a8a, specular: 0x6a8ad0, shininess: 70 });
  const TURQ = new T.MeshPhongMaterial({ color: 0x2ab0a0, specular: 0xa0ffff, shininess: 60, emissive: 0x05201c });
  const CORNAL = new T.MeshPhongMaterial({ color: 0xc0401c, specular: 0xffb080, shininess: 80 });
  const RUBI = new T.MeshPhongMaterial({ color: 0xd01030, specular: 0xffffff, shininess: 140, emissive: 0x400008, flatShading: true });
  const MARFIM = new T.MeshPhongMaterial({ color: 0xf2ead8, specular: 0xffffff, shininess: 60 });
  const EBANO = new T.MeshPhongMaterial({ color: 0x141010, specular: 0x606060, shininess: 80 });
  const PANO_V = new T.MeshPhongMaterial({ color: 0xb02020, shininess: 10 }), PANO_B = new T.MeshPhongMaterial({ color: 0xf0eadc, shininess: 20 });
  const lathe = (pts, k, seg = 24) => forma(k, () => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg));
  const mod = (g, m, x, y, z, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
  Object.assign(modelosItem, {
    // Ídolo de Ouro: um faraó sentado no trono, com olhos de pedra preciosa
    idolo: g => {
      peca(caixa(0.24, 0.05, 0.2), OURO_V, 0, -0.2, 0, g);                         // base
      peca(caixa(0.2, 0.16, 0.16), OURO_R, 0, -0.1, -0.01, g);                      // trono
      peca(caixa(0.2, 0.2, 0.04), OURO_R, 0, 0.04, -0.08, g);                       // encosto
      for (const x of [-0.045, 0.045]) { peca(caixa(0.05, 0.05, 0.12), OURO_R, x, 0.0, 0.05, g); peca(caixa(0.045, 0.12, 0.045), OURO_R, x, -0.08, 0.1, g); } // pernas
      mod(g, new T.Mesh(lathe([[0, 0], [0.065, 0], [0.07, 0.04], [0.06, 0.1], [0.075, 0.13], [0, 0.14]], 'idoloCorpo', 12), OURO_R), 0, 0.02, 0);
      for (const x of [-0.07, 0.07]) mod(g, new T.Mesh(caixa(0.025, 0.09, 0.025), OURO_R), x, 0.1, 0.03, 0.6, 0, 0);
      peca(bola(0.045, 14), OURO_R, 0, 0.2, 0.005, g);                             // cabeça
      const nemes = mod(g, new T.Mesh(lathe([[0, 0.07], [0.05, 0.06], [0.065, 0.01], [0.07, -0.06], [0, -0.06]], 'nemes', 16), LAPIS), 0, 0.2, -0.008);
      nemes.scale.set(1, 1, 0.85);
      peca(caixa(0.012, 0.045, 0.012), LAPIS, 0, 0.145, 0.035, g);                  // barba
      for (const x of [-0.016, 0.016]) peca(bola(0.008, 8), RUBI, x, 0.208, 0.042, g);
      peca(caixa(0.07, 0.008, 0.02), OURO_V, 0, 0.255, 0.035, g);                  // diadema
    },
    // Escaravelho Sagrado: besouro de turquesa com asas de ouro e pernas
    escaravelho: g => {
      const base = new T.Group(); base.rotation.x = -0.35; g.add(base);
      const corpo = peca(bola(0.1, 20), TURQ, 0, 0, -0.01, base); corpo.scale.set(0.9, 0.45, 1.15);
      peca(caixa(0.004, 0.05, 0.2), OURO_R, 0, 0.03, -0.03, base);                 // linha entre as asas
      const pescoco = peca(bola(0.06, 16), TURQ, 0, 0.005, 0.1, base); pescoco.scale.set(1.1, 0.5, 0.7);
      const cabeca = peca(bola(0.035, 12), LAPIS, 0, 0.0, 0.15, base); cabeca.scale.set(1.4, 0.5, 0.8);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) { const p = peca(caixa(0.09, 0.012, 0.012), OURO_R, s * 0.1, -0.02, 0.06 - i * 0.06, base); p.rotation.y = s * (0.5 - i * 0.5); p.rotation.z = s * -0.3; }
        const asa = peca(caixa(0.16, 0.008, 0.07), OURO_R, s * 0.13, 0.02, -0.04, base); asa.rotation.y = s * 0.35; // asas abertas de ouro
      }
      peca(tubo(0.03, 0.03, 0.012, 16), CORNAL, 0, 0.0, 0.2, base).rotation.x = Math.PI / 2;  // o disco do sol
    },
    // Amuleto de Rubi: colar de contas de ouro e lápis com um pingente de rubi
    amuleto: g => {
      for (let i = 0; i <= 18; i++) { const a = Math.PI * (0.1 + 0.8 * i / 18); peca(bola(0.016, 8), i % 3 ? OURO_R : LAPIS, Math.cos(a) * 0.15, 0.17 - Math.sin(a) * 0.15 + 0.05, 0, g); }
      peca(tubo(0.07, 0.07, 0.018, 24), OURO_R, 0, -0.04, 0, g).rotation.x = Math.PI / 2;
      peca(forma('anelAm', () => new T.TorusGeometry(0.07, 0.008, 6, 24)), OURO_V, 0, -0.04, 0.01, g);
      const rubi = peca(forma('rubi', () => new T.OctahedronGeometry(0.045, 0)), RUBI, 0, -0.04, 0.025, g); rubi.scale.set(1, 1.2, 0.6);
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; peca(bola(0.008, 6), LAPIS, Math.cos(a) * 0.058, -0.04 + Math.sin(a) * 0.058, 0.012, g); }
    },
    // Máscara Dourada: a máscara do faraó, com o toucado listrado azul e dourado
    mascara: g => {
      const rosto = mod(g, new T.Mesh(lathe([[0, 0.17], [0.07, 0.15], [0.095, 0.08], [0.1, 0], [0.09, -0.08], [0.06, -0.13], [0, -0.15]], 'rosto', 20), OURO_R), 0, 0, 0);
      rosto.scale.set(1, 1, 0.75);
      const listras = new T.Group(); g.add(listras);
      for (let i = 0; i < 9; i++) { const y = 0.16 - i * 0.04; for (const s of [-1, 1]) { const b = peca(caixa(0.06, 0.022, 0.1), i % 2 ? LAPIS : OURO_R, s * (0.12 + i * 0.006), y, -0.02, listras); b.rotation.z = s * 0.15; } }
      for (let i = 0; i < 6; i++) peca(caixa(0.2 - i * 0.005, 0.018, 0.12), i % 2 ? LAPIS : OURO_R, 0, 0.17 + i * 0.012, -0.04, g);
      for (const x of [-0.035, 0.035]) { peca(caixa(0.045, 0.02, 0.01), MARFIM, x, 0.04, 0.075, g); peca(bola(0.009, 8), EBANO, x, 0.04, 0.081, g); peca(caixa(0.055, 0.008, 0.01), LAPIS, x, 0.07, 0.074, g); }
      peca(caixa(0.022, 0.05, 0.02), OURO_R, 0, -0.005, 0.08, g);                  // nariz
      peca(caixa(0.045, 0.01, 0.01), CORNAL, 0, -0.06, 0.07, g);                  // boca
      peca(caixa(0.025, 0.08, 0.025), LAPIS, 0, -0.18, 0.04, g);                  // barba
      for (let i = 0; i < 5; i++) peca(forma('gola' + i, () => new T.TorusGeometry(0.13 + i * 0.018, 0.009, 6, 24, Math.PI)), [LAPIS, OURO_R, CORNAL, OURO_R, TURQ][i], 0, -0.12, 0.0, g).rotation.set(Math.PI / 2, 0, Math.PI);
      peca(caixa(0.03, 0.025, 0.02), OURO_R, 0, 0.17, 0.07, g);                  // cobra na testa
    },
    // Cetro do Rei: o cajado curvo do faraó, com faixas de ouro e lápis-lazúli
    cetro: g => {
      for (let i = 0; i < 12; i++) peca(tubo(0.018, 0.018, 0.04, 10), i % 2 ? LAPIS : OURO_R, 0, -0.22 + i * 0.04, 0, g);
      const curva = peca(forma('curva', () => new T.TorusGeometry(0.06, 0.017, 8, 20, Math.PI * 1.25)), OURO_R, 0.06, 0.26, 0, g); curva.rotation.z = -0.25;
      peca(bola(0.022, 10), OURO_R, 0, -0.25, 0, g);
      peca(tubo(0.026, 0.026, 0.02, 10), OURO_V, 0, 0.0, 0, g);
    },
    // Olho de Hórus: pingente de ouro com o olho de pedras
    olho: g => {
      const placa = peca(caixa(0.3, 0.16, 0.02), OURO_V, 0, 0, -0.01, g); placa.scale.set(1, 1, 1);
      const branco = peca(bola(0.07, 16), MARFIM, 0, 0.01, 0.0, g); branco.scale.set(1.6, 0.6, 0.25);
      peca(bola(0.028, 12), LAPIS, 0, 0.012, 0.012, g);
      const cont = peca(forma('contorno', () => new T.TorusGeometry(0.07, 0.008, 6, 24)), OURO_R, 0, 0.01, 0.01, g); cont.scale.set(1.6, 0.6, 1);
      peca(caixa(0.2, 0.014, 0.015), LAPIS, 0.01, 0.065, 0.01, g);                // sobrancelha
      peca(caixa(0.014, 0.07, 0.015), LAPIS, -0.035, -0.045, 0.01, g);            // lágrima
      for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * 0.45; peca(bola(0.01, 6), LAPIS, 0.06 + Math.cos(a) * 0.035, -0.055 + Math.sin(a) * 0.03, 0.01, g); } // espiral
      peca(forma('argola', () => new T.TorusGeometry(0.02, 0.005, 6, 12)), OURO_R, 0, 0.1, -0.01, g);
    },
    // Coroa do Faraó: a coroa dupla (vermelha e branca) com a cobra de ouro na frente
    coroa: g => {
      mod(g, new T.Mesh(lathe([[0.13, 0], [0.13, 0.09], [0.12, 0.1], [0, 0.1]], 'coroaBase', 24), PANO_V), 0, -0.08, 0);
      peca(caixa(0.07, 0.24, 0.05), PANO_V, 0, 0.06, -0.11, g);                  // a parte alta de trás
      mod(g, new T.Mesh(lathe([[0.075, 0], [0.07, 0.08], [0.055, 0.16], [0.04, 0.2], [0, 0.22]], 'coroaBranca', 20), PANO_B), 0, 0.02, 0.0);
      const fio = peca(forma('espiral', () => new T.TorusGeometry(0.03, 0.006, 6, 16, Math.PI * 1.5)), OURO_R, 0.02, 0.06, 0.12, g); fio.rotation.y = Math.PI / 2;
      peca(forma('aro', () => new T.TorusGeometry(0.131, 0.01, 6, 32)), OURO_R, 0, -0.075, 0, g).rotation.x = Math.PI / 2;
      const cobra = peca(caixa(0.025, 0.07, 0.02), OURO_R, 0, -0.03, 0.135, g); cobra.rotation.x = 0.2;
      peca(bola(0.016, 8), OURO_R, 0, 0.01, 0.145, g);
      peca(bola(0.006, 6), RUBI, 0, 0.012, 0.16, g);
    },
  });
  const DEITADOS = ['flecha', 'amuleto', 'olho', 'chave', 'flechas', 'espada', 'cetro', 'arco', 'cajado'];
  const ARTEFATOS = ['idolo', 'escaravelho', 'amuleto', 'mascara', 'cetro', 'olho', 'coroa'];
  function criarItem(it) {
    const g = new T.Group(), dentro = new T.Group(); g.add(dentro);
    modelosItem[it.nome](dentro);
    if (ARTEFATOS.includes(it.nome)) dentro.scale.setScalar(1.5);
    if (ARTEFATOS.includes(it.nome)) { const b = brilho(0xffd070, 0.9, 0.55); g.add(b); }
    else if (it.tipo === 'arma' || it.tipo === 'chave') { const b = brilho(0xfff0c0, 0.7, 0.35); g.add(b); }
    else if (it.tipo === 'flecha') { dentro.scale.setScalar(1.6); const b = brilho(0xfff0c0, 0.55, 0.3); g.add(b); }   // a flecha que caiu: maior e brilhando para dar para achar na grama
    return { g, dentro };
  }
  const modelosTiro = {
    flecha: () => { const g = new T.Group(); const h = peca(tubo(0.008, 0.008, 0.45, 4), MADEIRA, 0, 0, 0, g); h.rotation.x = Math.PI / 2; const p = peca(forma('ponta', () => new T.ConeGeometry(0.02, 0.06, 4)), METAL, 0, 0, 0.25, g); p.rotation.x = Math.PI / 2; return g; },
    fogo: () => { const g = new T.Group(); peca(bola(0.08), new T.MeshBasicMaterial({ color: 0xffd060 }), 0, 0, 0, g); g.add(brilho(0xff6010, 0.7)); return g; },
    dardo: () => { const g = new T.Group(); const h = peca(tubo(0.008, 0.008, 0.3, 4), new T.MeshLambertMaterial({ color: 0x2a1a10 }), 0, 0, 0, g); h.rotation.x = Math.PI / 2; const p = peca(caixa(0.05, 0.05, 0.06), new T.MeshLambertMaterial({ color: 0xc02020 }), 0, 0, -0.15, g); return g; },
    raio: () => { const g = new T.Group(); peca(bola(0.09), new T.MeshBasicMaterial({ color: 0xc0ff90 }), 0, 0, 0, g); g.add(brilho(0x30ff60, 0.8)); return g; },
  };

  // ------------------------------------------------------------------ Armas na mão
  const armas = {};
  function mao(g, x, y, z) { peca(caixa(0.09, 0.1, 0.12), PELE, x, y, z, g); }
  armas.adaga = (() => { const g = new T.Group(); peca(caixa(0.03, 0.28, 0.008), METAL, 0, 0.2, 0, g); peca(caixa(0.12, 0.025, 0.03), OURO, 0, 0.05, 0, g); peca(caixa(0.03, 0.1, 0.03), MADEIRA, 0, -0.01, 0, g); mao(g, 0, -0.03, 0); return g; })();
  armas.pistola = (() => {
    const g = new T.Group();
    peca(caixa(0.05, 0.065, 0.3), ACO, 0, 0.06, -0.1, g);                       // ferrolho
    peca(caixa(0.012, 0.02, 0.012), ACO, 0, 0.1, -0.24, g);                     // mira da frente
    peca(caixa(0.03, 0.015, 0.012), ACO, 0, 0.1, 0.04, g);                      // mira de trás
    const cano = peca(tubo(0.016, 0.016, 0.06, 8), ACO, 0, 0.055, -0.27, g); cano.rotation.x = Math.PI / 2;
    const cabo = peca(caixa(0.045, 0.15, 0.075), CABO, 0, -0.04, 0.0, g); cabo.rotation.x = 0.28;
    peca(caixa(0.012, 0.04, 0.05), ACO, 0, 0.0, -0.06, g);                       // gatilho
    mao(g, 0, -0.07, 0.02);
    const clarao = new T.Sprite(new T.SpriteMaterial({ map: texBrilho, color: 0xffd070, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
    clarao.position.set(0, 0.06, -0.36); clarao.scale.set(0.22, 0.22, 1); g.add(clarao);
    g.userData = { clarao };
    return g;
  })();
  armas.espada = (() => { const g = new T.Group(); peca(caixa(0.045, 0.55, 0.01), METAL, 0, 0.34, 0, g); peca(caixa(0.012, 0.5, 0.012), new T.MeshBasicMaterial({ color: 0xffffff }), 0, 0.33, 0.004, g); peca(caixa(0.2, 0.035, 0.04), OURO, 0, 0.06, 0, g); peca(caixa(0.035, 0.12, 0.035), MADEIRA, 0, -0.01, 0, g); mao(g, 0, -0.03, 0); return g; })();
  // arco visto por quem atira: em pé na frente, curvado para longe, a corda perto de você e a flecha apontando para a frente
  armas.arco = (() => {
    const g = new T.Group();
    const curva = new T.Group(); curva.rotation.y = Math.PI / 2; g.add(curva);
    const a = peca(forma('arcoMao2', () => new T.TorusGeometry(0.3, 0.017, 6, 24, Math.PI)), MADEIRA, 0, 0, 0, curva);
    a.rotation.z = -Math.PI / 2;                                  // as pontas ficam em cima e embaixo; o meio vai para longe
    peca(caixa(0.045, 0.1, 0.045), new T.MeshLambertMaterial({ color: 0x4a2a10 }), 0, 0, -0.3, g);   // empunhadura
    // a corda: dois pedaços, das pontas até o ponto onde puxa
    const cordaMat = new T.MeshBasicMaterial({ color: 0xeeeeee });
    const cordaCima = new T.Group(), cordaBaixo = new T.Group(); g.add(cordaCima, cordaBaixo);
    peca(tubo(0.003, 0.003, 1, 4), cordaMat, 0, -0.5, 0, cordaCima);
    peca(tubo(0.003, 0.003, 1, 4), cordaMat, 0, 0.5, 0, cordaBaixo);
    cordaCima.position.set(0, 0.3, 0); cordaBaixo.position.set(0, -0.3, 0);
    const flecha = new T.Group(); g.add(flecha);
    const h = peca(tubo(0.006, 0.006, 0.62, 5), MADEIRA, 0, 0, -0.31, flecha); h.rotation.x = Math.PI / 2;
    const ponta = peca(forma('ponta', () => new T.ConeGeometry(0.02, 0.06, 4)), METAL, 0, 0, -0.64, flecha); ponta.rotation.x = -Math.PI / 2;
    for (const r of [0, Math.PI / 2]) { const pena = peca(caixa(0.002, 0.03, 0.07), new T.MeshLambertMaterial({ color: 0xc02020 }), 0, 0, -0.04, flecha); pena.rotation.z = r; }
    flecha.position.x = -0.025;                                   // a flecha passa do lado da empunhadura
    mao(g, 0.01, 0, -0.3);                                        // a mão segurando o arco
    g.userData = { cordaCima, cordaBaixo, flecha };
    return g;
  })();
  armas.cajado = (() => {
    const g = new T.Group();
    peca(tubo(0.022, 0.026, 0.9), MADEIRA, 0, 0, 0, g);
    peca(caixa(0.12, 0.03, 0.03), OURO, 0, 0.44, 0, g);
    const orbe = peca(bola(0.065), new T.MeshBasicMaterial({ color: 0xffd040 }), 0, 0.52, 0, g);
    const b = brilho(0xff8020, 0.5); b.position.y = 0.52; g.add(b);
    mao(g, 0, 0.05, 0);
    g.userData = { orbe, b };
    return g;
  })();
  for (const k in armas) { armas[k].visible = false; cenaArma.add(armas[k]); }

  // ------------------------------------------------------------------ Luzes
  const ambiente = new T.AmbientLight(0xffffff, 1);
  const hemis = new T.HemisphereLight(0xffb080, 0x403020, 0);
  const sol = new T.DirectionalLight(0xff9a60, 0);
  sol.position.set(-6, 5, 3);
  const luzJogador = new T.PointLight(0xffb070, 1.5, 6, 1.2);
  const luzPortal = new T.PointLight(0x40d0ff, 4, 6, 1.2);
  const luzesTocha = [0, 1, 2, 3].map(() => new T.PointLight(0xff8a30, 0, 7, 1.3));
  const luzesTiro = [0, 1].map(() => new T.PointLight(0xff7020, 0, 3, 1.8));
  const lanterna = new T.SpotLight(0xfff0d0, 0, 20, 0.42, 0.5, 1.2);
  const luzDisparo = new T.PointLight(0xffc060, 0, 7, 1.5);
  for (const l of [ambiente, hemis, sol, luzJogador, luzPortal, ...luzesTocha, ...luzesTiro, lanterna, luzDisparo]) cena.add(l);
  cena.add(lanterna.target);
  // lua (aparece à noite)
  const lua = brilho(0xe8f0ff, 7, 0); lua.material.fog = false; lua.renderOrder = -1;
  const luaDisco = brilho(0xffffff, 2.2, 0); luaDisco.material.fog = false; luaDisco.renderOrder = -1;
  cena.add(lua, luaDisco);
  // poeira no ar
  const poeira = (() => {
    const n = 260, pos = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) pos[i] = (Math.random() - 0.5) * 8;
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    const p = new T.Points(geo, new T.PointsMaterial({ color: 0xffe0b0, size: 0.018, transparent: true, opacity: 0.55, depthWrite: false }));
    cena.add(p); return p;
  })();
  let base = null; // como a fase é de dia (para escurecer à noite)
  cena.add(sol.target);
  const ceu = new T.Mesh(new T.SphereGeometry(50, 24, 12), new T.MeshBasicMaterial({ map: textura(telaCeu, 1, 1, true), side: T.BackSide, fog: false, depthWrite: false }));
  ceu.renderOrder = -1;
  cena.add(ceu);

  // ------------------------------------------------------------------ O avião (vídeo de abertura e destroços)
  const matAviao = new T.MeshLambertMaterial({ color: 0xb02a20 }), matAsa = new T.MeshLambertMaterial({ color: 0xe8d8a0 });
  const matMotor = new T.MeshLambertMaterial({ color: 0x55565e }), matPneu = new T.MeshLambertMaterial({ color: 0x1a1a1a });
  function criarAviao(quebrado, piloto) {
    const g = new T.Group(); g.rotation.order = 'YXZ';
    peca(caixa(0.5, 0.5, 2.6), matAviao, 0, 0, 0, g);                           // corpo
    peca(caixa(0.52, 0.06, 2.62), matAsa, 0, 0.12, 0, g);                       // faixa
    const nariz = peca(tubo(0.28, 0.25, 0.3, 10), matMotor, 0, 0, 1.4, g); nariz.rotation.x = Math.PI / 2;
    const helice = new T.Group(); helice.position.set(0, 0, 1.58); g.add(helice);
    peca(caixa(0.09, 1.5, 0.04), MADEIRA, 0, 0, 0, helice);
    if (quebrado) helice.rotation.set(0.4, 0.2, 0.9);
    peca(caixa(3.6, 0.06, 0.7), matAsa, 0, 0.6, 0.45, g);                       // asa de cima
    if (!quebrado) peca(caixa(3.6, 0.06, 0.7), matAsa, 0, -0.25, 0.45, g);      // asa de baixo
    for (const x of [-1.3, 1.3]) for (const z of [0.2, 0.7]) peca(caixa(0.04, 0.85, 0.04), MADEIRA, x, 0.17, z, g);
    peca(caixa(1.3, 0.05, 0.45), matAsa, 0, 0.05, -1.15, g);                    // cauda
    peca(caixa(0.05, 0.55, 0.45), matAviao, 0, 0.32, -1.15, g);
    peca(caixa(0.42, 0.18, 0.5), PRETO, 0, 0.3, 0.05, g);                       // cabine
    for (const x of [-0.35, 0.35]) { const r = peca(tubo(0.13, 0.13, 0.08, 10), matPneu, x, -0.55, 0.7, g); r.rotation.z = Math.PI / 2; }
    if (piloto) {   // você na cabine, com chapéu de explorador
      peca(bola(0.13, 10), new T.MeshLambertMaterial({ color: 0xf0c090 }), 0, 0.5, 0.05, g);
      peca(tubo(0.24, 0.24, 0.03, 12), MADEIRA, 0, 0.62, 0.05, g);
      peca(tubo(0.12, 0.14, 0.13, 12), new T.MeshLambertMaterial({ color: 0x8a6230 }), 0, 0.69, 0.05, g);
    }
    g.userData.helice = helice;
    return g;
  }
  const aviaoVideo = criarAviao(false, true); aviaoVideo.visible = false; cena.add(aviaoVideo);

  // ------------------------------------------------------------------ Estúdio do vídeo: as 3 primeiras cenas em 3D
  // (escritório, carteira e galpão ficam lado a lado, longe um do outro; a câmera vai de um para o outro)
  const SET = { escritorio: 0, carteira: 100, galpao: 200 };
  let estudio = null, E = null;
  function textoSprite(texto, corTexto, corFundo, larg = 512) {
    const c = document.createElement('canvas'); c.width = larg; c.height = 128;
    const g2 = c.getContext('2d');
    if (corFundo) { g2.fillStyle = corFundo; g2.strokeStyle = '#222'; g2.lineWidth = 8; g2.beginPath(); g2.roundRect(6, 6, larg - 12, 116, 40); g2.fill(); g2.stroke(); }
    g2.font = 'bold 78px Trebuchet MS, sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillStyle = corTexto;
    g2.fillText(texto, larg / 2, 66, larg - 40);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    return new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthTest: false }));
  }
  function pessoa3D(o = {}) {
    const g = new T.Group();
    const calca = new T.MeshLambertMaterial({ color: 0x2a2a40 }), pele = new T.MeshLambertMaterial({ color: 0xf0c090 });
    const camisa = new T.MeshLambertMaterial({ color: o.cor || (o.explorador ? 0xc8a868 : 0xeeeef4) });
    const pernas = [-0.11, 0.11].map(x => { const p = new T.Group(); p.position.set(x, 0.85, 0); peca(caixa(0.15, 0.85, 0.16), calca, 0, -0.42, 0, p); peca(caixa(0.16, 0.08, 0.26), PRETO, 0, -0.84, 0.05, p); g.add(p); return p; });
    peca(caixa(0.46, 0.62, 0.26), camisa, 0, 1.16, 0, g);
    if (!o.explorador) peca(caixa(0.07, 0.36, 0.02), VERMELHO, 0, 1.22, 0.14, g);
    const bracos = [-0.3, 0.3].map(x => { const b = new T.Group(); b.position.set(x, 1.42, 0); peca(caixa(0.12, 0.56, 0.12), camisa, 0, -0.27, 0, b); peca(bola(0.065, 8), pele, 0, -0.57, 0, b); g.add(b); return b; });
    peca(bola(0.16, 14), pele, 0, 1.64, 0, g);
    for (const x of [-0.055, 0.055]) peca(bola(0.022, 6), PRETO, x, 1.67, 0.145, g);
    const boca = peca(caixa(0.07, 0.015, 0.01), new T.MeshBasicMaterial({ color: 0x7a2a10 }), 0, 1.57, 0.155, g); boca.rotation.z = o.triste ? 0 : 0;
    if (o.explorador) { peca(tubo(0.3, 0.3, 0.03, 14), MADEIRA, 0, 1.78, 0, g); peca(tubo(0.15, 0.17, 0.16, 14), new T.MeshLambertMaterial({ color: 0x8a6230 }), 0, 1.86, 0, g); }
    else { const cab = peca(bola(0.165, 14), new T.MeshLambertMaterial({ color: 0x3a2410 }), 0, 1.7, -0.02, g); cab.scale.set(1, 0.7, 1); }
    if (o.caixa) {
      peca(caixa(0.55, 0.36, 0.38), new T.MeshLambertMaterial({ color: 0xb88a50 }), 0, 1.08, 0.36, g);
      peca(bola(0.08, 8), new T.MeshLambertMaterial({ color: 0x3a8a3a }), -0.12, 1.3, 0.36, g);   // uma plantinha na caixa
      bracos.forEach(b => { b.rotation.x = -1.15; });
    }
    g.userData = { pernas, bracos };
    return g;
  }
  function construirEstudio() {
    estudio = new T.Scene();
    estudio.add(new T.AmbientLight(0xffffff, 1.1));
    const solE = new T.DirectionalLight(0xfff0d8, 2.2); solE.position.set(4, 10, 8); estudio.add(solE);
    estudio.add(new T.HemisphereLight(0xcfe0ff, 0x6a5a40, 0.8));
    E = {};
    // --- cena 1: o escritório
    const x0 = SET.escritorio;
    const rua = new T.Mesh(new T.PlaneGeometry(60, 30), new T.MeshLambertMaterial({ color: 0x5a5a62 })); rua.rotation.x = -Math.PI / 2; rua.position.set(x0, 0, 0); estudio.add(rua);
    const calcada = new T.Mesh(caixa(60, 0.12, 3), new T.MeshLambertMaterial({ color: 0x9a9aa0 })); calcada.position.set(x0, 0.06, 0.2); estudio.add(calcada);
    const janelas = document.createElement('canvas'); janelas.width = 128; janelas.height = 256;
    { const g2 = janelas.getContext('2d'); g2.fillStyle = '#7a7e8c'; g2.fillRect(0, 0, 128, 256); for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) { g2.fillStyle = (r * 4 + c) % 3 ? '#ffe08a' : '#4a5070'; g2.fillRect(10 + c * 30, 12 + r * 34, 20, 22); } }
    const tj = new T.CanvasTexture(janelas); tj.colorSpace = T.SRGBColorSpace;
    const predio = new T.Mesh(caixa(5, 8, 3), new T.MeshLambertMaterial({ map: tj })); predio.position.set(x0 - 1, 4, -1.5); estudio.add(predio);
    const vizinho = new T.Mesh(caixa(4, 5, 3), new T.MeshLambertMaterial({ map: tj, color: 0xb0a090 })); vizinho.position.set(x0 - 6, 2.5, -1.8); estudio.add(vizinho);
    const porta = new T.Mesh(caixa(1.1, 2.1, 0.1), new T.MeshLambertMaterial({ color: 0x3a2a20 })); porta.position.set(x0 - 1, 1.05, 0.02); estudio.add(porta);
    const placa = textoSprite('ESCRITÓRIO', '#1a1a2a', '#e8e8e8'); placa.position.set(x0 - 1, 8.6, 0.2); placa.scale.set(3.4, 0.85, 1); estudio.add(placa);
    // a janela do chefe: quarto escuro atrás, moldura e parapeito (ele fica DENTRO da janela)
    const jx = x0 - 2.2, jy = 4.95;
    const quarto = new T.Mesh(new T.PlaneGeometry(0.9, 0.95), new T.MeshBasicMaterial({ color: 0x2a2218 })); quarto.position.set(jx, jy, 0.006); estudio.add(quarto);
    const luzQuarto = brilho(0xffd890, 1.2, 0.35); luzQuarto.position.set(jx, jy + 0.2, 0.01); estudio.add(luzQuarto);
    const corMoldura = new T.MeshLambertMaterial({ color: 0xf0ece0 });
    peca(caixa(1.1, 0.1, 0.22), corMoldura, jx, jy + 0.52, 0.1, estudio);
    for (const sx of [-0.5, 0.5]) peca(caixa(0.1, 1.05, 0.22), corMoldura, jx + sx, jy, 0.1, estudio);
    const parede = peca(caixa(1.0, 0.55, 0.16), new T.MeshLambertMaterial({ color: 0x7a7e8c }), jx, jy - 0.5, 0.08, estudio);   // a parede embaixo esconde o corpo
    peca(caixa(1.2, 0.08, 0.36), corMoldura, jx, jy - 0.22, 0.17, estudio);                                                 // parapeito
    const chefe = new T.Group(); chefe.position.set(jx, jy - 0.55, 0.08);
    peca(bola(0.22, 12), new T.MeshLambertMaterial({ color: 0xe86050 }), 0, 0.25, 0, chefe);
    peca(caixa(0.5, 0.45, 0.16), new T.MeshLambertMaterial({ color: 0x2a3050 }), 0, -0.12, 0, chefe);
    peca(caixa(0.06, 0.2, 0.02), VERMELHO, 0, -0.05, 0.09, chefe);   // gravata
    for (const sx of [-1, 1]) { const b = peca(caixa(0.1, 0.36, 0.1), new T.MeshLambertMaterial({ color: 0x2a3050 }), sx * 0.3, 0.02, 0.05, chefe); b.rotation.z = sx * -0.9; }   // braços para cima, bravo
    for (const x of [-0.07, 0.07]) peca(bola(0.03, 6), PRETO, x, 0.29, 0.2, chefe);
    peca(caixa(0.14, 0.06, 0.02), PRETO, 0, 0.17, 0.21, chefe);
    estudio.add(chefe);
    const grito = textoSprite('VOCÊ ESTÁ DEMITIDO!', '#c01010', '#ffffff', 900); grito.position.set(x0 + 0.4, 6.1, 0.5); estudio.add(grito);
    const voce = pessoa3D({ caixa: true, triste: true }); voce.position.set(x0 - 1, 0.12, 0.4); estudio.add(voce);
    const nuvem = new T.Group(); for (const [x, y, r] of [[-0.3, 0, 0.32], [0.05, 0.08, 0.4], [0.4, 0, 0.3]]) peca(bola(r, 10), new T.MeshLambertMaterial({ color: 0x7a7a88 }), x, y, 0, nuvem); estudio.add(nuvem);
    const gotas = []; for (let i = 0; i < 12; i++) { const gt = peca(caixa(0.02, 0.18, 0.02), new T.MeshBasicMaterial({ color: 0x80b8f0 }), 0, 0, 0); estudio.add(gt); gotas.push({ m: gt, dx: (Math.random() - 0.5) * 0.8, dz: (Math.random() - 0.5) * 0.4, f: Math.random() }); }
    E.escritorio = { jy, chefe, grito, voce, nuvem, gotas };
    // --- cena 2: a carteira em cima da mesa
    const x1 = SET.carteira;
    const telaMesa = textura(telaMadeira, 4, 2);
    const mesa = new T.Mesh(caixa(6, 0.2, 4), new T.MeshLambertMaterial({ map: telaMesa })); mesa.position.set(x1, 0.7, 0); estudio.add(mesa);
    const carteira = new T.Group(); carteira.position.set(x1 - 0.5, 0.82, 0.3); estudio.add(carteira);
    const couro = new T.MeshLambertMaterial({ color: 0x6a3a1a });
    peca(caixa(1.2, 0.05, 0.8), couro, 0, 0, 0, carteira);
    const aba = new T.Group(); aba.position.set(-0.6, 0.03, 0); carteira.add(aba);
    peca(caixa(1.2, 0.05, 0.8), couro, -0.6, 0, 0, aba);
    peca(tubo(0.14, 0.14, 0.04, 16), new T.MeshLambertMaterial({ color: 0xc8a040, emissive: 0x302000 }), 0.25, 0.05, 0.05, carteira);
    peca(tubo(0.1, 0.1, 0.04, 16), new T.MeshLambertMaterial({ color: 0xc0c0c8 }), 0.48, 0.05, -0.14, carteira);
    const mariposa = new T.Group(); mariposa.scale.setScalar(2.2); estudio.add(mariposa);
    const asaMat = new T.MeshLambertMaterial({ color: 0xd8c8a8, side: T.DoubleSide });
    const asas = [-1, 1].map(sx => { const a = new T.Mesh(new T.PlaneGeometry(0.14, 0.1), asaMat); a.position.x = sx * 0.07; mariposa.add(a); return a; });
    peca(caixa(0.03, 0.03, 0.1), PRETO, 0, 0, 0, mariposa);
    const idolo = new T.Group(); modelosItem.idolo(idolo); idolo.scale.setScalar(4); idolo.position.set(x1 + 0.9, 1.4, -0.2); estudio.add(idolo);
    const brilhoIdolo = brilho(0xffd070, 2.5, 0.6); brilhoIdolo.position.set(x1 + 0.9, 1.6, -0.3); estudio.add(brilhoIdolo);
    const dinheiro = textoSprite('$$$', '#2a9a2a', null); dinheiro.position.set(x1 + 2.0, 1.8, -0.2); dinheiro.scale.set(2.6, 0.65, 1); estudio.add(dinheiro);
    const lampada = new T.Group(); lampada.position.set(x1 + 0.9, 2.75, -0.2); estudio.add(lampada);
    peca(bola(0.2, 14), new T.MeshBasicMaterial({ color: 0xfff080 }), 0, 0, 0, lampada); peca(tubo(0.08, 0.08, 0.14, 10), matMotor, 0, -0.22, 0, lampada);
    lampada.add(brilho(0xfff080, 1.4, 0.7));
    const faiscas = []; for (let i = 0; i < 6; i++) { const f = brilho(0xfff6a0, 0.25, 0.9); f.position.set(x1 + 0.9 + Math.cos(i) * 0.9, 1.4 + Math.sin(i * 2) * 0.5, -0.2 + Math.sin(i) * 0.4); estudio.add(f); faiscas.push(f); }
    const luzMesa = new T.PointLight(0xffd090, 3, 8, 1.5); luzMesa.position.set(x1, 3, 1.5); estudio.add(luzMesa);
    E.carteira = { aba, mariposa, asas, idolo, brilhoIdolo, dinheiro, lampada, faiscas };
    // --- cena 3: o galpão e o avião velho
    const x2 = SET.galpao;
    const grama = new T.Mesh(new T.PlaneGeometry(120, 60), new T.MeshLambertMaterial({ map: textura(telasChao.grama, 40, 20) })); grama.rotation.x = -Math.PI / 2; grama.position.set(x2 + 30, 0, 0); estudio.add(grama);
    const tabua = new T.MeshLambertMaterial({ map: textura(telaMadeira, 3, 2) });
    const galpao = new T.Group(); galpao.position.set(x2 - 1.5, 0, -0.5); estudio.add(galpao);
    peca(caixa(0.2, 3, 4.6), tabua, -2.4, 1.5, 0, galpao);
    peca(caixa(4.8, 3, 0.2), tabua, 0, 1.5, -2.3, galpao);
    peca(caixa(4.8, 3, 0.2), tabua, 0, 1.5, 2.3, galpao);
    for (const s of [-1, 1]) { const tel = peca(caixa(5.2, 0.15, 3), new T.MeshLambertMaterial({ color: 0x6a3a20 }), 0, 3.55, s * 1.2, galpao); tel.rotation.x = s * 0.55; }
    const aviao = criarAviao(false, true); aviao.position.set(x2 - 1.5, 0.68, -0.5); aviao.rotation.y = Math.PI / 2; estudio.add(aviao);
    const poeira = [];
    E.galpao = { aviao, poeira, tPoeira: 0 };
    for (const k in SET) E[k].x = SET[k];
    construirFinal();
    E.corA = new T.Color(0xe8a070); E.corB = new T.Color(0x2a2030); E.corC = new T.Color(0x8ac8f0); E.nevoaC = new T.Fog(0x8ac8f0, 20, 60);
  }
  function estudioQuadro(t, dt) {
    if (!estudio) construirEstudio();
    const ease = k => k * k * (3 - 2 * k);
    if (t < 5.5) {                                                    // escritório
      const C = E.escritorio, lt = t, x0 = C.x;
      estudio.background = E.corA; estudio.fog = null;
      // o chefe sobe por dentro da janela e aparece do peito para cima
      C.chefe.position.y = C.jy - 0.55 + (lt > 0.3 ? Math.min(1, (lt - 0.3) * 3) : 0) * 0.5 + (lt > 0.7 ? Math.abs(Math.sin(lt * 9)) * 0.04 : 0);
      const kg = lt > 0.7 ? Math.min(1, (lt - 0.7) * 5) : 0; C.grito.scale.set(5.6 * kg, 0.8 * kg, 1);
      const andar = Math.max(0, lt - 1.6);
      C.voce.position.x = x0 - 1 + andar * 0.95; C.voce.position.z = 0.4 + Math.min(1, andar) * 0.6;
      C.voce.rotation.y = andar > 0 ? Math.PI / 2 : 0;
      const p = andar > 0 ? Math.sin(lt * 8) * 0.5 : 0; C.voce.userData.pernas[0].rotation.x = p; C.voce.userData.pernas[1].rotation.x = -p;
      C.nuvem.position.set(C.voce.position.x, 2.45, C.voce.position.z);
      for (const gt of C.gotas) { gt.f = (gt.f + dt * 1.6) % 1; gt.m.position.set(C.nuvem.position.x + gt.dx, 2.3 - gt.f * 0.9, C.nuvem.position.z + gt.dz); }
      cam.position.set(x0 + 0.5 + lt * 0.25, 2.2, 7.5 - lt * 0.25); cam.lookAt(x0 + 0.3 + lt * 0.3, 2.6, 0);
    } else if (t < 10.5) {                                            // carteira
      const C = E.carteira, lt = t - 5.5, x1 = C.x;
      estudio.background = E.corB; estudio.fog = null;
      C.aba.rotation.z = Math.PI * (1 - ease(Math.min(1, lt / 0.6))) * 0.97;   // a carteira estava fechada e abre
      const voa = lt > 0.3 && lt < 3;
      C.mariposa.visible = voa;
      if (voa) { const k = lt - 0.3; C.mariposa.position.set(x1 - 0.3 + k * 0.5, 0.9 + k * 0.6, 0.3 + Math.sin(k * 6) * 0.2); const a = Math.sin(lt * 30) * 0.9; C.asas[0].rotation.y = a; C.asas[1].rotation.y = -a; }
      const ki = lt > 2.2 ? Math.min(1, (lt - 2.2) * 1.5) : 0;
      C.idolo.visible = C.brilhoIdolo.visible = C.dinheiro.visible = C.lampada.visible = ki > 0;
      C.idolo.position.y = 0.6 + ease(ki) * 0.9; C.idolo.rotation.y = lt * 2;
      C.brilhoIdolo.material.opacity = 0.5 * ki;
      C.dinheiro.material.opacity = ki; C.lampada.scale.setScalar(ki);
      C.faiscas.forEach((f, i) => { f.visible = ki > 0; f.material.opacity = Math.abs(Math.sin(lt * 4 + i)) * ki; });
      const sobe = ease(ki);
      cam.position.set(x1 + 0.2, 1.75 + sobe * 0.6, 2.0 + sobe * 1.1); cam.lookAt(x1 + sobe * 0.6, 0.85 + sobe * 0.8, 0);
    } else {                                                          // galpão e decolagem
      const C = E.galpao, lt = t - 10.5, x2 = C.x;
      estudio.background = E.corC; estudio.fog = E.nevoaC;
      const helice = C.aviao.userData.helice; if (lt > 0.9) helice.rotation.z += dt * 50;
      const v = Math.max(0, lt - 1.2);
      C.aviao.position.x = x2 - 1.5 + v * v * 2.2 + v * 0.8;
      C.aviao.position.y = 0.68 + Math.max(0, v - 1.2) ** 2 * 2.2;
      C.aviao.rotation.x = -Math.min(0.3, Math.max(0, v - 1.2) * 0.3);
      C.tPoeira -= dt;
      if (v > 0 && v < 2 && C.tPoeira <= 0) { C.tPoeira = 0.08; const sp = brilho(0xc8b490, 0.4, 0.6); sp.material.blending = T.NormalBlending; sp.position.set(C.aviao.position.x - 1.6, 0.25, C.aviao.position.z + (Math.random() - 0.5)); estudio.add(sp); C.poeira.push({ sp, t: 0 }); }
      for (let i = C.poeira.length - 1; i >= 0; i--) { const d = C.poeira[i]; d.t += dt; d.sp.scale.setScalar(0.4 + d.t * 1.5); d.sp.material.opacity = Math.max(0, 0.6 - d.t * 0.5); if (d.t > 1.2) { estudio.remove(d.sp); C.poeira.splice(i, 1); } }
      cam.position.set(x2 + 1.5 + v * 2.2, 1.6 + Math.max(0, v - 1.2) * 1.2, 7.5); cam.lookAt(C.aviao.position.x, C.aviao.position.y + 0.3, C.aviao.position.z);
    }
  }
  // ------------------------------------------------------------------ O vídeo do final (em 3D)
  const SET_FINAL = { clareira: 300, loja: 400, mansao: 500 };
  function textoDinamico(larg, alt) {
    const c = document.createElement('canvas'); c.width = larg; c.height = alt;
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    const sp = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthTest: false }));
    let antes = '';
    sp.userData.escrever = (texto, corT, corF) => {
      if (texto === antes) return; antes = texto;
      const g2 = c.getContext('2d'); g2.clearRect(0, 0, larg, alt);
      if (corF) { g2.fillStyle = corF; g2.strokeStyle = '#3a2a08'; g2.lineWidth = 8; g2.beginPath(); g2.roundRect(6, 6, larg - 12, alt - 12, 30); g2.fill(); g2.stroke(); }
      g2.font = `bold ${alt * 0.55}px Trebuchet MS, sans-serif`; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillStyle = corT;
      g2.fillText(texto, larg / 2, alt / 2 + 4, larg - 40); t.needsUpdate = true;
    };
    return sp;
  }
  function arvoreSimples(x, z, k, pai) {
    const g = new T.Group(); g.position.set(x, 0, z); g.scale.setScalar(k);
    peca(tubo(0.15, 0.22, 2.4, 6), MADEIRA, 0, 1.2, 0, g);
    peca(forma('copaF', () => new T.IcosahedronGeometry(1.2, 0)), new T.MeshLambertMaterial({ color: 0x3a7a30, flatShading: true }), 0, 2.9, 0, g);
    pai.add(g); return g;
  }
  function palmeira(x, z, pai) {
    const g = new T.Group(); g.position.set(x, 0, z);
    for (let i = 0; i < 6; i++) { const t = peca(tubo(0.12 - i * 0.008, 0.14 - i * 0.008, 0.6, 7), new T.MeshLambertMaterial({ color: 0x8a6a40 }), i * 0.06, 0.3 + i * 0.58, 0, g); t.rotation.z = -0.08; }
    const folha = new T.MeshLambertMaterial({ color: 0x3a9a3a, side: T.DoubleSide });
    for (let i = 0; i < 7; i++) { const f = new T.Mesh(forma('folhaP', () => new T.PlaneGeometry(0.5, 2.2)), folha); f.position.set(0.36, 3.6, 0); f.rotation.set(1.1, i / 7 * Math.PI * 2, 0, 'YXZ'); f.translateY(1.0); g.add(f); }
    pai.add(g); return g;
  }
  function construirFinal() {
    const F = E.final = {};
    // --- clareira na selva: o avião sendo consertado
    const x0 = SET_FINAL.clareira;
    const grama = new T.Mesh(new T.PlaneGeometry(90, 60), new T.MeshLambertMaterial({ map: textura(telasChao.grama, 30, 20) })); grama.rotation.x = -Math.PI / 2; grama.position.set(x0 + 20, 0, 0); estudio.add(grama);
    for (let i = 0; i < 34; i++) {
      const a = i / 34 * Math.PI * 2, r = 9 + (i % 3) * 2.5, ax = x0 + Math.cos(a) * r, az = Math.sin(a) * r * 0.8 - 2;
      if (az > 2) continue;                       // a frente fica aberta para a câmera ver
      arvoreSimples(ax, az, 1 + (i % 4) * 0.2, estudio);
    }
    for (let i = 0; i < 14; i++) arvoreSimples(x0 + 14 + i * 3.2, -6 - (i % 3) * 2.5, 1.2, estudio);   // a selva por onde o avião sai
    const aviao = criarAviao(false, false); aviao.position.set(x0, 0.68, 0); aviao.rotation.y = Math.PI / 2; estudio.add(aviao);
    F.pecas = aviao.children.map((p, i) => ({ p, pos: p.position.clone(), rot: p.rotation.clone(), dx: (Math.sin(i * 7.1)) * 2.2, dy: -0.6 + Math.abs(Math.cos(i * 3.3)) * 0.4, dz: Math.cos(i * 5.3) * 2.2, rr: Math.sin(i * 2.7) * 2.5, at: 0.2 + (i % 8) * 0.55 }));
    const voce = pessoa3D({ explorador: true }); voce.position.set(x0 - 0.6, 0, 1.6); voce.rotation.y = Math.PI; estudio.add(voce);
    const braco = voce.userData.bracos[1]; peca(caixa(0.04, 0.3, 0.04), MADEIRA, 0, -0.62, 0.12, braco); peca(caixa(0.14, 0.07, 0.07), matMotor, 0, -0.76, 0.12, braco);
    F.faiscas = []; for (let i = 0; i < 6; i++) { const f = brilho(0xffe070, 0.18, 0); estudio.add(f); F.faiscas.push(f); }
    const avioaVoo = criarAviao(false, true); avioaVoo.visible = false; avioaVoo.position.set(x0, 0.68, 0); avioaVoo.rotation.y = Math.PI / 2; estudio.add(avioaVoo);
    const bau = new T.Group(); peca(caixa(0.5, 0.3, 0.35), OURO_R, 0, 0, 0, bau); bau.position.set(0, 0.25, -0.7); avioaVoo.add(bau);   // os tesouros amarrados atrás
    Object.assign(F, { aviao, voce, braco, avioaVoo });
    // --- a loja de antiguidades
    const x1 = SET_FINAL.loja;
    const piso = new T.Mesh(new T.PlaneGeometry(14, 10), new T.MeshLambertMaterial({ map: textura(telaMadeira, 8, 6) })); piso.rotation.x = -Math.PI / 2; piso.position.set(x1, 0, 0); estudio.add(piso);
    const paredeL = new T.Mesh(caixa(14, 5, 0.2), new T.MeshLambertMaterial({ color: 0x7a3a28 })); paredeL.position.set(x1, 2.5, -3); estudio.add(paredeL);
    for (let r = 0; r < 3; r++) { peca(caixa(9, 0.08, 0.5), MADEIRA, x1, 1.2 + r * 1.1, -2.7, estudio); for (let i = 0; i < 9; i++) { const v = peca(forma('vaso', () => new T.LatheGeometry([[0, 0], [0.12, 0.02], [0.15, 0.15], [0.08, 0.3], [0.1, 0.36], [0, 0.36]].map(([a, b]) => new T.Vector2(a, b)), 10)), [OURO_V, LAPIS, CORNAL, TURQ][(i + r) % 4], x1 - 4 + i, 1.24 + r * 1.1, -2.7, estudio); v.scale.setScalar(0.9 + (i % 3) * 0.2); } }
    peca(caixa(6, 1.0, 1.2), MADEIRA, x1, 0.5, 0, estudio);                                                   // o balcão
    peca(caixa(6.1, 0.08, 1.3), new T.MeshPhongMaterial({ color: 0x3a1a0a, shininess: 60 }), x1, 1.04, 0, estudio);
    const comprador = pessoa3D({ cor: 0x2a4a8a }); comprador.position.set(x1 + 0.3, 0, -1.1); estudio.add(comprador);
    peca(bola(0.05, 8), new T.MeshLambertMaterial({ color: 0x333333 }), x1 + 0.3 + 0.05, 1.67, -0.95, estudio);   // óculos (monóculo)
    const nomes = ['idolo', 'escaravelho', 'amuleto', 'mascara', 'cetro', 'olho', 'coroa'];
    F.artefatosLoja = nomes.map((n, i) => { const g = new T.Group(); modelosItem[n](g); g.scale.setScalar(2.2); g.position.set(x1 - 2.4 + i * 0.8, 1.45, 0.15); estudio.add(g); return g; });
    F.notas = []; for (let i = 0; i < 18; i++) { const n = peca(caixa(0.36, 0.12, 0.2), new T.MeshLambertMaterial({ color: 0x5aa050 }), x1 - 2.6 + (i % 9) * 0.62, 1.14 + Math.floor(i / 9) * 0.13, 0.45, estudio); n.visible = false; F.notas.push(n); }
    F.placar = textoDinamico(1024, 160); F.placar.position.set(x1, 3.4, 0); F.placar.scale.set(5.2, 0.8, 1); estudio.add(F.placar);
    F.bilionario = textoSprite('BILIONÁRIO!', '#ffd030', '#2a1a08', 900); F.bilionario.position.set(x1, 2.45, 0.6); estudio.add(F.bilionario);
    F.confete = []; const cores = [0xff4040, 0xffd030, 0x40c0ff, 0x60e060, 0xff60e0];
    for (let i = 0; i < 40; i++) { const c = peca(caixa(0.06, 0.06, 0.01), new T.MeshBasicMaterial({ color: cores[i % 5] }), 0, 0, 0, estudio); c.visible = false; F.confete.push({ m: c, x: x1 - 3 + Math.random() * 6, z: -1 + Math.random() * 2, v: 0.6 + Math.random() * 0.8, f: Math.random() * 6 }); }
    const luzLoja = new T.PointLight(0xffd8a0, 3, 12, 1.2); luzLoja.position.set(x1, 4, 2); estudio.add(luzLoja);
    // --- a mansão
    const x2 = SET_FINAL.mansao;
    const gramado = new T.Mesh(new T.PlaneGeometry(80, 60), new T.MeshLambertMaterial({ map: textura(telasChao.grama, 30, 20), color: 0xb8e0a0 })); gramado.rotation.x = -Math.PI / 2; gramado.position.set(x2, 0, -6); estudio.add(gramado);
    const caminho = new T.Mesh(new T.PlaneGeometry(2.4, 14), new T.MeshLambertMaterial({ color: 0xd8c8a8 })); caminho.rotation.x = -Math.PI / 2; caminho.position.set(x2, 0.01, 3); estudio.add(caminho);
    const fachada = document.createElement('canvas'); fachada.width = 512; fachada.height = 256;
    { const g2 = fachada.getContext('2d'); g2.fillStyle = '#f6efe0'; g2.fillRect(0, 0, 512, 256); for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) { const x = 18 + c * 62, y = 30 + r * 120; g2.fillStyle = '#ffffff'; g2.fillRect(x - 4, y - 4, 44, 78); g2.fillStyle = '#7ab8e8'; g2.fillRect(x, y, 36, 70); g2.fillStyle = '#ffffff'; g2.fillRect(x + 16, y, 4, 70); g2.fillRect(x, y + 33, 36, 4); g2.fillStyle = '#2a6a3a'; g2.fillRect(x - 12, y, 8, 70); g2.fillRect(x + 40, y, 8, 70); } }
    const tf = new T.CanvasTexture(fachada); tf.colorSpace = T.SRGBColorSpace;
    const parede = new T.MeshLambertMaterial({ map: tf }), branco = new T.MeshLambertMaterial({ color: 0xf6efe0 });
    const telhado = new T.MeshLambertMaterial({ color: 0x8a3a2a });
    const casa = new T.Group(); casa.position.set(x2, 0, -9); estudio.add(casa);
    peca(caixa(16, 5, 6), [branco, branco, branco, branco, parede, branco], 0, 2.5, 0, casa);              // corpo principal (2 andares)
    for (const sx of [-1, 1]) peca(caixa(5, 3.4, 5), [branco, branco, branco, branco, parede, branco], sx * 10.5, 1.7, 0.3, casa); // alas dos lados
    const tel = peca(forma('telhado', () => new T.ConeGeometry(11.6, 2.6, 4)), telhado, 0, 6.3, 0, casa); tel.rotation.y = Math.PI / 4; tel.scale.set(1, 1, 0.42);
    for (const sx of [-1, 1]) { const t2 = peca(forma('telhadoA', () => new T.ConeGeometry(3.8, 1.6, 4)), telhado, sx * 10.5, 4.2, 0.3, casa); t2.rotation.y = Math.PI / 4; }
    peca(caixa(6, 0.3, 2.4), branco, 0, 5.1, 3.6, casa);                                                    // varanda (pórtico)
    for (let i = 0; i < 6; i++) peca(tubo(0.22, 0.25, 5, 12), branco, -2.5 + i, 2.5, 4.4, casa);           // colunas
    peca(caixa(1.6, 2.6, 0.1), OURO_R, 0, 1.3, 3.02, casa);                                                 // porta dourada
    const triangulo = new T.Shape(); triangulo.moveTo(-3.3, 0); triangulo.lineTo(3.3, 0); triangulo.lineTo(0, 1.3); triangulo.lineTo(-3.3, 0);
    const gTri = new T.ExtrudeGeometry(triangulo, { depth: 0.4, bevelEnabled: false });
    const tri = new T.Mesh(gTri, branco); tri.position.set(0, 5.25, 3.4); casa.add(tri);   // o frontão (triângulo em cima das colunas)
    // piscina, palmeiras, fonte, portão dourado e um carro esportivo
    const borda = peca(caixa(7.4, 0.3, 4.4), branco, x2 + 9, 0.15, 1.5, estudio);
    const agua = new T.Mesh(caixa(7, 0.32, 4), new T.MeshPhongMaterial({ color: 0x30b0f0, specular: 0xffffff, shininess: 120, emissive: 0x0a3050 })); agua.position.set(x2 + 9, 0.17, 1.5); estudio.add(agua); F.agua = agua;
    for (const [px, pz] of [[x2 + 5, -1.2], [x2 + 13.2, -1], [x2 + 13.5, 4.2], [x2 - 6, 1], [x2 - 12, -2.5], [x2 + 4.6, 4.6]]) palmeira(px, pz, estudio);
    const fonte = new T.Group(); fonte.position.set(x2 - 6, 0, 5); estudio.add(fonte);
    peca(tubo(1.4, 1.5, 0.5, 20), branco, 0, 0.25, 0, fonte); peca(tubo(1.25, 1.25, 0.06, 20), agua.material, 0, 0.5, 0, fonte); peca(tubo(0.15, 0.2, 1.4, 10), branco, 0, 1.2, 0, fonte); peca(tubo(0.6, 0.4, 0.2, 14), branco, 0, 1.9, 0, fonte);
    F.jato = brilho(0xa0e0ff, 1.2, 0.7); F.jato.position.set(x2 - 6, 2.4, 5); estudio.add(F.jato);
    for (let i = -8; i <= 8; i++) if (Math.abs(i) > 1) peca(caixa(0.08, 1.6, 0.08), OURO_R, x2 + i * 0.5, 0.8, 9.5, estudio);   // grade dourada
    peca(caixa(8.5, 0.1, 0.1), OURO_R, x2, 1.55, 9.5, estudio);
    for (const sx of [-1, 1]) { peca(caixa(0.5, 2.2, 0.5), branco, x2 + sx * 1.2, 1.1, 9.5, estudio); const portao = peca(caixa(1.0, 1.8, 0.06), OURO_R, x2 + sx * 0.7, 0.9, 9.5, estudio); portao.rotation.y = sx * 1.2; }
    const carro = new T.Group(); carro.position.set(x2 + 3.4, 0, 5.2); carro.rotation.y = -0.5; estudio.add(carro);
    const verm = new T.MeshPhongMaterial({ color: 0xd01818, specular: 0xffffff, shininess: 100 });
    peca(caixa(1.9, 0.45, 4), verm, 0, 0.45, 0, carro); peca(caixa(1.6, 0.4, 1.8), new T.MeshPhongMaterial({ color: 0x203040, shininess: 100 }), 0, 0.88, -0.2, carro);
    for (const [rx, rz] of [[-0.95, 1.3], [0.95, 1.3], [-0.95, -1.3], [0.95, -1.3]]) { const r = peca(tubo(0.35, 0.35, 0.25, 14), matPneu, rx, 0.35, rz, carro); r.rotation.z = Math.PI / 2; }
    const dono = pessoa3D({ explorador: true }); dono.position.set(x2, 0, 6); estudio.add(dono);
    dono.userData.bracos.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * 2.6; });        // braços para cima, comemorando
    peca(caixa(0.3, 0.2, 0.08), new T.MeshLambertMaterial({ color: 0x5aa050 }), 0, 2.32, 0.05, dono);   // um maço de dinheiro na mão
    F.dono = dono;
    F.fogos = []; F.tFogos = 0;
    F.corCeu = new T.Color(0x80c8f8); F.corLoja = new T.Color(0x2a1a10); F.corSelva = new T.Color(0x9ad0e8);
  }
  function soltarFogo(F, x, y, z) {
    const cor = [0xff4040, 0xffd030, 0x40c0ff, 0x60ff80, 0xff60e0][Math.floor(Math.random() * 5)];
    const pts = [];
    for (let i = 0; i < 16; i++) { const sp = brilho(cor, 0.5, 1); sp.position.set(x, y, z); estudio.add(sp); const a = i / 16 * Math.PI * 2, b = (Math.random() - 0.5) * 1.6; pts.push({ sp, vx: Math.cos(a) * Math.cos(b) * 3, vy: Math.sin(b) * 3, vz: Math.sin(a) * Math.cos(b) * 3 }); }
    F.fogos.push({ pts, t: 0 });
  }
  function finalQuadro(t, dt) {
    if (!estudio) construirEstudio();
    const F = E.final, ease = k => k * k * (3 - 2 * k);
    estudio.fog = null;
    if (t < 10) {                                                     // clareira: conserto e decolagem
      const x0 = SET_FINAL.clareira;
      estudio.background = F.corSelva;
      if (t < 6) {
        F.aviao.visible = true; F.avioaVoo.visible = false;
        for (const q of F.pecas) {                                   // as peças voam de volta para o lugar
          const k = ease(Math.min(1, Math.max(0, (t - q.at) / 1.1)));
          q.p.position.set(q.pos.x + q.dx * (1 - k), q.pos.y + q.dy * (1 - k), q.pos.z + q.dz * (1 - k));
          q.p.rotation.set(q.rot.x + q.rr * (1 - k), q.rot.y, q.rot.z + q.rr * 0.5 * (1 - k));
        }
        F.braco.rotation.x = -0.6 - Math.abs(Math.sin(t * 7.8)) * 1.6;           // martelando
        F.faiscas.forEach((f, i) => { const k = (t * 3 + i * 0.17) % 1; f.material.opacity = t < 5 ? 1 - k : 0; f.position.set(x0 - 0.3 + Math.cos(i * 2) * k * 0.5, 1.0 + k * 0.6, 1.0 + Math.sin(i * 2) * k * 0.4); });
        cam.position.set(x0 + 3.5 - t * 0.25, 2.2, 5.5); cam.lookAt(x0, 0.8, 0);
      } else {
        const v = t - 6;
        F.aviao.visible = false; F.avioaVoo.visible = true; F.voce.visible = false;
        F.faiscas.forEach(f => { f.material.opacity = 0; });
        F.avioaVoo.userData.helice.rotation.z += dt * 50;
        F.avioaVoo.position.x = x0 + v * v * 2.6 + v;
        F.avioaVoo.position.y = 0.68 + Math.max(0, v - 1.2) ** 2 * 2.4;
        F.avioaVoo.rotation.x = -Math.min(0.35, Math.max(0, v - 1.2) * 0.3);
        cam.position.set(x0 - 3 + v * 2.5, 1.8 + v * 0.9, 6.5); cam.lookAt(F.avioaVoo.position);
      }
    } else if (t < 17.5) {                                            // a loja: vende tudo
      const lt = t - 10, x1 = SET_FINAL.loja;
      estudio.background = F.corLoja;
      const k = Math.min(1, lt / 6);
      const valor = Math.round(Math.pow(10, 3 + k * 6) / 1000) * 1000;           // de $1.000 até $1.000.000.000
      F.placar.userData.escrever('$ ' + (k >= 1 ? 1000000000 : valor).toLocaleString('pt-BR'), '#7cff70', '#10200c');
      F.artefatosLoja.forEach((a, i) => { a.rotation.y = lt * 1.2 + i; a.visible = lt < 1 + i * 0.7; });
      F.notas.forEach((n, i) => { n.visible = lt > 0.6 + i * 0.3; });
      const kb = lt > 6 ? Math.min(1, (lt - 6) * 3) : 0; F.bilionario.scale.set(4.4 * kb, 0.75 * kb, 1);
      F.confete.forEach(c => { c.m.visible = lt > 6; c.m.position.set(c.x + Math.sin(lt * 3 + c.f) * 0.2, 4 - ((lt - 6) * c.v + c.f * 0.3) % 4, c.z); c.m.rotation.set(lt * 5 + c.f, lt * 3, 0); });
      cam.position.set(x1 + Math.sin(lt * 0.3) * 0.8, 2.3, 5.2 - lt * 0.12); cam.lookAt(x1, 1.9, 0);
    } else {                                                          // a mansão
      const lt = t - 17.5, x2 = SET_FINAL.mansao;
      estudio.background = F.corCeu;
      F.agua.position.y = 0.17 + Math.sin(lt * 2) * 0.01;
      F.jato.scale.setScalar(1.1 + Math.sin(lt * 9) * 0.15);
      F.dono.position.y = Math.abs(Math.sin(lt * 5)) * 0.25;                       // pulando de alegria
      F.tFogos -= dt;
      if (F.tFogos <= 0 && lt > 1) { F.tFogos = 0.6; soltarFogo(F, x2 + (Math.random() - 0.5) * 18, 9 + Math.random() * 4, -10 + Math.random() * 4); }
      for (let i = F.fogos.length - 1; i >= 0; i--) {
        const fg = F.fogos[i]; fg.t += dt;
        for (const p of fg.pts) { p.sp.position.x += p.vx * dt; p.sp.position.y += (p.vy - fg.t * 2) * dt; p.sp.position.z += p.vz * dt; p.sp.material.opacity = Math.max(0, 1 - fg.t / 1.6); }
        if (fg.t > 1.6) { fg.pts.forEach(p => { estudio.remove(p.sp); p.sp.material.dispose(); }); F.fogos.splice(i, 1); }
      }
      const k = ease(Math.min(1, lt / 6));
      cam.position.set(x2 + 9 - k * 9, 3 + (1 - k) * 6, 26 - k * 12); cam.lookAt(x2, 2.6 + (1 - k) * 1.5, -2);
    }
  }
  let usarEstudio = false;
  let fumacas = [], tempoFumaca = 0, emissores = [];
  function soltarFumaca(x, y, z, escura) {
    if (fumacas.length > 70) return;
    const sp = new T.Sprite(new T.SpriteMaterial({ map: texBrilho, color: escura ? 0x302a26 : 0x8a8682, transparent: true, opacity: 0.55, depthWrite: false }));
    sp.position.set(x, y, z); sp.scale.setScalar(0.3); cena.add(sp);
    fumacas.push({ sp, t: 0, vx: (Math.random() - 0.5) * 0.3, vz: (Math.random() - 0.5) * 0.3 });
  }
  function atualizarFumaca(dt) {
    for (let i = fumacas.length - 1; i >= 0; i--) {
      const f = fumacas[i]; f.t += dt;
      f.sp.position.y += dt * 0.7; f.sp.position.x += f.vx * dt; f.sp.position.z += f.vz * dt;
      f.sp.scale.setScalar(0.3 + f.t * 0.9); f.sp.material.opacity = Math.max(0, 0.55 - f.t * 0.2);
      if (f.t > 2.8) { cena.remove(f.sp); f.sp.material.dispose(); fumacas.splice(i, 1); }
    }
    tempoFumaca -= dt;
    if (tempoFumaca <= 0) { tempoFumaca = 0.16; for (const e of emissores) soltarFumaca(e.x + (Math.random() - 0.5) * 0.3, e.y, e.z + (Math.random() - 0.5) * 0.3, true); }
  }
  // o caminho do avião no vídeo (tempo em segundos desde o começo do voo)
  const vec = (x, y, z) => new T.Vector3(x, y, z);
  function posVoo(t, dest) {
    const P0 = vec(62, 15, 80), P1 = vec(45, 12, 70), P2 = vec(40.5, 8.5, 64.5), P3 = vec(dest[0], 0.6, dest[1]);
    if (t < 6.5) return P0.clone().lerp(P1, t / 6.5);
    if (t < 9) { const p = P1.clone().lerp(P2, (t - 6.5) / 2.5); p.x += Math.sin(t * 7) * 0.35; p.y += Math.sin(t * 11) * 0.18; return p; }
    const k = Math.min(1, (t - 9) / 2.3); return P2.clone().lerp(P3, k * k);
  }
  let camQueda = null, farNormal = true;
  function cameraVideo(t, dt, seg) {
    const dest = destrocosPos || [37.8, 58.6];
    const p = posVoo(t, dest), d = posVoo(t + 0.05, dest).sub(p);
    if (d.lengthSq() < 1e-6) d.set(0, 0, -1);
    const dn = d.clone().normalize();
    aviaoVideo.visible = true;
    aviaoVideo.position.copy(p);
    aviaoVideo.rotation.y = Math.atan2(dn.x, dn.z);
    aviaoVideo.rotation.x = -Math.atan2(dn.y, Math.hypot(dn.x, dn.z));
    aviaoVideo.rotation.z = t < 6.5 ? Math.sin(t * 0.8) * 0.15 : t < 9 ? Math.sin(t * 9) * 0.35 : (t - 9) * 5;
    const h = aviaoVideo.userData.helice;
    h.rotation.z += dt * (t < 6.5 ? 60 : t < 9 ? (Math.sin(t * 13) > 0 ? 40 : 4) : 3);
    if (t > 6.5) { tempoVideoFumaca = (tempoVideoFumaca || 0) - dt; if (tempoVideoFumaca <= 0) { tempoVideoFumaca = 0.05; soltarFumaca(p.x - dn.x * 0.3, p.y + 0.3, p.z - dn.z * 0.3, true); } }
    const treme = t < 6.5 ? 0 : t < 9 ? 0.05 : 0.14;
    if (t < 9) {
      camQueda = null;
      cam.position.copy(p).addScaledVector(dn, -6); cam.position.y = p.y + 2.2;
      cam.lookAt(p.x + dn.x * 4, p.y + dn.y * 4, p.z + dn.z * 4);
    } else {
      if (!camQueda) camQueda = cam.position.clone().add(vec(0, 1.5, 0));
      cam.position.copy(camQueda); cam.lookAt(p);
    }
    cam.position.x += (Math.random() - 0.5) * treme; cam.position.y += (Math.random() - 0.5) * treme;
  }
  let tempoVideoFumaca = 0, destrocosPos = null;

  // ------------------------------------------------------------------ Montar a fase
  let fogosBraseiro = [];
  let espinhosMalha = null, chamas = null, tempoLonge = 0, luzesExtra = [], glifoMods = [], alcapaoMod = null;
  let nivel = null, descartar = [], blocos = {}, animandoBlocos = [], tochas = [], detritos = [], portais = [];
  let tempoLuzes = 0;

  let altGrid = [], PAREDE = ALTURA, portaoFolhas = [];
  const COR_AMB_SELVA = 0xb8c8b0;
  let nivelW = 0, nivelH = 0;
  const hA = (x, y) => { const r = altGrid[y | 0]; return r ? r[x | 0] || 0 : 0; };
  function carregarNivel(def, mapa, ents, alturas) {
    altGrid = alturas || []; PAREDE = def.alturaParede || ALTURA;
    if (nivel) { cena.remove(nivel); for (const d of descartar) d.dispose(); }
    for (const d of detritos) cena.remove(d.m);
    for (const f of fumacas) { cena.remove(f.sp); f.sp.material.dispose(); }
    fumacas = []; emissores = []; destrocosPos = def.destrocos || null;
    nivel = new T.Group(); cena.add(nivel);
    luzesExtra = []; glifoMods = []; alcapaoMod = null; fogosBraseiro = [];
    descartar = []; blocos = {}; animandoBlocos = []; tochas = []; detritos = []; portais = [];
    const H = mapa.length, W = mapa[0].length;
    nivelW = W; nivelH = H;

    // ambiente da fase
    const ceuAberto = !!def.ceu;
    const [nr, ng, nb] = def.nevoa;
    const corNevoa = new T.Color(`rgb(${nr},${ng},${nb})`);
    cena.fog = new T.Fog(corNevoa, ceuAberto ? 4 : 1, 340 / def.escurece);
    cena.background = corNevoa;
    ceu.visible = ceuAberto;
    if (ceuAberto) { ambiente.intensity = 1.0; ambiente.color.set(COR_AMB_SELVA); hemis.intensity = 2.0; sol.intensity = 1.5; hemis.color.set(0xd8ecd0); hemis.groundColor.set(0x3a4a28); sol.color.set(0xfff0d8); }
    else { ambiente.intensity = 0.6; ambiente.color.set(0x9a8a78); hemis.intensity = 0; sol.intensity = 0; }
    if (def.caverna) { ambiente.intensity = 1.05; ambiente.color.set(0x90a0c8); }
    luzPortal.color.setHex(0x40d0ff);
    base = { ceu: ceuAberto, nevoa: corNevoa.clone(), longe: cena.fog.far, amb: ambiente.intensity, hemis: hemis.intensity, sol: sol.intensity };
    lua.visible = luaDisco.visible = ceuAberto;

    // chão e teto
    const texChao = textura(telasChao[def.chao], W, H); descartar.push(texChao);
    const chao = new T.Mesh(new T.PlaneGeometry(W, H), relevo(new T.MeshLambertMaterial({ map: texChao }), 1.5));
    chao.rotation.x = -Math.PI / 2; chao.position.set(W / 2, 0, H / 2); nivel.add(chao);
    descartar.push(chao.geometry, chao.material);
    if (!ceuAberto) {
      const texTeto = def.caverna ? textura(telaRocha, W / 2, H / 2) : textura(telaTeto, W, H); descartar.push(texTeto);
      const teto = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshLambertMaterial({ map: texTeto }));
      teto.rotation.x = Math.PI / 2; teto.position.set(W / 2, PAREDE, H / 2); nivel.add(teto);
      descartar.push(teto.geometry, teto.material);
    }
    // andares mais altos e degraus de escada: blocos de pedra com o chão em cima
    const porAltura = {};
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const h = hA(x, y);
      if (ceuAberto && '^PE'.includes((def.mapa[y] || '')[x])) continue; // o topo da pirâmide já é desenhado por ela
      if (h > 0 && (mapa[y][x] === 0 || mapa[y][x] >= 5)) (porAltura[h] = porAltura[h] || []).push([x, y]);
    }
    if (Object.keys(porAltura).length) {
      // na cidade são ruínas: pedra com musgo, cada bloco um pouco torto (desmoronado)
      const texTopo = ceuAberto ? textura(telas[2]) : textura(telasChao[def.chao]); descartar.push(texTopo);
      const mTopo = new T.MeshLambertMaterial({ map: texTopo }), mLado = ceuAberto ? matParede[2] : matParede[3];
      descartar.push(mTopo);
      const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), sc = new T.Vector3(), ps = new T.Vector3();
      for (const h in porAltura) {
        const lista = porAltura[h], hh = +h;
        const im = new T.InstancedMesh(geoAltura(hh), [mLado, mLado, mTopo, mLado, mLado, mLado], lista.length);
        lista.forEach(([x, y], i) => {
          if (ceuAberto) {
            e.set((rnd() - 0.5) * 0.12, (rnd() - 0.5) * 0.6, (rnd() - 0.5) * 0.12); q.setFromEuler(e);
            const k = 0.82 + rnd() * 0.16; sc.set(k, 1, 0.82 + rnd() * 0.16);
            ps.set(x + 0.5 + (rnd() - 0.5) * 0.08, hh / 2 - rnd() * 0.06, y + 0.5 + (rnd() - 0.5) * 0.08); m4.compose(ps, q, sc);
          } else m4.makeTranslation(x + 0.5, hh / 2, y + 0.5);
          im.setMatrixAt(i, m4);
        });
        nivel.add(im); descartar.push(im);
      }
      // pedrinhas soltas em volta das ruínas
      if (ceuAberto) {
        const pedras = [];
        for (const h in porAltura) for (const [x, y] of porAltura[h]) for (let k = 0; k < 3; k++) pedras.push([x + rnd(), y + rnd(), 0.08 + rnd() * 0.14]);
        const gp = new T.DodecahedronGeometry(1, 0); descartar.push(gp);
        const ip = new T.InstancedMesh(gp, matPedraLisa, pedras.length); descartar.push(ip);
        pedras.forEach(([x, z, r], i) => { e.set(rnd() * 3, rnd() * 3, rnd() * 3); q.setFromEuler(e); sc.set(r, r * 0.7, r); ps.set(x, r * 0.4, z); m4.compose(ps, q, sc); ip.setMatrixAt(i, m4); });
        nivel.add(ip);
      }
    }

    // dentro das casas: chão de ladrilho e teto (na cidade e na cidade subterrânea)
    if (ceuAberto || def.casas) {
      const dentro = [], foraCasa = [];
      const ch = (x, y) => (def.mapa[y] || '')[x] || '#';
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        if (mapa[y][x]) continue;
        const c = ch(x, y), viz = [ch(x + 1, y), ch(x - 1, y), ch(x, y + 1), ch(x, y - 1)];
        const es = def.escada;
        if (c === '^' || (es && x >= es.x0 && x < es.x1 && y >= es.zTopo && y < es.zBase)) continue;
        if (c === ',' || (viz.includes(',') && !viz.includes('.'))) dentro.push([x, y]);
        else foraCasa.push([x, y]);
      }
      // tufos de grama em 3D na rua
      const tufos = [];
      const pl = def.placa;   // nada de capim em cima da pedra escrita
      for (const [x, y] of foraCasa) for (let k = 0; k < 2; k++) if (rnd() < 0.8) {
        const tx = x + 0.1 + rnd() * 0.8, tz = y + 0.1 + rnd() * 0.8;
        if (pl && Math.abs(tx - pl.x) < 1.6 && Math.abs(tz - pl.y) < 1.0) continue;
        tufos.push([tx, tz]);
      }
      if (tufos.length && ceuAberto) {
        const g1 = new T.PlaneGeometry(0.4, 0.3).translate(0, 0.15, 0), g2 = g1.clone().rotateY(Math.PI / 2);
        const geoT = new T.BufferGeometry();
        const juntar = (a, b) => { const r = new T.BufferGeometry(); for (const n of ['position', 'normal', 'uv']) { const A = a.attributes[n].array, B = b.attributes[n].array, C = new Float32Array(A.length + B.length); C.set(A); C.set(B, A.length); r.setAttribute(n, new T.BufferAttribute(C, a.attributes[n].itemSize)); } const ia = a.index.array, ib = b.index.array, I = []; for (const v of ia) I.push(v); for (const v of ib) I.push(v + a.attributes.position.count); r.setIndex(I); return r; };
        const geoTufo = juntar(g1, g2); descartar.push(geoTufo, g1, g2, geoT);
        const mTufo = new T.MeshLambertMaterial({ map: textura(telaTufo, 1, 1), alphaTest: 0.5, side: T.DoubleSide }); descartar.push(mTufo);
        const im = new T.InstancedMesh(geoTufo, mTufo, tufos.length);
        const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), sc = new T.Vector3(), ps = new T.Vector3();
        tufos.forEach(([x, z], i) => { e.set(0, rnd() * 3, 0); q.setFromEuler(e); const k = 0.7 + rnd() * 0.7; sc.set(k, k, k); ps.set(x, 0, z); m4.compose(ps, q, sc); im.setMatrixAt(i, m4); });
        nivel.add(im); descartar.push(im);
      }
      if (dentro.length) {
        const geoQ = new T.PlaneGeometry(1, 1); descartar.push(geoQ);
        const texC = textura(telasChao.templo); const texT = textura(telaTeto); descartar.push(texC, texT);
        const mc = new T.MeshLambertMaterial({ map: texC }), mt = new T.MeshLambertMaterial({ map: texT });
        descartar.push(mc, mt);
        const chaoC = new T.InstancedMesh(geoQ, mc, dentro.length), tetoC = new T.InstancedMesh(geoQ, mt, dentro.length);
        const mTelhado = new T.MeshLambertMaterial({ map: texParede[2] }); const telhado = new T.InstancedMesh(geoQ, mTelhado, dentro.length); descartar.push(telhado, mTelhado);
        const m4 = new T.Matrix4(), rc = new T.Matrix4().makeRotationX(-Math.PI / 2), rt = new T.Matrix4().makeRotationX(Math.PI / 2);
        dentro.forEach(([x, y], i) => {
          m4.makeTranslation(x + 0.5, 0.003, y + 0.5).multiply(rc); chaoC.setMatrixAt(i, m4);
          m4.makeTranslation(x + 0.5, ALTURA, y + 0.5).multiply(rt); tetoC.setMatrixAt(i, m4);
          m4.makeTranslation(x + 0.5, ALTURA + 0.002, y + 0.5).multiply(rc); telhado.setMatrixAt(i, m4);
        });
        nivel.add(chaoC, tetoC, telhado); descartar.push(chaoC, tetoC);
      }
    }

    // paredes: uma "malha repetida" para cada tipo de parede (rápido no celular)
    const porTipo = {}, especiais = [], portaoCasas = [], estatuas = [], cristaisMapa = [], saidas = [];
    let pir = null;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = mapa[y][x];
      if (!t) continue;
      if (t === 9) { if (!pir) pir = { x0: x, y0: y, x1: x, y1: y }; pir.x0 = Math.min(pir.x0, x); pir.y0 = Math.min(pir.y0, y); pir.x1 = Math.max(pir.x1, x); pir.y1 = Math.max(pir.y1, y); continue; }
      if (t === 12 || t === 14) continue; // árvore (desenhada com a floresta) e borda da escadaria (desenhada com ela)
      if (t === 15) { estatuas.push([x, y, def.mapa[y][x] === 'J' ? 1.7 : 1]); continue; }
      if (t === 17) { cristaisMapa.push([x, y]); continue; }
      if (t === 16) { const m = new T.Mesh(geoAltura(PAREDE), matInscricao); m.position.set(x + 0.5, PAREDE / 2, y + 0.5); nivel.add(m); continue; }
      if (t === 18) { saidas.push([x, y]); const m = new T.Mesh(geoAltura(PAREDE), matRochaCaverna); m.position.set(x + 0.5, PAREDE / 2, y + 0.5); nivel.add(m); continue; }
      if (t === 13) { portaoCasas.push([x, y]); continue; }
      const hb = hA(x, y);
      if (t >= 5) especiais.push([x, y, hb]);
      if (t === 10) {
        // grade de ferro (sobe quando as alavancas estão certas)
        const gr = new T.Group(); gr.position.set(x + 0.5, hb, y + 0.5);
        const solidoEm = (a, b) => { const v = (mapa[b] || [])[a]; return v >= 1 && v <= 4; };
        if (!(solidoEm(x - 1, y) || solidoEm(x + 1, y) || (mapa[y] || [])[x - 1] === 10 || (mapa[y] || [])[x + 1] === 10)) gr.rotation.y = Math.PI / 2;
        for (let i = 0; i < 6; i++) peca(caixa(0.05, ALTURA, 0.05), matFerro, -0.42 + i * 0.168, ALTURA / 2, 0, gr);
        for (const yy of [0.3, 0.8, 1.3]) peca(caixa(1, 0.05, 0.06), matFerro, 0, yy, 0, gr);
        nivel.add(gr); blocos[x + ',' + y] = { grade: true, g: gr, hb };
        continue;
      }
      if (t === 11) {
        const texM = textura(telaMural(def.sequencia || ['sol', 'cobra', 'olho', 'ankh'])); descartar.push(texM);
        const mm = new T.MeshLambertMaterial({ map: texM, emissive: 0x1a1008 }); descartar.push(mm);
        const m = new T.Mesh(caixa(1, ALTURA, 1), mm); m.position.set(x + 0.5, hb + ALTURA / 2, y + 0.5); nivel.add(m);
        continue;
      }
      if (t >= 1 && t <= 4) (porTipo[t] = porTipo[t] || []).push([x, y]);
      else if (t === 5 || t === 6) {
        // porta de verdade: uma folha de madeira presa numa dobradiça
        const solidoEm = (a, b) => { const v = (mapa[b] || [])[a]; return v >= 1 && v <= 4; };
        const aoLongoX = solidoEm(x - 1, y) || solidoEm(x + 1, y);
        const pivo = new T.Group();
        const folha = new T.Mesh(caixa(1, ALTURA * 0.98, 0.1), matParede[t]);
        if (aoLongoX) { pivo.position.set(x, hb, y + 0.5); folha.position.set(0.5, ALTURA * 0.49, 0); }
        else { pivo.position.set(x + 0.5, hb, y); folha.rotation.y = Math.PI / 2; folha.position.set(0, ALTURA * 0.49, 0.5); }
        pivo.add(folha); nivel.add(pivo);
        // abre para o lado de dentro da casa (onde tem ",")
        const ch = (a, b) => (def.mapa[b] || '')[a];
        const dentroLado = aoLongoX ? (ch(x, y + 1) === ',' ? 1 : -1) : (ch(x + 1, y) === ',' ? 1 : -1);
        blocos[x + ',' + y] = { porta: true, pivo, giro: aoLongoX ? -dentroLado : dentroLado };
      } else {
        if (t === 7 && ceuAberto && hb > 0) { luzPortal.position.set((def.escada ? (def.escada.x0 + def.escada.x1) / 2 : x + 0.5), hb + 0.9, y + 1.1); continue; }
        const m = new T.Mesh(geoParede, t === 7 && ceuAberto ? matEntrada : matParede[t]);
        m.position.set(x + 0.5, hb + ALTURA / 2, y + 0.5); m.userData.hb = hb;
        nivel.add(m); blocos[x + ',' + y] = m;
        if (t === 7 && ceuAberto) { luzPortal.position.set(x + 0.5, 0.8, y + 1.2); }
        else if (t === 7) {
          portais.push(m);
          luzPortal.position.set(x + 0.5, hb + 0.8, y + 0.5);
          const anel = new T.Mesh(forma('anel', () => new T.TorusGeometry(0.42, 0.03, 6, 24)), new T.MeshBasicMaterial({ color: 0x9ff8ff }));
          anel.position.set(x + 0.5, hb + ALTURA + 0.25, y + 0.5); anel.userData.hb = hb; anel.rotation.x = Math.PI / 2; nivel.add(anel); portais.push(anel);
        }
      }
    }
    // o portão grande da cidade: duas folhas de madeira, colunas altas e uma viga entalhada
    portaoFolhas = [];
    if (portaoCasas.length) {
      portaoCasas.sort((a, b) => a[0] - b[0]);
      const x0 = portaoCasas[0][0], x1 = portaoCasas[portaoCasas.length - 1][0] + 1, yy = portaoCasas[0][1];
      const fora = (mapa[yy + 1] || [])[x0] === 0 ? 1 : -1; // lado de fora (de onde você vem)
      const matP = new T.MeshLambertMaterial({ map: textura(telaPortao) }); descartar.push(matP, matP.map);
      portaoCasas.forEach(([x, y], i) => {
        const esquerda = i < portaoCasas.length / 2;
        const pivo = new T.Group(); pivo.position.set(esquerda ? x : x + 1, 0, y + 0.5);
        const folha = new T.Mesh(caixa(1, 1.95, 0.14), matP); folha.position.set(esquerda ? 0.5 : -0.5, 0.975, 0);
        pivo.add(folha); nivel.add(pivo);
        // abre para dentro da cidade (o contrário de "fora")
        portaoFolhas.push({ pivo, giro: (esquerda ? 1 : -1) * fora, v: 0, alvo: 0 });
      });
      const matPedraP = matParede[2];
      for (const x of [x0 - 1, x1]) {
        const col = new T.Mesh(geoAltura(2.7), matPedraP); col.position.set(x + 0.5, 1.35, yy + 0.5); col.scale.set(1.05, 1, 1.05); nivel.add(col);
        tochas.push({ h: 0, x: x + 0.5, z: yy + 0.5 + fora * 0.75, px: x + 0.5, pz: yy + 0.5 + fora * 0.58, dx: 0, dy: -fora, fx: x + 0.5, fz: yy + 0.5 + fora * 0.62, fase: x % 7 });
      }
      const matViga = new T.MeshLambertMaterial({ map: textura(telaVigaPortao) }); descartar.push(matViga, matViga.map);
      const viga = new T.Mesh(new T.BoxGeometry(x1 - x0 + 2.2, 0.6, 1.1), [matPedraP, matPedraP, matPedraP, matPedraP, matViga, matViga]); descartar.push(viga.geometry);
      viga.position.set((x0 + x1) / 2, 2.35, yy + 0.5); nivel.add(viga);
    }

    // pirâmide de degraus coberta de musgo, com um templo no topo (como as da selva)
    const matPir = relevo(new T.MeshLambertMaterial({ map: textura(telaPiramide, 1, 1) }), 2.5); descartar.push(matPir, matPir.map);
    // caixa de pedra com a textura no tamanho certo em cada face
    const caixaPedra = (w, h, d, esc = 1.5) => {
      const gg = new T.BoxGeometry(w, h, d), uv = gg.attributes.uv;
      const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const q = f * 4 + i; uv.setXY(q, uv.getX(q) * dims[f][0] / esc, uv.getY(q) * dims[f][1] / esc); }
      descartar.push(gg); return gg;
    };
    const construirPiramide = (cx, cz, w, h, degrau, recuo = 0.75, comTemplo = true) => {
      let k = 0;
      for (; Math.min(w, h) - 2 * recuo * k >= 3.2; k++) {
        const ww = w - 2 * recuo * k, hh = h - 2 * recuo * k;
        const gg = new T.BoxGeometry(ww, degrau, hh); descartar.push(gg);
        const uv = gg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(ww, hh) / 2, uv.getY(i));
        const m = new T.Mesh(gg, matPir); m.position.set(cx, degrau * k + degrau / 2, cz); nivel.add(m);
      }
      const topo = degrau * k, lt = Math.max(1.6, Math.min(w, h) - 2 * recuo * k) * 0.6;
      if (!comTemplo) return topo;
      const templo = new T.Mesh(new T.BoxGeometry(lt, 1.6, lt), [matPir, matPir, matPir, matPir, matEntrada, matPir]); descartar.push(templo.geometry);
      templo.position.set(cx, topo + 0.8, cz); nivel.add(templo);
      const teto = new T.Mesh(new T.BoxGeometry(lt * 1.15, 0.25, lt * 1.15), matPir); descartar.push(teto.geometry);
      teto.position.set(cx, topo + 1.72, cz); nivel.add(teto);
      return topo + 1.85;
    };
    function construirEscada(es, mat) {
      const n = es.degraus, run = (es.zBase - es.zTopo) / n, rise = es.altura / n, larg = es.x1 - es.x0, ex = es.x0 + larg / 2;
      for (let i = 1; i <= n; i++) {
        const m = new T.Mesh(caixaPedra(larg, i * rise, run, 1.2), mat);
        m.position.set(ex, i * rise / 2, es.zBase - (i - 0.5) * run); nivel.add(m);
      }
    }
    if (!pir && def.escada) {
      const matE = relevo(new T.MeshLambertMaterial({ map: textura(telasChao.templo, 1, 1) }), 1.5); descartar.push(matE, matE.map);
      construirEscada(def.escada, matE);
    }
    // estátuas de faraó (viradas para o lado livre), com olhos que brilham
    for (const [x, y, k] of estatuas) {
      const f = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dy]) => mapa[y + dy] && mapa[y + dy][x + dx] === 0) || [0, 1];
      const g = new T.Group(); g.position.set(x + 0.5, 0, y + 0.5); g.rotation.y = Math.atan2(f[0], f[1]); g.scale.setScalar(k);
      peca(caixaPedra(1.0, 0.5, 1.0, 1), matEstatua, 0, 0.25, 0, g);                 // pedestal
      peca(caixaPedra(0.7, 1.2, 0.6, 1), matEstatua, 0, 1.1, 0, g);                  // pernas e saia
      peca(caixaPedra(0.85, 0.8, 0.5, 1), matEstatua, 0, 2.1, 0, g);                 // peito
      peca(caixaPedra(0.95, 0.22, 0.22, 1), matEstatua, 0, 2.15, 0.3, g);            // braços cruzados
      peca(caixaPedra(0.46, 0.5, 0.46, 1), matEstatua, 0, 2.75, 0.02, g);            // cabeça
      peca(caixaPedra(0.72, 0.45, 0.42, 1), matEstatua, 0, 2.85, -0.08, g);          // toucado
      for (const sx of [-0.27, 0.27]) peca(caixaPedra(0.16, 0.6, 0.12, 1), matEstatua, sx, 2.45, 0.12, g);
      peca(caixaPedra(0.1, 0.22, 0.08, 1), matEstatua, 0, 2.42, 0.25, g);            // barba
      for (const sx of [-0.1, 0.1]) peca(caixa(0.08, 0.04, 0.02), matOlhoEstatua, sx, 2.8, 0.25, g);
      const cajado = peca(tubo(0.04, 0.04, 2.4, 6), matEstatua, 0.42, 1.7, 0.28, g); cajado.rotation.z = 0.08;
      peca(caixaPedra(0.12, 0.12, 0.12, 1), matEstatua, 0.5, 2.95, 0.28, g);
      nivel.add(g);
      // braseiro com fogo na frente da estátua (ilumina a galeria)
      if (k === 1) {
        const bx = x + 0.5 + f[0] * 0.85, bz = y + 0.5 + f[1] * 0.85;
        const br = new T.Group(); br.position.set(bx, 0, bz);
        peca(tubo(0.05, 0.08, 0.7, 6), matFerro, 0, 0.35, 0, br);
        peca(tubo(0.22, 0.12, 0.14, 8), OURO, 0, 0.75, 0, br);
        const fogo = new T.Sprite(new T.SpriteMaterial({ map: texChama, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); descartar.push(fogo.material);
        fogo.position.y = 1.0; fogo.scale.set(0.32, 0.55, 1); br.add(fogo);
        nivel.add(br);
        fogosBraseiro.push(fogo);
        luzesExtra.push({ h: 0.15, x: bx, z: bz, fase: (x * 3 + y) % 7 });
      }
    }
    // cristais brilhantes (azuis e roxos) que iluminam a caverna
    for (const [x, y] of cristaisMapa) {
      const g = new T.Group(); g.position.set(x + 0.5, 0, y + 0.5);
      const roxo = (x + y) % 3 === 0, mat = roxo ? matCristalRoxo : matCristal;
      for (let i = 0; i < 5; i++) {
        const c = peca(forma('cri', () => new T.OctahedronGeometry(0.16)), mat, (rnd() - 0.5) * 0.5, 0, (rnd() - 0.5) * 0.5, g);
        const alt = 0.6 + rnd() * 1.2; c.scale.set(1, alt / 0.32, 1); c.position.y = alt / 2; c.rotation.set((rnd() - 0.5) * 0.5, rnd() * 3, (rnd() - 0.5) * 0.5);
      }
      const b = brilho(roxo ? 0xb070ff : 0x60d0ff, 1.8, 0.4); b.position.y = 0.9; g.add(b);
      nivel.add(g);
      luzesExtra.push({ h: 0, x: x + 0.5, z: y + 0.5, cor: roxo ? 0xb070ff : 0x50c8ff, fase: 0 });
    }
    // escada que sobe de volta (luz lá em cima)
    for (const [x, y] of saidas) {
      const f = [[0, -1], [0, 1], [1, 0], [-1, 0]].find(([dx, dy]) => mapa[y + dy] && mapa[y + dy][x + dx] === 0) || [0, -1];
      // duas casas de escada lado a lado viram uma escada larga só
      const eSaida = (a, c) => saidas.some(([sx, sy]) => sx === a && sy === c);
      if ((f[1] !== 0 && eSaida(x - 1, y)) || (f[0] !== 0 && eSaida(x, y - 1))) continue;
      const dupla = f[1] !== 0 ? eSaida(x + 1, y) : eSaida(x, y + 1);
      const ox = dupla && f[1] !== 0 ? 0.5 : 0, oz = dupla && f[0] !== 0 ? 0.5 : 0;
      const hs = hA(x + f[0], y + f[1]); // altura do chão na frente da escada (o patamar lá no alto fica mais alto)
      const p = new T.Mesh(new T.PlaneGeometry(dupla ? 2 : 1, 2), matSubida); descartar.push(p.geometry);
      p.position.set(x + 0.5 + ox + f[0] * 0.51, hs + 1, y + 0.5 + oz + f[1] * 0.51); p.rotation.y = Math.atan2(f[0], f[1]); nivel.add(p);
      const larg = dupla ? 2 : 1, ang = Math.atan2(f[0], f[1]);
      const moldura = new T.Group(); moldura.position.set(x + 0.5 + ox + f[0] * 0.55, hs, y + 0.5 + oz + f[1] * 0.55); moldura.rotation.y = ang;
      for (const sx of [-larg / 2 - 0.06, larg / 2 + 0.06]) peca(caixa(0.14, 2.2, 0.14), matMadeira, sx, 1.1, 0, moldura);   // batentes
      peca(caixa(larg + 0.4, 0.18, 0.18), matMadeira, 0, 2.15, 0, moldura);                                                  // viga de cima
      peca(caixa(larg + 0.1, 0.06, 0.2), matMadeira, 0, 0.03, 0.02, moldura);                                                // soleira
      nivel.add(moldura);
      const b = brilho(0xfff4d8, 1.6, 0.5); b.position.set(x + 0.5 + ox + f[0] * 0.7, hs + 1.4, y + 0.5 + oz + f[1] * 0.7); nivel.add(b);
      luzesExtra.push({ h: hs + 0.4, x: x + 0.5 + ox + f[0] * 1.0, z: y + 0.5 + oz + f[1] * 1.0, cor: 0xfff0d0, fase: 0 });
    }
    if (pir) {
      const w = pir.x1 - pir.x0 + 1, h = pir.y1 - pir.y0 + 1;
      const es = def.escada;
      if (!es) construirPiramide(pir.x0 + w / 2, pir.y0 + h / 2, w, h, 0.9);
      else {
        // pirâmide alta com degraus do tamanho dos quadrados do mapa, escadaria na frente e templo no topo
        const cx = pir.x0 + w / 2, topo = construirPiramide(cx, pir.y0 + h / 2, w, h, es.altura / 5, 1, false);
        construirEscada(es, matPir);
        // bordas inclinadas dos dois lados (como nas pirâmides da selva)
        const L = Math.hypot(es.zBase - es.zTopo, es.altura), ang = Math.atan2(es.altura, es.zBase - es.zTopo);
        for (const bx of [es.x0 - 0.35, es.x1 + 0.35]) {
          const b = new T.Mesh(caixaPedra(0.7, 0.6, L + 0.7), matPir);
          b.position.set(bx, es.altura / 2 + 0.3, (es.zBase + es.zTopo) / 2); b.rotation.x = ang; nivel.add(b);
        }
        // o templo lá em cima, com a porta escura (a entrada)
        const zf = es.zTopo - 1, yb = topo;     // frente do templo
        const corpo = new T.Mesh(caixaPedra(4, 2.2, 1.4), matPir); corpo.position.set(cx, yb + 1.1, zf - 1.3); nivel.add(corpo);
        for (const px of [cx - 1.5, cx + 1.5]) { const pil = new T.Mesh(caixaPedra(1, 2.2, 0.6), matPir); pil.position.set(px, yb + 1.1, zf - 0.3); nivel.add(pil); }
        const lintel = new T.Mesh(caixaPedra(2, 0.6, 0.6), matPir); lintel.position.set(cx, yb + 1.9, zf - 0.3); nivel.add(lintel);
        const teto = new T.Mesh(caixaPedra(4.6, 0.3, 2.6), matPir); teto.position.set(cx, yb + 2.35, zf - 1); nivel.add(teto);
        const crista = new T.Mesh(caixaPedra(3, 1.0, 0.3), matPir); crista.position.set(cx, yb + 3.0, zf - 1.4); nivel.add(crista);
        const porta = new T.Mesh(new T.PlaneGeometry(2, 1.6), new T.MeshBasicMaterial({ color: 0x04060c })); descartar.push(porta.geometry, porta.material);
        porta.position.set(cx, yb + 0.8, zf - 0.59); nivel.add(porta);
        const brilhoPorta = brilho(0x50a0ff, 1.8, 0.45); brilhoPorta.position.set(cx, yb + 0.8, zf - 0.4); nivel.add(brilhoPorta);
        // tochas nos pilares da porta
        for (const px of [cx - 1.5, cx + 1.5]) tochas.push({ h: yb, x: px, z: zf + 0.15, px, pz: zf + 0.05, dx: 0, dy: -1, fx: px, fz: zf + 0.1, fase: Math.round(px) % 7 });
      }
    }
    // árvores da selva (dentro da cidade e numa floresta fechada em volta)
    const arvores = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (mapa[y][x] === 12) arvores.push([x + 0.5, y + 0.5, 1]);
    if (ceuAberto) {
      const longe = 20;
      // pirâmides e torres de pedra no meio da mata, em volta da cidade
      const deco = [[-10, 14, 11], [W + 9, 22, 13], [-9, 44, 10], [W + 10, 48, 9], [18, -10, 11], [52, -11, 14], [34, H + 10, 12]];
      for (const [cx, cz, t] of deco) construirPiramide(cx, cz, t, t, 1.05);
      const torres = [[-5, 30, 7], [W + 5, 8, 9], [9, -6, 8], [W + 6, 36, 7], [58, H + 6, 8], [-6, 2, 6]];
      const matRocha = relevo(new T.MeshLambertMaterial({ map: textura(telaRocha, 2, 2) }), 3); descartar.push(matRocha, matRocha.map);
      for (const [x, z, alt] of torres) {
        const gg = new T.CylinderGeometry(0.7 + rnd() * 0.3, 1.4, alt, 6); descartar.push(gg);
        const m = new T.Mesh(gg, matRocha); m.position.set(x, alt / 2, z); m.rotation.y = rnd() * 3; nivel.add(m);
      }
      const perto = (x, z) => deco.some(([cx, cz, t]) => Math.abs(x - cx) < t / 2 + 1 && Math.abs(z - cz) < t / 2 + 1) || torres.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 2);
      for (let z = -longe; z < H + longe; z += 1.7) for (let x = -longe; x < W + longe; x += 1.7) {
        if (x > -1 && x < W + 1 && z > -1 && z < H + 1) continue;
        const px = x + (rnd() - 0.5) * 1.2, pz = z + (rnd() - 0.5) * 1.2;
        if (perto(px, pz) || rnd() < 0.25) continue;
        arvores.push([px, pz, 0.9 + rnd() * 0.7]);
      }
      // chão de grama também fora dos muros
      const texF = textura(telasChao.grama, (W + 2 * longe) / 2, (H + 2 * longe) / 2); descartar.push(texF);
      const fora = new T.Mesh(new T.PlaneGeometry(W + 2 * longe, H + 2 * longe), new T.MeshLambertMaterial({ map: texF, color: 0x8aa080 }));
      fora.rotation.x = -Math.PI / 2; fora.position.set(W / 2, -0.02, H / 2); nivel.add(fora); descartar.push(fora.geometry, fora.material);
    }
    if (arvores.length) {
      const n = arvores.length;
      const matTronco = relevo(new T.MeshLambertMaterial({ map: textura(telaCasca, 1, 2) }), 3);
      const matFolha = new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
      descartar.push(matTronco, matTronco.map, matFolha);
      const geoTronco = new T.CylinderGeometry(0.1, 0.17, 2.4, 6).translate(0, 1.2, 0);
      const geoCopa = new T.IcosahedronGeometry(1, 0);
      const troncos = new T.InstancedMesh(geoTronco, matTronco, n);
      const copas1 = new T.InstancedMesh(geoCopa, matFolha, n), copas2 = new T.InstancedMesh(geoCopa, matFolha, n);
      descartar.push(geoTronco, geoCopa, troncos, copas1, copas2);
      const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), sc = new T.Vector3(), ps = new T.Vector3(), cr = new T.Color();
      arvores.forEach(([x, z, k], i) => {
        e.set(0, rnd() * 6, 0); q.setFromEuler(e);
        ps.set(x, 0, z); sc.set(k, k * (0.9 + rnd() * 0.4), k); m4.compose(ps, q, sc); troncos.setMatrixAt(i, m4);
        const alt = 2.4 * sc.y;
        ps.set(x, alt + 0.2 * k, z); sc.set(1.3 * k, 0.85 * k, 1.3 * k); m4.compose(ps, q, sc); copas1.setMatrixAt(i, m4);
        cr.setRGB(0.18 + rnd() * 0.1, 0.38 + rnd() * 0.18, 0.14 + rnd() * 0.08); copas1.setColorAt(i, cr);
        ps.set(x + (rnd() - 0.5) * 0.5 * k, alt + 0.85 * k, z + (rnd() - 0.5) * 0.5 * k); sc.set(0.9 * k, 0.7 * k, 0.9 * k); m4.compose(ps, q, sc); copas2.setMatrixAt(i, m4);
        cr.setRGB(0.22 + rnd() * 0.1, 0.45 + rnd() * 0.18, 0.16 + rnd() * 0.08); copas2.setColorAt(i, cr);
      });
      nivel.add(troncos, copas1, copas2);
    }
    const mat = new T.Matrix4();
    const altDe = t => (def.alturaTipo && def.alturaTipo[t]) || (ceuAberto && +t === 3 ? ALTURA_TEMPLO : PAREDE);
    for (const t in porTipo) {
      const lista = porTipo[t], alt = altDe(t);
      const im = new T.InstancedMesh(geoAltura(alt), def.caverna && +t === 2 ? matRochaCaverna : matParede[t], lista.length);
      lista.forEach(([x, y], i) => { mat.makeTranslation(x + 0.5, alt / 2, y + 0.5); im.setMatrixAt(i, mat); });
      nivel.add(im); descartar.push(im);
    }
    // em cima de portas e passagens numa parede alta: uma viga de pedra (e pedra embaixo, se estiver num andar alto)
    for (const [x, y, hb] of especiais) {
      let alto = 0, tipoViz = 1;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const v = (mapa[y + dy] || [])[x + dx];
        if (v >= 1 && v <= 4 && altDe(v) > alto) { alto = altDe(v); tipoViz = v; }
      }
      if (alto > hb + ALTURA + 0.01) {
        const viga = new T.Mesh(geoAltura(alto - hb - ALTURA), matParede[tipoViz]);
        viga.position.set(x + 0.5, hb + ALTURA + (alto - hb - ALTURA) / 2, y + 0.5); nivel.add(viga);
      }
    }

    // tochas nas paredes
    const solidoNa = (x, y) => x < 0 || y < 0 || x >= W || y >= H || (mapa[y][x] >= 1 && mapa[y][x] <= 4);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      if (mapa[y][x] !== 0 || (x * 7 + y * 13) % 6 !== 0 || (def.mapa[y] || '')[x] === ';') continue;
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        if (!solidoNa(x + dx, y + dy)) continue;
        const px = x + 0.5 + dx * 0.44, pz = y + 0.5 + dy * 0.44;
        tochas.push({ h: hA(x, y), x: px - dx * 0.15, z: pz - dy * 0.15, px, pz, dx, dy, fx: px - dx * 0.05, fz: pz - dy * 0.05, fase: (x * 3 + y) % 7 });
        break;
      }
    }
    // todas as tochas num desenho só (fica leve no celular)
    if (tochas.length) {
      const cabos = new T.InstancedMesh(caixa(0.05, 0.22, 0.05), MADEIRA, tochas.length);
      const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), um = new T.Vector3(1, 1, 1), ps = new T.Vector3();
      const pos = new Float32Array(tochas.length * 3);
      tochas.forEach((t, i) => {
        e.set(t.dy * 0.4, 0, -t.dx * 0.4); q.setFromEuler(e); ps.set(t.px, t.h + ALTURA * 0.58, t.pz); m4.compose(ps, q, um); cabos.setMatrixAt(i, m4);
        pos.set([t.fx, t.h + ALTURA * 0.58 + 0.17, t.fz], i * 3);
      });
      const gch = new T.BufferGeometry(); gch.setAttribute('position', new T.BufferAttribute(pos, 3));
      const mch = new T.PointsMaterial({ map: texChamaQ, size: 0.34, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
      chamas = new T.Points(gch, mch);
      nivel.add(cabos, chamas); descartar.push(cabos, gch, mch);
    } else chamas = null;
    for (const l of luzesExtra) tochas.push(l);

    // pedra no chão, na frente do portão, com a frase talhada
    if (def.placa) {
      const { x, y, texto } = def.placa;
      const c = document.createElement('canvas'); c.width = 768; c.height = 384;
      const g2 = c.getContext('2d');
      g2.fillStyle = '#9a9286'; g2.fillRect(0, 0, 768, 384);
      for (let i = 0; i < 900; i++) { g2.fillStyle = `rgba(${Math.random() < 0.5 ? '40,36,30' : '230,225,210'},${Math.random() * 0.18})`; g2.fillRect(Math.random() * 768, Math.random() * 384, 2 + Math.random() * 6, 2 + Math.random() * 4); }
      for (let i = 0; i < 10; i++) { g2.fillStyle = `rgba(70,120,40,${0.25 + Math.random() * 0.3})`; g2.beginPath(); g2.arc(Math.random() * 768, Math.random() < 0.5 ? Math.random() * 40 : 344 + Math.random() * 40, 10 + Math.random() * 25, 0, 7); g2.fill(); }
      g2.strokeStyle = 'rgba(50,42,32,0.6)'; g2.lineWidth = 2; for (let i = 0; i < 5; i++) { let px = Math.random() * 768, py = Math.random() * 384; g2.beginPath(); g2.moveTo(px, py); for (let k = 0; k < 5; k++) { px += (Math.random() - 0.5) * 60; py += (Math.random() - 0.5) * 40; g2.lineTo(px, py); } g2.stroke(); }
      g2.strokeStyle = 'rgba(40,34,26,0.7)'; g2.lineWidth = 6; g2.strokeRect(22, 22, 724, 340);
      g2.textAlign = 'center'; g2.textBaseline = 'middle';
      texto.forEach((linha, i) => {
        const grande = i === texto.length - 1, yy = 92 + i * 96 + (grande ? 10 : 0);
        g2.font = `bold ${grande ? 78 : 56}px Georgia, serif`;
        g2.fillStyle = 'rgba(255,250,235,0.45)'; g2.fillText(linha, 386, yy + 3, 700);   // a borda clara do corte
        g2.fillStyle = '#2a2219'; g2.fillText(linha, 384, yy, 700);                       // letra funda, talhada na pedra
      });
      const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; descartar.push(tx);
      const topo = relevo(new T.MeshLambertMaterial({ map: tx }), 2); descartar.push(topo);
      const lado = new T.MeshLambertMaterial({ color: 0x7a7266 }); descartar.push(lado);
      const pedra = new T.Mesh(caixa(2.6, 0.1, 1.3), [lado, lado, topo, lado, lado, lado]);
      pedra.position.set(x, 0.05, y); pedra.rotation.y = 0.03; nivel.add(pedra);
    }
    // destroços do avião que caiu (soltando fumaça)
    if (def.destrocos) {
      const [dx, dz] = def.destrocos, av = criarAviao(true);
      av.position.set(dx, 0.3, dz); av.rotation.set(0.28, 2.4, 0.38); nivel.add(av);
      const asa = new T.Mesh(caixa(1.7, 0.06, 0.7), matAsa); asa.position.set(dx + 1.6, 0.05, dz + 0.8); asa.rotation.set(0.1, 0.7, 0.15); nivel.add(asa);
      const fogo = brilho(0xff7020, 0.7, 0.6); fogo.position.set(dx - 0.3, 0.6, dz - 0.6); nivel.add(fogo);
      emissores.push({ x: dx - 0.3, y: 0.8, z: dz - 0.6 });
    }
    for (const b of ents.baus) {
      const g = new T.Group(); g.position.set(b.x, hA(b.x, b.y), b.y);
      // vira a frente do baú para um lado livre
      const livreEm = (a, c) => !(mapa[c] || [])[a];
      const lados = [[0, 1, 0], [1, 0, Math.PI / 2], [0, -1, Math.PI], [-1, 0, -Math.PI / 2]];
      const l = lados.find(([dx, dy]) => livreEm((b.x | 0) + dx, (b.y | 0) + dy)) || lados[0];
      g.rotation.y = l[2];
      const corpoB = b.ouro ? OURO : matMadeira;
      if (b.ouro) { g.scale.setScalar(1.35); const bt = brilho(0xffd070, 1.4, 0.5); bt.position.y = 0.5; g.add(bt); }
      peca(caixa(0.56, 0.3, 0.38), corpoB, 0, 0.15, 0, g);
      for (const x of [-0.24, 0.24]) peca(caixa(0.04, 0.31, 0.39), b.ouro ? VERMELHO : OURO, x, 0.15, 0, g);
      const tampa = new T.Group(); tampa.position.set(0, 0.3, -0.19); g.add(tampa);
      peca(caixa(0.56, 0.12, 0.38), corpoB, 0, 0.06, 0.19, tampa);
      for (const x of [-0.24, 0.24]) peca(caixa(0.04, 0.13, 0.39), OURO, x, 0.06, 0.19, tampa);
      peca(caixa(0.08, 0.1, 0.03), OURO, 0, 0.0, 0.39, tampa);
      const luz = brilho(0xffd070, 0.9, 0); luz.position.y = 0.45; g.add(luz);
      g.add(sombra(0.9));
      // moedas de ouro dentro dos baús que têm dinheiro (aparecem quando a tampa abre)
      if (b.dinheiro) for (let i = 0; i < 6; i++) peca(tubo(0.05, 0.05, 0.015, 12), OURO_R, -0.16 + (i % 3) * 0.14, 0.29 + Math.floor(i / 3) * 0.012, -0.06 + Math.floor(i / 3) * 0.1, g);
      nivel.add(g); b.modelo = { g, tampa, luz, t: -1 };
      if (b.aberto) { tampa.rotation.x = -1.9; b.modelo.t = 9; }
    }
    const centroAlav = ents.alavancas.length ? ents.alavancas.reduce((a, l) => [a[0] + l.x / ents.alavancas.length, a[1] + l.y / ents.alavancas.length], [0, 0]) : [0, 0];
    for (const z of ents.sarcofagos) {
      const g = new T.Group(); g.position.set(z.x - z.frente[0] * 0.15, hA(z.x, z.y), z.y - z.frente[1] * 0.15);
      g.rotation.y = Math.atan2(z.frente[0], z.frente[1]);
      peca(caixa(0.56, 1.2, 0.36), matSarcofago, 0, 0.6, -0.04, g);
      peca(caixa(0.44, 1.08, 0.02), PRETO, 0, 0.6, 0.141, g);
      const tampa = new T.Group(); tampa.position.set(-0.28, 0, 0.16); g.add(tampa);
      const frente = peca(caixa(0.56, 1.2, 0.06), matSarcofago, 0.28, 0.6, 0.0, tampa);
      if (z.guardiao) { for (const sx of [-0.07, 0.07]) peca(caixa(0.05, 0.025, 0.01), new T.MeshBasicMaterial({ color: 0xff3010 }), 0.28 + sx, 1.0, 0.035, tampa); }
      g.add(sombra(0.9));
      nivel.add(g); z.modelo = { g, tampa, t: -1 };
      if (!z.dorme) { tampa.rotation.y = -1.75; z.modelo.t = 9; }
    }
    if (ents.espinhos.length) {
      const n = ents.espinhos.length;
      const bases = new T.InstancedMesh(new T.PlaneGeometry(0.92, 0.92).rotateX(-Math.PI / 2), matBuracos, n);
      const cones = new T.InstancedMesh(new T.ConeGeometry(0.045, 0.5, 5), METAL, n * 9);
      const m4 = new T.Matrix4();
      ents.espinhos.forEach((e, i) => { e.h = hA(e.x, e.y); m4.makeTranslation(e.x, e.h + 0.006, e.y); bases.setMatrixAt(i, m4); });
      nivel.add(bases, cones); descartar.push(bases, cones, bases.geometry, cones.geometry);
      espinhosMalha = { cones, lista: ents.espinhos };
    } else espinhosMalha = null;
    for (const p of ents.placas) {
      p.h = hA(p.x, p.y);
      const m = new T.Mesh(caixa(0.7, 0.05, 0.7), matPlaca); m.position.set(p.x, p.h + 0.025, p.y); nivel.add(m); p.modelo = m;
    }
    for (const l of ents.alavancas) {
      const g = new T.Group(); g.position.set(l.x, hA(l.x, l.y), l.y);
      g.rotation.y = Math.atan2(centroAlav[0] - l.x, centroAlav[1] - l.y);
      peca(caixa(0.36, 0.6, 0.24), matPedraLisa, 0, 0.3, 0, g);
      peca(caixa(0.3, 0.3, 0.01), matsSimbolo[l.simbolo], 0, 0.36, 0.125, g);
      const cabo = new T.Group(); cabo.position.set(0, 0.62, 0); g.add(cabo);
      peca(tubo(0.025, 0.025, 0.45, 6), matFerro, 0, 0.22, 0, cabo);
      peca(bola(0.05), VERMELHO, 0, 0.46, 0, cabo);
      g.add(sombra(0.6));
      nivel.add(g); l.modelo = { g, cabo, ang: -0.7 };
    }
    caixasAm = []; brilhosProcura = [];
    for (const p of ents.procuras || []) {
      if (p.achou) { caixaAmarela(p); continue; }
      const b = brilho(0xfff4a0, 0.35, 0.8); b.position.set(p.x, hA(p.x, p.y) + 0.5, p.y); nivel.add(b); p.brilho = b; brilhosProcura.push(b);
    }
    for (const m of ents.monstros) addMonstro(m);
    for (const it of ents.itens) addItem(it);
    for (const q of ents.pedras) {
      const p = new T.Mesh(caixa(0.4, 0.85, 0.4), matPedra);
      const hq = hA(q.x, q.y);
      p.position.set(q.x, hq + 0.425, q.y); nivel.add(p); q.modelo = p;
      const b = brilho(0xffd040, 0.6, 0.5); b.position.set(q.x, hq + 1.0, q.y); nivel.add(b); q.brilho = b;
      if (q.usada) pedraUsada(q);
    }
    // pedras com símbolos no chão (charada) e o alçapão
    for (const gl of ents.glifos || []) {
      const mt = matsSimbolo[gl.simbolo].clone(); mt.emissive = new T.Color(0x000000); descartar.push(mt);
      const m = new T.Mesh(caixa(0.8, 0.05, 0.8), [matPedraLisa, matPedraLisa, mt, matPedraLisa, matPedraLisa, matPedraLisa]);
      m.position.set(gl.x, 0.025, gl.y); nivel.add(m);
      gl.modelo = m; glifoMods.push(gl);
      glifo(gl, gl.pisado);
    }
    const al = ents.alcapao;
    if (al) {
      const buraco = new T.Mesh(new T.PlaneGeometry(0.9, 0.9), matBuraco); descartar.push(buraco.geometry);
      buraco.rotation.x = -Math.PI / 2; buraco.position.set(al.x, 0.008, al.y); nivel.add(buraco);
      const tampa = new T.Mesh(caixa(0.95, 0.07, 0.95), [matPedraLisa, matPedraLisa, matsSimbolo.ankh, matPedraLisa, matPedraLisa, matPedraLisa]);
      tampa.position.set(al.x, 0.035, al.y); nivel.add(tampa);
      const luzB = brilho(0x80c0ff, 0.9, 0); luzB.position.set(al.x, 0.3, al.y); nivel.add(luzB);
      alcapaoMod = { tampa, luzB, x0: al.x, v: al.aberto ? 1 : 0, alvo: al.aberto ? 1 : 0 };
    }
    tempoLuzes = 0;
    temSol = ceuAberto;
    prepararSombras(nivel);
    aplicarQualidade();
  }
  let temSol = false;
  // quem faz e quem recebe sombra
  function prepararSombras(raiz) {
    raiz.traverse(o => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const transparente = mats.some(m => m.transparent || m.alphaTest > 0 || m.isMeshBasicMaterial);
      o.castShadow = !transparente;
      o.receiveShadow = !mats.some(m => m.transparent);
    });
  }
  // sol com sombra (só na cidade, que é a céu aberto)
  sol.shadow.mapSize.set(celular ? 1024 : 2048, celular ? 1024 : 2048);
  sol.shadow.camera.left = -18; sol.shadow.camera.right = 18; sol.shadow.camera.top = 18; sol.shadow.camera.bottom = -18;
  sol.shadow.camera.near = 1; sol.shadow.camera.far = 60;
  sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.03;
  function modoQ2(sim) { if (estiloQ2 === sim) return; estiloQ2 = sim; aplicarQualidade(); }
  function aplicarQualidade() {
    const real = qualidade === 'realista' && !estiloQ2;
    ren.toneMapping = real ? T.ACESFilmicToneMapping : T.NoToneMapping;
    ren.toneMappingExposure = real ? 1.25 : 1;
    const sombras = real && temSol;
    if (ren.shadowMap.enabled !== sombras || sol.castShadow !== sombras) {
      ren.shadowMap.enabled = sombras; sol.castShadow = sombras;
      cena.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true; }); });
    }
    for (const t of todasTexturas) {
      const f = t.userData.suave || real ? T.LinearFilter : T.NearestFilter;
      if (t.magFilter !== f) { t.magFilter = f; t.anisotropy = real ? Math.min(8, ren.capabilities.getMaxAnisotropy()) : 1; t.needsUpdate = true; }
    }
    redimensionar();
  }
  function trocarQualidade() {
    qualidade = qualidade === 'realista' ? 'leve' : 'realista';
    try { localStorage.setItem('cidade-graficos', qualidade); } catch (e) { /* sem memória no navegador: vale só agora */ }
    aplicarQualidade();
    return qualidade;
  }

  function addMonstro(m) { const mod = criarMonstro(m); mod.g.position.set(m.x, m.z || 0, m.y); nivel.add(mod.g); m.modelo = mod; prepararSombras(mod.g); }
  function addItem(it) {
    it.h = hA(it.x, it.y);
    const mod = criarItem(it);
    // deitado no chão (não boiando): coisas compridas ou chatas ficam deitadas, e a parte de baixo encosta no chão
    if (DEITADOS.includes(it.nome)) mod.dentro.rotation.x = -Math.PI / 2;
    if (it.nome === 'pistola') mod.dentro.rotation.z = Math.PI / 2;
    mod.g.rotation.y = it.ang !== undefined ? it.ang + Math.PI + (Math.random() - 0.5) * 0.6 : ((it.x * 7.3 + it.y * 3.1) % 6.28);
    mod.g.updateMatrixWorld(true);
    const caixaItem = new T.Box3().setFromObject(mod.dentro);
    mod.base = -caixaItem.min.y + 0.005;
    mod.g.position.set(it.x, it.h + mod.base, it.y); nivel.add(mod.g); it.modelo = mod;
    for (const c of mod.g.children) if (c.isSprite) c.position.y = Math.max(0.05, caixaItem.max.y * 0.5);
    mod.sombra = sombra(it.nome === 'flecha' ? 0.25 : 0.45); mod.sombra.position.set(it.x, it.h + 0.012, it.y); nivel.add(mod.sombra);
    // a flecha que bateu na parede cai do alto até o chão
    if (it.cai !== undefined) { mod.queda = Math.max(0, it.cai - it.h - mod.base); mod.vq = 0; mod.giro = (Math.random() - 0.5) * 8; delete it.cai; }
  }
  function addTiro(t) { const g = modelosTiro[t.tipo](); g.position.set(t.x, t.alt === undefined ? 0.55 : t.alt, t.y); g.rotation.y = Math.atan2(t.dx, t.dy); nivel.add(g); t.modelo = g; }
  function remover(e) { if (e.modelo) { (e.modelo.g || e.modelo).removeFromParent(); if (e.modelo.sombra) e.modelo.sombra.removeFromParent(); e.modelo = null; } }
  function glifo(gl, pisado) {
    if (!gl.modelo) return;
    gl.modelo.position.y = pisado ? 0.006 : 0.025;
    gl.modelo.material[2].emissive.setHex(pisado ? 0x806010 : 0x000000);
  }
  function abrirAlcapao() { if (alcapaoMod) alcapaoMod.alvo = 1; }
  function pedraUsada(q) { q.modelo.material = matPedraUsada; q.brilho.visible = false; }
  function abrirBloco(x, y) {
    const m = blocos[x + ',' + y];
    if (m) animandoBlocos.push({ m, v: 0 });
  }
  function abrirBau(b) { if (b.modelo) b.modelo.t = 0; }
  const matCaixaAm = new T.MeshPhongMaterial({ color: 0xf0c020, specular: 0xfff0a0, shininess: 40 });
  let caixasAm = [], brilhosProcura = [];
  function caixaAmarela(p) {
    if (p.brilho) { p.brilho.removeFromParent(); p.brilho = null; }
    const g = new T.Group(); g.position.set(p.x, hA(p.x, p.y), p.y); g.rotation.y = Math.random() * 6;
    peca(caixa(0.4, 0.24, 0.3), matCaixaAm, 0, 0.12, 0, g);
    peca(caixa(0.41, 0.03, 0.31), new T.MeshPhongMaterial({ color: 0x8a6a10 }), 0, 0.2, 0, g);
    const tampa = new T.Group(); tampa.position.set(0, 0.24, -0.15); g.add(tampa);
    peca(caixa(0.4, 0.05, 0.3), matCaixaAm, 0, 0.025, 0.15, tampa);
    for (let i = 0; i < 4; i++) peca(tubo(0.05, 0.05, 0.015, 12), OURO_R, -0.1 + (i % 2) * 0.12, 0.25 + i * 0.012, -0.03 + (i > 1) * 0.06, g); // moedas
    const notas = peca(caixa(0.16, 0.012, 0.08), new T.MeshLambertMaterial({ color: 0x6ab060 }), 0.08, 0.245, 0.04, g); notas.rotation.y = 0.4;
    if (p.mapa) {   // um mapa velho enrolado, de papel, com uma fitinha vermelha
      const rolo = peca(tubo(0.035, 0.035, 0.26, 12), new T.MeshLambertMaterial({ color: 0xe3cc96 }), -0.06, 0.27, 0.05, g); rolo.rotation.z = Math.PI / 2; rolo.rotation.y = -0.3;
      const fita = peca(tubo(0.038, 0.038, 0.025, 12), new T.MeshLambertMaterial({ color: 0xb01a10 }), -0.06, 0.27, 0.05, g); fita.rotation.z = Math.PI / 2; fita.rotation.y = -0.3;
    }
    const b = brilho(0xfff070, 1.2, 0.7); b.position.y = 0.45; g.add(b);
    nivel.add(g); prepararSombras(g);
    caixasAm.push({ g, tampa, b, t: 0 });
  }
  function portao(aberto) { for (const f of portaoFolhas) f.alvo = aberto ? 1 : 0; }
  function abrirSarcofago(z) {
    if (!z.modelo) return;
    z.modelo.t = 0;
    const p = brilho(0xb09070, 0.5, 0.8); p.material.blending = T.NormalBlending;
    p.position.set(z.x + z.frente[0] * 0.4, hA(z.x, z.y) + 0.6, z.y + z.frente[1] * 0.4); nivel.add(p); efeitos.push({ s: p, t: 0, lento: true });
  }
  let efeitos = [], tempoClarao = 0;
  // tiro da pistola: clarão e poeira onde a bala bateu
  function disparo(x, y, acertou, olhar, zRef, chaoAlvo) {
    tempoClarao = 0.07;
    const d = Math.hypot(x - cam.position.x, y - cam.position.z);
    const alt = acertou ? (zRef || 0) + 0.6 : Math.max((chaoAlvo || 0) + 0.05, Math.min(PAREDE - 0.05, cam.position.y + Math.tan(olhar || 0) * d));
    const p = brilho(acertou ? 0xfff0d0 : 0xc0a070, 0.15, 0.9); p.material.blending = T.NormalBlending;
    p.position.set(x, alt, y); nivel.add(p); efeitos.push({ s: p, t: 0 });
  }
  // O monstro desmonta: as peças caem no chão e somem aos poucos
  function desmontar(m) {
    const mod = m.modelo; if (!mod) return;
    mod.g.updateMatrixWorld(true);
    const pecas = [];
    if (mod.sombra) mod.sombra.removeFromParent();
    mod.g.traverse(o => { if (o.isMesh) pecas.push(o); });
    for (const p of pecas) {
      cena.attach(p);
      p.material.transparent = true;
      detritos.push({ chao: m.z || 0, m: p, vx: (Math.random() - 0.5) * 1.6, vy: Math.random() * 1.8, vz: (Math.random() - 0.5) * 1.6, rx: (Math.random() - 0.5) * 8, rz: (Math.random() - 0.5) * 8, t: 0 });
    }
    mod.g.removeFromParent(); m.modelo = null;
  }

  // ------------------------------------------------------------------ Desenhar um quadro
  const auxV = new T.Vector3(), auxCor = new T.Color();
  function desenhar(s) {
    const { J, monstros, itens, tiros, pedras, dt, tempo, jogando } = s;
    const seg = tempo / 1000;
    // câmera
    const bob = jogando ? Math.sin(J.passo) * 0.025 : 0;
    cam.position.set(J.x, (J.z || 0) + OLHO + bob, J.y);
    cam.rotation.set((J.olhar || 0) + (J.coice || 0) * 0.035, -J.a - Math.PI / 2, 0);
    const fovAlvo = J.binoculos ? fovBase * 0.2 : J.mirando ? fovBase * 0.5 : fovBase;
    if (J.binoculos) { cam.rotation.x += Math.sin(seg * 1.3) * 0.002; cam.rotation.y += Math.sin(seg * 0.9) * 0.002; } // mão balançando
    if (Math.abs(cam.fov - fovAlvo) > 0.1) { cam.fov += (fovAlvo - cam.fov) * Math.min(1, (dt || 0.016) * 12); cam.updateProjectionMatrix(); }
    // tela inicial: a câmera voa devagar por cima da selva, vendo as pirâmides
    if (s.vistaAerea && base && base.ceu) {
      const a = seg * 0.04, cx = nivelW / 2, cz = nivelH * 0.35;
      cam.position.set(cx + Math.cos(a) * 22, 11, cz + Math.sin(a) * 22);
      cam.lookAt(cx, 2, cz);
    }
    const filmeFinal = s.filme === 'final';
    usarEstudio = s.video !== null && s.video !== undefined && (filmeFinal || s.video < 14.5);
    if (usarEstudio) (filmeFinal ? finalQuadro : estudioQuadro)(s.video, dt);
    else if (s.video !== null && s.video !== undefined) cameraVideo(s.video - 14.5, dt, seg);
    else { aviaoVideo.visible = false; camQueda = null; }
    ceu.position.copy(cam.position);
    luzJogador.position.set(J.x, cam.position.y + 0.1, J.y);
    { const sx = Math.round(cam.position.x), sz = Math.round(cam.position.z); sol.target.position.set(sx, 0, sz); sol.position.set(sx - 12, 18, sz + 7); }
    // noite: na cidade o céu escurece aos poucos
    if (base) {
      const n = base.ceu ? (J.noite || 0) : 0;
      // no modo realista o sol manda mais e a luz espalhada é mais fraca: aparecem as sombras
      const real = qualidade === 'realista', kA = real && base.ceu ? 0.45 : 1, kS = real && base.ceu ? 2.4 : 1, kH = real && base.ceu ? 0.6 : 1;
      ambiente.intensity = base.amb * kA * (1 - n * 0.7);
      ambiente.color.setHex(base.ceu ? COR_AMB_SELVA : 0x9a8a78).lerp(auxCor.setHex(0x6070a8), n);
      hemis.intensity = base.hemis * kH * (1 - n * 0.9); sol.intensity = base.sol * kS * (1 - n);
      cena.fog.color.copy(base.nevoa).lerp(auxCor.setRGB(0.03, 0.035, 0.07), n);
      cena.fog.far = base.longe - (base.longe - 15) * n;
      if (s.video !== null && s.video !== undefined) cena.fog.far = 80; // no voo dá para ver longe
      ceu.material.color.setRGB(1 - n * 0.8, 1 - n * 0.78, 1 - n * 0.6);
      lua.material.opacity = n * 0.35; luaDisco.material.opacity = n;
      lua.position.set(cam.position.x + 20, cam.position.y + 22, cam.position.z - 30); luaDisco.position.copy(lua.position);
    }
    {
      const querFar = s.video !== null && s.video !== undefined ? 160 : 70;
      if (cam.far !== querFar) { cam.far = querFar; cam.updateProjectionMatrix(); }
    }
    // lanterna presa na câmera
    cam.getWorldDirection(auxV);
    lanterna.position.copy(cam.position).addScaledVector(auxV, 0.1); lanterna.position.y -= 0.08;
    lanterna.target.position.copy(cam.position).addScaledVector(auxV, 6);
    lanterna.intensity = J.lanterna ? 7 : 0;
    // clarão do tiro
    tempoClarao -= dt;
    luzDisparo.position.copy(cam.position).addScaledVector(auxV, 0.6);
    luzDisparo.intensity = tempoClarao > 0 ? 4 : 0;
    for (let i = efeitos.length - 1; i >= 0; i--) {
      const e = efeitos[i]; e.t += dt;
      const v = e.lento ? 0.35 : 1;
      e.s.scale.setScalar((e.lento ? 0.5 : 0.15) + e.t * 0.9 * (e.lento ? 2 : 1)); e.s.material.opacity = Math.max(0, 0.9 - e.t * 2.4 * v);
      if (e.t > 0.4 / v) { e.s.removeFromParent(); e.s.material.dispose(); efeitos.splice(i, 1); }
    }
    // poeira flutuando perto do jogador
    const pp = poeira.geometry.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      let x = pp.getX(i), y = pp.getY(i) - dt * 0.03, z = pp.getZ(i);
      x += Math.sin(seg * 0.3 + i) * dt * 0.05;
      if (y < -0.6) y += 1.8;
      pp.setXYZ(i, x, y, z);
    }
    pp.needsUpdate = true;
    poeira.position.set(Math.floor(J.x / 8) * 8, cam.position.y, Math.floor(J.y / 8) * 8);
    // alçapão: a tampa de pedra desliza para o lado
    if (alcapaoMod) {
      const a = alcapaoMod;
      if (a.v < a.alvo) a.v = Math.min(1, a.v + dt * 0.8);
      a.tampa.position.x = a.x0 + a.v * 0.95; a.tampa.position.y = 0.035 + a.v * 0.03;
      a.luzB.material.opacity = a.v * (0.35 + Math.sin(seg * 2) * 0.1);
    }
    // brilhinho nos lugares de procurar e a caixa amarela abrindo
    brilhosProcura.forEach((b, i) => { if (b.parent) { b.material.opacity = 0.4 + Math.sin(seg * 3 + i) * 0.35; b.position.y += Math.sin(seg * 2 + i) * 0.002; } });
    for (const c of caixasAm) { if (c.t < 1.5) { c.t += dt; c.tampa.rotation.x = -Math.min(1, c.t * 2) * 1.9; c.b.material.opacity = Math.max(0, 0.7 - c.t * 0.3); } }
    // sarcófagos abrindo
    for (const z of (s.sarcofagos || [])) {
      const md = z.modelo; if (!md || md.t < 0 || md.t > 1) continue;
      md.t += dt; md.tampa.rotation.y = -Math.min(1, md.t * 1.8) * 1.75;
    }
    // espinhos
    if (espinhosMalha) {
      const m4 = new T.Matrix4();
      espinhosMalha.lista.forEach((e, i) => {
        const y = e.h - 0.27 + e.altura * 0.5 + (e.altura > 0.05 && e.altura < 0.2 ? Math.sin(seg * 60) * 0.01 : 0);
        for (let k = 0; k < 9; k++) { m4.makeTranslation(e.x - 0.3 + (k % 3) * 0.3, y, e.y - 0.3 + Math.floor(k / 3) * 0.3); espinhosMalha.cones.setMatrixAt(i * 9 + k, m4); }
      });
      espinhosMalha.cones.instanceMatrix.needsUpdate = true;
    }
    for (const p of (s.placas || [])) if (p.modelo) p.modelo.position.y = p.h + (p.baixa ? 0.006 : 0.025);
    for (const l of (s.alavancas || [])) {
      const md = l.modelo; if (!md) continue;
      const alvo = l.puxada ? 0.8 : -0.7;
      md.ang += (alvo - md.ang) * Math.min(1, dt * 10); md.cabo.rotation.x = md.ang;
    }
    // baús
    for (const b of (s.baus || [])) {
      const md = b.modelo; if (!md || md.t < 0 || md.t > 1.5) continue;
      md.t += dt;
      md.tampa.rotation.x = -Math.min(1, md.t * 2.5) * 1.9;
      md.luz.material.opacity = Math.max(0, Math.sin(Math.min(1, md.t / 1.5) * Math.PI)) * 0.9;
      md.luz.scale.setScalar(0.6 + md.t);
    }

    // monstros
    for (const m of monstros) {
      const mod = m.modelo; if (!mod) continue;
      if (m.morrendo) { desmontar(m); continue; }
      mod.g.position.set(m.x, m.z || 0, m.y);
      mod.g.rotation.y = Math.atan2(J.x - m.x, J.y - m.y);
      const passo = Math.sin(m.anim * 1.6);
      const balanco = mod.tipo === 'esq' ? 0.6 : 0.35;
      mod.pernas[0].rotation.x = passo * balanco; mod.pernas[1].rotation.x = -passo * balanco;
      if (mod.tipo === 'esq') {
        mod.bracos[0].rotation.x = -passo * 0.5;
        mod.bracos[1].rotation.x = m.golpe > 0 ? -2.4 + (0.3 - m.golpe) * 6 : passo * 0.5 - 0.3;
        mod.cab.rotation.z = Math.sin(seg * 3 + m.x) * 0.08;
      } else {
        const lunge = m.golpe > 0 ? -0.6 : 0;
        mod.bracos[0].rotation.x = -Math.PI / 2 + Math.sin(seg * 2 + m.x) * 0.1 + lunge;
        mod.bracos[1].rotation.x = -Math.PI / 2 - Math.sin(seg * 2 + m.x) * 0.1 + lunge;
        mod.corpo.rotation.z = Math.sin(m.anim * 0.8) * 0.06;
      }
      mod.corpo.position.y = Math.abs(passo) * 0.02;
      const pisca = m.brilho > 0 ? 0xc02010 : 0x000000;
      for (const mt of mod.mats) if (mt.emissive) mt.emissive.setHex(pisca);
    }
    // pedaços de monstros derrotados
    for (let i = detritos.length - 1; i >= 0; i--) {
      const d = detritos[i];
      d.t += dt; d.vy -= 9 * dt;
      d.m.position.x += d.vx * dt; d.m.position.y += d.vy * dt; d.m.position.z += d.vz * dt;
      if (d.m.position.y < d.chao + 0.03) { d.m.position.y = d.chao + 0.03; d.vy *= -0.3; d.vx *= 0.6; d.vz *= 0.6; d.rx *= 0.6; d.rz *= 0.6; }
      d.m.rotation.x += d.rx * dt; d.m.rotation.z += d.rz * dt;
      if (d.t > 1.2) d.m.material.opacity = Math.max(0, 1 - (d.t - 1.2) / 0.8);
      if (d.t > 2) { cena.remove(d.m); d.m.material.dispose(); detritos.splice(i, 1); }
    }
    // objetos
    for (const it of itens) {
      const mod = it.modelo; if (!mod) continue;
      if (mod.queda > 0) {   // caindo
        mod.vq += 9.8 * dt; mod.queda = Math.max(0, mod.queda - mod.vq * dt);
        mod.dentro.rotation.z = mod.queda > 0 ? mod.dentro.rotation.z + mod.giro * dt : 0;
      }
      mod.g.position.y = (it.h || 0) + (mod.base || 0) + (mod.queda || 0);   // parado no chão
    }
    for (const q of pedras) if (q.brilho && q.brilho.visible) q.brilho.material.opacity = 0.35 + Math.sin(seg * 4) * 0.2;
    // tiros
    let li = 0;
    for (const t of tiros) {
      if (!t.modelo) continue;
      t.modelo.position.set(t.x, t.alt === undefined ? 0.55 : t.alt, t.y);
      if ((t.tipo === 'fogo' || t.tipo === 'raio') && li < luzesTiro.length) {
        const l = luzesTiro[li++]; l.position.set(t.x, (t.alt || 0.55) + 0.05, t.y);
        l.color.setHex(t.tipo === 'fogo' ? 0xff7020 : 0x60ff80); l.intensity = 1.2;
      }
    }
    for (; li < luzesTiro.length; li++) luzesTiro[li].intensity = 0;
    // portas e passagens que se abrem
    for (let i = animandoBlocos.length - 1; i >= 0; i--) {
      const b = animandoBlocos[i];
      b.v = Math.min(1, b.v + dt * 2.2);
      if (b.m.grade) { b.m.g.position.y = b.m.hb + b.v * ALTURA * 0.95; if (b.v >= 1) animandoBlocos.splice(i, 1); continue; }
      if (b.m.porta) { b.m.pivo.rotation.y = b.m.giro * (1 - (1 - b.v) ** 2) * Math.PI / 2; if (b.v >= 1) animandoBlocos.splice(i, 1); continue; }
      b.m.position.y = (b.m.userData.hb || 0) + ALTURA / 2 - b.v * ALTURA;
      if (b.v >= 1) { b.m.removeFromParent(); animandoBlocos.splice(i, 1); }
    }
    // portão da cidade (abre e fecha devagar, pesado)
    for (const f of portaoFolhas) {
      if (f.v !== f.alvo) f.v = f.alvo > f.v ? Math.min(f.alvo, f.v + dt * 0.9) : Math.max(f.alvo, f.v - dt * 1.6);
      f.pivo.rotation.y = f.giro * (1 - (1 - f.v) ** 2) * Math.PI / 2 * 0.95;
    }
    // portal
    texParede[7].offset.x = seg * 0.25; texParede[7].offset.y = Math.sin(seg) * 0.1;
    for (const p of portais) if (p.geometry.type === 'TorusGeometry') { p.position.y = (p.userData.hb || 0) + ALTURA + 0.2 + Math.sin(seg * 2) * 0.08; p.rotation.z = seg; }
    luzPortal.intensity = 3.5 + Math.sin(seg * 3) * 0.8;
    // tochas: as 4 mais perto do jogador ganham luz de verdade
    tempoLuzes -= dt;
    if (tempoLuzes <= 0) {
      tempoLuzes = 0.3;
      tochas.sort((a, b) => ((a.x - J.x) ** 2 + (a.z - J.y) ** 2) - ((b.x - J.x) ** 2 + (b.z - J.y) ** 2));
    }
    luzesTocha.forEach((l, i) => {
      const t = tochas[i];
      if (!t) { l.intensity = 0; return; }
      l.position.set(t.x, t.h + ALTURA * 0.62, t.z);
      l.color.setHex(t.cor || 0xff8a30);
      l.intensity = t.cor ? 2.2 + Math.sin(seg * 2 + t.x) * 0.3 : 1.9 + Math.sin(seg * 9 + t.fase) * 0.35 + Math.sin(seg * 23 + t.fase * 2) * 0.2;
    });
    fogosBraseiro.forEach((f, i) => { const k = 1 + Math.sin(seg * 10 + i) * 0.12; f.scale.set(0.32 * k, 0.55 * (2 - k), 1); });
    if (chamas) chamas.material.size = 0.34 * (1 + Math.sin(seg * 11) * 0.06 + Math.sin(seg * 23) * 0.04);
    // longe demais (escondido pela neblina): não precisa desenhar
    tempoLonge -= dt;
    if (tempoLonge <= 0) {
      tempoLonge = 0.25;
      const lim = (cena.fog ? cena.fog.far : 30) + 1.5, lim2 = lim * lim;
      const ve = (o, x, z) => { if (o) o.visible = (x - J.x) ** 2 + (z - J.y) ** 2 < lim2; };
      for (const m of monstros) if (m.modelo) ve(m.modelo.g, m.x, m.y);
      for (const it of itens) if (it.modelo) { ve(it.modelo.g, it.x, it.y); if (it.modelo.sombra) it.modelo.sombra.visible = it.modelo.g.visible; }
      for (const b of (s.baus || [])) if (b.modelo) ve(b.modelo.g, b.x, b.y);
      for (const z of (s.sarcofagos || [])) if (z.modelo) ve(z.modelo.g, z.x, z.y);
      for (const l of (s.alavancas || [])) if (l.modelo) ve(l.modelo.g, l.x, l.y);
      for (const q of pedras) if (q.modelo) { ve(q.modelo, q.x, q.y); if (q.brilho && !q.usada) q.brilho.visible = q.modelo.visible; }
    }

    atualizarFumaca(dt);
    ren.info.reset();
    ren.clear();
    ren.render(usarEstudio ? estudio : cena, cam);
    if (jogando && !J.binoculos) desenharArma(s, seg);
  }

  function desenharArma(s, seg) {
    const { J, ARMA } = s;
    for (const k in armas) armas[k].visible = k === J.arma;
    const g = armas[J.arma];
    const fase = J.anim > 0 ? 1 - J.anim / ARMA.espera : 1;
    const golpe = J.anim > 0 ? Math.sin(fase * Math.PI) : 0;
    const bx = Math.cos(J.passo * 0.5) * 0.012, by = Math.abs(Math.sin(J.passo * 0.5)) * 0.015;
    const largo = camArma.aspect < 1 ? 0.7 : 1;
    if (J.arma === 'pistola') {
      const coice = J.anim > 0 ? Math.max(0, 1 - fase * 3) : 0;
      if (J.mirando) { g.position.set(0, -0.11 + coice * 0.02, -0.42 + coice * 0.06); g.rotation.set(coice * 0.25, 0, 0); }
      else { g.position.set(0.24 * largo + bx, -0.24 + by + coice * 0.03, -0.55 + coice * 0.07); g.rotation.set(0.04 + coice * 0.35, -0.18, 0.04); }
      g.userData.clarao.visible = J.anim > 0 && fase < 0.18;
      g.userData.clarao.material.rotation = seg * 40;
    } else if (J.arma === 'adaga' || J.arma === 'espada') {
      g.position.set(0.24 * largo + bx - golpe * 0.3, -0.28 + by + golpe * 0.05 - (J.mirando ? 0.08 : 0), -0.48);
      g.rotation.set(-0.35 - golpe * 0.9, -0.5, 0.45 + golpe * 1.1);
    } else if (J.arma === 'arco') {
      const puxa = J.anim > 0 ? Math.max(0, 1 - fase * 3) : 0;
      // a corda vem puxada para trás (perto de você) e solta quando atira
      const puxado = J.mun.flechas > 0 && J.espera < 0.25 ? 0.12 : 0.02 * puxa;
      g.scale.setScalar(0.72);
      if (J.mirando) { g.position.set(0.05, -0.1, -0.36); g.rotation.set(0.1, 0.12, 0.15); }
      else { g.position.set(0.19 * largo + bx, -0.19 + by, -0.42); g.rotation.set(0.16, 0.3, 0.35); }
      const { cordaCima, cordaBaixo, flecha } = g.userData;
      const ang = Math.atan2(puxado, 0.3), comp = Math.hypot(puxado, 0.3);
      cordaCima.rotation.x = -ang; cordaCima.scale.y = comp; cordaBaixo.rotation.x = ang; cordaBaixo.scale.y = comp;
      flecha.visible = J.mun.flechas > 0 && J.espera < 0.25;
      flecha.position.z = puxado;
    } else if (J.arma === 'cajado') {
      g.position.set(0.3 * largo + bx, -0.42 + by + golpe * 0.06, -0.6);
      g.rotation.set(-0.25 - golpe * 0.4, 0, -0.18);
      const f = 1 + golpe * 1.5 + Math.sin(seg * 8) * 0.08;
      g.userData.orbe.scale.setScalar(f); g.userData.b.scale.setScalar(0.5 * f);
    }
    ren.clearDepth();
    ren.render(cenaArma, camArma);
  }

  // objetos que entram no meio da fase
  const info = () => ({ chamadas: ren.info.render.calls, triangulos: ren.info.render.triangles, sombra: ren.shadowMap.enabled, solSombra: sol.castShadow, sol: sol.intensity, amb: ambiente.intensity, hemis: hemis.intensity, temSol, qualidade });
  return { modoQ2, qualidade: () => qualidade, trocarQualidade, info, redimensionar, carregarNivel, addMonstro, addItem, addTiro, remover, pedraUsada, abrirBloco, abrirBau, abrirSarcofago, caixaAmarela, portao, glifo, abrirAlcapao, disparo, desenhar, ALTURA };
})();
