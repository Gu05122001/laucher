(function () {
  'use strict';

  // ================================================================ ponte
  // Na central, window.Adak vem do app Android. No navegador (prévia), simulamos.
  var PREVIA = !window.Adak;
  var Adak = window.Adak || (function () {
    var mem = {};
    return {
      listarApps: function () {
        return JSON.stringify(['CarPlay', 'Android Auto', 'Câmera', 'Chrome', 'Configurações', 'Equalizador', 'Google Maps',
          'Música', 'Rádio', 'Spotify', 'Telefone BT', 'Vídeo', 'Waze', 'YouTube']
          .map(function (n) { return { nome: n, pacote: n, icone: '' }; }));
      },
      abrir: function () {}, abrirApp: function () {}, trocarApp: function () {},
      midia: function () {}, volume: function () {},
      tocando: function () { return true; },
      temAcessoMidia: function () { return true; }, pedirAcessoMidia: function () {},
      temLocalizacao: function () { return true; }, pedirLocalizacao: function () {},
      escolherPapel: function () {}, papelPersonalizado: function () { return ''; },
      salvar: function (k, v) { mem[k] = v; try { localStorage.setItem('p_' + k, v); } catch (e) {} },
      ler: function (k) { if (k in mem) return mem[k]; try { return localStorage.getItem('p_' + k) || ''; } catch (e) { return ''; } },
      manterTela: function () {},
      temPermissaoMusicas: function () { return true; }, pedirPermissaoMusicas: function () {},
      bibliotecaMusicas: function () {
        var a = ['Faixa de exemplo', 'Outra faixa', 'Música três', 'Quarta música', 'Quinta faixa', 'Sexta', 'Sétima faixa', 'Oitava'];
        return JSON.stringify(a.map(function (t, i) { return { id: i + 1, t: t, a: 'Artista ' + (i % 3 + 1), al: 'Álbum', d: 180000 + i * 13000 }; }));
      },
      tocarMusica: function (i) { setTimeout(function () { aoMidia({ titulo: bib[i].t, artista: bib[i].a, app: 'Minhas músicas', tocando: true, pos: 0, dur: bib[i].d, proprio: true, id: bib[i].id }); }, 50); },
      tocadorAcao: function () {},
      ouvir: function () { setTimeout(function () { aoVozEstado('ouvindo'); }, 100); setTimeout(function () { aoVozParcial('abre o'); }, 900); setTimeout(function () { aoVozFinal('abre o waze'); }, 1800); },
      pararDeOuvir: function () {}, falar: function () {}, vozEstado: function () { return 'pronto'; },
      nomesApps: function () { return JSON.stringify([{ nome: 'Waze', pacote: 'com.waze' }, { nome: 'Spotify', pacote: 'com.spotify.music' }]); },
      diagnosticoMidia: function () { return JSON.stringify({ acesso: true, sessoes: [], fonte: '', appFonte: '', musicaAtiva: false }); }
    };
  })();

  var $ = function (id) { return document.getElementById(id); };

  // ================================================================ preferências
  var MODELOS = { jetta: 'frames', astra: 'frames_astra', fusca: 'frames_fusca' };
  var PADRAO = { modelo: 'jetta', papel: 'estudio', espera: '0', dados: '1', giro: '1', veloEspera: '1',
    acento: '#2EE6C8', fundo: 'preto', carro: '', estilo: 'vidro', cantos: 'redondos', grao: '1', brilho: '1', piso: '1',
    logo1: 'LUNA', logo2: '@silver_mk5.br', som: 'esportivo', anim: '1' };
  function pref(k) { var v = Adak.ler(k); return v === '' || v == null ? PADRAO[k] : v; }
  function salvar(k, v) { Adak.salvar(k, String(v)); }

  // ================================================================ ícones (traço, 24×24)
  var P = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    apps: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    camera: '<path d="M23 7l-7 5 7 5z"/><rect x="1" y="5" width="15" height="14" rx="2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    eq: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    car: '<path d="M5 17h14M3 13l2-6h14l2 6v5h-3v-2H6v2H3z"/><circle cx="7.5" cy="13.5" r="1"/><circle cx="16.5" cy="13.5" r="1"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    prev: '<path d="M19 20L9 12l10-8z"/><path d="M5 19V5"/>', next: '<path d="M5 4l10 8-10 8z"/><path d="M19 5v14"/>',
    playpause: '<path d="M4 5l8 7-8 7z"/><path d="M15 5v14M20 5v14"/>',
    map: '<path d="M1 6l7-3 8 3 7-3v15l-7 3-8-3-7 3z"/><path d="M8 3v15M16 6v15"/>',
    pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    video: '<rect x="2" y="5" width="20" height="14" rx="4"/><path d="M10 9l5 3-5 3z"/>',
    radio: '<rect x="2" y="8" width="20" height="13" rx="2"/><path d="M6 8l12-5"/><circle cx="8" cy="14.5" r="2.5"/><path d="M14 13h4M14 16h4"/>',
    call: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    bt: '<path d="M7 7l10 10-5 5V2l5 5L7 17"/>',
    usb: '<path d="M12 2v14M8 6l4-4 4 4M7 12v2l5 3 5-3v-3"/><circle cx="12" cy="19" r="2.5"/>',
    speaker: '<path d="M11 5L6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    temp: '<path d="M14 14.8V4a2 2 0 0 0-4 0v10.8a4 4 0 1 0 4 0z"/>',
    compass: '<circle cx="12" cy="12" r="10"/><path d="M16.2 7.8l-2.1 6.3-6.3 2.1 2.1-6.3z"/>',
    mount: '<path d="M3 20l6-10 4 6 3-4 5 8z"/>',
    palette: '<path d="M12 22a10 10 0 1 1 10-10c0 2.8-2.2 4-4 4h-2a2 2 0 0 0-1.5 3.3A2 2 0 0 1 12 22z"/><circle cx="7.5" cy="11.5" r="1.3"/><circle cx="10.5" cy="7" r="1.3"/><circle cx="15.5" cy="7.5" r="1.3"/>',
    play: '<path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.4-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z" fill="currentColor" stroke="none"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1.2" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1.2" fill="currentColor" stroke="none"/>',
    shuffle: '<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
    repeat: '<path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
    mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>'
  };
  function pintarIcones(raiz) {
    (raiz || document).querySelectorAll('i[data-icon]').forEach(function (el) {
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (P[el.dataset.icon] || '') + '</svg>';
    });
  }
  pintarIcones();

  // ================================================================ pintura do carro
  // Máscaras (mascaras/mNN.webp) marcam só a lataria. A cor entra em "multiply" sobre o prata
  // e o brilho original volta por cima em "soft-light": reflexos e sombras continuam do render.
  var Pintura = (function () {
    var N = 96, masc = [], cor = '', claro = false, tmp = document.createElement('canvas'), tctx = tmp.getContext('2d');
    function carregar() {
      if (masc.length) return;
      for (var i = 0; i < N; i++) {
        var im = new Image();
        im.onload = function () { P.mudou = true; };
        im.src = 'mascaras/m' + (i < 10 ? '0' : '') + i + '.webp';
        masc.push(im);
      }
    }
    var P = {
      mudou: false, quadros: null,
      definir: function (c) {
        cor = c || ''; claro = false;
        if (cor) { carregar(); var r = parseInt(cor.substr(1, 2), 16), g = parseInt(cor.substr(3, 2), 16), b = parseInt(cor.substr(5, 2), 16); claro = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.7; }
        P.mudou = true;
      },
      desenhar: function (ctx, quadro, k, w, h) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(quadro, 0, 0, w, h);
        var m = masc[k];
        if (!cor || !m || !m.complete || !m.naturalWidth) return;
        if (tmp.width !== w || tmp.height !== h) { tmp.width = w; tmp.height = h; }
        // camada de cor recortada pela máscara
        tctx.globalCompositeOperation = 'source-over';
        tctx.clearRect(0, 0, w, h);
        tctx.drawImage(m, 0, 0, w, h);
        tctx.globalCompositeOperation = 'source-in';
        tctx.fillStyle = cor;
        tctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'multiply';
        ctx.drawImage(tmp, 0, 0);
        if (claro) { ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.55; ctx.drawImage(tmp, 0, 0); ctx.globalAlpha = 1; }
        // brilho original de volta, só na lataria
        tctx.globalCompositeOperation = 'source-over';
        tctx.clearRect(0, 0, w, h);
        tctx.drawImage(m, 0, 0, w, h);
        tctx.globalCompositeOperation = 'source-in';
        tctx.drawImage(quadro, 0, 0, w, h);
        ctx.globalCompositeOperation = 'soft-light';
        ctx.globalAlpha = 0.85;
        ctx.drawImage(tmp, 0, 0);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'destination-in'; // mantém o recorte do carro
        ctx.drawImage(quadro, 0, 0, w, h);
        ctx.globalCompositeOperation = 'source-over';
      }
    };
    return P;
  })();

  // ================================================================ tema (cores, fundo, botões, efeitos)
  var ACENTOS = ['#2EE6C8', '#4DA3FF', '#7B6CFF', '#C77DFF', '#FF5FA2', '#FF4D5E', '#FF8A3D', '#FFD23F', '#6FDB8A', '#E9EEF2'];
  var CARROS = ['', '#C9CED3', '#16181B', '#F2F3F1', '#4A4F56', '#1E4FA8', '#B3121B', '#5A1420', '#1F5E3A', '#E8B71A', '#E8641C'];
  var FUNDOS = {
    preto:   { nome: 'Preto',       bg: '4,5,6',    s1: '20,25,31', s2: '9,12,15',  r1: '7,9,12',   r2: '3,4,5' },
    grafite: { nome: 'Grafite',     bg: '16,17,19', s1: '36,38,42', s2: '21,22,25', r1: '19,20,22', r2: '12,13,14' },
    azul:    { nome: 'Azul-noite',  bg: '4,7,17',   s1: '18,26,48', s2: '9,13,28',  r1: '7,11,22', r2: '3,5,12' },
    vinho:   { nome: 'Vinho',       bg: '13,4,6',   s1: '40,17,22', s2: '20,8,11',  r1: '16,6,8',  r2: '8,3,4' },
    verde:   { nome: 'Verde-escuro',bg: '3,10,8',   s1: '15,32,27', s2: '7,17,14',  r1: '5,13,10', r2: '2,7,6' },
    roxo:    { nome: 'Roxo',        bg: '9,5,17',   s1: '30,21,47', s2: '15,10,26', r1: '12,7,20', r2: '6,4,11' }
  };
  function hexRgb(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function rgbHex(r, g, b) { return '#' + [r, g, b].map(function (x) { return ('0' + Math.round(Math.max(0, Math.min(255, x))).toString(16)).slice(-2); }).join('').toUpperCase(); }
  function hslHex(h, s, l) {
    s /= 100; l /= 100;
    var k = function (n) { return (n + h / 30) % 12; }, a = s * Math.min(l, 1 - l);
    var f = function (n) { return l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); };
    return rgbHex(f(0) * 255, f(8) * 255, f(4) * 255);
  }
  function hexHue(hex) {
    var c = hexRgb(hex).map(function (x) { return x / 255; }), mx = Math.max.apply(0, c), mn = Math.min.apply(0, c), d = mx - mn;
    if (!d) return 0;
    var h = mx === c[0] ? ((c[1] - c[2]) / d) % 6 : mx === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4;
    return Math.round((h * 60 + 360) % 360);
  }
  function aplicarTema() {
    var raiz = document.documentElement.style;
    var a = hexRgb(pref('acento'));
    var claro = a.map(function (x) { return x + (255 - x) * 0.45; }), escuro = a.map(function (x) { return x * 0.78; });
    var lum = (0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]) / 255;
    raiz.setProperty('--ac', a.join(','));
    raiz.setProperty('--ac2', claro.map(Math.round).join(','));
    raiz.setProperty('--ac3', escuro.map(Math.round).join(','));
    raiz.setProperty('--tinta', lum > 0.5 ? '#061210' : '#FFFFFF');
    var f = FUNDOS[pref('fundo')] || FUNDOS.preto;
    ['bg', 's1', 's2', 'r1', 'r2'].forEach(function (k) { raiz.setProperty('--' + k, f[k]); });
    app.classList.remove('estilo-solido', 'estilo-contorno', 'cantos-retos');
    if (pref('estilo') !== 'vidro') app.classList.add('estilo-' + pref('estilo'));
    if (pref('cantos') === 'retos') app.classList.add('cantos-retos');
    app.classList.toggle('sem-grao', pref('grao') !== '1');
    app.classList.toggle('sem-brilho', pref('brilho') !== '1');
    app.classList.toggle('sem-piso', pref('piso') !== '1');
    $('logo1').textContent = pref('logo1');
    $('logo2').textContent = pref('logo2');
    ajustarLogo();
    var modelo = MODELOS[pref('modelo')] ? pref('modelo') : 'jetta';
    if (Pintura.carregarModelo) Pintura.carregarModelo(MODELOS[modelo]);
    Pintura.definir(modelo === 'jetta' ? pref('carro') : '');
    var bc = document.querySelector('.bloco-carro');
    if (bc) bc.classList.toggle('sem-pintura', modelo !== 'jetta');
    atualizarTemaUI();
  }
  function ajustarLogo() {
    var el = $('logo1'), tam = 16;
    el.style.fontSize = tam + 'px'; el.style.letterSpacing = '2px';
    while (el.scrollWidth > 80 && tam > 9) { tam -= 1; el.style.fontSize = tam + 'px'; el.style.letterSpacing = tam < 13 ? '0.5px' : '1px'; }
    var e2 = $('logo2'), t2 = 11;
    e2.style.fontSize = t2 + 'px'; e2.style.letterSpacing = '1px';
    while (e2.scrollWidth > 80 && t2 > 7) { t2 -= 0.5; e2.style.fontSize = t2 + 'px'; e2.style.letterSpacing = '0px'; }
  }
  function amostra(cor, dados, valor, titulo) {
    var b = document.createElement('button');
    b.className = 'amostra' + (valor === '' ? ' original' : '');
    if (valor !== '') b.style.background = cor;
    b.dataset[dados] = valor;
    b.setAttribute('aria-label', titulo || cor);
    return b;
  }
  function montarTemaUI() {
    var am = $('amAcento');
    ACENTOS.forEach(function (c) { am.appendChild(amostra(c, 'acento', c)); });
    var ac = $('amCarro');
    CARROS.forEach(function (c) { ac.appendChild(amostra(c, 'carro', c, c === '' ? 'Prata original' : c)); });
    var af = $('amFundo');
    Object.keys(FUNDOS).forEach(function (k) {
      var f = FUNDOS[k], b = document.createElement('button');
      b.className = 'fundo-op'; b.dataset.fundo = k; b.textContent = f.nome;
      b.style.background = 'linear-gradient(160deg,rgb(' + f.s1 + '),rgb(' + f.bg + '))';
      af.appendChild(b);
    });
    $('matizAcento').addEventListener('input', function () { salvar('acento', hslHex(+this.value, 78, 58)); aplicarTema(); });
    $('matizCarro').addEventListener('input', function () { salvar('carro', hslHex(+this.value, 70, 42)); aplicarTema(); });
    ['logo1', 'logo2'].forEach(function (k) {
      var inp = $('in' + k.charAt(0).toUpperCase() + k.slice(1));
      inp.addEventListener('input', function () { salvar(k, inp.value.trim()); $(k).textContent = inp.value.trim(); ajustarLogo(); });
    });
    chave('chGrao', 'grao', aplicarTema);
    chave('chBrilho', 'brilho', aplicarTema);
    chave('chPiso', 'piso', aplicarTema);
    chave('chAnim', 'anim');
  }
  function atualizarTemaUI() {
    var sel = function (q, attr, v) { document.querySelectorAll(q).forEach(function (b) { b.classList.toggle('sel', b.dataset[attr] === v); }); };
    sel('#amAcento .amostra', 'acento', pref('acento'));
    sel('#amCarro .amostra', 'carro', pref('carro'));
    sel('#amFundo .fundo-op', 'fundo', pref('fundo'));
    sel('#segEstilo button', 'estilo', pref('estilo'));
    sel('#segModelo button', 'modelo', pref('modelo'));
    sel('#segSom button', 'som', pref('som'));
    sel('#segCantos button', 'cantos', pref('cantos'));
    $('matizAcento').value = hexHue(pref('acento'));
    if (pref('carro')) $('matizCarro').value = hexHue(pref('carro'));
    var i1 = $('inLogo1'), i2 = $('inLogo2');
    if (document.activeElement !== i1) i1.value = pref('logo1');
    if (document.activeElement !== i2) i2.value = pref('logo2');
    previaCarro();
  }
  function previaCarro() {
    var q = Pintura.quadros && Pintura.quadros[6];
    var cv0 = $('previaCarro');
    if (q && q.naturalWidth) { cv0.height = Math.round(cv0.width * q.naturalHeight / q.naturalWidth); }
    var cv = $('previaCarro');
    if (!q || !q.complete || !q.naturalWidth) { setTimeout(previaCarro, 400); return; }
    var c = cv.getContext('2d');
    Pintura.desenhar(c, q, 6, cv.width, cv.height);
  }

  // ================================================================ escala à tela
  var app = $('app');
  function ajustar() {
    var s = Math.min(window.innerHeight / 600, window.innerWidth / 1000);
    var larg = Math.max(1000, window.innerWidth / s);
    var topo = Math.max(0, (window.innerHeight - 600 * s) / 2);
    app.style.transform = 'translate(0,' + topo + 'px) scale(' + s + ')';
    app.style.width = Math.min(larg, window.innerWidth / s) + 'px';
  }
  window.addEventListener('resize', ajustar);
  ajustar();

  // ================================================================ navegação
  var telaAtual = 'home';
  window.irPara = function (id) {
    telaAtual = id;
    document.querySelectorAll('.tela').forEach(function (t) { t.classList.toggle('ativa', t.id === id); });
    document.querySelectorAll('.nav[data-tela]').forEach(function (b) { b.classList.toggle('ativo', b.dataset.tela === id); });
    if (id === 'apps') carregarApps();
    if (id === 'ajustes') atualizarAjustes();
    if (id === 'tema') atualizarTemaUI();
    if (id === 'midia') carregarBiblioteca();
  };
  window.voltar = function (home) {
    if (esperaAtiva) { sairEspera(); if (!home) return; }
    irPara('home');
  };

  // ================================================================ carro girando 360°
  var giroLigado = pref('giro') === '1';
  (function () {
    var N = 96, quadros = [], prontos = 0, AUTO = 10;
    var cv = $('giro'), ctx = cv.getContext('2d'), palco = $('palco');
    var pos = 0, vel = 0, arrastando = false, ultX = 0, ultT = 0, retomarEm = 0, anterior = -1;
    var pastaAtual = '';
    function carregarModelo(pasta) {
      if (pasta === pastaAtual) return;
      pastaAtual = pasta; prontos = 0; anterior = -1;
      quadros.length = 0;
      for (var i = 0; i < N; i++) {
        var im = new Image();
        im.onload = function () {
          if (this.dataset.pasta !== pastaAtual) return;
          if (prontos++ === 0) { cv.width = this.naturalWidth; cv.height = this.naturalHeight; anterior = -1; Pintura.mudou = true; }
        };
        im.dataset.pasta = pasta;
        im.src = pasta + '/c' + (i < 10 ? '0' : '') + i + '.webp';
        quadros.push(im);
      }
    }
    Pintura.carregarModelo = carregarModelo;
    carregarModelo(MODELOS[pref('modelo')] || 'frames');
    function desenhar() {
      var k = ((Math.round(pos) % N) + N) % N;
      if (k === anterior && !Pintura.mudou) return;
      if (!quadros[k].complete) return;
      anterior = k; Pintura.mudou = false;
      Pintura.desenhar(ctx, quadros[k], k, cv.width, cv.height);
    }
    Pintura.quadros = quadros;
    var tAnt = performance.now();
    function passo(t) {
      var dt = Math.min(0.05, (t - tAnt) / 1000); tAnt = t;
      if (telaAtual === 'home' && !esperaAtiva && prontos > 0) {
        if (!arrastando) {
          var alvo = giroLigado ? AUTO : 0;
          if (t > retomarEm) vel += (alvo - vel) * Math.min(1, dt * 1.5);
          else vel *= Math.pow(0.04, dt);
          pos += vel * dt;
        }
        desenhar();
      }
      requestAnimationFrame(passo);
    }
    requestAnimationFrame(passo);
    palco.addEventListener('pointerdown', function (e) {
      arrastando = true; ultX = e.clientX; ultT = performance.now(); vel = 0;
      palco.setPointerCapture(e.pointerId);
    });
    palco.addEventListener('pointermove', function (e) {
      if (!arrastando) return;
      var agora = performance.now(), dq = -(e.clientX - ultX) / 6;
      pos += dq; vel = dq / Math.max(0.016, (agora - ultT) / 1000);
      ultX = e.clientX; ultT = agora;
    });
    function soltar() {
      if (!arrastando) return;
      arrastando = false;
      vel = Math.max(-70, Math.min(70, vel));
      retomarEm = performance.now() + 2500;
    }
    palco.addEventListener('pointerup', soltar);
    palco.addEventListener('pointercancel', soltar);
  })();

  // ================================================================ relógio
  function capital(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function relogio() {
    var d = new Date();
    var hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    var dt = capital(d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }));
    $('hora').textContent = hm; $('eHora').textContent = hm;
    $('data').textContent = dt; $('eData').textContent = dt;
    var h = d.getHours();
    $('saudacao').textContent = h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  }
  relogio();
  setInterval(relogio, 5000);

  // ================================================================ GPS: velocidade, direção, altitude
  var RUMOS = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];
  var velAlvo = 0, velMostrada = 0, ultimoGps = 0;
  window.aoGps = function (g) {
    ultimoGps = Date.now();
    velAlvo = Math.max(0, g.kmh || 0);
    var rumo = g.rumo == null || velAlvo < 3 ? '--' : RUMOS[Math.round(g.rumo / 45) % 8];
    $('tRumo').textContent = rumo;
    $('eRumo').textContent = rumo === '--' ? '' : rumo;
    $('tAlt').textContent = g.alt == null ? '-- m' : Math.round(g.alt) + ' m';
  };
  // ponteiro suave: o número sobe/desce até o valor do GPS
  setInterval(function () {
    if (Date.now() - ultimoGps > 6000) velAlvo = 0; // sem sinal: zera
    velMostrada += (velAlvo - velMostrada) * 0.35;
    var v = Math.round(velMostrada);
    $('tVel').textContent = v; $('eVel').textContent = v;
    $('eArco').setAttribute('stroke-dasharray', Math.min(100, velMostrada / 2) + ' 100'); // 0–200 km/h
  }, 200);

  // marcas do velocímetro
  (function () {
    var g = $('eTicks'), html = '';
    for (var i = 0; i <= 20; i++) {
      var a = (135 + i * 13.5) * Math.PI / 180, r1 = i % 5 === 0 ? 88 : 93, r2 = 99;
      html += '<line' + (i % 5 === 0 ? ' class="forte"' : '') + ' x1="' + (130 + r1 * Math.cos(a)).toFixed(1) + '" y1="' + (130 + r1 * Math.sin(a)).toFixed(1) +
        '" x2="' + (130 + r2 * Math.cos(a)).toFixed(1) + '" y2="' + (130 + r2 * Math.sin(a)).toFixed(1) + '"/>';
    }
    g.innerHTML = html;
  })();

  // ================================================================ clima (temperatura externa)
  function textoClima(c) {
    if (c === 0) return 'Céu limpo';
    if (c <= 2) return 'Poucas nuvens';
    if (c === 3) return 'Nublado';
    if (c === 45 || c === 48) return 'Neblina';
    if (c >= 51 && c <= 57) return 'Garoa';
    if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return 'Chuva';
    if (c >= 95) return 'Tempestade';
    return '';
  }
  window.aoClima = function (c) {
    var t = Math.round(c.temp) + '°';
    $('tTemp').textContent = t;
    $('climaMini').textContent = t;
    var e = $('eClima');
    e.textContent = '';
    var b = document.createElement('b'); b.textContent = t;
    var s = document.createElement('span'); s.textContent = textoClima(c.codigo);
    e.appendChild(b); e.appendChild(s);
  };

  // ================================================================ música tocando
  var ondas = $('ondas'), ponto = $('ponto');
  for (var b = 0; b < 26; b++) {
    var barra = document.createElement('b');
    var x = b / 25, base = 0.25 + 0.75 * Math.sin(Math.PI * x) * (0.55 + 0.45 * Math.abs(Math.sin(b * 1.7)));
    barra.style.setProperty('--h', Math.round(base * 100) + '%');
    barra.style.setProperty('--d', (0.45 + (b * 37 % 11) / 20).toFixed(2) + 's');
    barra.style.animationDelay = (-(b * 53 % 17) / 20).toFixed(2) + 's';
    ondas.appendChild(barra);
  }
  var midia = { tocando: false, pos: 0, dur: 0, t: Date.now(), id: null, proprio: false };
  function tempo(ms) { ms = Math.max(0, ms || 0); var s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function iconePlay(t) {
    document.querySelectorAll('[data-midia="play"] i').forEach(function (i) {
      var nome = t ? 'pause' : 'play';
      if (i.dataset.icon !== nome) { i.dataset.icon = nome; pintarIcones(i.parentNode); }
    });
  }
  function marcarTocando(t) {
    ondas.classList.toggle('ativa', !!t);
    ponto.classList.toggle('ativo', !!t);
  }
  window.aoMidia = function (m) {
    midia = { tocando: !!m.tocando, pos: m.pos || 0, dur: m.dur || 0, t: Date.now(), id: m.id || null, proprio: !!m.proprio };
    var titulo = m.titulo || '', artista = m.artista || '';
    $('mTitulo').textContent = titulo || 'Mídia';
    $('mArtista').textContent = artista;
    $('eTitulo').textContent = titulo || (m.app ? m.app : 'Nada tocando');
    $('eArtista').textContent = artista;
    $('eApp').textContent = m.app || 'Mídia';
    var tem = !!m.capa;
    if (tem) { $('capaMini').src = m.capa; $('eCapa').src = m.capa; }
    else { $('eCapa').removeAttribute('src'); }
    document.querySelector('.player').classList.toggle('com-capa', tem);
    marcarTocando(m.tocando);
    // tela Mídia
    $('agTitulo').textContent = titulo || 'Nada tocando';
    $('agArtista').textContent = artista;
    $('agFonte').textContent = m.app || 'Mídia';
    if (tem) $('agCapa').src = m.capa; else $('agCapa').removeAttribute('src');
    $('agDur').textContent = tempo(midia.dur);
    $('btAleatorio').classList.toggle('on', !!m.aleatorio);
    $('btRepetir').classList.toggle('on', (m.repetir || 0) > 0);
    $('btRepetir').classList.toggle('um', m.repetir === 2);
    $('midia').classList.toggle('sem-proprio', !m.proprio);
    iconePlay(m.tocando);
    marcarFaixaAtual();
  };
  setInterval(function () {
    var t = false;
    try { t = midia.tocando || Adak.tocando(); } catch (e) {}
    marcarTocando(t);
    var pos = midia.pos + (midia.tocando ? Date.now() - midia.t : 0);
    var pct = midia.dur > 0 ? Math.min(100, pos / midia.dur * 100) + '%' : '0%';
    $('eProg').style.width = pct; $('agProg').style.width = pct;
    $('agPos').textContent = tempo(midia.dur > 0 ? Math.min(pos, midia.dur) : 0);
  }, 1000);
  $('agBarra').addEventListener('click', function (e) {
    if (!midia.dur) return;
    var r = this.getBoundingClientRect(), f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    Adak.tocadorAcao('buscar', Math.round(f * midia.dur));
    midia.pos = f * midia.dur; midia.t = Date.now();
  });

  // ================================================================ minhas músicas (player próprio)
  var bib = [], bibEm = 0, bibFiltro = '', bibMostrando = 0;
  function carregarBiblioteca(forcar) {
    if (!forcar && Date.now() - bibEm < 60000 && bib.length) return;
    bibEm = Date.now();
    var vazio = $('bibVazio');
    if (!Adak.temPermissaoMusicas()) {
      bib = []; $('bibLista').innerHTML = ''; $('bibQtd').textContent = '';
      vazio.innerHTML = '<i data-icon="music"></i><span>Para tocar as músicas do pendrive e da memória, libere o acesso.</span><button class="estado" data-acao="permMusicas">Permitir</button>';
      pintarIcones(vazio); vazio.classList.add('on');
      return;
    }
    try { bib = JSON.parse(Adak.bibliotecaMusicas()) || []; } catch (e) { bib = []; }
    $('bibQtd').textContent = bib.length ? bib.length + ' músicas' : '';
    if (!bib.length) {
      vazio.innerHTML = '<i data-icon="usb"></i><span>Nenhuma música encontrada. Ligue um pendrive com músicas.</span>';
      pintarIcones(vazio); vazio.classList.add('on');
    } else vazio.classList.remove('on');
    renderizarLista(true);
  }
  window.aoBiblioteca = function () { carregarBiblioteca(true); };
  function filtrada() {
    if (!bibFiltro) return bib.map(function (f, i) { return i; });
    var q = bibFiltro.toLowerCase(), r = [];
    bib.forEach(function (f, i) { if ((f.t + ' ' + f.a + ' ' + f.al).toLowerCase().indexOf(q) >= 0) r.push(i); });
    return r;
  }
  var bibIdx = [];
  function renderizarLista(reset) {
    var el = $('bibLista');
    if (reset) { el.innerHTML = ''; bibIdx = filtrada(); bibMostrando = 0; el.scrollTop = 0; }
    var ate = Math.min(bibIdx.length, bibMostrando + 120), frag = document.createDocumentFragment();
    for (var k = bibMostrando; k < ate; k++) {
      var i = bibIdx[k], f = bib[i], b = document.createElement('button');
      b.className = 'faixa'; b.dataset.musica = i; b.dataset.id = f.id;
      var n = document.createElement('span'); n.className = 'n'; n.textContent = k + 1;
      var tx = document.createElement('span'); tx.className = 'tx';
      var t = document.createElement('b'); t.textContent = f.t;
      var a = document.createElement('span'); a.textContent = f.a || f.al || '';
      tx.appendChild(t); tx.appendChild(a);
      var d = document.createElement('span'); d.className = 'du'; d.textContent = tempo(f.d);
      b.appendChild(n); b.appendChild(tx); b.appendChild(d);
      frag.appendChild(b);
    }
    el.appendChild(frag);
    bibMostrando = ate;
    marcarFaixaAtual();
  }
  $('bibLista').addEventListener('scroll', function () {
    if (this.scrollTop + this.clientHeight > this.scrollHeight - 400 && bibMostrando < bibIdx.length) renderizarLista(false);
  });
  $('bibBusca').addEventListener('input', function () { bibFiltro = this.value.trim(); renderizarLista(true); });
  function marcarFaixaAtual() {
    document.querySelectorAll('.faixa').forEach(function (b) {
      b.classList.toggle('atual', midia.proprio && String(midia.id) === b.dataset.id);
    });
  }

  // ================================================================ papel de parede
  var PAPEIS = { estudio: 1, garagem: 1, frente: 1, rua: 1 };
  var papelGaleria = '';
  function aplicarPapel() {
    var p = pref('papel');
    var url = p === 'personalizado' && papelGaleria ? papelGaleria : 'papeis/' + (PAPEIS[p] ? p : 'estudio') + '.jpg';
    $('esperaFundo').style.backgroundImage = 'url("' + url + '")';
    document.querySelectorAll('.papel').forEach(function (el) { el.classList.toggle('sel', el.dataset.papel === p); });
  }
  function carregarGaleria() {
    try { papelGaleria = Adak.papelPersonalizado() || ''; } catch (e) { papelGaleria = ''; }
    var g = $('papelGaleria');
    g.classList.toggle('tem', !!papelGaleria);
    if (papelGaleria) $('papelGaleriaImg').src = papelGaleria;
  }
  window.aoPapelPersonalizado = function (url) {
    papelGaleria = url; salvar('papel', 'personalizado');
    $('papelGaleria').classList.add('tem'); $('papelGaleriaImg').src = url;
    aplicarPapel();
  };
  carregarGaleria();
  aplicarPapel();

  // ================================================================ tela de espera
  var esperaAtiva = false, ociosoDesde = Date.now();
  function entrarEspera() {
    if (esperaAtiva) return;
    esperaAtiva = true;
    aplicarPapel();
    app.classList.toggle('sem-velo', pref('veloEspera') !== '1');
    $('espera').classList.add('ativa');
    Adak.manterTela(true);
  }
  function sairEspera() {
    esperaAtiva = false;
    $('espera').classList.remove('ativa');
    Adak.manterTela(false);
    ociosoDesde = Date.now();
  }
  setInterval(function () {
    var min = parseInt(pref('espera'), 10) || 0;
    if (!esperaAtiva && min > 0 && Date.now() - ociosoDesde > min * 60000) entrarEspera();
  }, 5000);
  $('espera').addEventListener('click', function (e) {
    if (e.target.closest('button')) return; // controles da música funcionam
    sairEspera();
  });

  // ================================================================ início: dados ligados/desligados
  function aplicarDados() { app.classList.toggle('sem-dados', pref('dados') !== '1'); }
  aplicarDados();

  // ================================================================ ajustes
  function chave(id, k, aoMudar) {
    var el = $(id);
    function pintar() { el.setAttribute('aria-checked', pref(k) === '1' ? 'true' : 'false'); }
    el.addEventListener('click', function () { salvar(k, pref(k) === '1' ? '0' : '1'); pintar(); if (aoMudar) aoMudar(); });
    el.addEventListener('sync', pintar);
    pintar();
  }
  chave('chDados', 'dados', aplicarDados);
  chave('chGiro', 'giro', function () { giroLigado = pref('giro') === '1'; });
  chave('chVeloEspera', 'veloEspera');

  function atualizarAjustes() {
    document.querySelectorAll('#segEspera button').forEach(function (b) { b.classList.toggle('sel', b.dataset.espera === pref('espera')); });
    var gps = Adak.temLocalizacao(), mid = Adak.temAcessoMidia();
    var pg = $('permGps'), pm = $('permMidia');
    pg.textContent = gps ? 'Permitido' : 'Permitir'; pg.classList.toggle('ok', gps);
    pm.textContent = mid ? 'Permitido' : 'Permitir'; pm.classList.toggle('ok', mid);
    var mu = Adak.temPermissaoMusicas(), pmu = $('permMusicas');
    pmu.textContent = mu ? 'Permitido' : 'Permitir'; pmu.classList.toggle('ok', mu);
    try {
      var dg = JSON.parse(Adak.diagnosticoMidia());
      var txt = 'Apps tocando: ' + (dg.sessoes.length ? dg.sessoes.map(function (x) { return x.app + (x.estado === 3 ? ' ▶' : ''); }).join(', ') : 'nenhum visível');
      txt += ' · Fonte: ' + (dg.appFonte || dg.fonte || '—');
      $('diagMidia').textContent = txt;
    } catch (e) {}
    aplicarPapel();
  }
  window.aoVoltar = function () {
    relogio(); carregadoEm = 0; ociosoDesde = Date.now();
    if (telaAtual === 'ajustes') atualizarAjustes();
  };

  // ================================================================ lista de apps
  var carregadoEm = 0;
  function carregarApps(forcar) {
    if (!forcar && Date.now() - carregadoEm < 60000) return;
    carregadoEm = Date.now();
    var lista = [];
    try { lista = JSON.parse(Adak.listarApps()); } catch (e) {}
    var g = $('grade');
    g.innerHTML = '';
    var pers = document.createElement('button');
    pers.dataset.tela = 'tema'; pers.className = 'app-tema';
    pers.innerHTML = '<span class="ico-tema"><i data-icon="palette"></i></span><span>Personalizar</span>';
    g.appendChild(pers); pintarIcones(pers);
    var mus = document.createElement('button');
    mus.dataset.tela = 'midia'; mus.className = 'app-tema app-musicas';
    mus.innerHTML = '<span class="ico-tema"><i data-icon="music"></i></span><span>Músicas</span>';
    g.appendChild(mus); pintarIcones(mus);
    lista.forEach(function (a) {
      var bt = document.createElement('button');
      bt.dataset.pacote = a.pacote;
      var img = document.createElement('img');
      img.alt = '';
      if (a.icone) img.src = a.icone;
      var s = document.createElement('span');
      s.textContent = a.nome;
      bt.appendChild(img); bt.appendChild(s);
      g.appendChild(bt);
    });
    $('qtd').textContent = lista.length + ' apps';
  }

  // ================================================================ toques
  // toque curto abre; segurar 0,7 s num atalho escolhe outro app para ele
  var timer = null, segurou = false;
  document.addEventListener('pointerdown', function (e) {
    ociosoDesde = Date.now();
    var b = e.target.closest('[data-atalho]');
    segurou = false;
    if (!b || b.dataset.atalho === 'settings') return;
    timer = setTimeout(function () { segurou = true; Adak.trocarApp(b.dataset.atalho); }, 700);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
    document.addEventListener(ev, function () { clearTimeout(timer); });
  });
  document.addEventListener('click', function (e) {
    if (segurou) { segurou = false; return; }
    var b = e.target.closest('button');
    if (!b) return;
    var d = b.dataset;
    if (d.tela) irPara(d.tela);
    else if (d.atalho) Adak.abrir(d.atalho);
    else if (d.pacote) Adak.abrirApp(d.pacote);
    else if (d.midia) Adak.midia(d.midia);
    else if (d.vol) Adak.volume(d.vol);
    else if (d.espera) { salvar('espera', d.espera); atualizarAjustes(); }
    else if (d.papel) {
      if (d.papel === 'personalizado' && !papelGaleria) { Adak.escolherPapel(); return; }
      if (d.papel === 'personalizado' && b.classList.contains('sel')) { Adak.escolherPapel(); return; }
      salvar('papel', d.papel); aplicarPapel();
    }
    else if (d.acao === 'espera') entrarEspera();
    else if (d.acao === 'permGps') Adak.pedirLocalizacao();
    else if (d.acao === 'permMidia') Adak.pedirAcessoMidia();
    else if (d.musica !== undefined) { Adak.tocarMusica(parseInt(d.musica, 10), false); }
    else if (d.bib) {
      if (!bibIdx.length) return;
      var ini = d.bib === 'aleatorio' ? bibIdx[Math.floor(Math.random() * bibIdx.length)] : bibIdx[0];
      Adak.tocarMusica(ini, d.bib === 'aleatorio');
    }
    else if (d.tocador) { Adak.tocadorAcao(d.tocador, 0); }
    else if (d.acao === 'permMusicas') { Adak.pedirPermissaoMusicas(); }
    else if (d.acento) { salvar('acento', d.acento); aplicarTema(); }
    else if (d.carro !== undefined && b.classList.contains('amostra')) { salvar('carro', d.carro); aplicarTema(); }
    else if (d.fundo) { salvar('fundo', d.fundo); aplicarTema(); }
    else if (d.estilo) { salvar('estilo', d.estilo); aplicarTema(); }
    else if (d.modelo) { salvar('modelo', d.modelo); aplicarTema(); }
    else if (d.som !== undefined && b.parentNode.id === 'segSom') { salvar('som', d.som); atualizarTemaUI(); tocarSom(d.som); }
    else if (d.acao === 'testarAbertura') { abertura(true); }
    else if (d.acao === 'voz') { iniciarVoz(); }
    else if (d.cantos) { salvar('cantos', d.cantos); aplicarTema(); }
    else if (d.acao === 'restaurar') {
      ['som', 'anim', 'modelo', 'acento', 'fundo', 'carro', 'estilo', 'cantos', 'grao', 'brilho', 'piso', 'logo1', 'logo2'].forEach(function (k) { salvar(k, PADRAO[k]); });
      document.querySelectorAll('.chave').forEach(function (el) { el.dispatchEvent(new Event('sync')); });
      aplicarTema();
    }
  });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  montarTemaUI();
  aplicarTema();

  // ================================================================ abertura (som + animação)
  var somAtual = null;
  function tocarSom(nome) {
    try { if (somAtual) somAtual.pause(); } catch (e) {}
    if (!nome) return;
    try { somAtual = new Audio('sons/' + nome + '.ogg'); somAtual.volume = 0.85; var p = somAtual.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
  }
  window.abertura = function (forcar) {
    var anim = pref('anim') === '1', som = pref('som');
    if (som) tocarSom(som);
    if (!anim && !forcar) return;
    var el = $('abertura');
    $('abNome1').textContent = pref('logo1'); $('abNome2').textContent = pref('logo2');
    var cv = $('abCarro'), q = Pintura.quadros && Pintura.quadros[8];
    function pintar() {
      q = Pintura.quadros && Pintura.quadros[8];
      if (!q || !q.complete || !q.naturalWidth) { setTimeout(pintar, 120); return; }
      cv.width = q.naturalWidth; cv.height = q.naturalHeight;
      Pintura.desenhar(cv.getContext('2d'), q, 8, cv.width, cv.height);
    }
    pintar();
    el.classList.remove('ativa'); void el.offsetWidth; el.classList.add('ativa');
    clearTimeout(window.__abT);
    window.__abT = setTimeout(function () { el.classList.remove('ativa'); }, 3700);
  };
  $('abertura').addEventListener('click', function () { this.classList.remove('ativa'); });
  if (!PREVIA) abertura();

  // ================================================================ assistente de voz (offline)
  var vozAtiva = false, vozT = null;
  function semAcento(t) { return (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function abrirVoz(estado) { vozAtiva = true; var v = $('voz'); v.classList.add('ativa'); v.classList.toggle('ouvindo', estado === 'ouvindo'); v.classList.toggle('pensando', estado !== 'ouvindo'); }
  function fecharVoz(depois) { clearTimeout(vozT); vozT = setTimeout(function () { vozAtiva = false; $('voz').classList.remove('ativa', 'ouvindo', 'pensando'); }, depois || 0); }
  function iniciarVoz() {
    $('vozOuvido').textContent = ''; $('vozResposta').textContent = '';
    abrirVoz('pensando');
    Adak.ouvir();
  }
  $('voz').addEventListener('click', function () { Adak.pararDeOuvir(); fecharVoz(0); });
  window.aoVozEstado = function (e) {
    if (e === 'ouvindo') { abrirVoz('ouvindo'); $('vozOuvido').textContent = 'Ouvindo…'; }
    else if (e === 'carregando') { if (vozAtiva) $('vozResposta').textContent = 'Preparando a voz, só um instante…'; setTimeout(function () { if (vozAtiva) Adak.ouvir(); }, 2500); }
    else if (e === 'pronto') { /* modelo carregado */ }
    else if (e.indexOf('erro') === 0 && vozAtiva) { $('vozResposta').textContent = 'Não consegui usar o microfone.'; fecharVoz(2500); }
  };
  window.aoVozParcial = function (t) { if (vozAtiva) $('vozOuvido').textContent = t; };
  window.aoVozFinal = function (t) {
    if (!vozAtiva) return;
    $('voz').classList.remove('ouvindo');
    if (!t) { $('vozOuvido').textContent = ''; responder('Não ouvi nada.'); return; }
    $('vozOuvido').textContent = t.charAt(0).toUpperCase() + t.slice(1);
    responder(executarComando(t));
  };
  window.__comando = function (t) { return executarComando(t); };
  function responder(txt) { $('vozResposta').textContent = txt; if (txt) Adak.falar(txt); fecharVoz(2600); }

  function levenshtein(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) d[i] = [i];
    for (j = 0; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  function parecido(alvo, nome) {
    if (!alvo || !nome) return 0;
    if (nome === alvo) return 1;
    if (nome.indexOf(alvo) >= 0 || alvo.indexOf(nome) >= 0) return 0.9;
    return 1 - levenshtein(alvo, nome) / Math.max(alvo.length, nome.length);
  }
  var ATALHOS_VOZ = [
    ['waze', ['waze', 'ueize', 'weize']], ['maps', ['maps', 'mapa', 'mapas', 'google maps', 'gps']], ['spotify', ['spotify', 'spotfai', 'espotifai']],
    ['youtube', ['youtube', 'iutubi']], ['radio', ['radio', 'fm']], ['btmusic', ['bluetooth', 'musica bluetooth', 'musica bt']],
    ['carplay', ['carplay', 'car play', 'android auto', 'espelhamento']], ['camera', ['camera', 'camera de re']],
    ['eq', ['equalizador']], ['bluetooth', ['telefone', 'ligacao', 'discador']], ['settings', ['configuracoes', 'ajustes do sistema']]
  ];
  var NOMES_FALA = { waze: 'o Waze', maps: 'o Maps', spotify: 'o Spotify', youtube: 'o YouTube', radio: 'o rádio', btmusic: 'a música Bluetooth',
    carplay: 'o CarPlay', camera: 'a câmera', eq: 'o equalizador', bluetooth: 'o telefone', settings: 'as configurações' };
  function abrirPorNome(alvo) {
    var melhor = null, nota = 0;
    ATALHOS_VOZ.forEach(function (a) { a[1].forEach(function (n) { var p = parecido(alvo, n); if (p > nota) { nota = p; melhor = { atalho: a[0] }; } }); });
    var apps = []; try { apps = JSON.parse(Adak.nomesApps()); } catch (e) {}
    apps.forEach(function (ap) { var p = parecido(alvo, semAcento(ap.nome)); if (p > nota) { nota = p; melhor = { pacote: ap.pacote, nome: ap.nome }; } });
    if (!melhor || nota < 0.6) return 'Não encontrei esse app.';
    if (melhor.atalho) { Adak.abrir(melhor.atalho); return 'Abrindo ' + NOMES_FALA[melhor.atalho] + '.'; }
    Adak.abrirApp(melhor.pacote); return 'Abrindo ' + melhor.nome + '.';
  }
  function tocarPorBusca(q) {
    if (!bib.length) carregarBiblioteca(true);
    var melhor = -1, nota = 0;
    bib.forEach(function (f, i) {
      var p = Math.max(parecido(q, semAcento(f.t)), parecido(q, semAcento(f.a)) * 0.95, parecido(q, semAcento(f.al)) * 0.9);
      if (p > nota) { nota = p; melhor = i; }
    });
    if (melhor < 0 || nota < 0.6) return null;
    Adak.tocarMusica(melhor, false);
    return 'Tocando ' + bib[melhor].t + '.';
  }
  function executarComando(bruto) {
    var t = semAcento(bruto), m;
    t = t.replace(/^(luna|ei luna|oi luna|por favor) /, '');
    if (/\b(pausa|pausar|pause|pare|parar|para a musica|silencio)\b/.test(t)) { if (midia.tocando) Adak.midia('play'); return 'Pausado.'; }
    if (/\b(proxima|pula|pular|avanca|passa)\b/.test(t)) { Adak.midia('proxima'); return 'Próxima.'; }
    if (/\b(anterior|volta a musica|voltar a musica|musica de antes)\b/.test(t)) { Adak.midia('anterior'); return 'Anterior.'; }
    if (/\b(aumenta|aumentar|sobe|mais alto)\b/.test(t)) { for (var i = 0; i < 3; i++) Adak.volume('mais'); return ''; }
    if (/\b(abaixa|abaixar|diminui|diminuir|mais baixo)\b/.test(t)) { for (var k = 0; k < 3; k++) Adak.volume('menos'); return ''; }
    if (/\b(aleatori[oa]|embaralha)\b/.test(t)) {
      if (!bib.length) carregarBiblioteca(true);
      if (!bib.length) return 'Não encontrei músicas no pendrive.';
      Adak.tocarMusica(Math.floor(Math.random() * bib.length), true); return 'Tocando no aleatório.';
    }
    if ((m = t.match(/^(abre|abrir|abra|abri|inicia|iniciar|liga|ligar|entra no|entra na|vai no|vai para o|vai pro) (o |a |no |na )?(.+)$/))) return abrirPorNome(m[3]);
    if (/\b(tela de espera|modo espera|descansar|dormir)\b/.test(t)) { fecharVoz(0); entrarEspera(); return ''; }
    if (/\b(tela inicial|inicio|home)\b/.test(t)) { irPara('home'); return ''; }
    if (/\b(minhas musicas|biblioteca)\b/.test(t)) { irPara('midia'); return ''; }
    if (/\b(que horas|horas sao)\b/.test(t)) { var d = new Date(); return 'São ' + d.getHours() + ' e ' + ('0' + d.getMinutes()).slice(-2) + '.'; }
    if (/\bvelocidade\b/.test(t)) return 'Você está a ' + Math.round(velMostrada) + ' quilômetros por hora.';
    if (/\b(temperatura|clima|tempo la fora)\b/.test(t)) { var tt = $('tTemp').textContent; return tt.indexOf('--') >= 0 ? 'Ainda não tenho a temperatura.' : 'Está fazendo ' + tt.replace('°', ' graus') + ' lá fora.'; }
    if ((m = t.match(/^(toca|tocar|toque|coloca|colocar|bota|botar|play)( (a|o|uma|um))?( musica| som)?( de| do| da)? ?(.*)$/))) {
      var q = (m[6] || '').trim();
      if (!q || q === 'musica' || q === 'som') { Adak.midia('play'); return 'Tocando.'; }
      if (/^(spotify|radio|bluetooth)$/.test(q)) return abrirPorNome(q);
      return tocarPorBusca(q) || 'Não achei essa música no pendrive.';
    }
    if (/\b(continua|continuar|volta a tocar|retoma)\b/.test(t)) { if (!midia.tocando) Adak.midia('play'); return 'Tocando.'; }
    return 'Não entendi. Tente “toca música”, “próxima” ou “abre o Waze”.';
  }

  // ================================================================ prévia no navegador: dados de exemplo
  if (PREVIA) {
    aoClima({ temp: 24, codigo: 1 });
    aoMidia({ acesso: true, titulo: 'Faixa de exemplo', artista: 'Artista', app: 'Spotify', capa: '', tocando: true, pos: 52000, dur: 214000 });
    var t0 = Date.now();
    setInterval(function () {
      var s = (Date.now() - t0) / 1000;
      aoGps({ kmh: 48 + 14 * Math.sin(s / 6), rumo: 40, alt: 742 });
    }, 1000);
    if (location.hash === '#espera') entrarEspera();
  }
})();
