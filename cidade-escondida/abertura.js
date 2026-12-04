// Vídeo de abertura: a história de como você foi parar na cidade escondida.
// As 3 primeiras cenas são desenhos animados (2D); o voo e a queda do avião são em 3D (mundo3d.js).
'use strict';
window.Abertura = (() => {
  // ------------------------------------------------------------------ Linha do tempo (segundos)
  const CENAS = [
    { ate: 5.5, tipo: 'demitido', legenda: 'Você trabalhava num escritório... até que um dia foi DEMITIDO.' },
    { ate: 10.5, tipo: 'carteira', legenda: 'Sem emprego, quase não sobrou dinheiro. Aí veio uma ideia: achar artefatos antigos para vender!' },
    { ate: 14.5, tipo: 'hangar', legenda: 'Você achou um avião bem velho... e decolou!' },
    { ate: 21, tipo: 'voo', legenda: 'Você foi explorar a floresta, procurando cidades perdidas.' },
    { ate: 23.5, tipo: 'pane', legenda: 'Opa! O motor começou a falhar!' },
    { ate: 26, tipo: 'queda', legenda: 'O avião está caindo!!!' },
    { ate: 30, tipo: 'fim', legenda: 'Você sobreviveu... e caiu bem na frente de uma cidade escondida no meio da selva!' },
  ];
  const DURACAO = 30, INICIO_3D = 14.5;

  const tela = document.getElementById('video'), g = tela.getContext('2d');
  const legenda = document.getElementById('video-legenda');
  let t = 0, ativo = false, aoTerminar = null, legendaAntes = '', som = null, motor = null, eventos = {};

  function redimensionar() {
    const k = Math.min(2, window.devicePixelRatio || 1);
    tela.width = Math.round(innerWidth * k); tela.height = Math.round(innerHeight * k);
  }
  addEventListener('resize', redimensionar);

  // ------------------------------------------------------------------ Sons do vídeo
  function ligarMotor() {
    const c = som && som(); if (!c || !c.ac || motor) return;
    const { ac, saida } = c;
    const o = ac.createOscillator(), f = ac.createBiquadFilter(), gv = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
    o.type = 'sawtooth'; o.frequency.value = 62; f.type = 'lowpass'; f.frequency.value = 420;
    lfo.frequency.value = 14; lg.gain.value = 0.035; gv.gain.value = 0.05;
    lfo.connect(lg); lg.connect(gv.gain); o.connect(f); f.connect(gv); gv.connect(saida);
    o.start(); lfo.start();
    motor = { o, lfo, gv, ac };
  }
  function desligarMotor() {
    if (!motor) return;
    const { o, lfo, gv, ac } = motor; motor = null;
    gv.gain.setTargetAtTime(0, ac.currentTime, 0.05);
    o.stop(ac.currentTime + 0.3); lfo.stop(ac.currentTime + 0.3);
  }
  function engasgar() { if (motor) { const { gv, ac } = motor; gv.gain.cancelScheduledValues(ac.currentTime); gv.gain.setValueAtTime(0, ac.currentTime); gv.gain.setValueAtTime(0.05, ac.currentTime + 0.12 + Math.random() * 0.15); } }
  function uma(nome, f) { if (!eventos[nome]) { eventos[nome] = true; f(); } }

  // ------------------------------------------------------------------ Desenhos
  const W = 960, H = 540;
  function espaco() {
    const k = Math.min(tela.width / W, tela.height / H);
    g.setTransform(k, 0, 0, k, (tela.width - W * k) / 2, (tela.height - H * k) / 2);
  }
  function fundo(c1, c2) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    const gr = g.createLinearGradient(0, 0, 0, tela.height); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
    g.fillStyle = gr; g.fillRect(0, 0, tela.width, tela.height);
    espaco();
  }
  const ret = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const bola = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  function balao(x, y, texto, tam = 22) {
    g.font = `bold ${tam}px Trebuchet MS, sans-serif`;
    const w = g.measureText(texto).width + 30;
    g.fillStyle = '#fff'; g.strokeStyle = '#222'; g.lineWidth = 3;
    g.beginPath(); g.roundRect(x - w / 2, y - 26, w, 44, 14); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x - 10, y + 18); g.lineTo(x + 6, y + 18); g.lineTo(x - 18, y + 38); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#c01010'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texto, x, y - 4);
  }
  // o personagem (k = tamanho); explorador = com chapéu
  function pessoa(x, y, k, o = {}) {
    g.save(); g.translate(x, y); g.scale(k, k);
    const passo = o.andando ? Math.sin(o.t * 9) * 10 : 0;
    g.lineCap = 'round'; g.lineWidth = 9;
    g.strokeStyle = '#2a2a40'; // pernas
    g.beginPath(); g.moveTo(0, -40); g.lineTo(-6 + passo, 0); g.moveTo(0, -40); g.lineTo(6 - passo, 0); g.stroke();
    ret(-14, -92, 28, 54, o.explorador ? '#c8a868' : '#e8e8f0');      // camisa
    if (!o.explorador) { g.fillStyle = '#c02020'; g.beginPath(); g.moveTo(-3, -90); g.lineTo(3, -90); g.lineTo(4, -60); g.lineTo(0, -54); g.lineTo(-4, -60); g.fill(); } // gravata
    bola(0, -108, 17, '#f0c090');                                       // cabeça
    bola(-6, -110, 2.2, '#222'); bola(6, -110, 2.2, '#222');            // olhos
    g.strokeStyle = '#7a3a20'; g.lineWidth = 2.5; g.beginPath();        // boca
    if (o.triste) g.arc(0, -96, 6, Math.PI * 1.15, Math.PI * 1.85); else g.arc(0, -102, 6, Math.PI * 0.15, Math.PI * 0.85);
    g.stroke();
    if (o.explorador) { ret(-24, -124, 48, 6, '#7a5226'); ret(-15, -138, 30, 15, '#8a6230'); ret(-15, -127, 30, 3, '#4a2a10'); }
    else { g.fillStyle = '#3a2410'; g.beginPath(); g.arc(0, -114, 17, Math.PI, 0); g.fill(); }
    if (o.caixa) { ret(-30, -80, 60, 40, '#b88a50'); ret(-30, -80, 60, 6, '#a07440'); g.fillStyle = '#5a3a1a'; g.font = '11px sans-serif'; g.textAlign = 'center'; g.fillText('minhas coisas', 0, -54); bola(-18, -84, 6, '#3a8a3a'); }
    g.restore();
  }
  function aviao2D(x, y, k, helice, piloto) {
    g.save(); g.translate(x, y); g.scale(k, k);
    ret(-90, -20, 150, 34, '#b82a20');                 // corpo
    ret(-90, -20, 150, 6, '#d84a3a');
    g.fillStyle = '#b82a20'; g.beginPath(); g.moveTo(-90, -20); g.lineTo(-130, -50); g.lineTo(-118, -20); g.fill(); // cauda
    ret(-40, -58, 110, 10, '#e8d8a0'); ret(-40, 6, 110, 10, '#e8d8a0');   // asas
    g.strokeStyle = '#4a3a2a'; g.lineWidth = 3; for (const sx of [-30, 55]) { g.beginPath(); g.moveTo(sx, -48); g.lineTo(sx, 6); g.stroke(); }
    if (piloto) {                                     // a cabeça do piloto, com chapéu de explorador
      bola(8, -28, 10, '#f0c090'); bola(11, -30, 1.6, '#222');
      ret(-6, -40, 28, 4, '#7a5226'); ret(0, -48, 16, 9, '#8a6230');
    }
    ret(-4, -14, 24, 12, '#202838');                   // cabine
    ret(60, -16, 10, 26, '#4a4a50');                   // motor
    g.fillStyle = 'rgba(60,60,60,0.45)'; g.beginPath(); g.ellipse(74, -3, 5, helice ? 34 : 6, 0, 0, Math.PI * 2); g.fill(); // hélice
    if (!helice) ret(70, -35, 6, 64, '#5a3a1a');
    bola(-10, 22, 9, '#222'); bola(40, 22, 9, '#222'); // rodas
    g.fillStyle = '#6a2a10'; g.fillRect(-60, -10, 14, 12); g.fillRect(20, -16, 10, 8); // remendos
    g.restore();
  }

  function cenaDemitido(lt) {
    fundo('#f0a860', '#6a4a6a');
    ret(0, 430, W, 110, '#5a5a62'); ret(0, 425, W, 8, '#8a8a90');
    // prédio do escritório
    ret(80, 60, 300, 370, '#7a7e8c');
    g.fillStyle = '#2a2a3a'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillText('ESCRITÓRIO', 230, 50);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) ret(105 + c * 68, 85 + r * 62, 44, 40, (r * 4 + c) % 3 ? '#ffe08a' : '#4a5070');
    ret(205, 350, 50, 80, '#3a2a20');
    // o chefe gritando na janela
    if (lt > 0.4) {
      ret(173, 85 + 62, 44, 40, '#ffe08a'); bola(195, 165, 12, '#e86050'); bola(191, 163, 2, '#000'); bola(199, 163, 2, '#000');
      ret(188, 170, 14, 4, '#000');
      if (lt > 0.7) balao(330, 120, 'VOCÊ ESTÁ DEMITIDO!', 24);
    }
    // você saindo com a caixa, triste, com uma nuvenzinha de chuva
    const x = lt < 1.6 ? 230 : 230 + (lt - 1.6) * 120;
    pessoa(x, 430, 1.25, { andando: lt > 1.6, t: lt, caixa: true, triste: true });
    bola(x - 18, 255, 20, '#7a7a88'); bola(x + 8, 248, 26, '#7a7a88'); bola(x + 32, 258, 18, '#7a7a88');
    g.strokeStyle = '#6aa0e0'; g.lineWidth = 2;
    for (let i = 0; i < 6; i++) { const rx = x - 25 + i * 11, ry = 280 + ((lt * 220 + i * 37) % 60); g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx - 3, ry + 10); g.stroke(); }
  }
  function cenaCarteira(lt) {
    fundo('#3a2a40', '#1a1420');
    // a carteira aberta
    g.save(); g.translate(300, 300);
    ret(-170, -90, 340, 180, '#6a3a1a'); ret(-170, -90, 340, 12, '#8a5226'); ret(-160, -70, 150, 150, '#4a2a10');
    g.strokeStyle = '#c89a60'; g.setLineDash([8, 6]); g.lineWidth = 2; g.strokeRect(-162, -82, 324, 164); g.setLineDash([]);
    bola(60, 30, 18, '#c8a040'); bola(95, 40, 14, '#b0b0b8');
    g.fillStyle = '#5a4010'; g.font = 'bold 14px sans-serif'; g.textAlign = 'center'; g.fillText('1', 60, 35); g.fillText('10¢', 95, 45);
    g.restore();
    // uma mariposa sai voando da carteira vazia
    if (lt < 2.6) {
      const mx = 260 + lt * 90, my = 260 - lt * 70 + Math.sin(lt * 12) * 10, asa = Math.abs(Math.sin(lt * 25)) * 12;
      g.fillStyle = '#d8c8a8'; g.beginPath(); g.ellipse(mx - 8, my, asa, 7, 0.3, 0, 7); g.ellipse(mx + 8, my, asa, 7, -0.3, 0, 7); g.fill();
      bola(mx, my, 3, '#6a5a40');
    }
    // a ideia: artefatos valem muito dinheiro!
    if (lt > 2.2) {
      const a = Math.min(1, (lt - 2.2) * 2);
      g.globalAlpha = a;
      bola(700, 230, 130, '#fff8e0'); bola(560, 380, 16, '#fff8e0'); bola(530, 420, 10, '#fff8e0');
      // ídolo de ouro
      g.fillStyle = '#e8b830'; bola(650, 190, 22, '#e8b830'); g.beginPath(); g.moveTo(625, 215); g.lineTo(675, 215); g.lineTo(688, 290); g.lineTo(612, 290); g.fill();
      bola(642, 188, 3, '#6a4a08'); bola(658, 188, 3, '#6a4a08');
      g.fillStyle = '#2a8a2a'; g.font = 'bold 54px sans-serif'; g.textAlign = 'center'; g.fillText('$$$', 770, 260);
      for (let i = 0; i < 4; i++) { const s = 0.5 + Math.abs(Math.sin(lt * 4 + i)); g.fillStyle = '#fff6a0'; g.font = `${20 * s}px sans-serif`; g.fillText('✦', 600 + i * 50, 150 + (i % 2) * 160); }
      // lâmpada da ideia
      bola(700, 70, 26, '#ffe860'); ret(690, 94, 20, 14, '#8a8a90');
      g.globalAlpha = 1;
    }
  }
  function cenaHangar(lt) {
    fundo('#8ac8f0', '#d8eef8');
    ret(0, 400, W, 140, '#5aa040'); ret(0, 400, W, 6, '#3a8030');
    // galpão velho
    ret(40, 200, 260, 200, '#8a5a3a'); g.fillStyle = '#6a3a20'; g.beginPath(); g.moveTo(25, 205); g.lineTo(170, 120); g.lineTo(315, 205); g.fill();
    ret(80, 260, 180, 140, '#2a1a10');
    for (let i = 0; i < 6; i++) ret(40 + i * 44, 200, 3, 200, '#6a4028');
    // o avião sai do galpão e decola
    const helice = lt > 0.9;
    let x = 300, y = 380, ang = 0;
    if (lt > 1.5) { const v = lt - 1.5; x = 300 + v * v * 120 + v * 60; y = 380 - Math.max(0, v - 0.8) ** 2 * 110; ang = -Math.min(0.25, Math.max(0, v - 0.8) * 0.2); }
    g.save(); g.translate(x, y); g.rotate(ang); aviao2D(0, 0, 1.2, helice, lt > 0.4); g.restore();
    if (lt < 0.45) pessoa(430, 400, 1.1, { explorador: true, andando: true, t: lt });
    // poeira
    if (lt > 1.5) for (let i = 0; i < 5; i++) { const d = (lt * 3 + i * 0.4) % 2; g.fillStyle = `rgba(200,180,140,${0.5 - d * 0.25})`; bola(x - 110 - d * 60 - i * 8, 405 - d * 20, 10 + d * 14, g.fillStyle); }
  }
  function cenaFim(lt) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, tela.width, tela.height); espaco();
    if (lt < 0.5) { g.globalAlpha = 1 - lt * 2; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fff'; g.fillRect(0, 0, tela.width, tela.height); g.globalAlpha = 1; espaco(); }
    g.globalAlpha = Math.min(1, Math.max(0, (lt - 0.8) / 1.2));
    g.fillStyle = '#ffd36a'; g.font = 'bold 54px Trebuchet MS, sans-serif'; g.textAlign = 'center'; g.fillText('A Cidade Escondida', W / 2, H / 2 - 10);
    g.globalAlpha = 1;
  }

  // ------------------------------------------------------------------ Controle
  function iniciar(fim, fnSom) {
    t = 0; ativo = true; aoTerminar = fim; som = fnSom; eventos = {}; legendaAntes = '';
    redimensionar();
    tela.classList.remove('escondido');
  }
  function terminar() {
    if (!ativo) return;
    ativo = false; desligarMotor();
    tela.classList.add('escondido'); legenda.textContent = '';
    if (aoTerminar) aoTerminar();
  }
  // devolve o tempo do 3D (ou null quando a cena é desenho)
  function atualizar(dt, sons) {
    if (!ativo) return null;
    t += dt;
    if (t >= DURACAO) { terminar(); return null; }
    const i = CENAS.findIndex(c => t < c.ate), cena = CENAS[i], lt = t - (i ? CENAS[i - 1].ate : 0);
    if (cena.legenda !== legendaAntes) { legendaAntes = cena.legenda; legenda.textContent = cena.legenda; }
    // sons nos momentos certos
    if (cena.tipo === 'demitido' && lt > 0.7) uma('grito', () => { sons.tom(220, 0.25, 'square', 0.12, 160); sons.tom(180, 0.3, 'square', 0.12, 120, 0.25); });
    if (cena.tipo === 'carteira' && lt > 0.2) uma('moedas', () => { sons.tom(1800, 0.08, 'square', 0.06); sons.tom(1500, 0.08, 'square', 0.06, null, 0.1); });
    if (cena.tipo === 'carteira' && lt > 2.3) uma('ideia', () => sons.tesouro());
    if (cena.tipo === 'hangar' && lt > 0.9) uma('motor', ligarMotor);
    if (cena.tipo === 'pane') { if (Math.random() < 0.06) engasgar(); uma('estalo', () => sons.chiado(0.3, 0.4, 600, 'lowpass')); }
    if (cena.tipo === 'queda') uma('assobio', () => { desligarMotor(); sons.tom(900, 2.4, 'sine', 0.08, 180); });
    if (cena.tipo === 'fim') uma('batida', () => { sons.chiado(1.4, 0.7, 900, 'lowpass', 60); sons.tom(70, 1.0, 'sawtooth', 0.2, 30); });
    // desenho 2D (as cenas em 3D deixam o desenho vazio para aparecer o jogo)
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, tela.width, tela.height);
    if (cena.tipo === 'demitido') cenaDemitido(lt);
    else if (cena.tipo === 'carteira') cenaCarteira(lt);
    else if (cena.tipo === 'hangar') cenaHangar(lt);
    else if (cena.tipo === 'fim') cenaFim(lt);
    return t >= INICIO_3D && cena.tipo !== 'fim' ? t - INICIO_3D : null;
  }
  return { iniciar, atualizar, pular: terminar, get ativo() { return ativo; }, get tempo() { return t; } };
})();
