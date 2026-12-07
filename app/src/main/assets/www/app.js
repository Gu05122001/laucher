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
      iconeApp: function () { return ''; },
      escolherTrilha: function () {}, tocarTrilha: function () {}, pararTrilha: function () {}, volumeTrilha: function () {}, listarAudios: function () { return JSON.stringify([{ nome: 'Tokyo Drift', caminho: '/x.mp3', pasta: 'Mídias/Músicas' }]); }, usarAudio: function () {}, trilhaPersonalizada: function () { return ''; }, nomeTrilha: function () { return ''; },
      falar: function () {}, pararFala: function () {}, estadoVoz: function () { return 'ok'; }, tocarSaudacao: function () { return false; }, telaPronta: function () {}, vozPronta: function () { return false; }, musicaTocando: function () { return false; }, configurarVoz: function () {},
      nomesApps: function () { return JSON.stringify([{ nome: 'Waze', pacote: 'com.waze' }, { nome: 'Spotify', pacote: 'com.spotify.music' }]); },
      diagnosticoMidia: function () { return JSON.stringify({ acesso: true, sessoes: [], fonte: '', appFonte: '', musicaAtiva: false }); }
    };
  })();

  var $ = function (id) { return document.getElementById(id); };

  // ================================================================ preferências
  var MODELOS = { jetta: 'frames', astra: 'frames_astra', fusca: 'frames_fusca' };
  var PADRAO = { modelo: 'jetta', papel: 'estudio', espera: '0', dados: '1', giro: '1', veloEspera: '1',
    acento: '#2EE6C8', fundo: 'preto', carro: '', estilo: 'vidro', cantos: 'redondos', grao: '1', brilho: '1', piso: '1',
    logo1: 'LUNA', logo2: '@silver_mk5.br', som: 'velocidade', anim: '1', voz: '1', nome: 'Gustavo', frase: 'Vamos iniciar o trajeto', trilhaIni: '0', barra: '', layout: 'luna', corLay: 'layout', modo: 'padrao', corEspera: 'branco', veu: '2' };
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
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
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
    aplicarLayout();
    atualizarTemaUI();
  }
  var LAYOUTS = [['luna', 'Luna'], ['painel', 'Painel'], ['oficina', 'Oficina'], ['wangan', 'Wangan'], ['grade', 'Grade'],
    ['gti', 'GTI 84'], ['foto', 'Foto'], ['vitrine', 'Vitrine'], ['blocos', 'Blocos'], ['estrada', 'Estrada'], ['papel', 'Papel']];
  var NOMES_MODELO = { jetta: 'Jetta', astra: 'Astra', fusca: 'Fusca' };
  function aplicarLayout() {
    var l = pref('layout'), ok = LAYOUTS.some(function (x) { return x[0] === l; });
    if (!ok) l = 'luna';
    LAYOUTS.forEach(function (x) { app.classList.remove('lay-' + x[0]); });
    app.classList.toggle('lay', l !== 'luna');
    if (l !== 'luna') app.classList.add('lay-' + l);
    // cores e modo escolhidos pelo usuário valendo também nos layouts
    var semModo = { luna: 1, oficina: 1, gti: 1, foto: 1 };
    var modo = semModo[l] ? 'padrao' : pref('modo');
    app.classList.remove('modo-claro', 'modo-escuro');
    if (modo === 'claro' || modo === 'escuro') app.classList.add('modo-' + modo);
    var st = app.style, minhas = l !== 'luna' && pref('corLay') === 'minha';
    ['--ac', '--ac2', '--ac3', '--tinta', '--bg', '--s1', '--r1', '--r2'].forEach(function (k) { st.removeProperty(k); });
    if (minhas) {
      var raiz = document.documentElement.style;
      ['--ac', '--ac2', '--ac3', '--tinta'].forEach(function (k) { st.setProperty(k, raiz.getPropertyValue(k)); });
      var claroNativo = { vitrine: 1, papel: 1 };
      if (modo === 'escuro' || (modo === 'padrao' && !claroNativo[l])) ['--bg', '--s1', '--r1', '--r2'].forEach(function (k) { st.setProperty(k, raiz.getPropertyValue(k)); });
    }
    var bl = document.querySelector('.bloco-layout');
    if (bl) { bl.classList.toggle('sem-opcoes', l === 'luna'); bl.classList.toggle('sem-modo', !!semModo[l]); }
    document.querySelectorAll('#segCorLay button').forEach(function (b) { b.classList.toggle('sel', b.dataset.corlay === pref('corLay')); });
    document.querySelectorAll('#segModo button').forEach(function (b) { b.classList.toggle('sel', b.dataset.modo === modo); });
    var mod = NOMES_MODELO[pref('modelo')] || 'Jetta';
    if (l === 'vitrine') { $('hMarca1').textContent = mod; $('hMarca2').textContent = pref('logo1') + '  ' + pref('logo2'); }
    else { $('hMarca1').textContent = pref('logo1'); $('hMarca2').textContent = pref('logo2'); }
    document.querySelectorAll('#layouts button').forEach(function (b) { b.classList.toggle('sel', b.dataset.layout === l); });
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
    var lc = $('layouts');
    LAYOUTS.forEach(function (x) {
      var b = document.createElement('button');
      b.dataset.layout = x[0];
      b.innerHTML = '<img src="layouts/' + x[0] + '.webp" alt=""><span></span>';
      b.lastChild.textContent = x[1];
      lc.appendChild(b);
    });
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
    $('matizAcento').addEventListener('input', function () { salvar('acento', hslHex(+this.value, 78, 58)); salvar('corLay', 'minha'); aplicarTema(); });
    $('matizCarro').addEventListener('input', function () { salvar('carro', hslHex(+this.value, 70, 42)); aplicarTema(); });
    ['logo1', 'logo2'].forEach(function (k) {
      var inp = $('in' + k.charAt(0).toUpperCase() + k.slice(1));
      inp.addEventListener('input', function () { salvar(k, inp.value.trim()); $(k).textContent = inp.value.trim(); ajustarLogo(); });
    });
    chave('chGrao', 'grao', aplicarTema);
    chave('chBrilho', 'brilho', aplicarTema);
    chave('chPiso', 'piso', aplicarTema);
    chave('chAnim', 'anim');
    chave('chVoz', 'voz');
    [['inNome', 'nome'], ['inFrase', 'frase']].forEach(function (p) {
      var inp = $(p[0]); inp.addEventListener('input', function () { salvar(p[1], inp.value); });
    });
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
    if (document.activeElement !== $('inNome')) $('inNome').value = pref('nome');
    if (document.activeElement !== $('inFrase')) $('inFrase').value = pref('frase');
    document.querySelector('.bloco-abertura').classList.toggle('com-minha', pref('som') === 'minha');
    var nt = ''; try { nt = Adak.nomeTrilha(); } catch (e) {}
    $('nomeTrilha').textContent = nt || 'Nenhuma escolhida';
    $('iniTrilha').textContent = pref('trilhaIni') + ' s';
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
    if (id === 'tema') { atualizarAjustes(); atualizarTemaUI(); }
  };
  // ================================================================ barra lateral (editável)
  var BARRA_PADRAO = ['t:home', 't:apps', 'a:carplay', 't:midia', 'a:camera'];
  var FUNCOES = {
    telas: [['t:home', 'Início', 'home'], ['t:apps', 'Apps', 'apps'], ['t:midia', 'Mídia', 'music'], ['e:espera', 'Espera', 'moon'],
      ['t:tema', 'Preferências', 'sliders']],
    atalhos: [['a:carplay', 'CarPlay', 'phone'], ['a:camera', 'Câmera', 'camera'], ['a:radio', 'Rádio', 'radio'], ['a:bluetooth', 'Telefone', 'call'],
      ['a:btmusic', 'Música BT', 'bt'], ['a:usb', 'USB', 'usb'], ['a:eq', 'Equalizador', 'eq'], ['a:carset', 'Carro', 'car'],
      ['a:youtube', 'YouTube', 'video'], ['a:maps', 'Maps', 'pin'], ['a:waze', 'Waze', 'map'], ['a:spotify', 'Spotify', 'music'], ['a:settings', 'Config.', 'gear']]
  };
  function lerBarra() {
    var b = null; try { b = JSON.parse(pref('barra')); } catch (e) {}
    if (!b || !b.length) b = BARRA_PADRAO.slice();
    b = b.map(function (x) { return x === 't:ajustes' ? 't:tema' : x; });
    while (b.length < 5) b.push(BARRA_PADRAO[b.length]);
    return b.slice(0, 5);
  }
  function infoFuncao(id) {
    var achou = null;
    FUNCOES.telas.concat(FUNCOES.atalhos).forEach(function (f) { if (f[0] === id) achou = { nome: f[1], icone: f[2] }; });
    if (achou) return achou;
    if (id.indexOf('p:') === 0) { var r = id.slice(2).split('|'); return { nome: r[1] || r[0], pacote: r[0] }; }
    return { nome: '—', icone: 'apps' };
  }
  var iconesApp = {};
  function iconeDe(pacote) {
    if (!(pacote in iconesApp)) { try { iconesApp[pacote] = Adak.iconeApp(pacote) || ''; } catch (e) { iconesApp[pacote] = ''; } }
    return iconesApp[pacote];
  }
  function botaoFuncao(id, classe) {
    var f = infoFuncao(id), b = document.createElement('button');
    b.className = classe;
    var t = id.slice(0, 2), v = id.slice(2);
    if (t === 't:') b.dataset.tela = v;
    else if (t === 'a:') b.dataset.atalho = v;
    else if (t === 'e:') b.dataset.acao = v;
    else if (t === 'p:') b.dataset.pacote = f.pacote;
    if (f.pacote) {
      var src = iconeDe(f.pacote);
      b.innerHTML = src ? '<img class="nav-img" alt="">' : '<i data-icon="apps"></i>';
      if (src) b.firstChild.src = src;
    } else b.innerHTML = '<i data-icon="' + f.icone + '"></i>';
    var s = document.createElement('span'); s.textContent = f.nome; b.appendChild(s);
    pintarIcones(b);
    return b;
  }
  function montarBarra() {
    var cx = $('navSlots'), ids = lerBarra();
    cx.innerHTML = '';
    ids.forEach(function (id, i) {
      var b = botaoFuncao(id, 'nav'); b.dataset.slot = i;
      if (b.dataset.tela === telaAtual) b.classList.add('ativo');
      cx.appendChild(b);
    });
    var ed = $('slotsBarra'); if (!ed) return;
    ed.innerHTML = '';
    ids.forEach(function (id, i) {
      var b = botaoFuncao(id, 'slot');
      ['tela', 'atalho', 'acao', 'pacote'].forEach(function (k) { delete b.dataset[k]; });
      b.dataset.slotedit = i;
      ed.appendChild(b);
    });
  }
  var slotEditando = 0, appsCache = null;
  function abrirSeletor(i) {
    slotEditando = i;
    $('selTitulo').textContent = 'Botão ' + (i + 1) + ' da barra';
    var corpo = $('selCorpo'), atual = lerBarra()[i];
    corpo.innerHTML = '';
    function grupo(titulo, lista) {
      var h = document.createElement('h3'); h.textContent = titulo; corpo.appendChild(h);
      var g = document.createElement('div'); g.className = 'sel-grade'; corpo.appendChild(g);
      lista.forEach(function (id) {
        var b = botaoFuncao(id, 'sel-op' + (id === atual ? ' sel' : ''));
        ['tela', 'atalho', 'acao', 'pacote'].forEach(function (k) { delete b.dataset[k]; });
        b.dataset.escolha = id; g.appendChild(b);
      });
    }
    grupo('Telas', FUNCOES.telas.map(function (f) { return f[0]; }));
    grupo('Central', FUNCOES.atalhos.map(function (f) { return f[0]; }));
    if (!appsCache) { try { appsCache = JSON.parse(Adak.listarApps()); } catch (e) { appsCache = []; } }
    appsCache.forEach(function (a) { if (a.icone && !(a.pacote in iconesApp)) iconesApp[a.pacote] = a.icone; });
    grupo('Apps instalados', appsCache.map(function (a) { return 'p:' + a.pacote + '|' + a.nome; }));
    corpo.scrollTop = 0;
    $('seletor').classList.add('ativa');
  }
  function fecharSeletor() { $('seletor').classList.remove('ativa'); }
  function escolherFuncao(id) {
    var b = lerBarra(); b[slotEditando] = id;
    salvar('barra', JSON.stringify(b));
    montarBarra(); fecharSeletor();
  }
  window.voltar = function (home) {
    if ($('seletor').classList.contains('ativa')) { fecharSeletor(); return; }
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
    $('hHora').textContent = hm; $('hData').textContent = dt;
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
    rumoGraus = g.rumo == null || velAlvo < 3 ? null : g.rumo;
  };
  var rumoGraus = null, rosaAng = 0;
  // velocímetro analógico, barra de giro e bússola (layouts)
  (function () {
    var cx = 150, cy = 150, r = 128, html = '';
    function pt(ang, rr) { var a = (ang - 90) * Math.PI / 180; return [(cx + rr * Math.cos(a)).toFixed(1), (cy + rr * Math.sin(a)).toFixed(1)]; }
    function arco(a0, a1, rr) { var p0 = pt(a0, rr), p1 = pt(a1, rr); return 'M' + p0 + 'A' + rr + ',' + rr + ' 0 ' + (a1 - a0 > 180 ? 1 : 0) + ',1 ' + p1; }
    window.__arcoGauge = function (v) { return arco(-135, -135 + 270 * Math.min(1, Math.max(0.001, v / 220)), r); };
    $('gTrilho').setAttribute('d', arco(-135, 135, r));
    for (var k = 0; k <= 44; k++) {
      var ang = -135 + k * 270 / 44, forte = k % 4 === 0, a = pt(ang, forte ? 106 : 114), b = pt(ang, 120);
      html += '<line class="' + (forte ? 'g-t forte' : 'g-t') + '" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/>';
      if (forte) { var t = pt(ang, 88); html += '<text x="' + t[0] + '" y="' + t[1] + '">' + (k * 5) + '</text>'; }
    }
    $('gTicks').innerHTML = html;
    var segs = '';
    for (var i = 0; i < 40; i++) segs += '<i' + (i >= 32 ? ' class="alto"' : '') + '></i>';
    $('hBar').innerHTML = segs;
    var rosa = '', L = { 0: 'N', 90: 'L', 180: 'S', 270: 'O', 45: 'NE', 135: 'SE', 225: 'SO', 315: 'NO' };
    for (var g2 = 0; g2 < 360; g2 += 5) {
      var f = g2 % 45 === 0, p1 = pt(g2, f ? 112 : 120), p2 = pt(g2, 128);
      rosa += '<line class="' + (f ? 'b-t forte' : 'b-t') + '" x1="' + p1[0] + '" y1="' + p1[1] + '" x2="' + p2[0] + '" y2="' + p2[1] + '"/>';
      if (L[g2]) { var q = pt(g2, g2 % 90 === 0 ? 92 : 96); rosa += '<text class="' + (g2 % 90 === 0 ? 'card' : 'inter') + '" x="' + q[0] + '" y="' + q[1] + '" transform="rotate(' + g2 + ' ' + q[0] + ' ' + q[1] + ')">' + L[g2] + '</text>'; }
    }
    rosa += '<circle class="b-aro" cx="150" cy="150" r="132"/><circle class="b-aro2" cx="150" cy="150" r="64"/>';
    $('bRosa').innerHTML = rosa;
  })();
  function atualizarExtras(v) {
    if (!app.classList.contains('lay')) return;
    $('gVel').textContent = v; $('dVel').textContent = v;
    $('gAgulha').setAttribute('transform', 'rotate(' + (-135 + 270 * Math.min(1, velMostrada / 220)).toFixed(1) + ' 150 150)');
    $('gValor').setAttribute('d', window.__arcoGauge(velMostrada));
    var acesas = Math.round(Math.min(1, velMostrada / 200) * 40), segs = $('hBar').children;
    for (var i = 0; i < segs.length; i++) segs[i].classList.toggle('on', i < acesas);
    $('dRumo').textContent = $('tRumo').textContent; $('dAlt').textContent = $('tAlt').textContent; $('dTemp').textContent = $('tTemp').textContent;
    if (rumoGraus != null) {
      var alvo = -rumoGraus, dif = ((alvo - rosaAng) % 360 + 540) % 360 - 180;
      rosaAng += dif * 0.3;
      $('bRosa').setAttribute('transform', 'rotate(' + rosaAng.toFixed(1) + ' 150 150)');
      $('bRumo').textContent = $('tRumo').textContent; $('bGraus').textContent = Math.round(rumoGraus) + '°';
    } else { $('bRumo').textContent = '--'; $('bGraus').textContent = 'parado'; }
  }
  // ponteiro suave: o número sobe/desce até o valor do GPS
  setInterval(function () {
    if (Date.now() - ultimoGps > 6000) velAlvo = 0; // sem sinal: zera
    velMostrada += (velAlvo - velMostrada) * 0.35;
    var v = Math.round(velMostrada);
    $('tVel').textContent = v; $('eVel').textContent = v;
    atualizarExtras(v);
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
  var midia = { tocando: false, pos: 0, dur: 0, t: Date.now(), id: null, };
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
    midia = { tocando: !!m.tocando, pos: m.pos || 0, dur: m.dur || 0, t: Date.now() };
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
    $('midia').classList.toggle('sem-acesso', m.acesso === false);
    if (m.acesso === false && !titulo) $('agArtista').textContent = 'Permita o acesso para ver a faixa e controlar os apps de fábrica';
    iconePlay(m.tocando);
  };
  setInterval(function () {
    var t = false;
    try { t = midia.tocando || Adak.tocando(); } catch (e) {}
    marcarTocando(t);
    var pos = midia.pos + (midia.tocando ? Date.now() - midia.t : 0);
    var pct = midia.dur > 0 ? Math.min(100, pos / midia.dur * 100) + '%' : '0%';
    $('eProg').style.width = pct;
  }, 1000);
  // ================================================================ papel de parede
  var PAPEIS = { estudio: 1, garagem: 1, frente: 1, rua: 1 };
  var papelGaleria = '';
  function aplicarPapel() {
    var p = pref('papel');
    var url = p === 'personalizado' && papelGaleria ? papelGaleria : 'papeis/' + (PAPEIS[p] ? p : 'estudio') + '.jpg';
    $('esperaFundo').style.backgroundImage = 'url("' + url + '")';
    app.style.setProperty('--foto', 'url("' + url + '")');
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
  function aplicarEspera() {
    var esp = $('espera'), CORES_ESP = { branco: '#FFFFFF', ambar: '#FFB347', gelo: '#BFE6FF' };
    esp.style.setProperty('--e-cor', pref('corEspera') === 'destaque' ? 'rgb(' + hexRgb(pref('acento')).join(',') + ')' : (CORES_ESP[pref('corEspera')] || '#fff'));
    esp.dataset.veu = pref('veu');
    document.querySelectorAll('#segCorEspera button').forEach(function (b) { b.classList.toggle('sel', b.dataset.corespera === pref('corEspera')); });
    document.querySelectorAll('#segVeu button').forEach(function (b) { b.classList.toggle('sel', b.dataset.veu === pref('veu')); });
    var ev = '';
    try { ev = Adak.estadoVoz(); } catch (e) {}
    $('estadoVoz').textContent = ev === 'ok' ? '· pronta' : ev === 'sem-dados' ? '· falta baixar português' : ev === 'sem-motor' ? '· sem motor de voz' : '';
  }
  var esperaAtiva = false, ociosoDesde = Date.now();
  function entrarEspera() {
    if (esperaAtiva) return;
    esperaAtiva = true;
    aplicarPapel();
    app.classList.toggle('sem-velo', pref('veloEspera') !== '1');
    aplicarEspera();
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
    aplicarEspera();
    document.querySelectorAll('#segEspera button').forEach(function (b) { b.classList.toggle('sel', b.dataset.espera === pref('espera')); });
    var gps = Adak.temLocalizacao(), mid = Adak.temAcessoMidia();
    var pg = $('permGps'), pm = $('permMidia');
    pg.textContent = gps ? 'Permitido' : 'Permitir'; pg.classList.toggle('ok', gps);
    pm.textContent = mid ? 'Permitido' : 'Permitir'; pm.classList.toggle('ok', mid);
    try {
      var dg = JSON.parse(Adak.diagnosticoMidia());
      var txt = 'Apps tocando: ' + (dg.sessoes.length ? dg.sessoes.map(function (x) { return x.app + (x.estado === 3 ? ' ▶' : ''); }).join(', ') : 'nenhum visível');
      txt += ' · Fonte: ' + (dg.appFonte || dg.fonte || '—');
      if (dg.notificacao) txt += ' · Notificação: ' + dg.notificacao.app + ' "' + dg.notificacao.titulo + '" [' + dg.notificacao.botoes.join(', ') + ']';
      else if (dg.acesso) txt += ' · Nenhuma notificação de música';
      if (dg.rota) txt += ' · Último comando: ' + dg.rota;
      txt += dg.ouvinte ? ' · Leitor de notificações ligado' : ' · Leitor de notificações DESLIGADO';
      $('diagMidia').textContent = txt;
    } catch (e) {}
    aplicarPapel();
  }
  window.aoVoltar = function () {
    relogio(); carregadoEm = 0; ociosoDesde = Date.now();
    if (telaAtual === 'tema') atualizarAjustes();
  };

  // ================================================================ lista de apps
  var carregadoEm = 0;
  function carregarApps(forcar) {
    if (!forcar && Date.now() - carregadoEm < 60000) return;
    carregadoEm = Date.now();
    var lista = [];
    try { lista = JSON.parse(Adak.listarApps()); } catch (e) {}
    appsCache = lista;
    var g = $('grade');
    g.innerHTML = '';
    var pers = document.createElement('button');
    pers.dataset.tela = 'tema'; pers.className = 'app-tema';
    pers.innerHTML = '<span class="ico-tema"><i data-icon="palette"></i></span><span>Preferências</span>';
    g.appendChild(pers); pintarIcones(pers);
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
    segurou = false;
    var sl = e.target.closest('.nav[data-slot]');
    if (sl) { timer = setTimeout(function () { segurou = true; abrirSeletor(+sl.dataset.slot); }, 700); return; }
    var b = e.target.closest('[data-atalho]');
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
    if (d.escolha) { escolherFuncao(d.escolha); return; }
    if (d.slotedit !== undefined) { abrirSeletor(+d.slotedit); return; }
    if (d.acao === 'fecharSeletor') { fecharSeletor(); return; }
    if (d.tela) irPara(d.tela);
    else if (d.atalho) Adak.abrir(d.atalho);
    else if (d.pacote) Adak.abrirApp(d.pacote);
    else if (d.midia) {
      // se a música da abertura ainda estiver sumindo, para na hora para não misturar com a sua
      if (somAtual && !$('abertura').classList.contains('ativa')) { try { somAtual.pause(); } catch (e) {} somAtual = null; clearTimeout(fimTrilha); }
      Adak.midia(d.midia);
    }
    else if (d.vol) Adak.volume(d.vol);
    else if (d.espera) { salvar('espera', d.espera); atualizarAjustes(); }
    else if (d.corespera) { salvar('corEspera', d.corespera); atualizarAjustes(); }
    else if (d.veu) { salvar('veu', d.veu); atualizarAjustes(); }
    else if (d.acao === 'configurarVoz') { Adak.configurarVoz(); }
    else if (d.papel) {
      if (d.papel === 'personalizado' && !papelGaleria) { Adak.escolherPapel(); return; }
      if (d.papel === 'personalizado' && b.classList.contains('sel')) { Adak.escolherPapel(); return; }
      salvar('papel', d.papel); aplicarPapel();
    }
    else if (d.acao === 'espera') entrarEspera();
    else if (d.acao === 'permGps') Adak.pedirLocalizacao();
    else if (d.acao === 'permMidia') Adak.pedirAcessoMidia();
    else if (d.acao === 'permMusicas') { Adak.pedirPermissaoMusicas(); }
    else if (d.acento) { salvar('acento', d.acento); salvar('corLay', 'minha'); aplicarTema(); }
    else if (d.carro !== undefined && b.classList.contains('amostra')) { salvar('carro', d.carro); aplicarTema(); }
    else if (d.fundo) { salvar('fundo', d.fundo); salvar('corLay', 'minha'); if (pref('modo') === 'claro') salvar('modo', 'padrao'); aplicarTema(); }
    else if (d.estilo) { salvar('estilo', d.estilo); aplicarTema(); }
    else if (d.layout) { salvar('layout', d.layout); salvar('corLay', 'layout'); salvar('modo', 'padrao'); aplicarLayout(); }
    else if (d.corlay) { salvar('corLay', d.corlay); aplicarLayout(); }
    else if (d.modo) { salvar('modo', d.modo); aplicarLayout(); }
    else if (d.modelo) { salvar('modelo', d.modelo); aplicarTema(); }
    else if (d.som !== undefined && b.parentNode.id === 'segSom') {
      salvar('som', d.som); atualizarTemaUI();
      var tem = ''; try { tem = Adak.trilhaPersonalizada(); } catch (e) {}
      if (d.som === 'minha' && !tem) abrirListaMusicas(); else tocarSom(d.som);
    }
    else if (d.acao === 'escolherTrilha') { abrirListaMusicas(); }
    else if (d.audio) { fecharSeletor(); Adak.usarAudio(d.audio); }
    else if (d.ini) { salvar('trilhaIni', Math.max(0, Math.min(600, (parseFloat(pref('trilhaIni')) || 0) + parseFloat(d.ini)))); atualizarTemaUI(); tocarSom('minha'); }
    else if (d.acao === 'testarAbertura') { abertura(true); }
    else if (d.cantos) { salvar('cantos', d.cantos); aplicarTema(); }
    else if (d.acao === 'restaurar') {
      ['corEspera', 'veu', 'corLay', 'modo', 'layout', 'barra', 'trilhaIni', 'som', 'anim', 'voz', 'nome', 'frase', 'modelo', 'acento', 'fundo', 'carro', 'estilo', 'cantos', 'grao', 'brilho', 'piso', 'logo1', 'logo2'].forEach(function (k) { salvar(k, PADRAO[k]); });
      document.querySelectorAll('.chave').forEach(function (el) { el.dispatchEvent(new Event('sync')); });
      aplicarTema(); montarBarra();
    }
  });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  montarTemaUI();
  aplicarTema();
  montarBarra();

  // ================================================================ abertura (≈9 s: luz, carro girando 360°, boas-vindas)
  var somAtual = null, abTimers = [];
  function tocarSom(nome) {
    clearTimeout(fimTrilha);
    try { if (somAtual) somAtual.pause(); } catch (e) {}
    somAtual = null;
    if (!nome) return null;
    var src = 'sons/' + nome + '.ogg', ini = 0;
    if (nome === 'minha') {
      // a música escolhida toca pelo próprio Android (mais confiável que pelo navegador interno)
      try { src = Adak.trilhaPersonalizada(); } catch (e) { src = ''; }
      if (!src) return null;
      ini = parseFloat(pref('trilhaIni')) || 0;
      try { Adak.tocarTrilha(Math.round(ini * 1000)); } catch (e) { return null; }
      somAtual = { _v: 0.9, pause: function () { try { Adak.pararTrilha(); } catch (e) {} } };
      Object.defineProperty(somAtual, 'volume', { get: function () { return this._v; }, set: function (x) { this._v = x; try { Adak.volumeTrilha(x); } catch (e) {} } });
      return somAtual;
    }
    try {
      var a = somAtual = new Audio(src); a.volume = 0.9;
      if (ini > 0) { a.preload = 'auto'; try { a.currentTime = ini; } catch (e) {} a.addEventListener('loadedmetadata', function () { if (a.currentTime < ini - 0.3) a.currentTime = ini; }, { once: true }); }
      var p = a.play(); if (p && p.catch) p.catch(function () {});
    } catch (e) {}
    return somAtual;
  }
  // escolher a música da abertura numa lista própria (a central não tem seletor de arquivos)
  function abrirListaMusicas() {
    var r = ''; try { r = Adak.listarAudios(); } catch (e) { r = '[]'; }
    if (r === 'sem-permissao') return;   // o Android vai perguntar; depois volta em aoPermissaoAudio
    var lista = []; try { lista = JSON.parse(r); } catch (e) {}
    $('selTitulo').textContent = 'Música da abertura';
    var corpo = $('selCorpo'); corpo.innerHTML = '';
    var box = document.createElement('div'); box.className = 'sel-lista'; corpo.appendChild(box);
    if (!lista.length) {
      var v = document.createElement('div'); v.className = 'sel-vazio';
      v.textContent = 'Nenhuma música encontrada no aparelho ou no pendrive.'; box.appendChild(v);
    }
    lista.forEach(function (m) {
      var b = document.createElement('button'); b.className = 'sel-musica'; b.dataset.audio = m.caminho;
      b.innerHTML = '<i data-icon="music"></i><div><b></b><small></small></div>';
      b.querySelector('b').textContent = m.nome; b.querySelector('small').textContent = m.pasta;
      box.appendChild(b);
    });
    pintarIcones(corpo); corpo.scrollTop = 0;
    $('seletor').classList.add('ativa');
  }
  window.aoPermissaoAudio = function () { abrirListaMusicas(); };
  window.aoTrilhaPersonalizada = function () { salvar('som', 'minha'); atualizarTemaUI(); tocarSom('minha'); };
  function volumeTrilha(v, ms) {
    var a = somAtual; if (!a) return;
    var de = a.volume, t0 = Date.now();
    clearInterval(a._fade);
    a._fade = setInterval(function () {
      var f = Math.min(1, (Date.now() - t0) / ms);
      try { a.volume = de + (v - de) * f * f * (3 - 2 * f); } catch (e) {}
      if (f >= 1) clearInterval(a._fade);
    }, 50);
  }
  var abGiro = null;
  function girarAbertura(cv, inicio, dur) {
    var t0 = performance.now() + inicio;
    function passo(t) {
      if (!$('abertura').classList.contains('ativa')) return;
      var qs = Pintura.quadros;
      if (t >= t0 && qs && qs.length) {
        var f = Math.min(1, (t - t0) / dur), e = f < .5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2; // ease in-out
        var k = Math.round(8 + e * qs.length) % qs.length, q = qs[k];
        if (q && q.complete && q.naturalWidth) {
          if (cv.width !== q.naturalWidth) { cv.width = q.naturalWidth; cv.height = q.naturalHeight; }
          Pintura.desenhar(cv.getContext('2d'), q, k, cv.width, cv.height);
        }
        if (f >= 1) {   // depois da volta completa, segue girando devagar até a abertura fechar
          var k2 = (8 + Math.floor((t - t0 - dur) / 140)) % qs.length, q2 = qs[k2];
          if (q2 && q2.complete && q2.naturalWidth) Pintura.desenhar(cv.getContext('2d'), q2, k2, cv.width, cv.height);
        }
      } else if (qs && qs[8] && qs[8].complete && qs[8].naturalWidth && !cv.dataset.pronto) {
        cv.dataset.pronto = '1'; cv.width = qs[8].naturalWidth; cv.height = qs[8].naturalHeight;
        Pintura.desenhar(cv.getContext('2d'), qs[8], 8, cv.width, cv.height);
      }
      abGiro = requestAnimationFrame(passo);
    }
    cancelAnimationFrame(abGiro); abGiro = requestAnimationFrame(passo);
  }
  var fimTrilha = null;
  function fecharAbertura() {
    abTimers.forEach(clearTimeout); abTimers = [];
    var el = $('abertura');
    el.classList.add('saindo');
    setTimeout(function () { el.classList.remove('ativa', 'saindo'); }, 800);
    // a música continua depois da abertura e vai sumindo aos poucos enquanto você já usa a central
    var som = somAtual;
    if (som) {
      volumeTrilha(0, 8000);
      clearTimeout(fimTrilha);
      fimTrilha = setTimeout(function () { try { som.pause(); } catch (e) {} if (somAtual === som) somAtual = null; }, 8200);
    }
    try { Adak.pararFala(); } catch (e) {}
  }
  function textoSaudacao() {
    var nome = pref('nome').trim(), frase = pref('frase').trim();
    return (nome ? 'Olá, ' + nome + '. ' : 'Olá. ') + 'Seja bem-vindo. ' + frase;
  }
  // fala na hora certa: usa a gravação guardada da voz; se ainda não houver, só fala se a voz já estiver pronta
  // a voz toca pelo Android: gravação guardada se houver, senão fala ao vivo (se a voz já carregou)
  function falarSaudacao() {
    try { return Adak.tocarSaudacao(textoSaudacao()); } catch (e) { return false; }
  }
  function avisarTelaPronta() {
    requestAnimationFrame(function () { requestAnimationFrame(function () { try { Adak.telaPronta(); } catch (e) {} }); });
  }
  window.prepararAbertura = function () {
    if (pref('anim') !== '1') { avisarTelaPronta(); return; }
    var el = $('abertura'); abTimers.forEach(clearTimeout); abTimers = [];
    el.classList.remove('ativa', 'saindo'); el.classList.add('preparando');
    avisarTelaPronta();
  };
  window.cancelarAbertura = function () { if (!$('abertura').classList.contains('ativa')) $('abertura').classList.remove('preparando'); avisarTelaPronta(); };
  window.abertura = function (forcar) {
    var anim = pref('anim') === '1', som = pref('som'), voz = pref('voz') === '1';
    var nome = pref('nome').trim(), frase = pref('frase').trim();
    // se você já estiver ouvindo música quando a central liga, a abertura entra sem trilha e sem voz
    var ouvindo = false; try { ouvindo = !forcar && Adak.musicaTocando(); } catch (e) {}
    if (ouvindo) { som = ''; voz = false; }
    $('abertura').classList.remove('preparando');
    if (!anim && !forcar) { tocarSom(som); if (voz) setTimeout(falarSaudacao, 600); return; }
    var el = $('abertura');
    abTimers.forEach(clearTimeout); abTimers = [];
    $('abNome1').textContent = pref('logo1'); $('abNome2').textContent = pref('logo2');
    $('abOla').textContent = nome ? 'Olá, ' + nome : 'Olá';
    $('abFrase').textContent = frase || 'Boa viagem';
    var d = new Date(), tmp = $('tTemp').textContent;
    $('abInfo').textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + (tmp.indexOf('--') < 0 ? '  ·  ' + tmp : '');
    var cv = $('abCarro'); delete cv.dataset.pronto;
    cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
    el.classList.remove('ativa', 'saindo'); void el.offsetWidth; el.classList.add('ativa');
    girarAbertura(cv, 1700, 4600);   // uma volta completa depois do "drop"
    el.classList.remove('estatico');
    // se a central estiver com animações desligadas (acessibilidade), mostra tudo parado em vez de tela preta
    abTimers.push(setTimeout(function () {
      if (parseFloat(getComputedStyle(document.querySelector('.ab-ola')).opacity) < 0.05) el.classList.add('estatico');
    }, 3400));
    tocarSom(som);
    if (voz) {
      abTimers.push(setTimeout(function () { if (falarSaudacao()) volumeTrilha(0.32, 400); }, 2200));
      abTimers.push(setTimeout(function () { volumeTrilha(0.9, 900); }, 7000));
    }
    abTimers.push(setTimeout(fecharAbertura, 11000));
  };
  $('abertura').addEventListener('click', fecharAbertura);
  if (!PREVIA) {
    avisarTelaPronta();   // a capa preta do Android sai só depois que a tela preta da abertura já está desenhada
    if (pref('anim') !== '1') { $('abertura').classList.remove('preparando'); setTimeout(abertura, 1500); }
    else {
      var inicioBoot = Date.now();
      (function esperarPronto() {
        var qs = Pintura.quadros, ok = qs && qs[8] && qs[8].complete && qs[8].naturalWidth;
        if ((ok && Date.now() - inicioBoot > 1800) || Date.now() - inicioBoot > 4500) abertura();
        else setTimeout(esperarPronto, 150);
      })();
    }
  } else $('abertura').classList.remove('preparando');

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
