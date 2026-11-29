// A Cidade Escondida: jogo de exploração em primeira pessoa, no estilo dos jogos 3D dos anos 90.
// Tudo (texturas, monstros, armas e sons) é desenhado pelo próprio código: não há arquivos de fora.
'use strict';
(() => {
  // ------------------------------------------------------------------ Tela
  const cv = document.getElementById('tela');
  const ctx = cv.getContext('2d', { alpha: false });
  let W = 320, H = 200, PROJ = 200, PLANE = 0.8;
  let img, buf, zbuf;

  function redimensionar() {
    const a = innerWidth / innerHeight;
    if (a >= 1) {
      H = 200; W = Math.min(480, Math.max(220, Math.round(H * a))); PROJ = H;
    } else {
      W = 240; H = Math.min(540, Math.round(W / a)); PROJ = W * 0.78;
    }
    cv.width = W; cv.height = H;
    img = ctx.createImageData(W, H);
    buf = new Uint32Array(img.data.buffer);
    zbuf = new Float32Array(W);
    PLANE = W / (2 * PROJ);
    ctx.imageSmoothingEnabled = false;
    document.getElementById('dica-girar').classList.toggle('escondido', a >= 1);
  }
  addEventListener('resize', redimensionar);
  redimensionar();

  // ------------------------------------------------------------------ Utilidades
  let semente = 7;
  const rnd = () => { semente = (semente * 16807) % 2147483647; return (semente - 1) / 2147483646; };
  const cor = (c, d = 0, a = 1) => `rgba(${Math.max(0, Math.min(255, c[0] + d)) | 0},${Math.max(0, Math.min(255, c[1] + d)) | 0},${Math.max(0, Math.min(255, c[2] + d)) | 0},${a})`;
  const TS = 64;

  function novoCanvas(w, h, desenhar) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); desenhar(g, w, h); return c;
  }
  function paraPixels(c, granulado = 0) {
    const g = c.getContext('2d');
    const d = g.getImageData(0, 0, c.width, c.height);
    if (granulado) {
      for (let i = 0; i < d.data.length; i += 4) {
        if (d.data[i + 3] === 0) continue;
        const n = (rnd() - 0.5) * granulado;
        d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n;
      }
    }
    return new Uint32Array(d.data.buffer);
  }
  function circulo(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  function linha(g, x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }

  // ------------------------------------------------------------------ Texturas das paredes e do chão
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

  const tex = [];
  tex[1] = paraPixels(novoCanvas(TS, TS, g => { tijolos(g, [168, 128, 82], [70, 52, 34], 16, 2); rachaduras(g, 3); }), 26);
  tex[2] = paraPixels(novoCanvas(TS, TS, g => {
    tijolos(g, [128, 112, 86], [52, 50, 36], 16, 2);
    for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(${50 + rnd() * 30},${100 + rnd() * 50},${30 + rnd() * 20},0.65)`; circulo(g, rnd() * TS, rnd() * TS * 0.7, 2 + rnd() * 6); }
    g.strokeStyle = 'rgba(60,120,40,0.7)'; g.lineWidth = 2;
    for (let i = 0; i < 5; i++) { const x = rnd() * TS; linha(g, x, 0, x + (rnd() - 0.5) * 6, 20 + rnd() * 40); }
  }), 26);
  tex[3] = paraPixels(novoCanvas(TS, TS, g => {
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
  }), 22);
  tex[4] = paraPixels(novoCanvas(TS, TS, g => {
    tijolos(g, [214, 168, 52], [110, 74, 18], 32, 2);
    g.fillStyle = 'rgba(255,255,220,0.5)';
    for (let i = 0; i < 6; i++) g.fillRect(rnd() * TS, rnd() * TS, 2, 2);
    g.strokeStyle = 'rgba(120,20,20,0.8)'; g.lineWidth = 3; linha(g, 0, 32, 64, 32);
    g.fillStyle = '#2a6ab0'; for (let x = 4; x < 64; x += 16) circulo(g, x + 4, 32, 3);
  }), 20);
  const porta = g => {
    g.fillStyle = cor([60, 36, 16]); g.fillRect(0, 0, TS, TS);
    for (let i = 0; i < 4; i++) { g.fillStyle = cor([118, 76, 38], (rnd() - 0.5) * 30); g.fillRect(i * 16 + 1, 0, 14, TS); }
    g.fillStyle = cor([96, 96, 104]); g.fillRect(0, 9, TS, 6); g.fillRect(0, 49, TS, 6);
    g.fillStyle = cor([40, 40, 44]); for (let x = 4; x < 64; x += 10) { g.fillRect(x, 11, 2, 2); g.fillRect(x, 51, 2, 2); }
    g.fillStyle = cor([70, 56, 38]); g.fillRect(0, 0, 3, TS); g.fillRect(61, 0, 3, TS);
  };
  tex[5] = paraPixels(novoCanvas(TS, TS, porta), 22);
  tex[6] = paraPixels(novoCanvas(TS, TS, g => {
    porta(g);
    g.fillStyle = '#e0b030'; g.fillRect(22, 22, 20, 22); g.strokeStyle = '#7a5208'; g.lineWidth = 2; g.strokeRect(22, 22, 20, 22);
    g.fillStyle = '#100800'; circulo(g, 32, 30, 3); g.fillRect(31, 30, 3, 9);
  }), 16);
  tex[7] = paraPixels(novoCanvas(TS, TS, g => {
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 34);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, '#7ff0ff'); gr.addColorStop(0.6, '#2a6aff'); gr.addColorStop(1, '#2a0a60');
    g.fillStyle = gr; g.fillRect(0, 0, TS, TS);
    g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 2;
    for (let k = 0; k < 3; k++) { g.beginPath(); for (let i = 0; i < 40; i++) { const a = i * 0.32 + k * 2.1, r = i * 0.8; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.stroke(); }
  }), 10);

  tex[8] = paraPixels(novoCanvas(TS, TS, g => {
    tijolos(g, [150, 122, 84], [64, 50, 34], 16, 2);
    g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(40,20,5,0.85)'; g.fillText('?', 33, 35);
    g.fillStyle = '#e8b830'; g.fillText('?', 32, 33);
  }), 18);

  const chaos = {
    areia: paraPixels(novoCanvas(TS, TS, g => {
      g.fillStyle = cor([96, 74, 48]); g.fillRect(0, 0, TS, TS);
      for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = cor([150, 118, 78], (rnd() - 0.5) * 30); g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); }
      g.fillStyle = 'rgba(210,180,120,0.5)'; for (let i = 0; i < 40; i++) g.fillRect(rnd() * TS, rnd() * TS, 1 + rnd() * 3, 1);
      rachaduras(g, 4);
    }), 30),
    templo: paraPixels(novoCanvas(TS, TS, g => {
      g.fillStyle = cor([40, 34, 28]); g.fillRect(0, 0, TS, TS);
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = cor([92, 80, 66], (rnd() - 0.5) * 26); g.fillRect(x * 16 + 1, y * 16 + 1, 14, 14); }
      rachaduras(g, 3);
    }), 24),
    camara: paraPixels(novoCanvas(TS, TS, g => {
      g.fillStyle = cor([150, 110, 30]); g.fillRect(0, 0, TS, TS);
      for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = cor([66, 52, 40], (rnd() - 0.5) * 20); g.fillRect(x * 32 + 2, y * 32 + 2, 28, 28); }
      g.fillStyle = 'rgba(200,40,40,0.7)'; for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) circulo(g, x * 32 + 16, y * 32 + 16, 4);
    }), 22),
  };
  const teto = paraPixels(novoCanvas(TS, TS, g => {
    g.fillStyle = cor([30, 24, 18]); g.fillRect(0, 0, TS, TS);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = cor([66, 56, 44], (rnd() - 0.5) * 20); g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); }
    rachaduras(g, 4);
  }), 22);

  // Céu do entardecer no deserto, com pirâmides ao longe
  const CEU_L = 512, CEU_A = 100;
  const ceu = paraPixels(novoCanvas(CEU_L, CEU_A, g => {
    const gr = g.createLinearGradient(0, 0, 0, CEU_A);
    gr.addColorStop(0, '#1a0d33'); gr.addColorStop(0.45, '#6a2a5a'); gr.addColorStop(0.8, '#e0743a'); gr.addColorStop(1, '#ffb060');
    g.fillStyle = gr; g.fillRect(0, 0, CEU_L, CEU_A);
    g.fillStyle = 'rgba(255,255,230,0.9)';
    for (let i = 0; i < 70; i++) g.fillRect(rnd() * CEU_L, rnd() * CEU_A * 0.4, 1, 1);
    g.fillStyle = 'rgba(255,220,150,0.9)'; circulo(g, 380, 82, 12);
    g.fillStyle = '#4a2030';
    g.beginPath(); g.moveTo(0, CEU_A);
    for (let x = 0; x <= CEU_L; x += 8) g.lineTo(x, CEU_A - 8 - Math.sin(x * 0.03) * 5 - Math.sin(x * 0.011) * 6);
    g.lineTo(CEU_L, CEU_A); g.fill();
    g.fillStyle = '#3a1828';
    for (const [x, s] of [[60, 30], [110, 18], [250, 26], [430, 22]]) { g.beginPath(); g.moveTo(x - s, CEU_A); g.lineTo(x, CEU_A - s); g.lineTo(x + s, CEU_A); g.fill(); }
  }));

  // ------------------------------------------------------------------ Desenhos (monstros e objetos)
  function sprite(desenhar) { return paraPixels(novoCanvas(TS, TS, desenhar), 12); }
  const OSSO = '#e6dcc0', OSSO_E = '#857860';

  function esqueleto(passo, ataque) {
    return sprite(g => {
      g.lineCap = 'round';
      g.strokeStyle = OSSO; g.lineWidth = 3;
      const p = passo ? 1 : -1;
      linha(g, 29, 42, 28 - p * 3, 52); linha(g, 28 - p * 3, 52, 27 - p, 62);
      linha(g, 35, 42, 36 + p * 3, 52); linha(g, 36 + p * 3, 52, 37 + p, 62);
      g.fillStyle = OSSO; g.fillRect(31, 19, 3, 22);
      for (let i = 0; i < 4; i++) { g.fillRect(25 + i, 22 + i * 4, 15 - i * 2, 2); }
      g.fillRect(26, 38, 13, 4);
      linha(g, 25, 22, 20, 32); linha(g, 20, 32, 19, 40);
      if (ataque) { linha(g, 39, 22, 45, 14); g.strokeStyle = '#9aa0a8'; linha(g, 45, 14, 52, 2); }
      else { linha(g, 39, 22, 44, 32); linha(g, 44, 32, 46, 38); g.strokeStyle = '#9aa0a8'; linha(g, 46, 38, 56, 24); }
      g.fillStyle = OSSO; circulo(g, 32, 11, 7.5); g.fillRect(28, 14, 9, 6);
      g.fillStyle = '#100800'; g.fillRect(28, 9, 3, 3); g.fillRect(34, 9, 3, 3); g.fillRect(31, 13, 2, 2);
      g.fillStyle = '#ff4020'; g.fillRect(29, 10, 1, 1); g.fillRect(35, 10, 1, 1);
      g.fillStyle = OSSO_E; for (let x = 29; x < 36; x += 2) g.fillRect(x, 18, 1, 2);
    });
  }
  function mumia(passo, ataque, farao) {
    return sprite(g => {
      const ban = farao ? '#d8c690' : '#cbb98c', esc = '#8e7b55';
      const p = passo ? 2 : -2;
      g.fillStyle = ban;
      g.fillRect(25, 44 + Math.max(0, p), 6, 18 - Math.max(0, p)); g.fillRect(33, 44 + Math.max(0, -p), 6, 18 - Math.max(0, -p));
      g.fillRect(23, 18, 18, 28);
      const yb = ataque ? 16 : 22;
      g.fillRect(14, yb, 10, 6); g.fillRect(40, yb, 10, 6);
      g.fillStyle = esc; g.fillRect(12, yb, 3, 6); g.fillRect(49, yb, 3, 6);
      g.fillStyle = ban; circulo(g, 32, 11, 8);
      g.strokeStyle = esc; g.lineWidth = 1;
      for (let y = 4; y < 62; y += 4) linha(g, 22, y + 2, 42, y - 1);
      if (farao) {
        g.fillStyle = '#e0b030'; g.beginPath(); g.moveTo(22, 4); g.lineTo(42, 4); g.lineTo(46, 24); g.lineTo(18, 24); g.fill();
        g.fillStyle = '#2050a0'; for (let y = 7; y < 24; y += 4) g.fillRect(19 + (24 - y) / 5, y, 26 - (24 - y) / 2.5, 2);
        g.fillStyle = ban; g.fillRect(26, 8, 12, 12);
        g.fillStyle = '#e0b030'; g.fillRect(23, 24, 18, 4);
        g.fillStyle = '#2050a0'; g.fillRect(23, 26, 18, 1);
      }
      g.fillStyle = '#1a1008'; g.fillRect(27, 9, 4, 3); g.fillRect(33, 9, 4, 3);
      g.fillStyle = farao ? '#ff3030' : '#8aff50'; g.fillRect(28, 10, 2, 1); g.fillRect(34, 10, 2, 1);
      g.fillStyle = ban; g.fillRect(38, 40, 3, 12);
    });
  }
  const desenhos = {
    esq: [esqueleto(0, 0), esqueleto(1, 0), esqueleto(0, 1)],
    mum: [mumia(0, 0, 0), mumia(1, 0, 0), mumia(0, 1, 0)],
    far: [mumia(0, 0, 1), mumia(1, 0, 1), mumia(0, 1, 1)],
  };
  const objeto = desenhar => sprite(g => { g.translate(0, 8); desenhar(g); });
  const icones = {
    idolo: objeto(g => { g.fillStyle = '#e8b830'; circulo(g, 32, 22, 7); g.beginPath(); g.moveTo(24, 30); g.lineTo(40, 30); g.lineTo(44, 54); g.lineTo(20, 54); g.fill(); g.fillStyle = '#8a5a08'; g.fillRect(28, 21, 2, 2); g.fillRect(34, 21, 2, 2); g.fillRect(18, 52, 28, 4); g.fillStyle = '#fff6c0'; g.fillRect(27, 32, 2, 14); }),
    escaravelho: objeto(g => { g.strokeStyle = '#e0b030'; g.lineWidth = 2; for (const y of [34, 40, 46]) { linha(g, 20, y, 44, y); } g.fillStyle = '#1aa08a'; g.beginPath(); g.ellipse(32, 40, 10, 13, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#106050'; g.fillRect(31, 30, 2, 22); g.fillStyle = '#e0b030'; circulo(g, 32, 26, 5); g.fillStyle = '#9ff0e0'; g.fillRect(26, 34, 3, 3); }),
    amuleto: objeto(g => { g.strokeStyle = '#e0b030'; g.lineWidth = 2; g.beginPath(); g.arc(32, 26, 14, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.fillStyle = '#e0b030'; circulo(g, 32, 42, 10); g.fillStyle = '#d02020'; circulo(g, 32, 42, 5); g.fillStyle = '#ffa0a0'; g.fillRect(30, 39, 2, 2); }),
    mascara: objeto(g => { g.fillStyle = '#e0b030'; g.beginPath(); g.moveTo(18, 22); g.lineTo(46, 22); g.lineTo(44, 44); g.lineTo(32, 56); g.lineTo(20, 44); g.fill(); g.fillStyle = '#2050a0'; for (let y = 24; y < 44; y += 5) { g.fillRect(16, y, 4, 2); g.fillRect(44, y, 4, 2); } g.fillStyle = '#1a1008'; g.fillRect(24, 31, 6, 3); g.fillRect(34, 31, 6, 3); g.fillRect(29, 44, 6, 2); }),
    cetro: objeto(g => { g.fillStyle = '#e0b030'; g.fillRect(30, 22, 4, 34); g.strokeStyle = '#2050a0'; g.lineWidth = 2; for (let y = 26; y < 56; y += 6) linha(g, 30, y, 34, y + 2); g.strokeStyle = '#e0b030'; g.lineWidth = 4; g.beginPath(); g.arc(38, 20, 6, Math.PI, Math.PI * 2.2); g.stroke(); }),
    olho: objeto(g => { g.fillStyle = '#e0b030'; g.beginPath(); g.ellipse(32, 36, 15, 9, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(32, 36, 11, 6, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#2050a0'; circulo(g, 32, 36, 4.5); g.fillStyle = '#e0b030'; g.fillRect(24, 44, 3, 10); g.fillRect(38, 44, 8, 3); }),
    coroa: objeto(g => { g.fillStyle = '#e8b830'; g.beginPath(); g.moveTo(16, 50); g.lineTo(16, 28); g.lineTo(24, 38); g.lineTo(32, 22); g.lineTo(40, 38); g.lineTo(48, 28); g.lineTo(48, 50); g.fill(); g.fillStyle = '#d02020'; circulo(g, 32, 42, 4); g.fillStyle = '#2050a0'; circulo(g, 22, 44, 3); circulo(g, 42, 44, 3); g.fillStyle = '#fff6c0'; g.fillRect(18, 48, 28, 2); }),
    espada: objeto(g => { g.save(); g.translate(32, 36); g.rotate(-0.7); g.fillStyle = '#c8ccd4'; g.fillRect(-2, -26, 5, 30); g.fillStyle = '#fff'; g.fillRect(-1, -26, 1, 28); g.fillStyle = '#e0b030'; g.fillRect(-8, 4, 17, 4); g.fillStyle = '#6a3a18'; g.fillRect(-2, 8, 5, 10); g.restore(); }),
    arco: objeto(g => { g.strokeStyle = '#8a5222'; g.lineWidth = 4; g.beginPath(); g.arc(22, 38, 20, -1.1, 1.1); g.stroke(); g.strokeStyle = '#eee'; g.lineWidth = 1; linha(g, 31, 20, 31, 56); g.strokeStyle = '#c09060'; g.lineWidth = 2; linha(g, 18, 38, 48, 38); g.fillStyle = '#aaa'; g.beginPath(); g.moveTo(48, 34); g.lineTo(54, 38); g.lineTo(48, 42); g.fill(); }),
    cajado: objeto(g => { g.fillStyle = '#7a4a1c'; g.fillRect(30, 24, 4, 34); const gr = g.createRadialGradient(32, 18, 1, 32, 18, 9); gr.addColorStop(0, '#fff'); gr.addColorStop(0.4, '#ffcc30'); gr.addColorStop(1, 'rgba(255,90,0,0)'); g.fillStyle = gr; circulo(g, 32, 18, 9); g.fillStyle = '#e0b030'; g.fillRect(27, 24, 10, 3); }),
    pocao: objeto(g => { g.fillStyle = '#d02828'; circulo(g, 32, 44, 11); g.fillStyle = '#ffd0c0'; g.fillRect(28, 26, 8, 10); g.fillStyle = '#7a4a1c'; g.fillRect(28, 22, 8, 5); g.fillStyle = '#ff9090'; g.fillRect(26, 40, 3, 4); }),
    flechas: objeto(g => { g.strokeStyle = '#c09060'; g.lineWidth = 2; for (let i = -1; i <= 1; i++) linha(g, 32 + i * 5, 56, 32 + i * 7, 28); g.fillStyle = '#aaa'; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(28 + i * 7, 30); g.lineTo(32 + i * 7, 22); g.lineTo(36 + i * 7, 30); g.fill(); } g.fillStyle = '#7a4a1c'; g.fillRect(24, 44, 16, 5); }),
    cristais: objeto(g => { g.fillStyle = '#ffb020'; for (const [x, h] of [[26, 18], [32, 26], [38, 16]]) { g.beginPath(); g.moveTo(x - 4, 56); g.lineTo(x, 56 - h); g.lineTo(x + 4, 56); g.fill(); } g.fillStyle = '#fff4c0'; g.fillRect(31, 36, 2, 12); }),
    chave: objeto(g => { g.strokeStyle = '#e8b830'; g.lineWidth = 4; g.beginPath(); g.arc(24, 38, 7, 0, Math.PI * 2); g.stroke(); g.fillStyle = '#e8b830'; g.fillRect(30, 36, 20, 4); g.fillRect(44, 40, 3, 6); g.fillRect(38, 40, 3, 5); }),
  };
  function pedra(usada) {
    return sprite(g => {
      g.fillStyle = '#6e6258'; g.beginPath(); g.moveTo(16, 62); g.lineTo(16, 18); g.quadraticCurveTo(32, 2, 48, 18); g.lineTo(48, 62); g.fill();
      g.fillStyle = '#8a7c6e'; g.fillRect(18, 18, 4, 44);
      g.fillStyle = '#4a4038'; g.fillRect(12, 58, 40, 6);
      g.strokeStyle = 'rgba(30,20,10,0.6)'; g.lineWidth = 1;
      for (let y = 42; y < 56; y += 5) linha(g, 21, y, 43, y);
      g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = usada ? '#60d040' : '#ffd040'; g.fillText(usada ? '✓' : '?', 32, 27);
    });
  }
  const pedras = { ativa: pedra(false), usada: pedra(true) };
  const projeteis = {
    flecha: sprite(g => { g.fillStyle = '#c09060'; circulo(g, 32, 32, 6); g.fillStyle = '#ddd'; circulo(g, 32, 32, 3); }),
    fogo: sprite(g => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 20); gr.addColorStop(0, '#fff'); gr.addColorStop(0.3, '#ffd040'); gr.addColorStop(0.7, '#ff5010'); gr.addColorStop(1, 'rgba(255,40,0,0)'); g.fillStyle = gr; circulo(g, 32, 32, 20); }),
    raio: sprite(g => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 18); gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, '#9aff60'); gr.addColorStop(0.75, '#20a040'); gr.addColorStop(1, 'rgba(0,120,30,0)'); g.fillStyle = gr; circulo(g, 32, 32, 18); }),
  };

  const NOMES = {
    idolo: 'o Ídolo de Ouro', escaravelho: 'o Escaravelho Sagrado', amuleto: 'o Amuleto de Rubi',
    mascara: 'a Máscara Dourada', cetro: 'o Cetro do Rei', olho: 'o Olho de Hórus', coroa: 'a Coroa do Faraó',
  };
  const ARMAS = {
    adaga: { nome: 'Adaga', dano: 1, alcance: 1.25, espera: 0.42, cone: 0.45 },
    espada: { nome: 'Espada Antiga', dano: 2, alcance: 1.6, espera: 0.55, cone: 0.7 },
    arco: { nome: 'Arco', dano: 2, espera: 0.6, municao: 'flechas', tiro: 'flecha', veloc: 13 },
    cajado: { nome: 'Cajado do Sol', dano: 4, espera: 0.75, municao: 'cristais', tiro: 'fogo', veloc: 8 },
  };
  const ORDEM_ARMAS = ['adaga', 'espada', 'arco', 'cajado'];
  const MONSTROS = {
    s: { tipo: 'esq', vida: 3, veloc: 1.7, dano: 8, espera: 1.0, escala: 0.95 },
    m: { tipo: 'mum', vida: 6, veloc: 0.95, dano: 12, espera: 1.3, escala: 1.0 },
    B: { tipo: 'far', vida: 40, veloc: 0.85, dano: 18, espera: 1.4, escala: 1.45, chefe: true },
  };

  // ------------------------------------------------------------------ Som (feito na hora, sem arquivos)
  let ac = null, saida = null, somLigado = true, ruido = null;
  function iniciarSom() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    saida = ac.createGain(); saida.gain.value = 0.45; saida.connect(ac.destination);
    ruido = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function tom(f, dur, tipo = 'square', vol = 0.2, fim = null, atraso = 0) {
    if (!ac || !somLigado) return;
    const t = ac.currentTime + atraso;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t);
    if (fim) o.frequency.exponentialRampToValueAtTime(fim, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(saida); o.start(t); o.stop(t + dur + 0.02);
  }
  function chiado(dur, vol = 0.2, freq = 1000, tipo = 'bandpass', fim = null, atraso = 0) {
    if (!ac || !somLigado) return;
    const t = ac.currentTime + atraso;
    const s = ac.createBufferSource(); s.buffer = ruido;
    const f = ac.createBiquadFilter(); f.type = tipo; f.frequency.setValueAtTime(freq, t);
    if (fim) f.frequency.exponentialRampToValueAtTime(fim, t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(saida); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  const sons = {
    golpe: () => chiado(0.14, 0.3, 2400, 'bandpass', 600),
    acerto: () => { tom(160, 0.1, 'square', 0.15, 80); chiado(0.08, 0.25, 800, 'lowpass'); },
    flecha: () => { tom(700, 0.12, 'triangle', 0.2, 180); chiado(0.1, 0.12, 3000, 'highpass'); },
    fogo: () => { chiado(0.4, 0.3, 900, 'lowpass', 200); tom(220, 0.3, 'sawtooth', 0.08, 70); },
    raio: () => { tom(500, 0.35, 'sawtooth', 0.08, 120); chiado(0.3, 0.12, 1200, 'bandpass', 300); },
    ossos: () => { for (let i = 0; i < 5; i++) chiado(0.05, 0.25, 2500 + i * 300, 'bandpass', null, i * 0.06); },
    gemido: () => tom(180, 0.7, 'sawtooth', 0.09, 55),
    item: () => { tom(660, 0.1, 'sine', 0.2); tom(990, 0.14, 'sine', 0.2, null, 0.08); },
    tesouro: () => { [523, 659, 784, 1047].forEach((f, i) => tom(f, 0.22, 'triangle', 0.2, null, i * 0.09)); },
    dor: () => { tom(140, 0.22, 'square', 0.18, 60); },
    porta: () => { chiado(0.6, 0.35, 300, 'lowpass', 120); tom(70, 0.5, 'triangle', 0.15, 40); },
    vazio: () => tom(120, 0.08, 'square', 0.1),
    portal: () => { tom(200, 0.9, 'sine', 0.2, 1200); tom(300, 0.9, 'triangle', 0.1, 1800); },
    alerta: () => tom(90, 0.4, 'sawtooth', 0.1, 140),
    vitoria: () => { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tom(f, 0.3, 'triangle', 0.2, null, i * 0.15)); },
  };

  // ------------------------------------------------------------------ Estado do jogo
  let estado = 'inicio'; // inicio, fase, jogando, pausa, derrota, vitoria
  let nivelAtual = 0, mapa = [], mapaW = 0, mapaH = 0, visto = [];
  let monstros = [], itens = [], tiros = [], pedrasQuiz = [];
  let quizAtual = null, filaPerguntas = [], quizCertos = 0, quizFeitos = 0, quizCertosNivel = 0;
  let def = null, nevR = 0, nevG = 0, nevB = 0;
  const J = { x: 0, y: 0, a: 0, vida: 100, arma: 'adaga', tem: {}, mun: {}, chave: false, artefatos: 0, precisa: 0, espera: 0, anim: 0, passo: 0, dor: 0 };
  let guardado = null; // como o jogador estava no começo da fase
  let tempoTotal = 0, derrotados = 0, artefatosTotal = 0;
  let avisoTempo = 0, avisoCooldown = 0, mostrarMapa = !matchMedia('(pointer: coarse)').matches;
  let chefeChamouAjuda = false;

  const TILE = { '#': 1, M: 2, T: 3, G: 4, D: 5, L: 6, E: 7, S: 8 };

  function inventarioInicial() {
    J.vida = 100; J.arma = 'adaga';
    J.tem = { adaga: true, espada: false, arco: false, cajado: false };
    J.mun = { flechas: 0, cristais: 0 };
    tempoTotal = 0; derrotados = 0; artefatosTotal = 0; quizCertos = 0; quizFeitos = 0;
  }
  function guardarInventario() {
    guardado = { vida: Math.max(J.vida, 60), arma: J.arma, tem: { ...J.tem }, mun: { ...J.mun }, derrotados, artefatosTotal, quizCertos, quizFeitos };
  }
  function restaurarInventario() {
    J.vida = guardado.vida; J.arma = guardado.arma; J.tem = { ...guardado.tem }; J.mun = { ...guardado.mun };
    derrotados = guardado.derrotados; artefatosTotal = guardado.artefatosTotal;
    quizCertos = guardado.quizCertos; quizFeitos = guardado.quizFeitos;
  }

  function carregarNivel(i) {
    nivelAtual = i; def = NIVEIS[i];
    [nevR, nevG, nevB] = def.nevoa;
    mapaH = def.mapa.length; mapaW = def.mapa[0].length;
    mapa = []; visto = []; monstros = []; itens = []; tiros = []; pedrasQuiz = [];
    let ia = 0, iw = 0;
    J.chave = false; J.artefatos = 0; J.precisa = def.artefatos.length; chefeChamouAjuda = false;
    for (let y = 0; y < mapaH; y++) {
      mapa.push(new Uint8Array(mapaW)); visto.push(new Uint8Array(mapaW));
      for (let x = 0; x < mapaW; x++) {
        const ch = def.mapa[y][x];
        const cx = x + 0.5, cy = y + 0.5;
        if (TILE[ch]) mapa[y][x] = TILE[ch];
        else if (ch === '@') { J.x = cx; J.y = cy; J.a = def.angulo; }
        else if (MONSTROS[ch]) {
          const m = MONSTROS[ch];
          monstros.push({ ...m, x: cx, y: cy, vidaMax: m.vida, acordado: false, cd: 0.5 + Math.random(), anim: Math.random() * 4, golpe: 0, brilho: 0, morrendo: 0 });
          if (m.chefe) J.precisa++;
        }
        else if (ch === 'a') itens.push({ x: cx, y: cy, tipo: 'artefato', nome: def.artefatos[ia++] });
        else if (ch === 'w') itens.push({ x: cx, y: cy, tipo: 'arma', nome: def.armas[iw++] });
        else if (ch === 'h') itens.push({ x: cx, y: cy, tipo: 'pocao', nome: 'pocao' });
        else if (ch === 'f') itens.push({ x: cx, y: cy, tipo: 'flechas', nome: 'flechas' });
        else if (ch === 'c') itens.push({ x: cx, y: cy, tipo: 'cristais', nome: 'cristais' });
        else if (ch === 'Q') pedrasQuiz.push({ x: cx, y: cy, usada: false, pronta: true, espera: 0 });
        else if (ch === 'k') itens.push({ x: cx, y: cy, tipo: 'chave', nome: 'chave' });
      }
    }
    J.espera = 0; J.anim = 0; J.dor = 0;
  }

  // ------------------------------------------------------------------ Mundo
  const solido = (x, y) => {
    const mx = x | 0, my = y | 0;
    if (mx < 0 || my < 0 || mx >= mapaW || my >= mapaH) return true;
    return mapa[my][mx] > 0;
  };
  function livre(x, y, r) {
    return !solido(x - r, y - r) && !solido(x + r, y - r) && !solido(x - r, y + r) && !solido(x + r, y + r);
  }
  function enxerga(x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy), n = Math.ceil(d / 0.15);
    for (let i = 1; i < n; i++) if (solido(x1 + dx * i / n, y1 + dy * i / n)) return false;
    return true;
  }
  function avisar(txt, seg = 2.2) {
    const el = document.getElementById('aviso');
    el.textContent = txt; el.style.opacity = 1; avisoTempo = seg;
  }

  // ------------------------------------------------------------------ Controles
  const teclas = {};
  let mouseDX = 0, toqueGiro = 0, joyX = 0, joyY = 0, atacarSegurado = false, usouToque = false;

  addEventListener('keydown', e => {
    teclas[e.code] = true;
    if (estado === 'jogando') {
      if (e.code === 'Space') { atacarSegurado = true; e.preventDefault(); }
      if (/^Digit[1-4]$/.test(e.code)) escolherArma(ORDEM_ARMAS[+e.code.slice(5) - 1]);
      if (e.code === 'KeyQ' || e.code === 'Tab') { trocarArma(); e.preventDefault(); }
      if (e.code === 'KeyM') alternarMapa();
      if (e.code === 'KeyP' || e.code === 'Escape') pausar();
    } else if (estado === 'pausa' && (e.code === 'KeyP')) continuar();
    else if (estado === 'quiz') {
      if (/^(Digit|Numpad)[1-3]$/.test(e.code)) responder(+e.code.slice(-1) - 1);
      if (e.code === 'Enter' || e.code === 'Space') { fecharQuiz(); e.preventDefault(); }
    }
  });
  addEventListener('keyup', e => { teclas[e.code] = false; if (e.code === 'Space') atacarSegurado = false; });

  cv.addEventListener('mousedown', e => {
    if (estado !== 'jogando' || usouToque) return;
    if (document.pointerLockElement !== cv) travarMouse();
    if (e.button === 0) atacarSegurado = true;
  });
  addEventListener('mouseup', () => { if (!usouToque) atacarSegurado = false; });
  addEventListener('mousemove', e => { if (document.pointerLockElement === cv) mouseDX += e.movementX; });
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement && estado === 'jogando') pausar();
  });

  // Toque: lado esquerdo = controle de andar; lado direito = olhar
  const joyBase = document.getElementById('joy-base'), joyPino = document.getElementById('joy-pino');
  let joyId = null, joyCX = 0, joyCY = 0, olharId = null, olharX = 0;
  const camadaToque = document.getElementById('toque');
  function ativarToque() {
    if (usouToque) return;
    usouToque = true; mostrarMapa = false;
    atualizarVisibilidade();
  }
  addEventListener('touchstart', ativarToque, { passive: true });
  camadaToque.addEventListener('touchstart', e => {
    e.preventDefault(); iniciarSom();
    for (const t of e.changedTouches) {
      if (t.clientX < innerWidth / 2 && joyId === null) {
        joyId = t.identifier; joyCX = t.clientX; joyCY = t.clientY;
        joyBase.style.left = (joyCX - 60) + 'px'; joyBase.style.top = (joyCY - 60) + 'px'; joyBase.style.bottom = 'auto';
      } else if (olharId === null) { olharId = t.identifier; olharX = t.clientX; }
    }
  }, { passive: false });
  camadaToque.addEventListener('touchmove', e => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) {
        let dx = t.clientX - joyCX, dy = t.clientY - joyCY;
        const d = Math.hypot(dx, dy), max = 50;
        if (d > max) { dx *= max / d; dy *= max / d; }
        joyX = dx / max; joyY = dy / max;
        joyPino.style.transform = `translate(${dx}px,${dy}px)`;
      } else if (t.identifier === olharId) { toqueGiro += t.clientX - olharX; olharX = t.clientX; }
    }
  }, { passive: false });
  const fimToque = e => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) {
        joyId = null; joyX = joyY = 0; joyPino.style.transform = '';
        joyBase.style.left = ''; joyBase.style.top = ''; joyBase.style.bottom = '';
      }
      if (t.identifier === olharId) olharId = null;
    }
  };
  camadaToque.addEventListener('touchend', fimToque);
  camadaToque.addEventListener('touchcancel', fimToque);

  const btnAtacar = document.getElementById('btn-atacar');
  btnAtacar.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); iniciarSom(); atacarSegurado = true; }, { passive: false });
  btnAtacar.addEventListener('touchend', e => { e.preventDefault(); atacarSegurado = false; });
  btnAtacar.addEventListener('click', () => { if (!usouToque) atacar(); });
  const btnTrocar = document.getElementById('btn-trocar-arma');
  btnTrocar.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); trocarArma(); }, { passive: false });
  btnTrocar.addEventListener('click', () => { if (!usouToque) trocarArma(); });

  function escolherArma(n) {
    if (!n || !J.tem[n] || J.arma === n) return;
    J.arma = n; J.anim = 0; sons.item();
  }
  function trocarArma() {
    if (estado !== 'jogando') return;
    let i = ORDEM_ARMAS.indexOf(J.arma);
    for (let k = 0; k < 4; k++) { i = (i + 1) % 4; if (J.tem[ORDEM_ARMAS[i]]) { escolherArma(ORDEM_ARMAS[i]); return; } }
  }
  function alternarMapa() { mostrarMapa = !mostrarMapa; atualizarVisibilidade(); }

  // ------------------------------------------------------------------ Ações
  function atacar() {
    if (estado !== 'jogando' || J.espera > 0) return;
    const A = ARMAS[J.arma];
    if (A.municao) {
      if (J.mun[A.municao] <= 0) {
        sons.vazio(); avisar(A.municao === 'flechas' ? 'Acabaram as flechas!' : 'Acabaram os cristais!', 1.4);
        J.arma = J.tem.espada ? 'espada' : 'adaga'; J.espera = 0.3; return;
      }
      J.mun[A.municao]--;
      const dx = Math.cos(J.a), dy = Math.sin(J.a);
      tiros.push({ x: J.x + dx * 0.3, y: J.y + dy * 0.3, dx, dy, v: A.veloc, dano: A.dano, meu: true, tipo: A.tiro, vida: 3 });
      sons[A.tiro === 'fogo' ? 'fogo' : 'flecha']();
    } else {
      sons.golpe();
      let acertou = false;
      for (const m of monstros) {
        if (m.morrendo) continue;
        const dx = m.x - J.x, dy = m.y - J.y, d = Math.hypot(dx, dy);
        if (d > A.alcance + (m.chefe ? 0.3 : 0)) continue;
        let ang = Math.atan2(dy, dx) - J.a;
        ang = Math.atan2(Math.sin(ang), Math.cos(ang));
        if (Math.abs(ang) > A.cone) continue;
        ferir(m, A.dano, dx / d, dy / d); acertou = true;
      }
      if (acertou) sons.acerto();
    }
    J.espera = A.espera; J.anim = A.espera;
  }

  function ferir(m, dano, nx, ny) {
    m.vida -= dano; m.brilho = 0.15; m.acordado = true;
    if (!m.chefe) { const kx = m.x + nx * 0.25, ky = m.y + ny * 0.25; if (livre(kx, ky, 0.3)) { m.x = kx; m.y = ky; } }
    if (m.vida <= 0) {
      m.morrendo = 0.001; derrotados++;
      if (m.tipo === 'esq') sons.ossos(); else sons.gemido();
      if (m.chefe) {
        itens.push({ x: m.x, y: m.y, tipo: 'artefato', nome: 'coroa' });
        avisar('O Faraó Múmia virou pó! Pegue a Coroa!', 3);
        sons.vitoria();
      } else if (m.tipo === 'mum' && Math.random() < 0.5) {
        itens.push({ x: m.x, y: m.y, tipo: 'pocao', nome: 'pocao' });
      }
    } else if (m.chefe && !chefeChamouAjuda && m.vida <= m.vidaMax / 2) {
      chefeChamouAjuda = true; avisar('O Faraó chamou seus esqueletos!', 2.5); sons.alerta();
      for (const [ox, oy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) {
        const x = (m.x | 0) + ox + 0.5, y = (m.y | 0) + oy + 0.5;
        if (livre(x, y, 0.3) && Math.hypot(x - J.x, y - J.y) > 2) monstros.push({ ...MONSTROS.s, x, y, vidaMax: 3, acordado: true, cd: 1, anim: 0, golpe: 0, brilho: 0, morrendo: 0 });
      }
    }
  }

  function machucarJogador(dano) {
    J.vida -= dano; J.dor = 0.4; sons.dor();
    if (J.vida <= 0) { J.vida = 0; perder(); }
  }

  function pegar(it) {
    if (it.tipo === 'artefato') {
      J.artefatos++; artefatosTotal++; sons.tesouro();
      const falta = J.precisa - J.artefatos;
      avisar(`Você achou ${NOMES[it.nome]}!` + (falta > 0 ? ` Faltam ${falta}.` : ' Agora vá ao portal azul!'), 2.8);
    } else if (it.tipo === 'arma') {
      J.tem[it.nome] = true; J.arma = it.nome; sons.tesouro();
      if (it.nome === 'arco') J.mun.flechas += 12;
      if (it.nome === 'cajado') J.mun.cristais += 8;
      avisar(`Você pegou: ${ARMAS[it.nome].nome}!`, 2.5);
    } else if (it.tipo === 'pocao') {
      if (J.vida >= 100) return false;
      J.vida = Math.min(100, J.vida + 30); sons.item(); avisar('+30 de vida', 1.2);
    } else if (it.tipo === 'flechas') { J.mun.flechas += 8; sons.item(); avisar('+8 flechas', 1.2); }
    else if (it.tipo === 'cristais') { J.mun.cristais += 5; sons.item(); avisar('+5 cristais do sol', 1.2); }
    else if (it.tipo === 'chave') { J.chave = true; sons.tesouro(); avisar('Você pegou a Chave do Templo!', 2.5); }
    return true;
  }

  // ------------------------------------------------------------------ Atualização
  function atualizar(dt) {
    tempoTotal += dt;
    // virar
    let giro = 0;
    if (teclas.ArrowLeft) giro -= 2.6 * dt;
    if (teclas.ArrowRight) giro += 2.6 * dt;
    giro += mouseDX * 0.0028 + toqueGiro * 0.009 + joyX * 2.4 * dt;
    mouseDX = 0; toqueGiro = 0;
    J.a += giro;
    // andar
    const fx = Math.cos(J.a), fy = Math.sin(J.a);
    let fr = 0, lado = 0;
    if (teclas.KeyW || teclas.ArrowUp) fr += 1;
    if (teclas.KeyS || teclas.ArrowDown) fr -= 1;
    if (teclas.KeyD) lado += 1;
    if (teclas.KeyA) lado -= 1;
    if (Math.abs(joyY) > 0.15) fr -= joyY;
    const len = Math.hypot(fr, lado);
    if (len > 1) { fr /= len; lado /= len; }
    const vel = 3.1 * dt;
    const mx = (fx * fr - fy * lado) * vel, my = (fy * fr + fx * lado) * vel;
    if (livre(J.x + mx, J.y, 0.25)) J.x += mx;
    if (livre(J.x, J.y + my, 0.25)) J.y += my;
    const andou = Math.hypot(mx, my);
    J.passo += andou * 2.6;

    // portas e portal
    const px = J.x | 0, py = J.y | 0;
    for (let y = py - 1; y <= py + 1; y++) for (let x = px - 1; x <= px + 1; x++) {
      if (x < 0 || y < 0 || x >= mapaW || y >= mapaH) continue;
      const t = mapa[y][x], d = Math.hypot(x + 0.5 - J.x, y + 0.5 - J.y);
      if (t === 5 && d < 1.3) { mapa[y][x] = 0; sons.porta(); }
      else if (t === 6 && d < 1.3) {
        if (J.chave) { mapa[y][x] = 0; J.chave = false; sons.porta(); avisar('A chave abriu a porta dourada!'); }
        else if (avisoCooldown <= 0) { avisar('Esta porta está trancada. Ache a Chave do Templo!'); avisoCooldown = 3; }
      } else if (t === 7 && d < 1.35) {
        if (J.artefatos >= J.precisa) { proximoNivel(); return; }
        else if (avisoCooldown <= 0) {
          const f = J.precisa - J.artefatos;
          avisar(def.artefatos.length ? `O portal precisa de todos os artefatos. Faltam ${f}!` : 'O portal só abre com a Coroa do Faraó!');
          avisoCooldown = 3;
        }
      }
    }

    // ataque
    J.espera = Math.max(0, J.espera - dt);
    J.anim = Math.max(0, J.anim - dt);
    if (atacarSegurado) atacar();

    // Pedras das Perguntas
    for (const q of pedrasQuiz) {
      if (q.usada) continue;
      const d = Math.hypot(q.x - J.x, q.y - J.y);
      if (q.pronta && d < 0.8) { abrirQuiz(q); return; }
      if (!q.pronta) { q.espera -= dt; if (q.espera <= 0 && d > 1.6) q.pronta = true; }
    }

    // itens
    for (let i = itens.length - 1; i >= 0; i--) {
      const it = itens[i];
      if (Math.hypot(it.x - J.x, it.y - J.y) < 0.55 && pegar(it)) itens.splice(i, 1);
    }

    // monstros
    for (const m of monstros) {
      m.brilho = Math.max(0, m.brilho - dt);
      if (m.morrendo) { m.morrendo += dt; continue; }
      const dx = J.x - m.x, dy = J.y - m.y, d = Math.hypot(dx, dy);
      if (!m.acordado && (d < 2.5 || (d < 11 && enxerga(m.x, m.y, J.x, J.y)))) {
        m.acordado = true; if (m.tipo !== 'esq') sons.alerta();
      }
      if (!m.acordado) continue;
      m.cd -= dt; m.golpe = Math.max(0, m.golpe - dt);
      const vePlayer = d < 14 && enxerga(m.x, m.y, J.x, J.y);
      if (m.chefe && vePlayer && d > 1.6 && m.cd <= 0) {
        const vx = dx / d, vy = dy / d;
        tiros.push({ x: m.x + vx * 0.5, y: m.y + vy * 0.5, dx: vx, dy: vy, v: 5, dano: 14, meu: false, tipo: 'raio', vida: 4 });
        sons.raio(); m.golpe = 0.35;
        m.cd = m.vida < m.vidaMax / 2 ? 1.3 : 2.0;
      }
      if (d < 0.9 + (m.chefe ? 0.3 : 0)) {
        if (m.cd <= 0) { machucarJogador(m.dano); m.cd = m.espera; m.golpe = 0.3; if (estado !== 'jogando') return; }
      } else {
        const v = m.veloc * dt;
        const ux = dx / d * v, uy = dy / d * v;
        const r = m.chefe ? 0.4 : 0.3;
        let moveu = false;
        if (livre(m.x + ux, m.y, r)) { m.x += ux; moveu = true; }
        if (livre(m.x, m.y + uy, r)) { m.y += uy; moveu = true; }
        if (moveu) m.anim += v * 3;
      }
    }
    // monstros não se empilham
    for (let i = 0; i < monstros.length; i++) for (let k = i + 1; k < monstros.length; k++) {
      const a = monstros[i], b = monstros[k];
      if (a.morrendo || b.morrendo) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d > 0 && d < 0.55) {
        const p = (0.55 - d) / 2, nx = dx / d * p, ny = dy / d * p;
        if (livre(a.x - nx, a.y - ny, 0.3)) { a.x -= nx; a.y -= ny; }
        if (livre(b.x + nx, b.y + ny, 0.3)) { b.x += nx; b.y += ny; }
      }
    }
    monstros = monstros.filter(m => !m.morrendo || m.morrendo < 1.2);

    // tiros
    for (let i = tiros.length - 1; i >= 0; i--) {
      const t = tiros[i];
      t.x += t.dx * t.v * dt; t.y += t.dy * t.v * dt; t.vida -= dt;
      let fim = t.vida <= 0 || solido(t.x, t.y);
      if (!fim && t.meu) {
        for (const m of monstros) {
          if (m.morrendo) continue;
          if (Math.hypot(m.x - t.x, m.y - t.y) < (m.chefe ? 0.6 : 0.4)) { ferir(m, t.dano, t.dx, t.dy); sons.acerto(); fim = true; break; }
        }
      } else if (!fim && Math.hypot(J.x - t.x, J.y - t.y) < 0.35) {
        machucarJogador(t.dano); fim = true;
        if (estado !== 'jogando') return;
      }
      if (fim) tiros.splice(i, 1);
    }

    J.dor = Math.max(0, J.dor - dt);
    avisoCooldown -= dt;
    if (avisoTempo > 0) { avisoTempo -= dt; if (avisoTempo <= 0) document.getElementById('aviso').style.opacity = 0; }
  }

  // ------------------------------------------------------------------ Desenho 3D
  function sombra(c, s) {
    const i = 256 - s;
    return 0xff000000 |
      (((((c >> 16) & 255) * s + nevB * i) >> 8) << 16) |
      (((((c >> 8) & 255) * s + nevG * i) >> 8) << 8) |
      ((((c & 255) * s + nevR * i) >> 8));
  }
  const luz = d => { const s = 256 - d * def.escurece; return s < 18 ? 18 : s > 256 ? 256 : s | 0; };
  const skyU = new Int32Array(600);

  function desenhar(tempo) {
    const dirX = Math.cos(J.a), dirY = Math.sin(J.a);
    const plX = -dirY * PLANE, plY = dirX * PLANE;
    const balanço = Math.sin(J.passo) * 1.6 * (H / 200);
    const hor = Math.round(H / 2 + balanço);
    const chao = chaos[def.chao];

    // chão e teto
    const rx0 = dirX - plX, ry0 = dirY - plY, rx1 = dirX + plX, ry1 = dirY + plY;
    const maxP = Math.max(hor, H - hor);
    for (let p = 1; p <= maxP; p++) {
      const yChao = hor + p, yTeto = hor - p;
      const dist = PROJ * 0.5 / p;
      const s = luz(dist);
      const sx = dist * (rx1 - rx0) / W, sy = dist * (ry1 - ry0) / W;
      let fx = J.x + dist * rx0, fy = J.y + dist * ry0;
      const temChao = yChao < H, temTeto = !def.ceu && yTeto >= 0;
      const oc = yChao * W, ot = yTeto * W;
      for (let x = 0; x < W; x++) {
        const t = (((fy * 64) & 63) << 6) | ((fx * 64) & 63);
        fx += sx; fy += sy;
        if (temChao) buf[oc + x] = sombra(chao[t], s);
        if (temTeto) buf[ot + x] = sombra(teto[t], s);
      }
    }
    if (def.ceu) {
      for (let x = 0; x < W; x++) {
        const ang = J.a + Math.atan((2 * x / W - 1) * PLANE);
        skyU[x] = ((((ang / (Math.PI * 2)) * CEU_L * 2) % CEU_L) + CEU_L) % CEU_L | 0;
      }
      for (let y = 0; y < hor && y < H; y++) {
        const v = Math.min(CEU_A - 1, ((y + (H / 2 - hor)) / (H / 2) * CEU_A) | 0);
        const vv = v < 0 ? 0 : v;
        const o = y * W, ov = vv * CEU_L;
        for (let x = 0; x < W; x++) buf[o + x] = ceu[ov + skyU[x]];
      }
    }
    if (hor >= 0 && hor < H) { const o = hor * W, c = 0xff000000 | (nevB << 16) | (nevG << 8) | nevR; for (let x = 0; x < W; x++) buf[o + x] = def.ceu ? buf[o + x] : c; }

    // paredes
    const desl = (tempo * 0.02) | 0;
    for (let x = 0; x < W; x++) {
      const camX = 2 * x / W - 1;
      const rdx = dirX + plX * camX, rdy = dirY + plY * camX;
      let mx = J.x | 0, my = J.y | 0;
      const ddx = Math.abs(1 / rdx), ddy = Math.abs(1 / rdy);
      const stX = rdx < 0 ? -1 : 1, stY = rdy < 0 ? -1 : 1;
      let sdx = rdx < 0 ? (J.x - mx) * ddx : (mx + 1 - J.x) * ddx;
      let sdy = rdy < 0 ? (J.y - my) * ddy : (my + 1 - J.y) * ddy;
      let lado = 0, t = 0;
      for (let n = 0; n < 64; n++) {
        if (sdx < sdy) { sdx += ddx; mx += stX; lado = 0; } else { sdy += ddy; my += stY; lado = 1; }
        if (mx < 0 || my < 0 || mx >= mapaW || my >= mapaH) { t = 1; break; }
        visto[my][mx] = 1;
        t = mapa[my][mx];
        if (t > 0) break;
      }
      const perp = Math.max(0.05, lado === 0 ? sdx - ddx : sdy - ddy);
      let wx = lado === 0 ? J.y + perp * rdy : J.x + perp * rdx;
      wx -= Math.floor(wx);
      let tx = (wx * 64) | 0;
      if (lado === 0 && rdx > 0) tx = 63 - tx;
      if (lado === 1 && rdy < 0) tx = 63 - tx;
      const brilhante = t === 7;
      if (brilhante) tx = (tx + desl) & 63;
      const altura = PROJ / perp, topo = hor - altura / 2;
      const y0 = Math.max(0, Math.ceil(topo)), y1 = Math.min(H, Math.ceil(topo + altura));
      const passo = 64 / altura;
      let tp = (y0 - topo) * passo;
      let s = brilhante ? 256 : luz(perp);
      if (lado === 1 && !brilhante) s = (s * 0.78) | 0;
      const T = tex[t] || tex[1];
      for (let y = y0; y < y1; y++) {
        buf[y * W + x] = sombra(T[((tp & 63) << 6) | tx], s);
        tp += passo;
      }
      zbuf[x] = perp;
    }

    // objetos e monstros
    const invDet = 1 / (plX * dirY - dirX * plY);
    const lista = [];
    for (const m of monstros) {
      const fr = m.golpe > 0 ? 2 : ((m.anim | 0) & 1);
      lista.push({ x: m.x, y: m.y, pix: desenhos[m.tipo][fr], esc: m.escala, ergue: m.morrendo ? -m.morrendo * 0.3 : 0, brilho: m.brilho > 0, some: m.morrendo ? 1 - m.morrendo / 1.2 : 1 });
    }
    for (const it of itens) {
      const pix = it.tipo === 'artefato' || it.tipo === 'arma' ? icones[it.nome] : icones[it.nome];
      lista.push({ x: it.x, y: it.y, pix, esc: 0.5, ergue: 0.05 + Math.sin(tempo * 0.004 + it.x) * 0.04, cheio: it.tipo === 'artefato' });
    }
    for (const q of pedrasQuiz) lista.push({ x: q.x, y: q.y, pix: q.usada ? pedras.usada : pedras.ativa, esc: 0.75, ergue: 0, cheio: false });
    for (const t of tiros) lista.push({ x: t.x, y: t.y, pix: projeteis[t.tipo], esc: t.tipo === 'flecha' ? 0.18 : 0.35, ergue: 0.3, cheio: true });
    for (const o of lista) {
      const sx = o.x - J.x, sy = o.y - J.y;
      o.tx = invDet * (dirY * sx - dirX * sy);
      o.ty = invDet * (-plY * sx + plX * sy);
    }
    lista.sort((a, b) => b.ty - a.ty);
    for (const o of lista) {
      if (o.ty < 0.15) continue;
      const cx = (W / 2) * (1 + o.tx / o.ty);
      const tam = PROJ * o.esc / o.ty;
      const base = hor + PROJ * 0.5 / o.ty - PROJ * o.ergue / o.ty;
      const topo = base - tam, esq = cx - tam / 2;
      const x0 = Math.max(0, Math.floor(esq)), x1 = Math.min(W, Math.ceil(esq + tam));
      const y0 = Math.max(0, Math.floor(topo)), y1 = Math.min(H, Math.ceil(base));
      if (x0 >= x1 || y0 >= y1) continue;
      const s = o.cheio ? 256 : luz(o.ty);
      const lim = (o.some === undefined ? 1 : o.some) * 16;
      for (let x = x0; x < x1; x++) {
        if (o.ty >= zbuf[x]) continue;
        const u = Math.min(63, ((x - esq) / tam * 64) | 0);
        for (let y = y0; y < y1; y++) {
          const v = Math.min(63, ((y - topo) / tam * 64) | 0);
          let c = o.pix[(v << 6) | u];
          if ((c >>> 24) < 128) continue;
          if (lim < 16 && ((x * 7 + y * 13) & 15) >= lim) continue;
          if (o.brilho) c = 0xff5050ff;
          buf[y * W + x] = sombra(c, s);
        }
      }
    }

    ctx.putImageData(img, 0, 0);
    desenharArma(tempo);
  }

  // A arma na mão do jogador
  function desenharArma(tempo) {
    const k = Math.min(W, H) / 200;
    const A = ARMAS[J.arma];
    const fase = J.anim > 0 ? 1 - J.anim / A.espera : 1; // 0 = começo do golpe
    const bx = Math.cos(J.passo * 0.5) * 4 * k, by = Math.abs(Math.sin(J.passo * 0.5)) * 4 * k;
    ctx.save();
    if (J.arma === 'adaga' || J.arma === 'espada') {
      const golpe = J.anim > 0 ? Math.sin(fase * Math.PI) : 0;
      ctx.translate(W * 0.66 + bx - golpe * 50 * k, H + by + 10 * k - golpe * 10 * k);
      ctx.scale(k, k);
      ctx.rotate(-0.25 - golpe * 1.1);
      const comp = J.arma === 'espada' ? 115 : 70;
      ctx.fillStyle = '#6a3a18'; ctx.fillRect(-6, -10, 12, 30);
      ctx.fillStyle = '#e0b030'; ctx.fillRect(-18, -16, 36, 8);
      ctx.fillStyle = J.arma === 'espada' ? '#b8bcc4' : '#a8acb4';
      ctx.beginPath(); ctx.moveTo(-8, -16); ctx.lineTo(8, -16); ctx.lineTo(4, -16 - comp); ctx.lineTo(0, -26 - comp); ctx.lineTo(-4, -16 - comp); ctx.fill();
      ctx.fillStyle = '#eef0f4'; ctx.fillRect(-1, -14 - comp, 2, comp - 4);
      ctx.fillStyle = '#c88a5a'; ctx.fillRect(-12, 6, 24, 20);
    } else if (J.arma === 'arco') {
      const puxa = J.anim > 0 ? Math.max(0, 1 - fase * 3) : 0;
      ctx.translate(W * 0.5 + bx, H * 0.86 + by);
      ctx.scale(k, k);
      ctx.strokeStyle = '#8a5222'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(0, 30, 70, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      const ex1 = Math.cos(Math.PI * 1.15) * 70, ey = 30 + Math.sin(Math.PI * 1.15) * 70;
      const corda = 10 + (1 - puxa) * 22;
      ctx.strokeStyle = '#eee'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(ex1, ey); ctx.lineTo(0, corda); ctx.lineTo(-ex1, ey); ctx.stroke();
      if (J.mun.flechas > 0 && J.espera < 0.25) {
        ctx.strokeStyle = '#c09060'; ctx.lineWidth = 3; linha(ctx, 0, corda, 0, -60);
        ctx.fillStyle = '#aaa'; ctx.beginPath(); ctx.moveTo(-5, -58); ctx.lineTo(0, -72); ctx.lineTo(5, -58); ctx.fill();
      }
      ctx.fillStyle = '#c88a5a'; ctx.fillRect(-8, 20, 16, 24);
    } else if (J.arma === 'cajado') {
      const flash = J.anim > 0 ? 1 - fase : 0;
      ctx.translate(W * 0.68 + bx, H + by - flash * 12 * k);
      ctx.scale(k, k);
      ctx.fillStyle = '#7a4a1c'; ctx.fillRect(-5, -90, 10, 110);
      ctx.fillStyle = '#e0b030'; ctx.fillRect(-12, -92, 24, 8);
      const r = 16 + flash * 14 + Math.sin(tempo * 0.01) * 2;
      const gr = ctx.createRadialGradient(0, -106, 2, 0, -106, r);
      gr.addColorStop(0, '#fff'); gr.addColorStop(0.4, '#ffcc30'); gr.addColorStop(1, 'rgba(255,80,0,0)');
      ctx.fillStyle = gr; circulo(ctx, 0, -106, r);
      ctx.fillStyle = '#c88a5a'; ctx.fillRect(-10, -30, 20, 22);
    }
    ctx.restore();
  }

  // Mapa pequeno do canto
  const mctx = document.getElementById('mapa').getContext('2d');
  function desenharMapa() {
    if (!mostrarMapa) return;
    const tam = 120, c = Math.floor(tam / Math.max(mapaW, mapaH));
    mctx.fillStyle = 'rgba(10,6,2,0.85)'; mctx.fillRect(0, 0, tam, tam);
    for (let y = 0; y < mapaH; y++) for (let x = 0; x < mapaW; x++) {
      if (!visto[y][x]) continue;
      const t = mapa[y][x];
      mctx.fillStyle = t === 0 ? '#4a3a26' : t === 7 ? '#40e0ff' : t === 5 || t === 6 ? '#c08030' : '#b89a64';
      mctx.fillRect(x * c, y * c, c, c);
    }
    mctx.fillStyle = '#ff4030';
    mctx.beginPath(); mctx.arc(J.x * c, J.y * c, Math.max(2, c * 0.4), 0, Math.PI * 2); mctx.fill();
    mctx.strokeStyle = '#ff4030'; mctx.lineWidth = 1.5;
    linha(mctx, J.x * c, J.y * c, (J.x + Math.cos(J.a) * 1.5) * c, (J.y + Math.sin(J.a) * 1.5) * c);
  }

  // Painel de informações
  let hudAntes = '';
  function atualizarHud() {
    const A = ARMAS[J.arma];
    const mun = A.municao ? (A.municao === 'flechas' ? `🏹 ${J.mun.flechas}` : `🔥 ${J.mun.cristais}`) : '';
    const chave = J.chave ? 1 : 0;
    const txt = `${J.vida | 0}|${A.nome}|${mun}|${J.artefatos}/${J.precisa}|${chave}`;
    if (txt === hudAntes) return;
    hudAntes = txt;
    document.getElementById('barra-vida').style.width = Math.max(0, J.vida) + '%';
    document.getElementById('nome-arma').textContent = A.nome;
    document.getElementById('municao').textContent = mun;
    document.getElementById('artefatos').textContent = `🏺 ${J.artefatos}/${J.precisa}`;
    document.getElementById('chave').classList.toggle('escondido', !J.chave);
  }

  // ------------------------------------------------------------------ Pedras das Perguntas
  function embaralhar(a) { for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; }
  function proximaPergunta() {
    if (!filaPerguntas.length) filaPerguntas = embaralhar(PERGUNTAS.map((_, i) => i));
    const p = PERGUNTAS[filaPerguntas.pop()];
    return { texto: p[0], certa: p[1], opcoes: embaralhar(p.slice(1)) };
  }
  const botoesResp = [1, 2, 3].map(n => document.getElementById('btn-resposta-' + n));
  function abrirQuiz(q) {
    const p = proximaPergunta();
    quizAtual = { pedra: q, p, respondida: false };
    document.getElementById('quiz-pergunta').textContent = p.texto;
    botoesResp.forEach((b, i) => { b.textContent = `${i + 1}) ${p.opcoes[i]}`; b.disabled = false; b.className = 'resposta'; });
    document.getElementById('quiz-resultado').classList.add('escondido');
    document.getElementById('btn-quiz-continuar').classList.add('escondido');
    document.getElementById('quiz-dica').classList.remove('escondido');
    sons.alerta();
    mudarEstado('quiz', 'tela-quiz');
  }
  function responder(i) {
    if (estado !== 'quiz' || !quizAtual || quizAtual.respondida) return;
    const { pedra: q, p } = quizAtual;
    quizAtual.respondida = true; quizFeitos++;
    const acertou = p.opcoes[i] === p.certa;
    botoesResp.forEach((b, k) => { b.disabled = true; if (p.opcoes[k] === p.certa) b.classList.add('certa'); else if (k === i) b.classList.add('errada'); });
    let txt;
    if (acertou) {
      quizCertos++; q.usada = true; sons.tesouro();
      let abriu = false;
      for (let y = 0; y < mapaH; y++) for (let x = 0; x < mapaW; x++) {
        if (mapa[y][x] === 8 && Math.hypot(x + 0.5 - q.x, y + 0.5 - q.y) < 3.5) { mapa[y][x] = 0; abriu = true; }
      }
      if (abriu) { sons.porta(); txt = 'Resposta certa! 🎉 Uma passagem secreta se abriu!'; }
      else txt = 'Resposta certa! 🎉 ' + premio();
    } else {
      sons.dor(); sons.alerta();
      q.pronta = false; q.espera = 4;
      const n = chamarGuardioes();
      txt = `Ops! A resposta certa era: ${p.certa}.` + (n ? ' Os guardiões acordaram! Derrote-os e tente de novo.' : ' Tente de novo daqui a pouco.');
    }
    const r = document.getElementById('quiz-resultado');
    r.textContent = txt; r.classList.remove('escondido');
    document.getElementById('quiz-dica').classList.add('escondido');
    document.getElementById('btn-quiz-continuar').classList.remove('escondido');
  }
  function premio() {
    if (J.vida < 70) { J.vida = Math.min(100, J.vida + 40); return 'Você ganhou +40 de vida!'; }
    if (J.tem.cajado && (!J.tem.arco || Math.random() < 0.5)) { J.mun.cristais += 6; return 'Você ganhou +6 cristais do sol!'; }
    J.mun.flechas += 10; return 'Você ganhou +10 flechas!';
  }
  function chamarGuardioes() {
    const tipos = nivelAtual === 0 ? ['s', 's'] : ['m', 's'];
    const lugares = [];
    for (let y = 0; y < mapaH; y++) for (let x = 0; x < mapaW; x++) {
      const cx = x + 0.5, cy = y + 0.5, d = Math.hypot(cx - J.x, cy - J.y);
      if (mapa[y][x] === 0 && d > 2.5 && d < 6 && enxerga(cx, cy, J.x, J.y)) lugares.push([cx, cy]);
    }
    embaralhar(lugares);
    let n = 0;
    for (const t of tipos) {
      const l = lugares.pop(); if (!l) break;
      const m = MONSTROS[t];
      monstros.push({ ...m, x: l[0], y: l[1], vidaMax: m.vida, acordado: true, cd: 1.2, anim: 0, golpe: 0, brilho: 0, morrendo: 0 });
      n++;
    }
    return n;
  }
  function fecharQuiz() {
    if (estado !== 'quiz' || !quizAtual || !quizAtual.respondida) return;
    quizAtual = null; iniciarSom();
    mudarEstado('jogando', null); travarMouse();
  }
  botoesResp.forEach((b, i) => b.addEventListener('click', () => responder(i)));
  document.getElementById('btn-quiz-continuar').addEventListener('click', fecharQuiz);

  // ------------------------------------------------------------------ Telas
  const paineis = ['tela-inicio', 'tela-como-jogar', 'tela-fase', 'tela-quiz', 'tela-pausa', 'tela-derrota', 'tela-vitoria'];
  function mostrar(id) { for (const p of paineis) document.getElementById(p).classList.toggle('escondido', p !== id); }
  function atualizarVisibilidade() {
    const jogando = estado === 'jogando';
    document.getElementById('hud').classList.toggle('escondido', !(jogando || estado === 'pausa' || estado === 'quiz'));
    document.getElementById('botoes-topo').classList.toggle('escondido', !jogando);
    document.getElementById('toque').classList.toggle('escondido', !(jogando && usouToque));
    document.getElementById('mapa').classList.toggle('escondido', !(jogando && mostrarMapa));
    document.getElementById('mira').classList.toggle('escondido', !jogando);
  }
  function mudarEstado(e, painel) {
    estado = e; mostrar(painel);
    if (e !== 'jogando' && document.pointerLockElement) document.exitPointerLock();
    atacarSegurado = false; joyX = joyY = 0; joyId = null; olharId = null;
    for (const k in teclas) teclas[k] = false;
    atualizarVisibilidade();
  }

  function telaFase() {
    document.getElementById('fase-numero').textContent = `Fase ${nivelAtual + 1} de ${NIVEIS.length}`;
    document.getElementById('fase-nome').textContent = def.nome;
    document.getElementById('fase-objetivo').textContent = def.objetivo;
    mudarEstado('fase', 'tela-fase');
  }
  function novoJogo() { inventarioInicial(); carregarNivel(0); guardarInventario(); telaFase(); }
  function proximoNivel() {
    sons.portal();
    if (nivelAtual + 1 >= NIVEIS.length) { vencer(); return; }
    carregarNivel(nivelAtual + 1); guardarInventario(); telaFase();
  }
  function recomecarFase() { restaurarInventario(); carregarNivel(nivelAtual); telaFase(); }
  function pausar() { if (estado === 'jogando') { mudarEstado('pausa', 'tela-pausa'); if (ac) ac.suspend(); } }
  function continuar() { iniciarSom(); mudarEstado('jogando', null); }
  function perder() { mudarEstado('derrota', 'tela-derrota'); }
  function vencer() {
    const min = Math.floor(tempoTotal / 60), seg = Math.floor(tempoTotal % 60);
    document.getElementById('estatisticas').textContent = `Tempo: ${min} min ${seg} s · Monstros derrotados: ${derrotados} · Artefatos: ${artefatosTotal} · Perguntas certas: ${quizCertos} de ${quizFeitos}`;
    sons.vitoria();
    mudarEstado('vitoria', 'tela-vitoria');
  }

  function travarMouse() {
    if (usouToque || !cv.requestPointerLock) return;
    const p = cv.requestPointerLock();
    // O navegador às vezes recusa (por exemplo, logo depois de soltar o mouse): aí basta clicar na tela.
    if (p && p.catch) p.catch(() => avisar('Clique na tela para olhar com o mouse', 2));
  }
  const clique = (id, f) => document.getElementById(id).addEventListener('click', () => { iniciarSom(); f(); });
  clique('btn-jogar', novoJogo);
  clique('btn-como-jogar', () => mostrar('tela-como-jogar'));
  clique('btn-voltar-inicio', () => mostrar('tela-inicio'));
  clique('btn-comecar-fase', () => {
    mudarEstado('jogando', null);
    travarMouse();
    avisar(def.objetivo, 3.5);
  });
  clique('btn-continuar', () => { continuar(); travarMouse(); });
  clique('btn-recomecar-fase', recomecarFase);
  clique('btn-menu', () => mudarEstado('inicio', 'tela-inicio'));
  clique('btn-menu-derrota', () => mudarEstado('inicio', 'tela-inicio'));
  clique('btn-tentar-de-novo', recomecarFase);
  clique('btn-jogar-de-novo', novoJogo);
  clique('btn-som', () => {
    somLigado = !somLigado;
    document.getElementById('btn-som').textContent = 'Som: ' + (somLigado ? 'ligado' : 'desligado');
  });
  clique('btn-pausar', pausar);
  clique('btn-mapa', alternarMapa);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { pausar(); if (ac) ac.suspend(); }
  });

  // ------------------------------------------------------------------ Laço principal
  carregarNivel(0); // a fase 1 aparece ao fundo da tela inicial
  let antes = performance.now();
  function quadro(agora) {
    const dt = Math.min(0.05, (agora - antes) / 1000); antes = agora;
    if (estado === 'jogando') atualizar(dt);
    else if (estado === 'inicio') J.a += dt * 0.15;
    desenhar(agora);
    if (estado === 'jogando') { desenharMapa(); atualizarHud(); }
    document.getElementById('dano').style.opacity = Math.min(0.9, J.dor * 2.2);
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);

  // Para testes automáticos: permite conferir o estado sem mudar o jogo.
  window.__cidade = { J, get estado() { return estado; }, get monstros() { return monstros; }, get itens() { return itens; }, get pedras() { return pedrasQuiz; }, get mapa() { return mapa; }, carregarNivel };
})();
