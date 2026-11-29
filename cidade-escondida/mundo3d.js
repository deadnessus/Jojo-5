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
  const ren = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
  ren.setPixelRatio(1);
  ren.autoClear = false;
  const cena = new T.Scene();
  const cam = new T.PerspectiveCamera(72, 1, 0.04, 70);
  cam.rotation.order = 'YXZ';
  const cenaArma = new T.Scene();
  const camArma = new T.PerspectiveCamera(60, 1, 0.01, 5);
  cenaArma.add(new T.AmbientLight(0xffe0c0, 2.2));
  const solArma = new T.DirectionalLight(0xffd0a0, 2.4); solArma.position.set(-1, 2, 2); cenaArma.add(solArma);

  function redimensionar() {
    // Resolução baixa de propósito: dá o visual "pixelado" dos jogos 3D antigos e fica leve no celular.
    const esc = Math.min(1, 440 / Math.min(innerHeight, innerWidth * 1.2));
    const w = Math.max(160, Math.round(innerWidth * esc)), h = Math.max(120, Math.round(innerHeight * esc));
    ren.setSize(w, h, false);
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
    const k = w <= 128 && h <= 128 ? 2 : 1; // texturas pequenas ganham o dobro de detalhe
    const c = document.createElement('canvas'); c.width = w * k; c.height = h * k;
    const g = c.getContext('2d'); g.scale(k, k); desenhar(g, w, h);
    if (granulado) {
      // manchas de sujeira e desgaste
      for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(20,12,4,${0.04 + rnd() * 0.07})`; g.beginPath(); g.arc(rnd() * w, rnd() * h, 3 + rnd() * 10, 0, Math.PI * 2); g.fill(); }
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
    t.magFilter = suave ? T.LinearFilter : T.NearestFilter;
    t.minFilter = T.LinearMipmapLinearFilter;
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
  telas[1] = tela(TS, TS, g => { tijolos(g, [168, 128, 82], [70, 52, 34], 16, 2); rachaduras(g, 3); }, 26);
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
    gr.addColorStop(0, '#0d0620'); gr.addColorStop(0.45, '#3a1a4a'); gr.addColorStop(0.8, '#a04a4a'); gr.addColorStop(1, '#ffa860');
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
    g.fillStyle = '#2a1418'; g.fillRect(0, 256, 1024, 256);
    g.fillStyle = 'rgba(255,255,230,0.9)';
    for (let i = 0; i < 260; i++) g.fillRect(rnd() * 1024, rnd() * 150, 1 + (rnd() < 0.15), 1);
    const sol = g.createRadialGradient(700, 240, 2, 700, 240, 40);
    sol.addColorStop(0, 'rgba(255,240,190,1)'); sol.addColorStop(0.4, 'rgba(255,190,110,0.8)'); sol.addColorStop(1, 'rgba(255,150,80,0)');
    g.fillStyle = sol; circulo(g, 700, 240, 40);
    g.fillStyle = '#4a2030';
    g.beginPath(); g.moveTo(0, 262);
    for (let x = 0; x <= 1024; x += 8) g.lineTo(x, 256 - 6 - Math.sin(x * 0.03) * 4 - Math.sin(x * 0.012) * 6);
    g.lineTo(1024, 262); g.fill();
    g.fillStyle = '#331420';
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
  matParede[7] = new T.MeshBasicMaterial({ map: texParede[7] });
  const texBrilho = textura(telaBrilho, 1, 1, true);
  const texChama = textura(telaChama, 1, 1, true);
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
    flechas: g => { for (const x of [-0.05, 0, 0.05]) { const f = new T.Group(); f.position.x = x; f.rotation.z = x * 2; g.add(f); peca(tubo(0.008, 0.008, 0.42, 4), MADEIRA, 0, 0, 0, f); peca(forma('ponta', () => new T.ConeGeometry(0.02, 0.06, 4)), METAL, 0, 0.23, 0, f); } peca(caixa(0.16, 0.04, 0.04), new T.MeshLambertMaterial({ color: 0x5a3010 }), 0, -0.08, 0, g); },
    cristais: g => { const mat = new T.MeshLambertMaterial({ color: 0xffb020, emissive: 0x804000 }); for (const [x, s] of [[-0.07, 0.06], [0, 0.09], [0.07, 0.05]]) { const c = peca(forma('oct' + s, () => new T.OctahedronGeometry(s)), mat, x, 0, 0, g); c.scale.y = 1.8; } },
    chave: g => { const r = peca(forma('toro3', () => new T.TorusGeometry(0.06, 0.016, 6, 14)), OURO, -0.12, 0, 0, g); peca(caixa(0.2, 0.025, 0.025), OURO, 0.04, 0, 0, g); peca(caixa(0.02, 0.06, 0.025), OURO, 0.12, -0.03, 0, g); peca(caixa(0.02, 0.05, 0.025), OURO, 0.07, -0.025, 0, g); },
  };
  const ARTEFATOS = ['idolo', 'escaravelho', 'amuleto', 'mascara', 'cetro', 'olho', 'coroa'];
  function criarItem(it) {
    const g = new T.Group(), dentro = new T.Group(); g.add(dentro);
    modelosItem[it.nome](dentro);
    if (ARTEFATOS.includes(it.nome)) { const b = brilho(0xffd070, 0.9, 0.55); g.add(b); }
    else if (it.tipo === 'arma' || it.tipo === 'chave') { const b = brilho(0xfff0c0, 0.7, 0.35); g.add(b); }
    return { g, dentro };
  }
  const modelosTiro = {
    flecha: () => { const g = new T.Group(); const h = peca(tubo(0.008, 0.008, 0.45, 4), MADEIRA, 0, 0, 0, g); h.rotation.x = Math.PI / 2; const p = peca(forma('ponta', () => new T.ConeGeometry(0.02, 0.06, 4)), METAL, 0, 0, 0.25, g); p.rotation.x = Math.PI / 2; return g; },
    fogo: () => { const g = new T.Group(); peca(bola(0.08), new T.MeshBasicMaterial({ color: 0xffd060 }), 0, 0, 0, g); g.add(brilho(0xff6010, 0.7)); return g; },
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
  armas.arco = (() => {
    const g = new T.Group();
    const a = peca(forma('arcoMao', () => new T.TorusGeometry(0.26, 0.016, 6, 20, Math.PI)), MADEIRA, 0.1, 0, 0, g);
    a.rotation.set(0, 0, Math.PI / 2);
    for (const y of [-0.04, 0.04]) peca(caixa(0.03, 0.03, 0.03), new T.MeshLambertMaterial({ color: 0x4a2a10 }), -0.165, y, 0, g);
    const corda = peca(tubo(0.003, 0.003, 0.52, 4), new T.MeshBasicMaterial({ color: 0xeeeeee }), 0.1, 0, 0, g);
    const flecha = new T.Group(); g.add(flecha);
    const h = peca(tubo(0.006, 0.006, 0.6, 4), MADEIRA, 0, 0, -0.05, flecha); h.rotation.x = Math.PI / 2;
    const p = peca(forma('ponta', () => new T.ConeGeometry(0.02, 0.06, 4)), METAL, 0, 0, -0.37, flecha); p.rotation.x = -Math.PI / 2;
    flecha.position.x = 0.1;
    mao(g, -0.165, 0, 0);
    g.userData = { corda, flecha };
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

  // ------------------------------------------------------------------ Montar a fase
  let nivel = null, descartar = [], blocos = {}, animandoBlocos = [], tochas = [], detritos = [], portais = [];
  let tempoLuzes = 0;

  function carregarNivel(def, mapa, ents) {
    if (nivel) { cena.remove(nivel); for (const d of descartar) d.dispose(); }
    for (const d of detritos) cena.remove(d.m);
    nivel = new T.Group(); cena.add(nivel);
    descartar = []; blocos = {}; animandoBlocos = []; tochas = []; detritos = []; portais = [];
    const H = mapa.length, W = mapa[0].length;

    // ambiente da fase
    const ceuAberto = !!def.ceu;
    const [nr, ng, nb] = def.nevoa;
    const corNevoa = new T.Color(`rgb(${nr},${ng},${nb})`);
    cena.fog = new T.Fog(corNevoa, ceuAberto ? 4 : 1, 340 / def.escurece);
    cena.background = corNevoa;
    ceu.visible = ceuAberto;
    if (ceuAberto) { ambiente.intensity = 1.0; ambiente.color.set(0xd0a0a0); hemis.intensity = 2.0; sol.intensity = 1.6; }
    else { ambiente.intensity = 0.6; ambiente.color.set(0x9a8a78); hemis.intensity = 0; sol.intensity = 0; }
    base = { ceu: ceuAberto, nevoa: corNevoa.clone(), longe: cena.fog.far, amb: ambiente.intensity, hemis: hemis.intensity, sol: sol.intensity };
    lua.visible = luaDisco.visible = ceuAberto;

    // chão e teto
    const texChao = textura(telasChao[def.chao], W, H); descartar.push(texChao);
    const chao = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshLambertMaterial({ map: texChao }));
    chao.rotation.x = -Math.PI / 2; chao.position.set(W / 2, 0, H / 2); nivel.add(chao);
    descartar.push(chao.geometry, chao.material);
    if (!ceuAberto) {
      const texTeto = textura(telaTeto, W, H); descartar.push(texTeto);
      const teto = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshLambertMaterial({ map: texTeto }));
      teto.rotation.x = Math.PI / 2; teto.position.set(W / 2, ALTURA, H / 2); nivel.add(teto);
      descartar.push(teto.geometry, teto.material);
    }

    // dentro das casas da cidade: chão de ladrilho e teto
    if (ceuAberto) {
      const dentro = [], foraCasa = [];
      const ch = (x, y) => (def.mapa[y] || '')[x] || '#';
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        if (mapa[y][x]) continue;
        const c = ch(x, y), viz = [ch(x + 1, y), ch(x - 1, y), ch(x, y + 1), ch(x, y - 1)];
        if (c === ',' || (viz.includes(',') && !viz.includes('.'))) dentro.push([x, y]);
        else foraCasa.push([x, y]);
      }
      // tufos de grama em 3D na rua
      const tufos = [];
      for (const [x, y] of foraCasa) for (let k = 0; k < 2; k++) if (rnd() < 0.8) tufos.push([x + 0.1 + rnd() * 0.8, y + 0.1 + rnd() * 0.8]);
      if (tufos.length) {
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
        const m4 = new T.Matrix4(), rc = new T.Matrix4().makeRotationX(-Math.PI / 2), rt = new T.Matrix4().makeRotationX(Math.PI / 2);
        dentro.forEach(([x, y], i) => {
          m4.makeTranslation(x + 0.5, 0.003, y + 0.5).multiply(rc); chaoC.setMatrixAt(i, m4);
          m4.makeTranslation(x + 0.5, ALTURA, y + 0.5).multiply(rt); tetoC.setMatrixAt(i, m4);
        });
        nivel.add(chaoC, tetoC); descartar.push(chaoC, tetoC);
      }
    }

    // paredes: uma "malha repetida" para cada tipo de parede (rápido no celular)
    const porTipo = {};
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = mapa[y][x];
      if (!t) continue;
      if (t >= 1 && t <= 4) (porTipo[t] = porTipo[t] || []).push([x, y]);
      else if (t === 5 || t === 6) {
        // porta de verdade: uma folha de madeira presa numa dobradiça
        const solidoEm = (a, b) => { const v = (mapa[b] || [])[a]; return v >= 1 && v <= 4; };
        const aoLongoX = solidoEm(x - 1, y) || solidoEm(x + 1, y);
        const pivo = new T.Group();
        const folha = new T.Mesh(caixa(1, ALTURA * 0.98, 0.1), matParede[t]);
        if (aoLongoX) { pivo.position.set(x, 0, y + 0.5); folha.position.set(0.5, ALTURA * 0.49, 0); }
        else { pivo.position.set(x + 0.5, 0, y); folha.rotation.y = Math.PI / 2; folha.position.set(0, ALTURA * 0.49, 0.5); }
        pivo.add(folha); nivel.add(pivo);
        // abre para o lado de dentro da casa (onde tem ",")
        const ch = (a, b) => (def.mapa[b] || '')[a];
        const dentroLado = aoLongoX ? (ch(x, y + 1) === ',' ? 1 : -1) : (ch(x + 1, y) === ',' ? 1 : -1);
        blocos[x + ',' + y] = { porta: true, pivo, giro: aoLongoX ? -dentroLado : dentroLado };
      } else {
        const m = new T.Mesh(geoParede, matParede[t]);
        m.position.set(x + 0.5, ALTURA / 2, y + 0.5);
        nivel.add(m); blocos[x + ',' + y] = m;
        if (t === 7) {
          portais.push(m);
          luzPortal.position.set(x + 0.5, 0.8, y + 0.5);
          const anel = new T.Mesh(forma('anel', () => new T.TorusGeometry(0.42, 0.03, 6, 24)), new T.MeshBasicMaterial({ color: 0x9ff8ff }));
          anel.position.set(x + 0.5, ALTURA + 0.25, y + 0.5); anel.rotation.x = Math.PI / 2; nivel.add(anel); portais.push(anel);
        }
      }
    }
    const mat = new T.Matrix4();
    const altDe = t => (ceuAberto && +t === 3 ? ALTURA_TEMPLO : ALTURA);
    for (const t in porTipo) {
      const lista = porTipo[t], alt = altDe(t);
      const im = new T.InstancedMesh(geoAltura(alt), matParede[t], lista.length);
      lista.forEach(([x, y], i) => { mat.makeTranslation(x + 0.5, alt / 2, y + 0.5); im.setMatrixAt(i, mat); });
      nivel.add(im); descartar.push(im);
    }
    // em cima de portas e passagens numa parede alta: uma viga de pedra
    for (const k in blocos) {
      const [x, y] = k.split(',').map(Number);
      let alto = ALTURA, tipoViz = 1;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const v = (mapa[y + dy] || [])[x + dx];
        if (v >= 1 && v <= 4 && altDe(v) > alto) { alto = altDe(v); tipoViz = v; }
      }
      if (alto > ALTURA) {
        const viga = new T.Mesh(geoAltura(alto - ALTURA), matParede[tipoViz]);
        viga.position.set(x + 0.5, ALTURA + (alto - ALTURA) / 2, y + 0.5); nivel.add(viga);
      }
    }

    // tochas nas paredes
    const solidoNa = (x, y) => x < 0 || y < 0 || x >= W || y >= H || (mapa[y][x] >= 1 && mapa[y][x] <= 4);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      if (mapa[y][x] !== 0 || (x * 7 + y * 13) % 6 !== 0) continue;
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        if (!solidoNa(x + dx, y + dy)) continue;
        const px = x + 0.5 + dx * 0.44, pz = y + 0.5 + dy * 0.44;
        const cabo = new T.Mesh(caixa(0.05, 0.22, 0.05), MADEIRA);
        cabo.position.set(px, ALTURA * 0.58, pz); cabo.rotation.set(dy * 0.4, 0, -dx * 0.4); nivel.add(cabo);
        const chama = new T.Sprite(new T.SpriteMaterial({ map: texChama, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
        chama.position.set(px - dx * 0.05, ALTURA * 0.58 + 0.17, pz - dy * 0.05); chama.scale.set(0.16, 0.3, 1);
        nivel.add(chama); descartar.push(chama.material);
        tochas.push({ x: px - dx * 0.15, z: pz - dy * 0.15, chama, fase: (x * 3 + y) % 7 });
        break;
      }
    }

    for (const b of ents.baus) {
      const g = new T.Group(); g.position.set(b.x, 0, b.y);
      // vira a frente do baú para um lado livre
      const livreEm = (a, c) => !(mapa[c] || [])[a];
      const lados = [[0, 1, 0], [1, 0, Math.PI / 2], [0, -1, Math.PI], [-1, 0, -Math.PI / 2]];
      const l = lados.find(([dx, dy]) => livreEm((b.x | 0) + dx, (b.y | 0) + dy)) || lados[0];
      g.rotation.y = l[2];
      peca(caixa(0.56, 0.3, 0.38), matMadeira, 0, 0.15, 0, g);
      for (const x of [-0.24, 0.24]) peca(caixa(0.04, 0.31, 0.39), OURO, x, 0.15, 0, g);
      const tampa = new T.Group(); tampa.position.set(0, 0.3, -0.19); g.add(tampa);
      peca(caixa(0.56, 0.12, 0.38), matMadeira, 0, 0.06, 0.19, tampa);
      for (const x of [-0.24, 0.24]) peca(caixa(0.04, 0.13, 0.39), OURO, x, 0.06, 0.19, tampa);
      peca(caixa(0.08, 0.1, 0.03), OURO, 0, 0.0, 0.39, tampa);
      const luz = brilho(0xffd070, 0.9, 0); luz.position.y = 0.45; g.add(luz);
      g.add(sombra(0.9));
      nivel.add(g); b.modelo = { g, tampa, luz, t: -1 };
    }
    for (const m of ents.monstros) addMonstro(m);
    for (const it of ents.itens) addItem(it);
    for (const q of ents.pedras) {
      const p = new T.Mesh(caixa(0.4, 0.85, 0.4), matPedra);
      p.position.set(q.x, 0.425, q.y); nivel.add(p); q.modelo = p;
      const b = brilho(0xffd040, 0.6, 0.5); b.position.set(q.x, 1.0, q.y); nivel.add(b); q.brilho = b;
    }
    tempoLuzes = 0;
  }

  function addMonstro(m) { const mod = criarMonstro(m); mod.g.position.set(m.x, 0, m.y); nivel.add(mod.g); m.modelo = mod; }
  function addItem(it) {
    const mod = criarItem(it); mod.g.position.set(it.x, 0.35, it.y); nivel.add(mod.g); it.modelo = mod;
    mod.sombra = sombra(0.45); mod.sombra.position.set(it.x, 0.012, it.y); nivel.add(mod.sombra);
  }
  function addTiro(t) { const g = modelosTiro[t.tipo](); g.position.set(t.x, 0.55, t.y); g.rotation.y = Math.atan2(t.dx, t.dy); nivel.add(g); t.modelo = g; }
  function remover(e) { if (e.modelo) { (e.modelo.g || e.modelo).removeFromParent(); if (e.modelo.sombra) e.modelo.sombra.removeFromParent(); e.modelo = null; } }
  function pedraUsada(q) { q.modelo.material = matPedraUsada; q.brilho.visible = false; }
  function abrirBloco(x, y) {
    const m = blocos[x + ',' + y];
    if (m) animandoBlocos.push({ m, v: 0 });
  }
  function abrirBau(b) { if (b.modelo) b.modelo.t = 0; }
  let efeitos = [], tempoClarao = 0;
  // tiro da pistola: clarão e poeira onde a bala bateu
  function disparo(x, y, acertou, olhar) {
    tempoClarao = 0.07;
    const d = Math.hypot(x - cam.position.x, y - cam.position.z);
    const alt = acertou ? 0.6 : Math.max(0.05, Math.min(ALTURA - 0.05, OLHO + Math.tan(olhar || 0) * d));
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
      detritos.push({ m: p, vx: (Math.random() - 0.5) * 1.6, vy: Math.random() * 1.8, vz: (Math.random() - 0.5) * 1.6, rx: (Math.random() - 0.5) * 8, rz: (Math.random() - 0.5) * 8, t: 0 });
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
    cam.position.set(J.x, OLHO + bob, J.y);
    cam.rotation.set((J.olhar || 0) + (J.coice || 0) * 0.035, -J.a - Math.PI / 2, 0);
    const fovAlvo = J.mirando ? fovBase * 0.5 : fovBase;
    if (Math.abs(cam.fov - fovAlvo) > 0.1) { cam.fov += (fovAlvo - cam.fov) * Math.min(1, (dt || 0.016) * 12); cam.updateProjectionMatrix(); }
    ceu.position.copy(cam.position);
    luzJogador.position.set(J.x, OLHO + 0.1, J.y);
    sol.target.position.set(J.x, 0, J.y); sol.position.set(J.x - 6, 5, J.y + 3);
    // noite: na cidade o céu escurece aos poucos
    if (base) {
      const n = base.ceu ? (J.noite || 0) : 0;
      ambiente.intensity = base.amb * (1 - n * 0.7);
      ambiente.color.setHex(base.ceu ? 0xd0a0a0 : 0x9a8a78).lerp(auxCor.setHex(0x6070a8), n);
      hemis.intensity = base.hemis * (1 - n * 0.9); sol.intensity = base.sol * (1 - n);
      cena.fog.color.copy(base.nevoa).lerp(auxCor.setRGB(0.03, 0.035, 0.07), n);
      cena.fog.far = base.longe - (base.longe - 15) * n;
      ceu.material.color.setRGB(1 - n * 0.8, 1 - n * 0.78, 1 - n * 0.6);
      lua.material.opacity = n * 0.35; luaDisco.material.opacity = n;
      lua.position.set(cam.position.x + 20, cam.position.y + 22, cam.position.z - 30); luaDisco.position.copy(lua.position);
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
      e.s.scale.setScalar(0.15 + e.t * 0.9); e.s.material.opacity = Math.max(0, 0.9 - e.t * 2.4);
      if (e.t > 0.4) { e.s.removeFromParent(); e.s.material.dispose(); efeitos.splice(i, 1); }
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
    poeira.position.set(Math.floor(J.x / 8) * 8, OLHO, Math.floor(J.y / 8) * 8);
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
      mod.g.position.set(m.x, 0, m.y);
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
      if (d.m.position.y < 0.03) { d.m.position.y = 0.03; d.vy *= -0.3; d.vx *= 0.6; d.vz *= 0.6; d.rx *= 0.6; d.rz *= 0.6; }
      d.m.rotation.x += d.rx * dt; d.m.rotation.z += d.rz * dt;
      if (d.t > 1.2) d.m.material.opacity = Math.max(0, 1 - (d.t - 1.2) / 0.8);
      if (d.t > 2) { cena.remove(d.m); d.m.material.dispose(); detritos.splice(i, 1); }
    }
    // objetos
    for (const it of itens) {
      const mod = it.modelo; if (!mod) continue;
      mod.g.position.y = 0.38 + Math.sin(seg * 2.2 + it.x) * 0.06;
      mod.dentro.rotation.y = seg * 1.6 + it.y;
    }
    for (const q of pedras) if (q.brilho && q.brilho.visible) q.brilho.material.opacity = 0.35 + Math.sin(seg * 4) * 0.2;
    // tiros
    let li = 0;
    for (const t of tiros) {
      if (!t.modelo) continue;
      t.modelo.position.set(t.x, 0.55, t.y);
      if (t.tipo !== 'flecha' && li < luzesTiro.length) {
        const l = luzesTiro[li++]; l.position.set(t.x, 0.6, t.y);
        l.color.setHex(t.tipo === 'fogo' ? 0xff7020 : 0x60ff80); l.intensity = 1.2;
      }
    }
    for (; li < luzesTiro.length; li++) luzesTiro[li].intensity = 0;
    // portas e passagens que se abrem
    for (let i = animandoBlocos.length - 1; i >= 0; i--) {
      const b = animandoBlocos[i];
      b.v = Math.min(1, b.v + dt * 2.2);
      if (b.m.porta) { b.m.pivo.rotation.y = b.m.giro * (1 - (1 - b.v) ** 2) * Math.PI / 2; if (b.v >= 1) animandoBlocos.splice(i, 1); continue; }
      b.m.position.y = ALTURA / 2 - b.v * ALTURA;
      if (b.v >= 1) { b.m.removeFromParent(); animandoBlocos.splice(i, 1); }
    }
    // portal
    texParede[7].offset.x = seg * 0.25; texParede[7].offset.y = Math.sin(seg) * 0.1;
    for (const p of portais) if (p.geometry.type === 'TorusGeometry') { p.position.y = ALTURA + 0.2 + Math.sin(seg * 2) * 0.08; p.rotation.z = seg; }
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
      l.position.set(t.x, ALTURA * 0.62, t.z);
      l.intensity = 1.9 + Math.sin(seg * 9 + t.fase) * 0.35 + Math.sin(seg * 23 + t.fase * 2) * 0.2;
    });
    for (const t of tochas) { const f = 1 + Math.sin(seg * 11 + t.fase) * 0.12; t.chama.scale.set(0.16 * f, 0.3 * (2 - f), 1); }

    ren.clear();
    ren.render(cena, cam);
    if (jogando) desenharArma(s, seg);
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
      if (J.mirando) { g.position.set(0.02 + bx * 0.3, -0.1, -0.5); g.rotation.set(0.02, 0.35, 0.05); }
      else { g.position.set(0.12 * largo + bx, -0.16 + by, -0.62); g.rotation.set(0.05, 0.75, 0.2); }
      g.userData.flecha.visible = J.mun.flechas > 0 && J.espera < 0.25;
      g.userData.corda.position.x = 0.1 + puxa * 0.06;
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
  return { redimensionar, carregarNivel, addMonstro, addItem, addTiro, remover, pedraUsada, abrirBloco, abrirBau, disparo, desenhar, ALTURA };
})();
