// Vídeo de abertura: a história de como você foi parar na cidade escondida.
// Todas as cenas são em 3D (mundo3d.js); aqui ficam a linha do tempo, as legendas, os sons e a tela final.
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
  const DURACAO = 30;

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
    if (cena.tipo === 'fim') cenaFim(lt);
    return cena.tipo !== 'fim' ? t : null;   // o tempo do vídeo para o desenho 3D
  }
  return { iniciar, atualizar, pular: terminar, get ativo() { return ativo; }, get tempo() { return t; } };
})();
