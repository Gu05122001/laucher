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
      manterTela: function () {}
    };
  })();

  var $ = function (id) { return document.getElementById(id); };

  // ================================================================ preferências
  var PADRAO = { papel: 'estudio', espera: '0', dados: '1', giro: '1', veloEspera: '1' };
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
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>'
  };
  function pintarIcones(raiz) {
    (raiz || document).querySelectorAll('i[data-icon]').forEach(function (el) {
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (P[el.dataset.icon] || '') + '</svg>';
    });
  }
  pintarIcones();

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
    for (var i = 0; i < N; i++) {
      var im = new Image();
      im.onload = function () {
        if (prontos++ === 0) { cv.width = this.naturalWidth; cv.height = this.naturalHeight; anterior = -1; }
      };
      im.src = 'frames/c' + (i < 10 ? '0' : '') + i + '.webp';
      quadros.push(im);
    }
    function desenhar() {
      var k = ((Math.round(pos) % N) + N) % N;
      if (k === anterior || !quadros[k].complete) return;
      anterior = k;
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.drawImage(quadros[k], 0, 0, cv.width, cv.height);
    }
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
  var midia = { tocando: false, pos: 0, dur: 0, t: Date.now() };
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
  };
  setInterval(function () {
    var t = false;
    try { t = midia.tocando || Adak.tocando(); } catch (e) {}
    marcarTocando(t);
    var pos = midia.pos + (midia.tocando ? Date.now() - midia.t : 0);
    $('eProg').style.width = midia.dur > 0 ? Math.min(100, pos / midia.dur * 100) + '%' : '0%';
  }, 1000);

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
  });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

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
