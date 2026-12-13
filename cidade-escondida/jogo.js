// A Cidade Escondida: jogo de exploração em primeira pessoa, no estilo dos jogos 3D dos anos 90.
// Tudo (texturas, monstros, armas e sons) é desenhado pelo próprio código: não há arquivos de fora.
'use strict';
(() => {
  // ------------------------------------------------------------------ Tela (o desenho 3D fica em mundo3d.js)
  const M = window.Mundo3D;
  const cv = document.getElementById('tela');
  function redimensionar() {
    M.redimensionar();
    document.getElementById('dica-girar').classList.toggle('escondido', innerWidth >= innerHeight);
  }
  addEventListener('resize', redimensionar);
  redimensionar();
  function linha(g, x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }

  const NOMES = {
    idolo: 'o Ídolo de Ouro', escaravelho: 'o Escaravelho Sagrado', amuleto: 'o Amuleto de Rubi',
    mascara: 'a Máscara Dourada', cetro: 'o Cetro do Rei', olho: 'o Olho de Hórus', coroa: 'a Coroa do Faraó',
  };
  // quanto cada artefato vale (você quer vendê-los!)
  const VALOR_ARTEFATO = { idolo: 120, escaravelho: 80, amuleto: 100, mascara: 300, cetro: 150, olho: 90, coroa: 500 };
  const ARMAS = {
    adaga: { nome: 'Adaga', dano: 1, alcance: 1.25, espera: 0.42, cone: 0.45 },
    espada: { nome: 'Espada', dano: 2, alcance: 1.6, espera: 0.5, cone: 0.7 },
    pistola: { nome: 'Pistola', dano: 2, espera: 0.36, municao: 'balas', instantaneo: true },
    arco: { nome: 'Arco', dano: 2, espera: 0.6, municao: 'flechas', tiro: 'flecha', veloc: 13 },
    cajado: { nome: 'Cajado do Sol', dano: 4, espera: 0.75, municao: 'cristais', tiro: 'fogo', veloc: 8 },
  };
  const ORDEM_ARMAS = ['espada', 'pistola', 'arco', 'cajado'];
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
    tiro: () => { chiado(0.25, 0.5, 1800, 'lowpass', 200); tom(110, 0.18, 'square', 0.2, 40); chiado(0.05, 0.3, 4000, 'highpass'); },
    ricochete: () => chiado(0.08, 0.12, 3000, 'bandpass', 5000),
    bau: () => { chiado(0.35, 0.25, 500, 'bandpass', 250); tom(180, 0.3, 'triangle', 0.1, 120); [784, 988, 1175, 1568].forEach((f, i) => tom(f, 0.2, 'triangle', 0.16, null, 0.25 + i * 0.08)); },
    lanterna: () => tom(1800, 0.04, 'square', 0.08),
    espinho: () => { chiado(0.12, 0.25, 2500, 'highpass'); tom(300, 0.1, 'square', 0.08, 900); },
    clique: () => tom(900, 0.05, 'square', 0.12),
    pulo: () => { tom(300, 0.15, 'triangle', 0.1, 520); chiado(0.06, 0.06, 900, 'bandpass'); },
    dardo: () => { tom(1200, 0.05, 'square', 0.1); chiado(0.2, 0.15, 3500, 'bandpass', 1500, 0.05); },
    alavanca: () => { chiado(0.15, 0.2, 400, 'lowpass'); tom(220, 0.12, 'triangle', 0.15, 160); },
    sarcofago: () => { chiado(0.8, 0.3, 250, 'lowpass', 90); tom(60, 0.8, 'sawtooth', 0.08, 40); },
    passo: grama => chiado(0.07, grama ? 0.05 : 0.07, grama ? 1400 : 700, grama ? 'highpass' : 'bandpass'),
    vitoria: () => { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tom(f, 0.3, 'triangle', 0.2, null, i * 0.15)); },
  };

  // ------------------------------------------------------------------ Estado do jogo
  let estado = 'inicio'; // inicio, fase, jogando, pausa, derrota, vitoria
  let nivelAtual = 0, mapa = [], mapaW = 0, mapaH = 0, visto = [];
  let monstros = [], itens = [], tiros = [], pedrasQuiz = [], baus = [];
  // casa da charada e cidade subterrânea
  let glifos = [], glifoIdx = 0, alcapao = null, ultimaCasa = '', avisoInscricao = 0;
  let abertos = [];          // portas e passagens que você já abriu (para refazer a cidade quando voltar)
  let superficie = null;     // como a cidade de cima ficou quando você desceu
  let tesouroPego = false;
  let procuras = [], procurando = null; // lugares para procurar a caixa amarela
  let portao = null; // portão da cidade: abre quando você chega e fecha sozinho depois que você entra
  let sarcofagos = [], espinhos = [], placas = [], alavancas = [], alavIdx = 0, alavReset = 0, avisoMural = 0, danoEspinho = 0;
  const NOMES_SIMBOLO = { sol: '☀️ Sol', cobra: '🐍 Cobra', olho: '👁️ Olho', ankh: '☥ Ankh' };
  let tempoFase = 0, avisouNoite = false, passoAntes = 0;
  let quizAtual = null, filaPerguntas = [], quizCertos = 0, quizFeitos = 0, quizCertosNivel = 0;
  let def = null, nevR = 0, nevG = 0, nevB = 0;
  let tempoVisto = 0, alturas = [];
  // altura do chão em cada quadrado (escadas e andares)
  let escada = null; // escadaria com degraus menores que um quadrado (a da pirâmide)
  const hChao = (x, y) => {
    if (escada && x >= escada.x0 && x < escada.x1 && y >= escada.zTopo && y < escada.zBase) {
      return Math.min(escada.altura, (Math.floor((escada.zBase - y) / escada.passo) + 1) * escada.degrau);
    }
    const r = alturas[y | 0]; return r ? r[x | 0] || 0 : 0;
  };
  const PASSO_MAX = 0.45; // o quanto dá para subir sem pular (um degrau)
  // níveis: derrotar monstros dá XP; ao subir de nível você escolhe um poder
  const XP_MONSTRO = { esq: 10, mum: 20, far: 100 };
  const xpParaSubir = n => 30 + (n - 1) * 20;
  const HABILIDADES = {
    rapido: { icone: '🏃', nome: 'Pernas Rápidas', desc: 'Você anda 25% mais rápido.' },
    puloDuplo: { icone: '🦘', nome: 'Pulo Duplo', desc: 'Aperte pular de novo no ar para pular mais alto.' },
    escudo: { icone: '🛡️', nome: 'Escudo de Ouro', desc: 'Os monstros e armadilhas tiram 25% menos vida.' },
    ligeiro: { icone: '⚡', nome: 'Mãos Ligeiras', desc: 'Você ataca 25% mais rápido.' },
    ima: { icone: '🧲', nome: 'Ímã de Tesouros', desc: 'Pega itens e abre baús de mais longe.' },
    cura: { icone: '💚', nome: 'Cura Sozinha', desc: 'A vida volta devagar, sozinha.' },
  };
  let subidasPendentes = 0, opcaoEspecial = null;
  const J = { binoculos: false, dinheiro: 0, nivel: 1, xp: 0, forca: 0, vidaMax: 100, hab: {}, usouDuplo: false, z: 0, vz: 0, noChao: true, lanterna: false, coice: 0, noite: 0, mirando: false, olhar: 0, x: 0, y: 0, a: 0, vida: 100, arma: 'adaga', tem: {}, mun: {}, chave: false, artefatos: 0, precisa: 0, espera: 0, anim: 0, passo: 0, dor: 0 };
  let guardado = null; // como o jogador estava no começo da fase
  let tempoTotal = 0, derrotados = 0, artefatosTotal = 0;
  let avisoTempo = 0, avisoCooldown = 0, mostrarMapa = !matchMedia('(pointer: coarse)').matches;
  let chefeChamouAjuda = 0;

  const TILE = { '#': 1, M: 2, T: 3, G: 4, D: 5, L: 6, E: 7, S: 8, P: 9, R: 10, Y: 11, A: 12, O: 13, K: 14, '^': 0, X: 15, J: 15, I: 16, '*': 17, U: 18 };

  function inventarioInicial() {
    J.mapaTesouro = null;
    J.dinheiro = 0; J.vida = 100; J.vidaMax = 100; J.nivel = 1; J.xp = 0; J.forca = 0; J.hab = {}; subidasPendentes = 0; J.arma = 'espada';
    J.tem = { espada: true, pistola: false, arco: false, cajado: false };
    J.mun = { balas: 0, flechas: 0, cristais: 0 };
    tesouroPego = false; tempoTotal = 0; derrotados = 0; artefatosTotal = 0; quizCertos = 0; quizFeitos = 0;
  }
  function guardarInventario() {
    guardado = { dinheiro: J.dinheiro, tesouroPego, nivel: J.nivel, xp: J.xp, forca: J.forca, vidaMax: J.vidaMax, hab: { ...J.hab }, vida: Math.max(J.vida, J.vidaMax * 0.6), arma: J.arma, tem: { ...J.tem }, mun: { ...J.mun }, derrotados, artefatosTotal, quizCertos, quizFeitos };
  }
  function restaurarInventario() {
    J.dinheiro = guardado.dinheiro; tesouroPego = guardado.tesouroPego; J.nivel = guardado.nivel; J.xp = guardado.xp; J.forca = guardado.forca; J.vidaMax = guardado.vidaMax; J.hab = { ...guardado.hab }; subidasPendentes = 0;
    J.vida = guardado.vida; J.arma = guardado.arma; J.tem = { ...guardado.tem }; J.mun = { ...guardado.mun };
    derrotados = guardado.derrotados; artefatosTotal = guardado.artefatosTotal;
    quizCertos = guardado.quizCertos; quizFeitos = guardado.quizFeitos;
  }

  function carregarNivel(i) { nivelAtual = i; superficie = null; carregarDef(NIVEIS[i]); }
  function carregarDef(d) {
    def = d;
    [nevR, nevG, nevB] = def.nevoa;
    mapaH = def.mapa.length; mapaW = def.mapa[0].length;
    mapa = []; visto = []; monstros = []; itens = []; tiros = []; pedrasQuiz = []; baus = [];
    sarcofagos = []; espinhos = []; placas = []; alavancas = []; alavIdx = 0; alavReset = 0;
    portao = null; procurando = null;
    procuras = (d.procurar || []).map(p => ({ ...p, achou: false }));
    glifos = []; glifoIdx = 0; alcapao = null; ultimaCasa = ''; abertos = [];
    let il = 0, ig = 0;
    tempoFase = 0; avisouNoite = false;
    let ia = 0, iw = 0;
    J.chave = false; J.artefatos = 0; J.precisa = def.artefatos.length; chefeChamouAjuda = 0;
    for (let y = 0; y < mapaH; y++) {
      mapa.push(new Uint8Array(mapaW)); visto.push(new Uint8Array(mapaW));
      for (let x = 0; x < mapaW; x++) {
        const ch = def.mapa[y][x];
        const cx = x + 0.5, cy = y + 0.5;
        if (TILE[ch]) mapa[y][x] = TILE[ch];
        if (ch === 'O') { if (!portao) portao = { casas: [], estado: 'fechado' }; portao.casas.push([x, y]); }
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
        else if (ch === 'b') {
          // mais ou menos metade dos baús tem dinheiro ($10 a $50); sempre os mesmos baús
          const sorte = (x * 7 + y * 13) % 10;
          baus.push({ x: cx, y: cy, aberto: false, dinheiro: sorte < 5 ? 10 + sorte * 10 : 0 });
        }
        else if (ch === '$') baus.push({ x: cx, y: cy, aberto: tesouroPego, ouro: true });
        else if (ch === 'g') glifos.push({ x: cx, y: cy, simbolo: def.glifos[ig++], pisado: false });
        else if (ch === 'H') alcapao = { x: cx, y: cy, aberto: false };
        else if (ch === 'z' || ch === 'Z') sarcofagos.push({ x: cx, y: cy, dorme: true, guardiao: ch === 'Z', sai: 0 });
        else if (ch === 'x') espinhos.push({ x: cx, y: cy, fase: (x * 0.21 + y * 0.47) % 2.8, altura: 0, antes: 0 });
        else if (ch === 'v') placas.push({ x: cx, y: cy, armada: true, fora: 0, baixa: false });
        else if (ch === 'l') alavancas.push({ x: cx, y: cy, simbolo: def.alavancas[il++], puxada: false, armada: true });
        else if (ch === 'p') itens.push({ x: cx, y: cy, tipo: 'balas', nome: 'balas' });
        else if (ch === 'k') itens.push({ x: cx, y: cy, tipo: 'chave', nome: 'chave' });
      }
    }
    J.espera = 0; J.anim = 0; J.dor = 0; J.olhar = 0; tempoVisto = 0;
    alturas = [];
    escada = def.escada ? { ...def.escada, passo: (def.escada.zBase - def.escada.zTopo) / def.escada.degraus, degrau: def.escada.altura / def.escada.degraus } : null;
    for (let y = 0; y < mapaH; y++) alturas.push(new Float32Array(mapaW));
    for (const [x0, y0, x1, y1, h] of (def.degraus || [])) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) alturas[y][x] = h;
    J.z = hChao(J.x, J.y); J.vz = 0; J.noChao = true;
    for (const m of monstros) m.z = hChao(m.x, m.y);
    // a frente de cada sarcófago fica para um lado livre
    for (const z of sarcofagos) {
      const zx = z.x | 0, zy = z.y | 0;
      const livreEm = (a, b) => mapa[b] && mapa[b][a] === 0 && !'zZbl'.includes(def.mapa[b][a]);
      const f = [[0, 1], [1, 0], [0, -1], [-1, 0]].find(([dx, dy]) => livreEm(zx + dx, zy + dy)) || [0, 1];
      z.frente = f;
    }
    M.carregarNivel(def, mapa, entidades(), alturas);
  }
  const entidades = () => ({ procuras, monstros, itens, pedras: pedrasQuiz, baus, sarcofagos, espinhos, placas, alavancas, glifos, alcapao });
  // abrir uma porta ou passagem (e lembrar disso)
  function abrirNoMapa(x, y) { abertos.push([x, y, mapa[y][x]]); mapa[y][x] = 0; M.abrirBloco(x, y); }

  // ------------------------------------------------------------------ Descer para a cidade subterrânea e voltar
  function descerSubterraneo() {
    superficie = {
      def, mapa, visto, alturas, escada, mapaW, mapaH, monstros: monstros.filter(m => !m.morrendo), itens, pedrasQuiz, baus,
      procuras, sarcofagos, espinhos, placas, alavancas, portao, glifos, alcapao, abertos, tempoFase, avisouNoite,
      artefatos: J.artefatos, precisa: J.precisa, chave: J.chave, a: J.a,
    };
    for (const m of superficie.monstros) m.modelo = null;
    sons.portal();
    carregarDef(SUBTERRANEO);
    J.artefatos = superficie.artefatos; J.precisa = superficie.precisa; J.chave = superficie.chave;
    telaFase();
  }
  function voltarSuperficie() {
    const s = superficie; superficie = null;
    def = s.def; [nevR, nevG, nevB] = def.nevoa;
    mapa = s.mapa; visto = s.visto; alturas = s.alturas; escada = s.escada; mapaW = s.mapaW; mapaH = s.mapaH;
    monstros = s.monstros; itens = s.itens; pedrasQuiz = s.pedrasQuiz; baus = s.baus; sarcofagos = s.sarcofagos;
    espinhos = s.espinhos; placas = s.placas; alavancas = s.alavancas; portao = s.portao; glifos = s.glifos; alcapao = s.alcapao; procuras = s.procuras; procurando = null;
    abertos = s.abertos; tempoFase = s.tempoFase; avisouNoite = s.avisouNoite; tiros = [];
    J.artefatos = s.artefatos; J.precisa = s.precisa; J.chave = s.chave;
    // as portas que já estavam abertas são desenhadas de novo e abrem na hora
    for (const [x, y, t] of abertos) mapa[y][x] = t;
    M.carregarNivel(def, mapa, entidades(), alturas);
    for (const [x, y] of abertos) { mapa[y][x] = 0; M.abrirBloco(x, y); }
    aoLadoDoAlcapao();
    sons.portal();
    mudarEstado('jogando', null); travarMouse();
    avisar('Você subiu de volta para a cidade de cima!', 3);
  }

  // você aparece ao lado do alçapão
  function aoLadoDoAlcapao() {
    const ax = alcapao.x | 0, ay = alcapao.y | 0;
    const lado = [[0, -1], [1, 0], [-1, 0], [0, 1]].find(([dx, dy]) => mapa[ay + dy] && mapa[ay + dy][ax + dx] === 0) || [0, -1];
    J.x = ax + 0.5 + lado[0]; J.y = ay + 0.5 + lado[1]; J.a = Math.atan2(lado[1], lado[0]);
    J.z = hChao(J.x, J.y); J.vz = 0; J.noChao = true; ultimaCasa = (J.x | 0) + ',' + (J.y | 0);
  }

  // as pedras da charada: pise na ordem certa
  function pisarGlifo(gl) {
    if (gl.simbolo === def.ordemGlifos[glifoIdx]) {
      gl.pisado = true; M.glifo(gl, true); glifoIdx++; sons.clique(); sons.item();
      if (glifoIdx === def.ordemGlifos.length) {
        alcapao.aberto = true; M.abrirAlcapao(); sons.porta(); sons.tesouro();
        avisar('Um alçapão se abriu no chão! Uma escada desce para baixo da terra...', 4);
      } else avisar(`${NOMES_SIMBOLO[gl.simbolo]}: certo! (${glifoIdx} de ${def.ordemGlifos.length})`, 1.8);
    } else {
      glifoIdx = 0;
      for (const g of glifos) { g.pisado = false; M.glifo(g, false); }
      sons.alerta();
      dispararDardos((J.x | 0) + 0.5, (J.y | 0) + 0.5);
      avisar('Ordem errada! As pedras voltaram... Leia a inscrição na parede de novo.', 3);
    }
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
  function degrauOk(x, y, r, z) {
    return hChao(x - r, y - r) <= z + PASSO_MAX && hChao(x + r, y - r) <= z + PASSO_MAX && hChao(x - r, y + r) <= z + PASSO_MAX && hChao(x + r, y + r) <= z + PASSO_MAX;
  }
  function podeAndar(x, y) {
    if (!livre(x, y, 0.25) || !degrauOk(x, y, 0.25, J.z)) return false;
    for (const q of pedrasQuiz) if (Math.hypot(q.x - x, q.y - y) < 0.5) return false;
    for (const b of baus) if (Math.hypot(b.x - x, b.y - y) < 0.55) return false;
    if (def.destrocos && Math.hypot(def.destrocos[0] - x, def.destrocos[1] - y) < 1.1) return false; // o avião que caiu
    for (const z of sarcofagos) if (Math.hypot(z.x - x, z.y - y) < 0.55) return false;
    for (const l of alavancas) if (Math.hypot(l.x - x, l.y - y) < 0.45) return false;
    return true;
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
  let mouseDY = 0, toqueOlhar = 0, mouseDX = 0, toqueGiro = 0, joyX = 0, joyY = 0, atacarSegurado = false, usouToque = false;

  addEventListener('keydown', e => {
    teclas[e.code] = true;
    if (estado === 'jogando') {
      if (e.code === 'Space') { pular(); e.preventDefault(); }
      if (e.code === 'KeyJ' || e.code === 'Enter') atacarSegurado = true;
      if (/^Digit[1-4]$/.test(e.code)) escolherArma(ORDEM_ARMAS[+e.code.slice(5) - 1]);
      if (e.code === 'KeyQ' || e.code === 'Tab') { trocarArma(); e.preventDefault(); }
      if (e.code === 'KeyM') alternarMapa();
      if (e.code === 'KeyE') alternarMira();
      if (e.code === 'KeyF' || e.code === 'KeyL') alternarLanterna();
      if (e.code === 'KeyB') alternarBinoculos();
      if (e.code === 'KeyR') comecarProcura();
      if (e.code === 'KeyT' && J.mapaTesouro && nivelAtual === 0 && !superficie) abrirMapaTesouro(false);   // T de tesouro
      if (e.code === 'KeyP' || e.code === 'Escape') pausar();
    } else if (estado === 'pausa' && (e.code === 'KeyP')) continuar();
    else if (estado === 'video') { if (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space') { Abertura.pular(); e.preventDefault(); } }
    else if (estado === 'nivel') {
      if (e.code === 'Digit1' || e.code === 'Numpad1') escolherPoder('forca');
      if (e.code === 'Digit2' || e.code === 'Numpad2') escolherPoder('vida');
      if (e.code === 'Digit3' || e.code === 'Numpad3') escolherPoder('especial');
    }
    else if (estado === 'quiz') {
      if (/^(Digit|Numpad)[1-3]$/.test(e.code)) responder(+e.code.slice(-1) - 1);
      if (e.code === 'Enter' || e.code === 'Space') { fecharQuiz(); e.preventDefault(); }
    }
  });
  addEventListener('keyup', e => { teclas[e.code] = false; if (e.code === 'KeyJ' || e.code === 'Enter') atacarSegurado = false; });

  cv.addEventListener('mousedown', e => {
    if (estado !== 'jogando' || usouToque) return;
    if (document.pointerLockElement !== cv) travarMouse();
    if (e.button === 0) atacarSegurado = true;
    if (e.button === 2) mirar(true);
  });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('mouseup', e => { if (e.button === 2) mirar(false); });
  addEventListener('mouseup', () => { if (!usouToque) atacarSegurado = false; });
  addEventListener('mousemove', e => { if (document.pointerLockElement === cv) { mouseDX += e.movementX; mouseDY += e.movementY; } });
  document.addEventListener('pointerlockchange', () => {
    // o mouse só fica preso durante o jogo (numa tela de escolha ele precisa clicar)
    if (document.pointerLockElement && estado !== 'jogando') { document.exitPointerLock(); return; }
    if (!document.pointerLockElement && estado === 'jogando') pausar();
  });

  // Toque: lado esquerdo = controle de andar; lado direito = olhar
  const joyBase = document.getElementById('joy-base'), joyPino = document.getElementById('joy-pino');
  let joyId = null, joyCX = 0, joyCY = 0, olharId = null, olharX = 0, olharY = 0;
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
      } else if (olharId === null) { olharId = t.identifier; olharX = t.clientX; olharY = t.clientY; }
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
      } else if (t.identifier === olharId) { toqueGiro += t.clientX - olharX; olharX = t.clientX; toqueOlhar += t.clientY - olharY; olharY = t.clientY; }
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
  // binóculo: aproxima bastante a visão (para ver longe)
  function binoculos(sim) {
    J.binoculos = sim && estado === 'jogando';
    if (J.binoculos && J.mirando) mirar(false);
    document.getElementById('binoculos').classList.toggle('escondido', !J.binoculos);
    document.body.classList.toggle('binoculos', J.binoculos);
    document.getElementById('btn-binoculos').classList.toggle('ligado', J.binoculos);
  }
  function alternarBinoculos() { if (estado === 'jogando') { binoculos(!J.binoculos); sons.clique(); } }
  const btnBin = document.getElementById('btn-binoculos');
  btnBin.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); alternarBinoculos(); }, { passive: false });
  btnBin.addEventListener('click', () => { if (!usouToque) alternarBinoculos(); });
  function mirar(sim) {
    if (sim && J.binoculos) binoculos(false);
    J.mirando = sim && estado === 'jogando';
    document.getElementById('mira').classList.toggle('mirando', J.mirando);
    document.getElementById('btn-mirar').classList.toggle('ligado', J.mirando);
  }
  function alternarMira() { mirar(!J.mirando); }
  const btnMirar = document.getElementById('btn-mirar');
  btnMirar.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); alternarMira(); }, { passive: false });
  btnMirar.addEventListener('click', () => { if (!usouToque) alternarMira(); });
  function pular() {
    if (estado !== 'jogando') return;
    if (J.noChao) { J.vz = 6.2; J.noChao = false; J.usouDuplo = false; sons.pulo(); }
    else if (J.hab.puloDuplo && !J.usouDuplo) { J.vz = 5.6; J.usouDuplo = true; sons.pulo(); }
  }
  const btnPular = document.getElementById('btn-pular');
  btnPular.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); iniciarSom(); pular(); }, { passive: false });
  btnPular.addEventListener('click', () => { if (!usouToque) pular(); });
  function alternarLanterna() {
    if (estado !== 'jogando') return;
    J.lanterna = !J.lanterna; sons.lanterna();
    document.getElementById('btn-lanterna').classList.toggle('ligado', J.lanterna);
  }
  const btnLanterna = document.getElementById('btn-lanterna');
  btnLanterna.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); alternarLanterna(); }, { passive: false });
  btnLanterna.addEventListener('click', () => { if (!usouToque) alternarLanterna(); });
  function alternarMapa() { mostrarMapa = !mostrarMapa; atualizarVisibilidade(); }

  // ------------------------------------------------------------------ Ações
  const dano = A => A.dano * (1 + 0.35 * J.forca);
  const esperaArma = A => A.espera * (J.hab.ligeiro ? 0.75 : 1);
  function atacar() {
    if (estado !== 'jogando' || J.espera > 0) return;
    if (J.binoculos) binoculos(false);   // para atacar, abaixa o binóculo
    const A = ARMAS[J.arma];
    if (A.municao) {
      if (J.mun[A.municao] <= 0) {
        sons.vazio(); avisar({ flechas: 'Acabaram as flechas!', cristais: 'Acabaram os cristais!', balas: 'Acabaram as balas! Procure baús.' }[A.municao], 1.6);
        J.arma = 'espada'; J.espera = 0.3; return;
      }
      J.mun[A.municao]--;
      if (A.instantaneo) { disparar(A); J.espera = esperaArma(A); J.anim = A.espera; return; }
      const dx = Math.cos(J.a), dy = Math.sin(J.a);
      const t = { x: J.x + dx * 0.3, y: J.y + dy * 0.3, alt: J.z + 0.55, dx, dy, v: A.veloc, dano: dano(A), meu: true, tipo: A.tiro, vida: 3 };
      tiros.push(t); M.addTiro(t);
      sons[A.tiro === 'fogo' ? 'fogo' : 'flecha']();
    } else {
      sons.golpe();
      let acertou = false;
      for (const m of monstros) {
        if (m.morrendo) continue;
        const dx = m.x - J.x, dy = m.y - J.y, d = Math.hypot(dx, dy);
        if (d > A.alcance + (m.chefe ? 0.3 : 0) || Math.abs((m.z || 0) - J.z) > 1.0) continue;
        let ang = Math.atan2(dy, dx) - J.a;
        ang = Math.atan2(Math.sin(ang), Math.cos(ang));
        if (Math.abs(ang) > A.cone) continue;
        ferir(m, dano(A), dx / d, dy / d); acertou = true;
      }
      if (acertou) sons.acerto();
    }
    J.espera = esperaArma(A); J.anim = A.espera;
  }

  // A pistola acerta na hora o primeiro monstro na frente da mira (ou a parede)
  function disparar(A) {
    const cx = Math.cos(J.a), cy = Math.sin(J.a);
    let alvo = null, melhor = 99;
    for (const m of monstros) {
      if (m.morrendo) continue;
      const dx = m.x - J.x, dy = m.y - J.y, t = dx * cx + dy * cy;
      if (t <= 0 || t > 25 || Math.abs((m.z || 0) - J.z) > 1.2) continue;
      const lado = Math.abs(dx * cy - dy * cx);
      if (lado < (m.chefe ? 0.55 : 0.33) && t < melhor && enxerga(J.x, J.y, m.x, m.y)) { melhor = t; alvo = m; }
    }
    let hx, hy;
    if (alvo) { hx = J.x + cx * (melhor - 0.25); hy = J.y + cy * (melhor - 0.25); ferir(alvo, dano(A), cx, cy); sons.acerto(); }
    else {
      let t = 0.2; while (t < 30 && !solido(J.x + cx * t, J.y + cy * t)) t += 0.04;
      hx = J.x + cx * (t - 0.04); hy = J.y + cy * (t - 0.04); sons.ricochete();
    }
    sons.tiro(); J.coice = 1;
    M.disparo(hx, hy, !!alvo, J.olhar, alvo ? (alvo.z || 0) : J.z, hChao(hx, hy));
  }

  function ferir(m, dano, nx, ny) {
    m.vida -= dano; m.brilho = 0.15; m.acordado = true;
    if (!m.chefe) { const kx = m.x + nx * 0.25, ky = m.y + ny * 0.25; if (livre(kx, ky, 0.3)) { m.x = kx; m.y = ky; } }
    if (m.vida <= 0) {
      m.morrendo = 0.001; derrotados++;
      ganharXP(XP_MONSTRO[m.tipo] || 10);
      if (m.tipo === 'esq') sons.ossos(); else sons.gemido();
      if (m.chefe) {
        novoItem({ x: m.x, y: m.y, tipo: 'artefato', nome: 'coroa' });
        avisar('O Faraó Múmia virou pó! Pegue a Coroa!', 3);
        sons.vitoria();
      } else if (m.tipo === 'mum' && Math.random() < 0.5) {
        novoItem({ x: m.x, y: m.y, tipo: 'pocao', nome: 'pocao' });
      }
    } else if (m.chefe && ((chefeChamouAjuda === 0 && m.vida <= m.vidaMax / 2) || (chefeChamouAjuda === 1 && m.vida <= m.vidaMax / 4))) {
      chefeChamouAjuda++; sons.alerta();
      const n = acordarGuardioes(2, m.x, m.y, 30);
      avisar(n ? 'O Faraó abriu os sarcófagos! Os esqueletos estão saindo!' : 'O Faraó está furioso!', 2.5);
    }
  }

  function novoItem(it) { itens.push(it); M.addItem(it); }
  // a flecha que errou bate na parede (ou no chão) e cai: fica no chão para você pegar de volta
  function soltarFlecha(t) {
    let x = t.x, y = t.y;
    for (let k = 0; k < 6 && solido(x, y); k++) { x -= t.dx * 0.15; y -= t.dy * 0.15; }   // um pouco antes da parede
    if (solido(x, y)) return;
    if (t.vida > 0) sons.clique();   // toc! na parede
    novoItem({ x, y, tipo: 'flecha', nome: 'flecha', cai: t.alt, ang: Math.atan2(t.dx, t.dy) });
  }
  function ganharXP(q) {
    J.xp += q;
    const el = document.getElementById('xp-ganho');
    el.textContent = `+${q} XP`; el.classList.remove('mostra'); void el.offsetWidth; el.classList.add('mostra');
    while (J.xp >= xpParaSubir(J.nivel + subidasPendentes)) { J.xp -= xpParaSubir(J.nivel + subidasPendentes); subidasPendentes++; }
  }
  function novoMonstro(m) { monstros.push(m); M.addMonstro(m); }

  function machucarJogador(dano) {
    if (J.hab.escudo) dano *= 0.75;
    J.vida -= dano; J.dor = 0.4; sons.dor();
    if (J.vida <= 0) { J.vida = 0; perder(); }
  }

  function pegar(it) {
    if (it.tipo === 'artefato') {
      J.artefatos++; artefatosTotal++; sons.tesouro();
      const valor = VALOR_ARTEFATO[it.nome] || 100; J.dinheiro += valor;
      const falta = J.precisa - J.artefatos;
      const doMapa = J.mapaTesouro && Math.hypot(J.mapaTesouro.x - it.x, J.mapaTesouro.y - it.y) < 0.1;
      if (doMapa) { J.mapaTesouro = null; atualizarVisibilidade(); }
      avisar((doMapa ? 'O mapa estava certo! ' : '') + `Você achou ${NOMES[it.nome]}! Vale $${valor}.` + (falta > 0 ? ` Faltam ${falta}.` : ' Agora siga em frente!'), 3);
    } else if (it.tipo === 'arma') {
      J.tem[it.nome] = true; J.arma = it.nome; sons.tesouro();
      if (it.nome === 'arco') J.mun.flechas += 12;
      if (it.nome === 'pistola') J.mun.balas += 18;
      if (it.nome === 'cajado') J.mun.cristais += 8;
      avisar(`Você pegou: ${ARMAS[it.nome].nome}!`, 2.5);
    } else if (it.tipo === 'pocao') {
      if (J.vida >= J.vidaMax) return false;
      J.vida = Math.min(J.vidaMax, J.vida + 30); sons.item(); avisar('+30 de vida', 1.2);
    } else if (it.tipo === 'flechas') { J.mun.flechas += 8; sons.item(); avisar('+8 flechas', 1.2); }
    else if (it.tipo === 'flecha') { J.mun.flechas += 1; sons.item(); avisar('Você pegou a flecha de volta! +1 flecha', 1.4); }
    else if (it.tipo === 'balas') { J.mun.balas += 10; sons.item(); avisar('+10 balas', 1.2); }
    else if (it.tipo === 'cristais') { J.mun.cristais += 5; sons.item(); avisar('+5 cristais do sol', 1.2); }
    else if (it.tipo === 'chave') { J.chave = true; sons.tesouro(); avisar('Você pegou a Chave do Templo!', 2.5); }
    return true;
  }

  // Baús: abrem quando você chega perto e dão dois prêmios
  function abrirBau(b) {
    b.aberto = true; M.abrirBau(b); sons.bau();
    if (b.ouro) {
      tesouroPego = true; sons.vitoria();
      J.mun.balas += 25; J.mun.flechas += 15; J.mun.cristais += 10; J.vida = J.vidaMax; subidasPendentes++;
      avisar('💰 O TESOURO DA CIDADE SUBTERRÂNEA! Você ganhou um nível, vida cheia e muita munição!', 4);
      return;
    }
    const opcoes = [];
    if (J.vida < J.vidaMax) opcoes.push(['+30 de vida', () => { J.vida = Math.min(J.vidaMax, J.vida + 30); }]);
    opcoes.push(['+12 balas', () => { J.mun.balas += 12; }]);
    if (J.tem.arco || nivelAtual === 0) opcoes.push(['+8 flechas', () => { J.mun.flechas += 8; }]);
    if (J.tem.cajado || nivelAtual > 0) opcoes.push(['+5 cristais do sol', () => { J.mun.cristais += 5; }]);
    if (!J.tem.pistola && Math.random() < 0.35) opcoes.unshift(['a Pistola', () => { J.tem.pistola = true; J.arma = 'pistola'; J.mun.balas += 18; }]);
    const ganhou = [];
    for (let i = 0; i < 2 && opcoes.length; i++) {
      const k = i === 0 && opcoes[0][0] === 'a Pistola' ? 0 : Math.floor(Math.random() * opcoes.length);
      const [txt, f] = opcoes.splice(k, 1)[0]; f(); ganhou.push(txt);
    }
    if (b.dinheiro) { J.dinheiro += b.dinheiro; hudAntes = ''; ganhou.push(`$${b.dinheiro} em dinheiro 💰`); tom(1800, 0.08, 'square', 0.06, null, 0.5); tom(1500, 0.08, 'square', 0.06, null, 0.6); }
    const ult = ganhou.pop();
    avisar('Baú aberto! Você ganhou ' + (ganhou.length ? ganhou.join(', ') + ' e ' : '') + ult + '.', 3);
  }

  // ------------------------------------------------------------------ Armadilhas, sarcófagos e alavancas
  const naCasa = (o) => (J.x | 0) === (o.x | 0) && (J.y | 0) === (o.y | 0);
  function alturaEspinho(t) {
    if (t < 1.8) return 0;
    if (t < 2.15) return 0.12;          // tremem um pouco: aviso!
    if (t < 2.25) return 0.12 + (t - 2.15) * 8.8;
    if (t < 2.65) return 1;
    return Math.max(0, 1 - (t - 2.65) * 6.7);
  }
  // dardos saem das paredes dos dois lados, na linha da placa
  function dispararDardos(cx, cy) {
    const bate = (dx, dy) => { for (let k = 1; k <= 7; k++) if (solido(cx + dx * k, cy + dy * k)) return k; return 0; };
    let eixos = [[1, 0], [0, 1]].map(([dx, dy]) => ({ dx, dy, a: bate(dx, dy), b: bate(-dx, -dy) }));
    eixos.sort((p, q) => ((q.a > 0) + (q.b > 0)) - ((p.a > 0) + (p.b > 0)));
    const e = eixos[0];
    for (const [sx, k] of [[1, e.a], [-1, e.b]]) {
      if (!k) continue;
      const x = cx + e.dx * sx * (k - 0.55), y = cy + e.dy * sx * (k - 0.55);
      const t = { x, y, alt: hChao(cx, cy) + 0.55, dx: -e.dx * sx, dy: -e.dy * sx, v: 10, dano: 12, meu: false, tipo: 'dardo', vida: 2 };
      tiros.push(t); M.addTiro(t);
    }
    sons.dardo();
  }
  function abrirSarcofago(z) {
    if (!z.dorme) return false;
    z.dorme = false; z.sai = 0.8; M.abrirSarcofago(z); sons.sarcofago();
    return true;
  }
  // abre os sarcófagos guardiões mais perto de (x, y)
  function acordarGuardioes(qtd, x, y, raio) {
    const lista = sarcofagos.filter(z => z.dorme && z.guardiao && Math.hypot(z.x - x, z.y - y) < raio)
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
    let n = 0;
    for (const z of lista) { if (n >= qtd) break; if (abrirSarcofago(z)) n++; }
    return n;
  }
  function atualizarPortao() {
    if (!portao) return;
    const linha = portao.casas[0][1];
    const cx = portao.casas.reduce((a, [x]) => a + x + 0.5, 0) / portao.casas.length;
    const d = Math.hypot(cx - J.x, linha + 0.5 - J.y);
    const noVao = Math.abs(J.y - (linha + 0.5)) < 0.85 && Math.abs(J.x - cx) < 1.3;
    const abrir = () => { portao.estado = 'aberto'; for (const [x, y] of portao.casas) mapa[y][x] = 0; M.portao(true); sons.porta(); };
    const fechar = () => { portao.estado = 'fechado'; portao.pronto = false; for (const [x, y] of portao.casas) mapa[y][x] = 13; M.portao(false); sons.porta(); };
    if (portao.estado === 'fechado') {
      if (d > 3.2) portao.pronto = true;
      const primeira = !portao.entrou && J.y > linha + 0.5 && d < 2.6;
      const deVolta = portao.entrou && portao.pronto && d < 2.2;
      if (primeira) { abrir(); sons.alerta(); avisar('O portão da cidade perdida se abriu...', 2.5); }
      else if (deVolta) { abrir(); avisar('Você abriu o portão de novo.', 1.8); }
    } else if (!noVao) {
      if (!portao.entrou && J.y < linha - 0.9) {
        // a primeira vez que você entra, o portão fecha sozinho atrás de você (que susto!)
        portao.entrou = true; fechar(); sons.sarcofago();
        avisar('BUM! O portão se fechou sozinho atrás de você! (Chegue perto dele para abrir de novo.)', 3.5);
      } else if (portao.entrou && d > 4.5) fechar();
    }
  }
  // Procurar: fique parado 5 segundos perto do lugar e ache a caixa amarela
  const btnProcurar = document.getElementById('btn-procurar'), caixaProcura = document.getElementById('procura');
  const DURACAO_PROCURA = 5;
  const lugarPerto = () => procuras.find(p => !p.achou && Math.hypot(p.x - J.x, p.y - J.y) < 1.8);
  function comecarProcura() {
    if (estado !== 'jogando' || procurando) return;
    const p = lugarPerto(); if (!p) return;
    procurando = { p, t: 0, x: J.x, y: J.y, seg: -1 };
    sons.clique();
  }
  function atualizarProcura(dt) {
    const perto = !procurando && estado === 'jogando' ? lugarPerto() : null;
    btnProcurar.classList.toggle('escondido', !perto);
    caixaProcura.classList.toggle('escondido', !procurando);
    if (!procurando) return;
    if (Math.hypot(J.x - procurando.x, J.y - procurando.y) > 0.35) { procurando = null; avisar('Você se mexeu e parou de procurar.', 1.5); return; }
    procurando.t += dt;
    const falta = Math.ceil(DURACAO_PROCURA - procurando.t);
    if (falta !== procurando.seg) { procurando.seg = falta; document.getElementById('procura-texto').textContent = `🔍 Procurando ${procurando.p.nome}... ${falta}`; chiado(0.25, 0.12, 900, 'bandpass'); }
    document.getElementById('barra-procura').style.width = Math.min(100, procurando.t / DURACAO_PROCURA * 100) + '%';
    if (procurando.t >= DURACAO_PROCURA) {
      const p = procurando.p; procurando = null; p.achou = true;
      J.dinheiro += p.dinheiro; hudAntes = '';
      M.caixaAmarela(p); sons.bau();
      const alvo = p.mapa && artefatoMaisPerto(p.x, p.y);
      if (alvo) {
        J.mapaTesouro = { x: alvo.x, y: alvo.y, nome: alvo.nome, de: [p.x, p.y], dinheiro: p.dinheiro };
        mostrarMapa = true;   // o mapa do canto aparece para mostrar o X
        abrirMapaTesouro(true);
      } else avisar(`Você achou uma caixa amarela! Dentro tinha um pouco de dinheiro: $${p.dinheiro} 💰`, 3.5);
    }
  }
  btnProcurar.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); comecarProcura(); }, { passive: false });
  btnProcurar.addEventListener('click', () => comecarProcura());

  function atualizarDesafios(dt) {
    atualizarProcura(dt);
    // casa da charada
    if (glifos.length && alcapao && !alcapao.aberto && J.noChao) {
      const casa = (J.x | 0) + ',' + (J.y | 0);
      if (casa !== ultimaCasa) {
        ultimaCasa = casa;
        const gl = glifos.find(g => naCasa(g));
        if (gl && !gl.pisado) pisarGlifo(gl);
      }
    }
    if (alcapao && alcapao.aberto && Math.hypot(alcapao.x - J.x, alcapao.y - J.y) < 0.45) { descerSubterraneo(); return; }
    avisoInscricao -= dt;
    if (def.charada && avisoInscricao <= 0) {
      const px = J.x | 0, py = J.y | 0;
      for (let y = py - 2; y <= py + 2 && avisoInscricao <= 0; y++) for (let x = px - 2; x <= px + 2; x++) {
        if (mapa[y] && mapa[y][x] === 16 && Math.hypot(x + 0.5 - J.x, y + 0.5 - J.y) < 2.6 && !(alcapao && alcapao.aberto)) {
          avisoInscricao = 9; avisar('📜 A inscrição na parede diz: "' + def.charada + '"', 8); break;
        }
      }
    }
    atualizarPortao();
    // sarcófagos: os comuns abrem quando você chega perto; depois sai um monstro
    for (const z of sarcofagos) {
      if (z.dorme && !z.guardiao && Math.hypot(z.x - J.x, z.y - J.y) < 2.4 && enxerga(J.x, J.y, z.x, z.y)) abrirSarcofago(z);
      if (z.sai > 0) {
        z.sai -= dt;
        if (z.sai <= 0) {
          const m = MONSTROS[def.monstroDoSarcofago || 's'];
          novoMonstro({ ...m, z: hChao(z.x, z.y), x: z.x + z.frente[0] * 0.8, y: z.y + z.frente[1] * 0.8, vidaMax: m.vida, acordado: true, cd: 1.2, anim: 0, golpe: 0, brilho: 0, morrendo: 0 });
        }
      }
    }
    // espinhos
    danoEspinho -= dt;
    for (const e of espinhos) {
      const t = (tempoFase + e.fase) % 2.8;
      e.altura = alturaEspinho(t);
      if (e.antes < 0.5 && e.altura >= 0.5 && Math.hypot(e.x - J.x, e.y - J.y) < 6) sons.espinho();
      e.antes = e.altura;
      if (e.altura > 0.6 && naCasa(e) && J.z < hChao(e.x, e.y) + 0.3 && danoEspinho <= 0) {
        danoEspinho = 0.9; machucarJogador(18);
        if (avisoCooldown <= 0) { avisar('Ai! Espinhos! Passe quando eles descerem.', 1.8); avisoCooldown = 2; }
        if (estado !== 'jogando') return;
      }
    }
    // placas de pressão
    for (const p of placas) {
      const em = naCasa(p) && J.z < hChao(p.x, p.y) + 0.1;
      p.baixa = em;
      if (em && p.armada) { p.armada = false; sons.clique(); dispararDardos(p.x, p.y); }
      if (!em) { p.fora += dt; if (p.fora > 1.2) p.armada = true; } else p.fora = 0;
    }
    // alavancas: puxe na ordem que o mural mostra
    if (alavReset > 0) {
      alavReset -= dt;
      if (alavReset <= 0) for (const l of alavancas) l.puxada = false;
    }
    for (const l of alavancas) {
      const d = Math.hypot(l.x - J.x, l.y - J.y);
      if (d > 1.3) l.armada = true;
      if (alavIdx < 0 || !l.armada || l.puxada || d > 1.0 || alavReset > 0) continue;
      l.armada = false; l.puxada = true; sons.alavanca();
      if (l.simbolo === def.sequencia[alavIdx]) {
        alavIdx++;
        if (alavIdx === def.sequencia.length) {
          alavIdx = -1; sons.tesouro(); sons.porta();
          for (let y = 0; y < mapaH; y++) for (let x = 0; x < mapaW; x++) if (mapa[y][x] === 10) abrirNoMapa(x, y);
          avisar('Ordem certa! A grade de ferro subiu!', 3);
        } else avisar(`Alavanca ${NOMES_SIMBOLO[l.simbolo]}: certo! (${alavIdx} de ${def.sequencia.length})`, 1.8);
      } else {
        alavIdx = 0; alavReset = 1.2; sons.alerta();
        avisar('Ordem errada! As alavancas voltaram... e cuidado com os dardos!', 2.5);
        dispararDardos((J.x | 0) + 0.5, (J.y | 0) + 0.5);
      }
    }
    // mural com a ordem das alavancas
    avisoMural -= dt;
    if (def.sequencia && avisoMural <= 0) {
      const px = J.x | 0, py = J.y | 0;
      for (let y = py - 2; y <= py + 2; y++) for (let x = px - 2; x <= px + 2; x++) {
        if (mapa[y] && mapa[y][x] === 11 && Math.hypot(x + 0.5 - J.x, y + 0.5 - J.y) < 2.2 && avisoMural <= 0) {
          avisoMural = 6;
          avisar('O mural mostra uma ordem: ' + def.sequencia.map(k => NOMES_SIMBOLO[k]).join(' → ') + '. Lembre dela!', 4.5);
        }
      }
    }
  }

  // ------------------------------------------------------------------ Atualização
  function atualizar(dt) {
    tempoTotal += dt;
    // virar
    let giro = 0;
    if (teclas.ArrowLeft) giro -= 2.6 * dt;
    if (teclas.ArrowRight) giro += 2.6 * dt;
    const calma = J.binoculos ? 0.22 : J.mirando ? 0.45 : 1;   // com o binóculo a câmera vira bem devagar
    giro += (mouseDX * 0.0028 + toqueGiro * 0.009) * calma;
    J.olhar = Math.max(-1.0, Math.min(1.0, J.olhar - (mouseDY * 0.0025 + toqueOlhar * 0.006) * calma));
    mouseDX = 0; toqueGiro = 0; mouseDY = 0; toqueOlhar = 0;
    J.a += giro;
    // andar
    const fx = Math.cos(J.a), fy = Math.sin(J.a);
    let fr = 0, lado = 0;
    if (teclas.KeyW || teclas.ArrowUp) fr += 1;
    if (teclas.KeyS || teclas.ArrowDown) fr -= 1;
    if (teclas.KeyD) lado += 1;
    if (teclas.KeyA) lado -= 1;
    // controle do celular: para cima anda para onde você olha; para os lados anda de lado
    if (Math.hypot(joyX, joyY) > 0.15) { fr -= joyY; lado += joyX; }
    const len = Math.hypot(fr, lado);
    if (len > 1) { fr /= len; lado /= len; }
    const vel = 3.1 * dt * (J.hab.rapido ? 1.25 : 1);
    const mx = (fx * fr - fy * lado) * vel, my = (fy * fr + fx * lado) * vel;
    if (podeAndar(J.x + mx, J.y)) J.x += mx;
    if (podeAndar(J.x, J.y + my)) J.y += my;
    const andou = Math.hypot(mx, my);
    if (J.noChao) J.passo += andou * 2.6;
    // pulo e queda (gravidade)
    const chao = hChao(J.x, J.y);
    // descendo uma escada: o pé acompanha o degrau (sem "voar" a cada degrau)
    if (J.noChao && J.z > chao + 0.01 && J.z - chao <= PASSO_MAX + 0.01) J.z = chao;
    if (!J.noChao || J.z > chao + 0.01) {
      J.vz -= 18 * dt; J.z += J.vz * dt; J.noChao = false;
      if (J.z <= chao) { if (J.vz < -4) sons.passo(false); J.z = chao; J.vz = 0; J.noChao = true; }
    } else if (J.z < chao) J.z = chao;
    // som dos passos (na grama é mais suave)
    if (Math.floor(J.passo / Math.PI) !== passoAntes) {
      passoAntes = Math.floor(J.passo / Math.PI);
      const c = (def.mapa[J.y | 0] || '')[J.x | 0];
      sons.passo(def.ceu && c !== ',' && c !== 'T');
    }
    // o dia vai virando noite na cidade
    tempoFase += dt;
    J.noite = def.ceu ? Math.min(1, Math.max(0, (tempoFase - 40) / 80)) : 1;
    if (!avisouNoite && ((def.ceu && J.noite > 0.45) || (!def.ceu && tempoFase > 2))) {
      avisouNoite = true;
      if (!J.lanterna) avisar(def.ceu ? 'Está ficando escuro! Ligue a lanterna 🔦 (tecla F)' : 'Aqui dentro é escuro. Use a lanterna 🔦 (tecla F)', 3);
    }
    J.coice = Math.max(0, J.coice - dt * 6);
    if (J.hab.cura && J.vida < J.vidaMax) J.vida = Math.min(J.vidaMax, J.vida + dt * 0.8);
    const alcancePegar = J.hab.ima ? 1.7 : 0;
    for (const b of baus) if (!b.aberto && Math.hypot(b.x - J.x, b.y - J.y) < Math.max(0.95, alcancePegar) && Math.abs(J.z - hChao(b.x, b.y)) < 0.9) abrirBau(b);

    // portas e portal
    const px = J.x | 0, py = J.y | 0;
    for (let y = py - 1; y <= py + 1; y++) for (let x = px - 1; x <= px + 1; x++) {
      if (x < 0 || y < 0 || x >= mapaW || y >= mapaH) continue;
      const t = mapa[y][x], d = Math.hypot(x + 0.5 - J.x, y + 0.5 - J.y);
      if (t === 5 && d < 1.3) { abrirNoMapa(x, y); sons.porta(); }
      else if (t === 6 && d < 1.3) {
        if (J.chave) { abrirNoMapa(x, y); J.chave = false; sons.porta(); avisar('A chave abriu a porta dourada!'); }
        else if (avisoCooldown <= 0) { avisar('Esta porta está trancada. Ache a Chave do Templo!'); avisoCooldown = 3; }
      } else if (t === 18 && d < 1.35 && superficie) { voltarSuperficie(); return; }
      else if (t === 7 && d < 1.35) {
        if (J.artefatos >= J.precisa) { proximoNivel(); return; }
        else if (avisoCooldown <= 0) {
          const f = J.precisa - J.artefatos;
          avisar(def.ceu ? `A entrada da pirâmide está selada. Faltam ${f} artefatos!` : def.artefatos.length ? `O portal precisa de todos os artefatos. Faltam ${f}!` : 'O portal só abre com a Coroa do Faraó!');
          avisoCooldown = 3;
        }
      }
    }

    // armadilhas e desafios
    atualizarDesafios(dt);
    if (estado !== 'jogando') return;

    // ataque
    J.espera = Math.max(0, J.espera - dt);
    J.anim = Math.max(0, J.anim - dt);
    if (atacarSegurado) atacar();

    // Pedras das Perguntas
    for (const q of pedrasQuiz) {
      if (q.usada) continue;
      const d = Math.hypot(q.x - J.x, q.y - J.y);
      if (q.pronta && d < 0.8 && Math.abs(J.z - hChao(q.x, q.y)) < 0.9) { abrirQuiz(q); return; }
      if (!q.pronta) { q.espera -= dt; if (q.espera <= 0 && d > 1.6) q.pronta = true; }
    }

    // itens
    for (let i = itens.length - 1; i >= 0; i--) {
      const it = itens[i];
      if (Math.hypot(it.x - J.x, it.y - J.y) < Math.max(0.55, alcancePegar) && Math.abs(J.z - hChao(it.x, it.y)) < 0.9 && pegar(it)) { M.remover(it); itens.splice(i, 1); }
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
        const t = { x: m.x + vx * 0.5, y: m.y + vy * 0.5, alt: (m.z || 0) + 0.7, dx: vx, dy: vy, v: 5, dano: 14, meu: false, tipo: 'raio', vida: 4 };
        tiros.push(t); M.addTiro(t);
        sons.raio(); m.golpe = 0.35;
        m.cd = m.vida < m.vidaMax / 2 ? 1.3 : 2.0;
      }
      m.z = m.z === undefined ? hChao(m.x, m.y) : m.z + (hChao(m.x, m.y) - m.z) * Math.min(1, dt * 10);
      if (d < 0.9 + (m.chefe ? 0.3 : 0) && Math.abs(m.z - J.z) < 0.9) {
        if (m.cd <= 0) { machucarJogador(m.dano); m.cd = m.espera; m.golpe = 0.3; if (estado !== 'jogando') return; }
      } else {
        const v = m.veloc * dt;
        const ux = dx / d * v, uy = dy / d * v;
        const r = m.chefe ? 0.4 : 0.3;
        let moveu = false;
        if (livre(m.x + ux, m.y, r) && degrauOk(m.x + ux, m.y, r, m.z)) { m.x += ux; moveu = true; }
        if (livre(m.x, m.y + uy, r) && degrauOk(m.x, m.y + uy, r, m.z)) { m.y += uy; moveu = true; }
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
      let fim = t.vida <= 0 || solido(t.x, t.y) || t.alt < hChao(t.x, t.y), acertou = false;
      if (!fim && t.meu) {
        for (const m of monstros) {
          if (m.morrendo) continue;
          if (Math.hypot(m.x - t.x, m.y - t.y) < (m.chefe ? 0.6 : 0.4) && Math.abs(t.alt - (m.z || 0) - 0.55) < (m.chefe ? 1.0 : 0.7)) { ferir(m, t.dano, t.dx, t.dy); sons.acerto(); fim = acertou = true; break; }
        }
      } else if (!fim && Math.hypot(J.x - t.x, J.y - t.y) < 0.35 && Math.abs(t.alt - J.z - 0.5) < 0.55) {
        machucarJogador(t.dano); fim = true;
        if (estado !== 'jogando') return;
      }
      if (fim && t.meu && t.tipo === 'flecha' && !acertou) soltarFlecha(t);   // errou: a flecha cai no chão e dá para pegar de volta
      if (fim) { M.remover(t); tiros.splice(i, 1); }
    }

    tempoVisto -= dt;
    if (tempoVisto <= 0) { tempoVisto = 0.2; marcarVisto(); }

    J.dor = Math.max(0, J.dor - dt);
    avisoCooldown -= dt;
    if (avisoTempo > 0) { avisoTempo -= dt; if (avisoTempo <= 0) document.getElementById('aviso').style.opacity = 0; }
  }

  function marcarVisto() {
    const px = J.x | 0, py = J.y | 0, r = 8;
    for (let y = Math.max(0, py - r); y <= Math.min(mapaH - 1, py + r); y++) for (let x = Math.max(0, px - r); x <= Math.min(mapaW - 1, px + r); x++) {
      if (visto[y][x] || mapa[y][x] !== 0) continue;
      if (enxerga(J.x, J.y, x + 0.5, y + 0.5)) {
        visto[y][x] = 1;
        for (let k = -1; k <= 1; k++) for (let l = -1; l <= 1; l++) { const yy = y + k, xx = x + l; if (yy >= 0 && xx >= 0 && yy < mapaH && xx < mapaW && mapa[yy][xx]) visto[yy][xx] = 1; }
      }
    }
  }

  // ------------------------------------------------------------------ Mapa do tesouro
  function artefatoMaisPerto(x, y) {
    let melhor = null, dm = 1e9;
    for (const it of itens) if (it.tipo === 'artefato') { const d = Math.hypot(it.x - x, it.y - y); if (d < dm) { dm = d; melhor = it; } }
    return melhor;
  }
  // o caminho pelas ruas (procura o caminho mais curto andando)
  function caminho(x0, y0, x1, y1) {
    const ini = (y0 | 0) * mapaW + (x0 | 0), fim = (y1 | 0) * mapaW + (x1 | 0);
    const veio = new Int32Array(mapaW * mapaH).fill(-1); veio[ini] = ini;
    const fila = [ini];
    const passa = t => t === 0 || t === 5 || t === 13 || t === 8;   // chão, porta, portão, passagem
    for (let i = 0; i < fila.length && veio[fim] < 0; i++) {
      const k = fila[i], x = k % mapaW, y = (k / mapaW) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, nk = ny * mapaW + nx;
        if (nx < 0 || ny < 0 || nx >= mapaW || ny >= mapaH || veio[nk] >= 0 || !passa(mapa[ny][nx])) continue;
        veio[nk] = k; fila.push(nk);
      }
    }
    if (veio[fim] < 0) return [];
    const pts = []; for (let k = fim; k !== ini; k = veio[k]) pts.push([k % mapaW + 0.5, ((k / mapaW) | 0) + 0.5]);
    pts.push([x0, y0]); return pts.reverse();
  }
  function desenharMapaTesouro() {
    const cv2 = document.getElementById('mapa-tesouro'), g = cv2.getContext('2d');
    const W = cv2.width, H = cv2.height, m = J.mapaTesouro;
    // papel velho
    g.fillStyle = '#e3cc96'; g.fillRect(0, 0, W, H);
    let semente = 7; const rnd = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '150,100,40' : '255,240,200'},${0.05 + rnd() * 0.1})`; g.beginPath(); g.arc(rnd() * W, rnd() * H, 10 + rnd() * 60, 0, 7); g.fill(); }
    const borda = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.62);
    borda.addColorStop(0, 'rgba(90,50,10,0)'); borda.addColorStop(1, 'rgba(90,50,10,0.75)'); g.fillStyle = borda; g.fillRect(0, 0, W, H);
    // a cidade
    const mx = 30, my = 34, c = Math.min((W - 2 * mx) / mapaW, (H - my - 20) / mapaH);
    const ox = (W - c * mapaW) / 2, oy = my;
    const px = x => ox + x * c, py = y => oy + y * c;
    for (let y = 0; y < mapaH; y++) for (let x = 0; x < mapaW; x++) {
      const t = mapa[y][x];
      if (t === 0 || t === 8) continue;
      if (t === 12) { g.fillStyle = 'rgba(60,90,30,0.45)'; g.beginPath(); g.arc(px(x + 0.5), py(y + 0.5), c * 0.55, 0, 7); g.fill(); continue; }   // árvore
      g.fillStyle = t === 9 || t === 14 ? 'rgba(120,70,20,0.55)' : t === 13 ? 'rgba(150,40,20,0.8)' : 'rgba(80,50,20,0.7)';
      g.fillRect(px(x), py(y), c + 0.3, c + 0.3);
    }
    // o caminho, do avião até o X
    const pts = caminho(m.de[0], m.de[1], m.x, m.y);
    g.strokeStyle = '#b01a10'; g.lineWidth = 3; g.setLineDash([7, 6]); g.lineCap = 'round';
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(px(x), py(y)) : g.moveTo(px(x), py(y)))); g.stroke(); g.setLineDash([]);
    // o avião e o X
    g.font = `${Math.round(c * 3)}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('✈️', px(m.de[0]), py(m.de[1]));
    const r = c * 1.6; g.strokeStyle = '#c01000'; g.lineWidth = 6;
    linha(g, px(m.x) - r, py(m.y) - r, px(m.x) + r, py(m.y) + r); linha(g, px(m.x) + r, py(m.y) - r, px(m.x) - r, py(m.y) + r);
    // você está aqui
    g.fillStyle = '#1a4ad0'; g.beginPath(); g.arc(px(J.x), py(J.y), Math.max(4, c * 0.7), 0, 7); g.fill();
    // título e norte
    g.fillStyle = '#4a2a0a'; g.font = 'bold 26px Georgia, serif'; g.fillText('Mapa do Tesouro', W / 2, 20);
    g.font = 'bold 18px Georgia, serif'; g.fillText('N', W - 34, 46); g.strokeStyle = '#4a2a0a'; g.lineWidth = 2; linha(g, W - 34, 56, W - 34, 86); linha(g, W - 44, 71, W - 24, 71);
  }
  function abrirMapaTesouro(primeiraVez) {
    if (!J.mapaTesouro) return;
    desenharMapaTesouro();
    document.getElementById('mapa-tesouro-titulo').textContent = primeiraVez ? `📜 Dentro da caixa amarela tinha $${J.mapaTesouro.dinheiro} e um mapa velho!` : '📜 O mapa do tesouro';
    document.getElementById('mapa-tesouro-texto').textContent = `O X marca onde está ${NOMES[J.mapaTesouro.nome]}. A bolinha azul é você. O X também aparece no mapa do canto. Para ver este mapa de novo: botão 📜 ou tecla T.`;
    mudarEstado('mapaTesouro', 'tela-mapa-tesouro');
  }
  function guardarMapaTesouro() {
    if (estado !== 'mapaTesouro') return;
    mudarEstado('jogando', null); travarMouse();
    avisar('Siga o caminho vermelho até o X! 📜', 3);
  }

  // Mapa pequeno do canto
  const mctx = document.getElementById('mapa').getContext('2d');
  function desenharMapa() {
    if (!mostrarMapa) return;
    const tam = 160, c = Math.max(1, Math.floor(tam / Math.max(mapaW, mapaH)));
    mctx.fillStyle = 'rgba(10,6,2,0.85)'; mctx.fillRect(0, 0, tam, tam);
    for (let y = 0; y < mapaH; y++) for (let x = 0; x < mapaW; x++) {
      if (!visto[y][x]) continue;
      const t = mapa[y][x];
      mctx.fillStyle = t === 0 ? '#4a3a26' : t === 7 ? '#40e0ff' : t === 5 || t === 6 ? '#c08030' : t === 9 ? '#e0b040' : t === 10 ? '#8a8a96' : t === 11 ? '#ff9a50' : t === 12 ? '#2f6a2a' : t === 13 ? '#c08030' : t === 14 ? '#e0b040' : t === 15 ? '#d8c8a8' : t === 16 ? '#ff9a50' : t === 17 ? '#60e0ff' : t === 18 ? '#ffffff' : '#b89a64';
      mctx.fillRect(x * c, y * c, c, c);
    }
    // o X do mapa do tesouro (só na cidade de cima)
    if (J.mapaTesouro && !superficie && nivelAtual === 0) {
      const tx = J.mapaTesouro.x * c, ty = J.mapaTesouro.y * c, r = Math.max(4, c * 1.4);
      const pisca = 0.6 + 0.4 * Math.sin(performance.now() / 180);
      mctx.strokeStyle = `rgba(255,40,30,${pisca})`; mctx.lineWidth = 3;
      linha(mctx, tx - r, ty - r, tx + r, ty + r); linha(mctx, tx + r, ty - r, tx - r, ty + r);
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
    const mun = A.municao ? ({ flechas: '🏹 ', cristais: '🔥 ', balas: 'balas: ' }[A.municao] + J.mun[A.municao]) : '';
    const chave = J.chave ? 1 : 0;
    const txt = `${J.dinheiro}|${J.vida | 0}|${J.vidaMax}|${J.nivel}|${J.xp}|${A.nome}|${mun}|${J.artefatos}/${J.precisa}|${chave}`;
    if (txt === hudAntes) return;
    hudAntes = txt;
    document.getElementById('barra-vida').style.width = Math.max(0, J.vida / J.vidaMax * 100) + '%';
    document.getElementById('vida-num').textContent = `${Math.ceil(J.vida)}/${J.vidaMax}`;
    document.getElementById('nivel-texto').textContent = `Nv ${J.nivel}`;
    document.getElementById('barra-xp').style.width = Math.min(100, J.xp / xpParaSubir(J.nivel) * 100) + '%';
    document.getElementById('nome-arma').textContent = A.nome;
    document.getElementById('municao').textContent = mun;
    document.getElementById('artefatos').textContent = `🏺 ${J.artefatos}/${J.precisa}`;
    document.getElementById('dinheiro').textContent = `💰 $${J.dinheiro}`;
    document.getElementById('chave').classList.toggle('escondido', !J.chave);
  }

  // ------------------------------------------------------------------ Pedras das Perguntas
  function embaralhar(a) { for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; }
  const filas = { facil: [], dificil: [] };
  function proximaPergunta() {
    const dif = def.quiz && def.quiz.dificil, lista = dif ? PERGUNTAS_DIFICEIS : PERGUNTAS, fila = filas[dif ? 'dificil' : 'facil'];
    if (!fila.length) fila.push(...embaralhar(lista.map((_, i) => i)));
    const p = lista[fila.pop()];
    return { texto: p[0], certa: p[1], opcoes: embaralhar(p.slice(1)) };
  }
  const botoesResp = [1, 2, 3].map(n => document.getElementById('btn-resposta-' + n));
  function abrirQuiz(q, faltam) {
    const p = proximaPergunta();
    const total = (def.quiz && def.quiz.seguidas) || 1;
    if (faltam === undefined) faltam = total;
    quizAtual = { pedra: q, p, respondida: false, faltam };
    document.getElementById('quiz-contagem').textContent = total > 1 ? `Pergunta ${total - faltam + 1} de ${total}: acerte todas seguidas!` : '';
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
    if (acertou && quizAtual.faltam > 1) {
      quizCertos++; sons.item();
      quizAtual.faltam--; quizAtual.proxima = true;
      txt = `Certo! Agora a próxima. Falta${quizAtual.faltam > 1 ? 'm' : ''} ${quizAtual.faltam}.`;
    } else if (acertou) {
      quizCertos++; q.usada = true; M.pedraUsada(q); sons.tesouro();
      let abriu = false;
      for (let y = 0; y < mapaH; y++) for (let x = 0; x < mapaW; x++) {
        if (mapa[y][x] === 8 && Math.hypot(x + 0.5 - q.x, y + 0.5 - q.y) < 3.5) { abrirNoMapa(x, y); abriu = true; }
      }
      if (abriu) { sons.porta(); txt = 'Resposta certa! 🎉 Uma passagem secreta se abriu!'; }
      else txt = 'Resposta certa! 🎉 ' + premio();
    } else {
      sons.dor(); sons.alerta();
      q.pronta = false; q.espera = 4;
      const n = acordarGuardioes(2, q.x, q.y, 12);
      if (!n) { J.vida = Math.max(1, J.vida - 15); J.dor = 0.4; }
      txt = `Ops! A resposta certa era: ${p.certa}.` + (n ? ' Os sarcófagos dos guardiões se abriram! Derrote os monstros e tente de novo.' : ' A maldição da pedra tirou 15 de vida. Tente de novo daqui a pouco.');
    }
    const r = document.getElementById('quiz-resultado');
    r.textContent = txt; r.classList.remove('escondido');
    document.getElementById('quiz-dica').classList.add('escondido');
    const bc = document.getElementById('btn-quiz-continuar');
    bc.textContent = quizAtual.proxima ? 'Próxima pergunta' : 'Continuar';
    bc.classList.remove('escondido');
  }
  function premio() {
    if (J.vida < J.vidaMax * 0.7) { J.vida = Math.min(J.vidaMax, J.vida + 40); return 'Você ganhou +40 de vida!'; }
    if (J.tem.cajado && (!J.tem.arco || Math.random() < 0.5)) { J.mun.cristais += 6; return 'Você ganhou +6 cristais do sol!'; }
    if (J.tem.pistola && Math.random() < 0.6) { J.mun.balas += 15; return 'Você ganhou +15 balas!'; }
    J.mun.flechas += 10; return 'Você ganhou +10 flechas!';
  }
  function fecharQuiz() {
    if (estado !== 'quiz' || !quizAtual || !quizAtual.respondida) return;
    if (quizAtual.proxima) { abrirQuiz(quizAtual.pedra, quizAtual.faltam); return; }
    quizAtual = null; iniciarSom();
    mudarEstado('jogando', null); travarMouse();
  }
  botoesResp.forEach((b, i) => b.addEventListener('click', () => responder(i)));
  document.getElementById('btn-quiz-continuar').addEventListener('click', fecharQuiz);

  // ------------------------------------------------------------------ Subir de nível
  function abrirSubirNivel() {
    subidasPendentes--; J.nivel++;
    sons.vitoria();
    const livres = Object.keys(HABILIDADES).filter(k => !J.hab[k]);
    opcaoEspecial = livres.length ? livres[Math.floor(Math.random() * livres.length)] : null;
    document.getElementById('nivel-titulo').textContent = `⭐ Nível ${J.nivel}!`;
    document.getElementById('poder-forca-desc').textContent = `Suas armas batem mais forte (força ${J.forca} → ${J.forca + 1}).`;
    document.getElementById('poder-vida-desc').textContent = `Vida máxima ${J.vidaMax} → ${J.vidaMax + 25}, e a vida enche toda.`;
    if (opcaoEspecial) {
      const h = HABILIDADES[opcaoEspecial];
      document.getElementById('poder-especial-nome').textContent = `${h.icone} ${h.nome}`;
      document.getElementById('poder-especial-desc').textContent = h.desc;
    } else {
      document.getElementById('poder-especial-nome').textContent = '🍀 Sorte';
      document.getElementById('poder-especial-desc').textContent = '+20 balas, +10 flechas e +6 cristais.';
    }
    mudarEstado('nivel', 'tela-nivel');
  }
  function escolherPoder(qual) {
    if (estado !== 'nivel') return;
    let txt;
    if (qual === 'forca') { J.forca++; txt = 'Força aumentou! 💪'; }
    else if (qual === 'vida') { J.vidaMax += 25; J.vida = J.vidaMax; txt = 'Vida máxima aumentou! ❤️'; }
    else if (opcaoEspecial) { J.hab[opcaoEspecial] = true; txt = `Nova habilidade: ${HABILIDADES[opcaoEspecial].nome}!`; }
    else { J.mun.balas += 20; J.mun.flechas += 10; J.mun.cristais += 6; txt = 'Sorte! Munição extra.'; }
    sons.tesouro(); iniciarSom();
    hudAntes = '';
    avisar(txt, 2.2);
    if (subidasPendentes > 0) { abrirSubirNivel(); return; } // subiu mais de um nível de uma vez
    mudarEstado('jogando', null); travarMouse();
  }
  document.getElementById('btn-poder-forca').addEventListener('click', () => escolherPoder('forca'));
  document.getElementById('btn-poder-vida').addEventListener('click', () => escolherPoder('vida'));
  document.getElementById('btn-poder-habilidade').addEventListener('click', () => escolherPoder('especial'));

  // ------------------------------------------------------------------ Telas
  const paineis = ['tela-video', 'tela-inicio', 'tela-como-jogar', 'tela-fase', 'tela-mapa-tesouro', 'tela-quiz', 'tela-nivel', 'tela-pausa', 'tela-derrota', 'tela-vitoria'];
  function mostrar(id) { for (const p of paineis) document.getElementById(p).classList.toggle('escondido', p !== id); }
  function atualizarVisibilidade() {
    const jogando = estado === 'jogando';
    document.getElementById('hud').classList.toggle('escondido', !(jogando || estado === 'pausa' || estado === 'quiz' || estado === 'nivel'));
    document.getElementById('botoes-topo').classList.toggle('escondido', !jogando);
    document.getElementById('btn-mapa-tesouro').classList.toggle('escondido', !(J.mapaTesouro && nivelAtual === 0 && !superficie));
    document.getElementById('toque').classList.toggle('escondido', !(jogando && usouToque));
    document.getElementById('mapa').classList.toggle('escondido', !(jogando && mostrarMapa));
    document.getElementById('mira').classList.toggle('escondido', !jogando);
  }
  function mudarEstado(e, painel) {
    estado = e; mostrar(painel);
    if (e === 'inicio') mostrarSave();
    if (e !== 'jogando' && document.pointerLockElement) document.exitPointerLock();
    atacarSegurado = false; joyX = joyY = 0; joyId = null; olharId = null;
    if (e === 'video') { avisoTempo = 0; document.getElementById('aviso').style.opacity = 0; }
    if (e !== 'jogando') { mirar(false); binoculos(false); procurando = null; btnProcurar.classList.add('escondido'); caixaProcura.classList.add('escondido'); }
    for (const k in teclas) teclas[k] = false;
    atualizarVisibilidade();
  }

  function telaFase() {
    document.getElementById('fase-numero').textContent = def.secreto ? 'Lugar secreto 🤫' : `Fase ${nivelAtual + 1} de ${NIVEIS.length}`;
    document.getElementById('fase-nome').textContent = def.nome;
    document.getElementById('fase-objetivo').textContent = def.objetivo;
    mudarEstado('fase', 'tela-fase');
  }
  function novoJogo() {
    inventarioInicial(); carregarNivel(0); guardarInventario();
    // primeiro o vídeo da história; quando acaba (ou ao apertar Pular), começa a fase
    mudarEstado('video', 'tela-video');
    // o vídeo é no estilo dos jogos 3D antigos (como o Quake 2): pixels grandes e cores fortes e escuras
    M.modoQ2(true); document.body.classList.add('video-q2');
    Abertura.iniciar(() => {
      M.modoQ2(false); document.body.classList.remove('video-q2');
      if (estado === 'video') telaFase();
    }, () => (ac && somLigado ? { ac, saida } : null));
  }
  let tempoVideo3D = null;
  document.getElementById('btn-pular-video').addEventListener('click', () => Abertura.pular());
  function proximoNivel() {
    sons.portal();
    if (nivelAtual + 1 >= NIVEIS.length) { videoFinal(); return; }
    J.mapaTesouro = null;
    carregarNivel(nivelAtual + 1); guardarInventario(); salvarJogo(); telaFase();
  }
  function recomecarFase() { restaurarInventario(); J.mapaTesouro = null; carregarNivel(nivelAtual); telaFase(); }
  function pausar() { if (estado === 'jogando') { salvarJogo(); mudarEstado('pausa', 'tela-pausa'); if (ac) ac.suspend(); } }
  function continuar() { iniciarSom(); mudarEstado('jogando', null); }
  function perder() { mudarEstado('derrota', 'tela-derrota'); }
  // o vídeo do final: conserta o avião, vende tudo, vira bilionário e compra a mansão
  function videoFinal() {
    mudarEstado('video', 'tela-video');
    Abertura.iniciar(() => { if (estado === 'video') vencer(); }, () => (ac && somLigado ? { ac, saida } : null), 'final');
  }
  function vencer() {
    const min = Math.floor(tempoTotal / 60), seg = Math.floor(tempoTotal % 60);
    document.getElementById('estatisticas').textContent = `Tempo: ${min} min ${seg} s · Monstros derrotados: ${derrotados} · Artefatos: ${artefatosTotal} · Perguntas certas: ${quizCertos} de ${quizFeitos} · Nível ${J.nivel} · Dinheiro: $${J.dinheiro}`;
    sons.vitoria();
    apagarSave();   // o jogo acabou: da próxima vez começa do zero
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
  clique('btn-continuar-jogo', continuarJogo);
  const btnSalvar = document.getElementById('btn-salvar');
  clique('btn-salvar', () => {
    const ok = salvarJogo();
    btnSalvar.textContent = ok ? 'Jogo salvo! ✓' : 'Não deu para salvar neste aparelho';
    setTimeout(() => { btnSalvar.textContent = '💾 Salvar jogo'; }, 2000);
  });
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
  const btnGraf = document.getElementById('btn-graficos');
  const textoGraf = () => { btnGraf.textContent = 'Gráficos: ' + (M.qualidade() === 'realista' ? 'Realista' : 'Leve'); };
  textoGraf();
  clique('btn-graficos', () => { M.trocarQualidade(); textoGraf(); });

  // Imagem antiga: tom sépia, granulado de filme, riscos e bordas escuras
  // começa colorida; a imagem antiga é só uma opção no menu de pausa
  let imagemAntiga = false;
  try { imagemAntiga = localStorage.getItem('cidade-imagem-v2') === 'antiga'; } catch (e) { imagemAntiga = false; }
  const btnImagem = document.getElementById('btn-imagem');
  function aplicarImagem() {
    document.body.classList.toggle('antigo', imagemAntiga);
    btnImagem.textContent = 'Imagem: ' + (imagemAntiga ? 'Antiga' : 'Normal');
  }
  aplicarImagem();
  clique('btn-imagem', () => {
    imagemAntiga = !imagemAntiga;
    try { localStorage.setItem('cidade-imagem-v2', imagemAntiga ? 'antiga' : 'normal'); } catch (e) { /* sem memória no navegador: vale só agora */ }
    aplicarImagem();
  });
  const filme = document.getElementById('filme'), fctx = filme.getContext('2d');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let tempoFilme = 0, riscos = [];
  function desenharFilme(dt) {
    if (!imagemAntiga) return;
    tempoFilme -= dt;
    if (tempoFilme > 0) return;
    tempoFilme = quieto ? 9999 : 0.07;
    const w = filme.width, h = filme.height, d = fctx.createImageData(w, h);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    fctx.putImageData(d, 0, 0);
    // riscos verticais que aparecem e somem
    if (Math.random() < 0.12) riscos.push({ x: Math.random() * w, vida: 2 + Math.random() * 6 });
    riscos = riscos.filter(r => r.vida-- > 0);
    for (const r of riscos) { fctx.fillStyle = Math.random() < 0.5 ? '#000' : '#fff'; fctx.fillRect(r.x + (Math.random() - 0.5), 0, 0.6, h); }
    // pontinhos de poeira
    for (let i = 0; i < 3; i++) if (Math.random() < 0.3) { fctx.fillStyle = '#000'; fctx.beginPath(); fctx.arc(Math.random() * w, Math.random() * h, 0.4 + Math.random() * 1.2, 0, 7); fctx.fill(); }
  }
  clique('btn-som', () => {
    somLigado = !somLigado;
    document.getElementById('btn-som').textContent = 'Som: ' + (somLigado ? 'ligado' : 'desligado');
  });
  clique('btn-pausar', pausar);
  clique('btn-mapa', alternarMapa);
  clique('btn-mapa-tesouro', () => { if (estado === 'jogando') abrirMapaTesouro(false); });
  clique('btn-guardar-mapa', guardarMapaTesouro);
  addEventListener('keydown', e => { if (estado === 'mapaTesouro' && (e.code === 'Enter' || e.code === 'Escape' || e.code === 'Space')) { e.preventDefault(); guardarMapaTesouro(); } });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { pausar(); if (ac) ac.suspend(); }
  });

  // ------------------------------------------------------------------ Salvar o jogo
  // Fica guardado só neste aparelho (no navegador). Nada vai para a internet.
  // O jogo salva sozinho a cada 20 segundos, ao pausar e ao começar uma fase nova.
  const CHAVE_SAVE = 'cidade-save-v1';
  let tempoSalvar = 0;
  function salvarJogo() {
    if (!def) return false;
    // se você está na cidade de baixo, guarda a cidade de cima e você volta ao lado do alçapão
    const s = superficie || { visto, monstros, itens, pedrasQuiz, baus, procuras, sarcofagos, espinhos, placas, alavancas, portao, glifos, alcapao, abertos, tempoFase, avisouNoite, artefatos: J.artefatos, precisa: J.precisa, chave: J.chave };
    const dados = {
      v: 1, nivel: nivelAtual, embaixo: !!superficie, pos: superficie ? null : { x: J.x, y: J.y, a: J.a },
      lugar: {
        visto: s.visto.map(l => Array.from(l)), monstros: s.monstros.filter(m => !m.morrendo), itens: s.itens, pedras: s.pedrasQuiz, baus: s.baus,
        procuras: s.procuras, sarcofagos: s.sarcofagos, espinhos: s.espinhos, placas: s.placas, alavancas: s.alavancas, portao: s.portao,
        glifos: s.glifos, alcapao: s.alcapao, abertos: s.abertos, tempoFase: s.tempoFase, avisouNoite: s.avisouNoite,
        artefatos: s.artefatos, precisa: s.precisa, chave: s.chave, alavIdx: superficie ? 0 : alavIdx, glifoIdx: superficie ? s.glifos.length : glifoIdx,
      },
      J: { mapaTesouro: J.mapaTesouro || null, dinheiro: J.dinheiro, vida: J.vida, vidaMax: J.vidaMax, nivel: J.nivel, xp: J.xp, forca: J.forca, hab: J.hab, arma: J.arma, tem: J.tem, mun: J.mun },
      tesouroPego, tempoTotal, derrotados, artefatosTotal, quizCertos, quizFeitos, guardado,
    };
    try {
      // os desenhos 3D (o "modelo" e o brilho de cada coisa) não são guardados: o jogo refaz quando carrega
      const so3D = v => v && typeof v === 'object' && (v.isObject3D || v.isMaterial || v.isTexture);
      localStorage.setItem(CHAVE_SAVE, JSON.stringify(dados, function (k, v) { return k === 'modelo' || so3D(this[k]) ? undefined : v; }));
      return true;
    } catch (e) {
      console.warn('Não deu para salvar o jogo neste aparelho:', e);
      return false;
    }
  }
  function lerSave() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(CHAVE_SAVE)); } catch (e) { d = null; }   // sem memória no navegador ou save estragado: começa do zero
    return d && d.v === 1 && NIVEIS[d.nivel] ? d : null;
  }
  function apagarSave() {
    try { localStorage.removeItem(CHAVE_SAVE); } catch (e) { console.warn('Não deu para apagar o save:', e); }
  }
  function mostrarSave() {
    const d = lerSave();
    const btnCont = document.getElementById('btn-continuar-jogo'), info = document.getElementById('info-save');
    btnCont.classList.toggle('escondido', !d); info.classList.toggle('escondido', !d);
    const btnJogar = document.getElementById('btn-jogar');
    btnJogar.textContent = d ? 'Jogo novo' : 'Jogar';
    btnJogar.classList.toggle('grande', !d);
    if (d) info.textContent = `Jogo salvo: ${d.embaixo ? 'Cidade Subterrânea' : NIVEIS[d.nivel].nome} · Nível ${d.J.nivel} · 💰 $${d.J.dinheiro}`;
  }
  function continuarJogo() {
    const d = lerSave();
    if (!d) { novoJogo(); return; }
    const j = d.J;
    J.dinheiro = j.dinheiro; J.vidaMax = j.vidaMax; J.nivel = j.nivel; J.xp = j.xp; J.forca = j.forca; J.hab = { ...j.hab };
    J.arma = j.arma; J.tem = { ...j.tem }; J.mun = { ...j.mun };
    J.vida = Math.max(j.vida, j.vidaMax * 0.6);   // volta com pelo menos um pouco mais de metade da vida
    subidasPendentes = 0;
    tesouroPego = d.tesouroPego; tempoTotal = d.tempoTotal; derrotados = d.derrotados; artefatosTotal = d.artefatosTotal;
    quizCertos = d.quizCertos; quizFeitos = d.quizFeitos; guardado = d.guardado;
    carregarNivel(d.nivel);
    // tudo o que já tinha acontecido na fase
    const L = d.lugar;
    visto = L.visto.map(l => Uint8Array.from(l));
    monstros = L.monstros; itens = L.itens; pedrasQuiz = L.pedras; baus = L.baus; procuras = L.procuras;
    sarcofagos = L.sarcofagos; espinhos = L.espinhos; placas = L.placas; alavancas = L.alavancas;
    portao = L.portao; glifos = L.glifos; alcapao = L.alcapao; abertos = L.abertos;
    tempoFase = L.tempoFase; avisouNoite = L.avisouNoite; alavIdx = L.alavIdx; glifoIdx = L.glifoIdx;
    J.artefatos = L.artefatos; J.precisa = L.precisa; J.chave = L.chave;
    J.mapaTesouro = j.mapaTesouro || null;
    if (portao && portao.estado !== 'fechado') { portao.estado = 'fechado'; portao.pronto = true; }
    M.carregarNivel(def, mapa, entidades(), alturas);
    for (const [x, y] of abertos) { mapa[y][x] = 0; M.abrirBloco(x, y); }
    if (d.embaixo && alcapao) aoLadoDoAlcapao();
    else { J.x = d.pos.x; J.y = d.pos.y; J.a = d.pos.a; J.z = hChao(J.x, J.y); J.vz = 0; J.noChao = true; }
    tempoSalvar = 0;
    telaFase();
  }

  // ------------------------------------------------------------------ Laço principal
  carregarNivel(0); // a fase 1 aparece ao fundo da tela inicial
  mostrarSave();
  let antes = performance.now();
  function quadro(agora) {
    const dt = Math.min(0.05, (agora - antes) / 1000); antes = agora;
    if (estado === 'jogando') {
      atualizar(dt);
      tempoSalvar += dt;
      if (tempoSalvar > 20 && estado === 'jogando') { tempoSalvar = 0; salvarJogo(); }
    }
    else if (estado === 'inicio') J.a += dt * 0.15;
    tempoVideo3D = estado === 'video' ? Abertura.atualizar(dt, { tom, chiado, tesouro: sons.tesouro, vitoria: sons.vitoria }) : null;
    const jogando = estado === 'jogando' || estado === 'pausa' || estado === 'quiz' || estado === 'nivel';
    M.desenhar({ filme: Abertura.filme, video: tempoVideo3D, vistaAerea: estado === 'inicio' || estado === 'como' || (estado === 'video' && tempoVideo3D === null), hChao, J, ARMA: ARMAS[J.arma], monstros, itens, tiros, pedras: pedrasQuiz, baus, sarcofagos, espinhos, placas, alavancas, dt: estado === 'jogando' || estado === 'inicio' || estado === 'video' ? dt : 0, tempo: agora, jogando });
    desenharFilme(Math.min(0.1, (agora - (quadro.antes || agora)) / 1000)); quadro.antes = agora;
    if (estado === 'jogando' && subidasPendentes > 0) abrirSubirNivel();
    if (estado === 'jogando') { desenharMapa(); atualizarHud(); }
    document.getElementById('dano').style.opacity = Math.min(0.9, J.dor * 2.2);
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);

  // Para testes automáticos: permite conferir o estado sem mudar o jogo.
  window.__cidade = { J, get estado() { return estado; }, get monstros() { return monstros; }, get itens() { return itens; }, get pedras() { return pedrasQuiz; }, get baus() { return baus; }, get sarcofagos() { return sarcofagos; }, get espinhos() { return espinhos; }, get placas() { return placas; }, get alavancas() { return alavancas; }, get tiros() { return tiros; }, get alturas() { return alturas; }, get portao() { return portao; }, get procuras() { return procuras; }, get glifos() { return glifos; }, get alcapao() { return alcapao; }, get superficie() { return superficie; }, get tesouroPego() { return tesouroPego; }, ganharXP, set tempoFase(v) { tempoFase = v; }, get mapa() { return mapa; }, carregarNivel, salvarJogo, lerSave, abrirMapaTesouro, get abertos() { return abertos; } };
})();
