"use strict";

/* ============================================================ ponte nativa */
// No celular a Activity injeta window.Central. No navegador (prévia) usamos um simulador.
const C = window.Central || (() => {
  const mem = {};
  const fake = { "com.anthropic.claude": 1, "com.openai.chatgpt": 1, "com.termux": 1, "com.github.android": 1, "com.android.chrome": 1 };
  const log = (...a) => console.log("[Central]", ...a);
  return {
    instalados: j => JSON.stringify(Object.fromEntries(JSON.parse(j).filter(p => fake[p]).map(p => [p, ""]))),
    listarApps: () => setTimeout(() => aoApps(["Agenda", "Calculadora", "Câmera", "ChatGPT", "Chrome", "Claude", "Configurações", "Galeria", "GitHub", "Gmail", "Mensagens", "Relógio", "Spotify", "Telefone", "Termux", "YouTube"]
      .map(n => ({ nome: n, pacote: "pkg." + n.toLowerCase(), icone: "" }))), 200),
    abrirApp: p => log("abrirApp", p), abrirUrl: u => log("abrirUrl", u), abrirLoja: p => log("loja", p),
    desinstalar: p => log("desinstalar", p),
    enviar: (...a) => log("enviar", ...a), copiar: t => log("copiar", t), colar: () => "TypeError: x is undefined",
    estado: () => JSON.stringify({ bateria: 78, carregando: false, tempBat: 31.4, ramLivre: 2.9e9, ramTotal: 5.6e9, armLivre: 61e9, armTotal: 107e9, rede: "wifi", foco: false, focoPermitido: false, hz: 120, hzMax: 120, android: "15", modelo: "SM-G990E" }),
    liberarMemoria: () => setTimeout(() => aoMemoriaLiberada({ bytes: 412e6, apps: 23 }), 900),
    modoFoco: l => log("foco", l), manterTela: l => log("tela", l), taxaMaxima: l => log("hz", l),
    abrirAjuste: q => log("ajuste", q), copiarScript: n => log("script", n),
    salvar: (k, v) => { mem[k] = v; }, ler: k => mem[k] || "", aviso: t => log("aviso", t),
  };
})();

/* ============================================================ utilidades */
const $ = s => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const lerJson = (k, padrao) => { try { const v = C.ler(k); return v ? JSON.parse(v) : padrao; } catch (e) { return padrao; } };
const salvarJson = (k, v) => C.salvar(k, JSON.stringify(v));
const gb = b => (b / 1e9).toLocaleString("pt-BR", { maximumFractionDigits: b >= 1e10 ? 0 : 1 }) + " GB";

/* ============================================================ ícones */
const ICONES = {
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z",
  list: "M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01",
  gauge: "M12 14l4-4M3.34 19a10 10 0 1 1 17.32 0",
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  clip: "M9 3h6v4H9zM9 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-3",
  x: "M6 6l12 12M18 6 6 18",
  send: "M22 2 11 13M22 2l-7 20-4-9-9-4z",
  plus: "M12 5v14M5 12h14",
  bolt: "M13 2 3 14h9l-1 8 10-12h-9z",
  moon: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
  undo: "M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-4",
  term: "M4 17l6-6-6-6M12 19h8",
  code: "M16 18l6-6-6-6M8 6l-6 6 6 6",
  battery: "M3 7h15a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM22 11v2",
  charge: "M3 7h15a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM22 11v2M11 9l-2 3h3l-2 3",
  disk: "M22 12H2M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11zM6 16h.01M10 16h.01",
  gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z",
  drop: "M12 2.7l5.7 5.7a8 8 0 1 1-11.4 0z",
  globe: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  git: "M6 3v12M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 9a9 9 0 0 1-9 9",
  spark: "M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z",
  book: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5",
  cube: "M21 16V8l-9-5-9 5v8l9 5zM3.3 7 12 12l8.7-5M12 22V12",
  wifi: "M5 12.55a11 11 0 0 1 14 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01",
  signal: "M2 20h.01M7 20v-4M12 20v-8M17 20V8M22 4v16",
  offline: "M2 2l20 20M8.5 16.4a5 5 0 0 1 7 0M12 20h.01M5 12.55a11 11 0 0 1 5.17-2.39M16.7 10.7a11 11 0 0 1 2.3 1.85",
  ram: "M6 6h12v12H6zM9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4",
  download: "M12 3v12M7 10l5 5 5-5M5 21h14",
  info: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01",
  trash: "M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14",
  pin: "M12 17v5M9 3h6l-1 6 4 4H6l4-4z",
  link: "M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7",
  copy: "M9 9h11v11H9zM5 15H4V4h11v1",
  edit: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z",
  check: "M20 6 9 17l-5-5",
};
const svg = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONES[n] || ICONES.spark}"/></svg>`;
const ic = n => `<i data-icon="${n}">${svg(n)}</i>`;
function pintarIcones(raiz = document) {
  raiz.querySelectorAll("i[data-icon]:empty").forEach(i => { i.innerHTML = svg(i.dataset.icon); });
}

/* ============================================================ catálogo */
// busca: endereço que já abre a IA com o texto (?q=). site: página inicial.
const IAS = [
  { id: "claude", nome: "Claude", pkg: "com.anthropic.claude", site: "https://claude.ai/new", busca: "https://claude.ai/new?q=", cor: "#d97757" },
  { id: "chatgpt", nome: "ChatGPT", pkg: "com.openai.chatgpt", site: "https://chatgpt.com/", busca: "https://chatgpt.com/?q=", cor: "#10a37f" },
  { id: "gemini", nome: "Gemini", pkg: "com.google.android.apps.bard", site: "https://gemini.google.com/app", busca: "", cor: "#4f7df3" },
  { id: "perplexity", nome: "Perplexity", pkg: "ai.perplexity.app.android", site: "https://www.perplexity.ai/", busca: "https://www.perplexity.ai/search?q=", cor: "#20b8cd" },
  { id: "copilot", nome: "Copilot", pkg: "com.microsoft.copilot", site: "https://copilot.microsoft.com/", busca: "https://copilot.microsoft.com/?q=", cor: "#2f7de1" },
  { id: "deepseek", nome: "DeepSeek", pkg: "com.deepseek.chat", site: "https://chat.deepseek.com/", busca: "", cor: "#4d6bfe" },
  { id: "grok", nome: "Grok", pkg: "ai.x.grok", site: "https://grok.com/", busca: "https://grok.com/?q=", cor: "#6b7280" },
  { id: "lechat", nome: "Le Chat", pkg: "ai.mistral.chat", site: "https://chat.mistral.ai/chat", busca: "https://chat.mistral.ai/chat?q=", cor: "#fa520f" },
];
const DEV = [
  { id: "claudecode", nome: "Claude Code", pkg: "", site: "https://claude.ai/code", icone: "term", cor: "#d97757" },
  { id: "termux", nome: "Termux", pkg: "com.termux", site: "https://f-droid.org/packages/com.termux/", icone: "term" },
  { id: "github", nome: "GitHub", pkg: "com.github.android", site: "https://github.com/", icone: "git" },
  { id: "acode", nome: "Acode", pkg: "com.foxdebug.acodefree", alt: ["com.foxdebug.acode"], site: "", icone: "code" },
  { id: "chrome", nome: "Chrome", pkg: "com.android.chrome", site: "", icone: "globe" },
  { id: "aistudio", nome: "AI Studio", pkg: "", site: "https://aistudio.google.com/", icone: "spark" },
  { id: "notebooklm", nome: "NotebookLM", pkg: "com.google.android.apps.labs.language.tailwind", site: "https://notebooklm.google.com/", icone: "book" },
  { id: "hf", nome: "Hugging Face", pkg: "", site: "https://huggingface.co/", icone: "cube" },
];
const PROMPTS_PADRAO = [
  { t: "Revisar código", p: "Revise este código. Aponte bugs, riscos de segurança e melhorias, em ordem de gravidade:\n\n{colar}" },
  { t: "Explicar erro", p: "Explique este erro e como corrigir, passo a passo:\n\n{colar}" },
  { t: "Gerar testes", p: "Escreva testes unitários para este código, cobrindo casos de borda:\n\n{colar}" },
  { t: "Mensagem de commit", p: "Escreva uma mensagem de commit curta (Conventional Commits) para estas mudanças:\n\n{colar}" },
  { t: "Refatorar", p: "Refatore este código para ficar mais legível sem mudar o comportamento. Explique o que mudou:\n\n{colar}" },
  { t: "Planejar feature", p: "Quero implementar: {colar}\n\nMonte um plano em etapas pequenas, com os arquivos a criar ou alterar e os riscos." },
  { t: "Comando de terminal", p: "Me dê o comando de terminal (Termux/Linux) para: {colar}\nExplique cada parte." },
];
const CORES = ["#ff8a5b", "#22d3ee", "#4ade80", "#a78bfa", "#facc15", "#f472b6"];

/* ============================================================ estado */
let instalados = {};            // só os instalados: pacote -> ícone (data URI)
let ocultos = new Set(lerJson("ocultos", []));
let links = lerJson("links", []); // atalhos web criados pelo usuário
let fixados = lerJson("fixados", []); // [{nome, pacote}]
let prompts = lerJson("prompts", null) || PROMPTS_PADRAO.slice();
let alvo = C.ler("alvo") || "claude";
let preferirWeb = C.ler("web") === "1";
let todosApps = null;

const pacoteDe = item => [item.pkg, ...(item.alt || [])].find(p => p && p in instalados) || "";

function atualizarInstalados() {
  const pacotes = [...IAS, ...DEV].flatMap(i => [i.pkg, ...(i.alt || [])]).filter(Boolean)
    .concat(fixados.map(f => f.pacote));
  try { instalados = JSON.parse(C.instalados(JSON.stringify(pacotes))); }
  catch (e) { instalados = {}; }
}

/* ============================================================ relógio e chips */
function relogio() {
  const d = new Date();
  $("#hora").textContent = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const dt = d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  $("#data").textContent = dt.charAt(0).toUpperCase() + dt.slice(1);
  setTimeout(relogio, 60000 - (Date.now() % 60000) + 50);
}

let ultimoEstado = null;
function atualizarEstado() {
  let s;
  try { s = JSON.parse(C.estado()); } catch (e) { return; }
  ultimoEstado = s;
  const redeIc = { wifi: "wifi", dados: "signal", vpn: "globe", rede: "globe", off: "offline" }[s.rede] || "globe";
  const redeTxt = { wifi: "Wi-Fi", dados: "Dados", vpn: "VPN", rede: "Rede", off: "Sem internet" }[s.rede] || "";
  const ramPct = s.ramLivre / s.ramTotal;
  $("#chips").innerHTML =
    `<span class="chip${s.bateria >= 0 && s.bateria <= 15 && !s.carregando ? " alerta" : ""}">${ic(s.carregando ? "charge" : "battery")}${s.bateria}%</span>` +
    `<span class="chip${ramPct < .15 ? " alerta" : ""}">${ic("ram")}${gb(s.ramLivre)} livres</span>` +
    `<span class="chip${s.rede === "off" ? " alerta" : ""}">${ic(redeIc)}${redeTxt}</span>`;

  if (telaAtual === "sistema") desenharSistema(s);
}

/* ============================================================ navegação */
let telaAtual = "inicio";
function irPara(id) {
  if (!document.getElementById(id)) return;
  fecharFolha();
  document.activeElement && document.activeElement.blur && document.activeElement.blur();
  document.querySelectorAll(".tela").forEach(t => t.classList.toggle("ativa", t.id === id));
  document.querySelectorAll(".nav").forEach(n => n.classList.toggle("ativo", n.dataset.tela === id));
  telaAtual = id;
  if (id === "sistema") atualizarEstado();
  if (id === "prompts") desenharPrompts();
  if (id === "apps") {
    if (!todosApps) C.listarApps(); else desenharApps();
    $("#busca").value = "";
  }
}

window.voltar = home => {
  if (!$("#folha").hidden) return fecharFolha();
  if (telaAtual !== "inicio") return irPara("inicio");
  if (home) { $("#inicio").scrollTo({ top: 0, behavior: "smooth" }); document.activeElement.blur(); }
};

window.aoVoltar = () => {
  atualizarInstalados();
  desenharInicio();
  atualizarEstado();
};
window.aoEstadoMudou = () => atualizarEstado();
window.aoAppsMudaram = () => {
  todosApps = null;
  atualizarInstalados();
  desenharInicio();
  if (telaAtual === "apps") C.listarApps();
};

/* ============================================================ toque e segure */
function tocavel(elm, aoTocar, aoSegurar) {
  let t = null, x = 0, y = 0, segurou = false;
  elm.addEventListener("pointerdown", e => {
    segurou = false; x = e.clientX; y = e.clientY;
    if (aoSegurar) t = setTimeout(() => { segurou = true; t = null; if (navigator.vibrate) navigator.vibrate(12); aoSegurar(); }, 430);
  });
  const cancelar = () => { if (t) { clearTimeout(t); t = null; } };
  elm.addEventListener("pointermove", e => { if (Math.abs(e.clientX - x) > 10 || Math.abs(e.clientY - y) > 10) cancelar(); });
  elm.addEventListener("pointerup", cancelar);
  elm.addEventListener("pointercancel", () => { cancelar(); segurou = true; });
  elm.addEventListener("click", e => { if (segurou) { e.preventDefault(); return; } aoTocar(); });
  elm.addEventListener("contextmenu", e => e.preventDefault());
}

/* ============================================================ folha de ações */
function abrirFolha(cabecalho, conteudo) {
  $("#folhaCab").innerHTML = "";
  if (cabecalho) $("#folhaCab").append(...cabecalho);
  $("#folhaCab").hidden = !cabecalho;
  const corpo = $("#folhaCorpo");
  corpo.innerHTML = "";
  corpo.append(...conteudo);
  pintarIcones(corpo);
  $("#veu").hidden = false;
  $("#folha").hidden = false;
}
function fecharFolha() { $("#veu").hidden = true; $("#folha").hidden = true; }

function opcao(icone, texto, acao, extra = "") {
  const b = el("button", "linha" + (extra ? " " + extra : ""), `${ic(icone)}<span><b>${esc(texto)}</b></span>`);
  b.addEventListener("click", () => { fecharFolha(); acao(); });
  return b;
}

/* ============================================================ início */
function iconeDe(item, pacote) {
  const box = el("div", "icone");
  const img = pacote && instalados[pacote];
  if (img) { box.classList.add("tem-img"); box.innerHTML = `<img alt="" src="${img}">`; }
  else if (item.icone) { box.innerHTML = ic(item.icone); box.style.color = item.cor || "var(--cor)"; }
  else { box.textContent = item.nome.charAt(0); box.style.background = item.cor || "var(--cartao2)"; box.style.borderColor = "transparent"; }
  return box;
}

function abrirItem(item, forcarWeb) {
  const pacote = pacoteDe(item);
  const web = forcarWeb || (preferirWeb && item.tipo === "ia" && item.site);
  if (pacote && !web) return C.abrirApp(pacote);
  if (item.site) return C.abrirUrl(item.site);
  if (item.pkg) C.abrirLoja(item.pkg);
}

function menuItem(item) {
  const pacote = pacoteDe(item);
  const ops = [];
  if (pacote) ops.push(opcao("grid", "Abrir app", () => C.abrirApp(pacote)));
  if (item.site) ops.push(opcao("globe", "Abrir no site", () => C.abrirUrl(item.site)));
  if (item.tipo === "ia") ops.push(opcao("send", "Enviar prompts para cá", () => escolherAlvo(item.id)));
  if (!pacote && item.pkg) ops.push(opcao("download", "Instalar app", () => C.abrirLoja(item.pkg)));
  if (pacote) ops.push(opcao("info", "Informações do app", () => C.abrirAjuste("app:" + pacote)));
  if (item.tipo === "link") ops.push(opcao("trash", "Remover atalho", () => {
    links = links.filter(l => l.id !== item.id); salvarJson("links", links); desenharInicio();
  }, "perigo"));
  else ops.push(opcao("eye", "Ocultar da central", () => {
    ocultos.add(item.id); salvarJson("ocultos", [...ocultos]); desenharInicio();
  }));
  const titulo = el("b", null, esc(item.nome));
  abrirFolha([iconeDe(item, pacote), titulo], ops);
}

function blocoItem(item) {
  const pacote = pacoteDe(item);
  const b = el("button", "item");
  b.append(iconeDe(item, pacote), el("span", "nome", esc(item.nome)));
  // sem o app: globo = abre o site; seta = leva para instalar
  if (!pacote && item.site) b.append(el("span", "marca", ic("globe")));
  else if (!pacote && item.pkg) { b.append(el("span", "marca", ic("download"))); b.classList.add("ausente"); }
  tocavel(b, () => abrirItem(item), () => menuItem(item));
  return b;
}

function desenharInicio() {
  const gIas = $("#gradeIas"); gIas.innerHTML = "";
  IAS.filter(i => !ocultos.has(i.id)).forEach(i => gIas.append(blocoItem({ ...i, tipo: "ia" })));

  const gDev = $("#gradeDev"); gDev.innerHTML = "";
  DEV.filter(i => !ocultos.has(i.id)).forEach(i => gDev.append(blocoItem({ ...i, tipo: "dev" })));
  links.forEach(l => gDev.append(blocoItem({ ...l, tipo: "link", icone: "link" })));
  const mais = el("button", "item", `<div class="icone">${ic("plus")}</div><span class="nome">Atalho</span>`);
  mais.addEventListener("click", formLink);
  gDev.append(mais);

  const gFix = $("#gradeFixados"); gFix.innerHTML = "";
  fixados.forEach(f => {
    const b = el("button", "item");
    const icone = el("div", "icone");
    const img = instalados[f.pacote] || f.icone;
    if (img) { icone.classList.add("tem-img"); icone.innerHTML = `<img alt="" src="${img}">`; } else icone.textContent = f.nome.charAt(0);
    b.append(icone, el("span", "nome", esc(f.nome)));
    tocavel(b, () => C.abrirApp(f.pacote), () => menuApp(f));
    gFix.append(b);
  });
  $("#tituloFixados").hidden = fixados.length === 0;
  desenharAlvos();
  $("#ocultosInfo").textContent = ocultos.size ? `${ocultos.size} oculto(s): toque para mostrar` : "Nenhum";
}

function formLink() {
  const f = el("form");
  f.innerHTML = `<input class="campo" name="nome" placeholder="Nome (ex.: Vercel)" required>
    <input class="campo" name="url" type="url" placeholder="https://…" required inputmode="url">
    <div class="acoes"><button type="button" class="bt" data-x>Cancelar</button><button class="bt primario">${ic("check")}Salvar</button></div>`;
  f.querySelector("[data-x]").onclick = fecharFolha;
  f.onsubmit = e => {
    e.preventDefault();
    let url = f.url.value.trim();
    if (!/^https?:\/\//i.test(url)) url = "https://" + url;
    links.push({ id: "l" + Date.now(), nome: f.nome.value.trim(), site: url });
    salvarJson("links", links);
    fecharFolha(); desenharInicio();
  };
  abrirFolha([el("b", null, "Novo atalho web")], [f]);
  setTimeout(() => f.nome.focus(), 200);
}

/* ============================================================ comando */
function iasVisiveis() { return IAS.filter(i => !ocultos.has(i.id)); }

function desenharAlvos() {
  const box = $("#alvos"); box.innerHTML = "";
  const lista = iasVisiveis();
  if (!lista.some(i => i.id === alvo) && lista[0]) alvo = lista[0].id;
  lista.forEach(i => {
    const b = el("button", "alvo", esc(i.nome));
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", String(i.id === alvo));
    b.onclick = () => escolherAlvo(i.id);
    box.append(b);
  });
  const atual = IAS.find(i => i.id === alvo);
  if (atual) {
    const pacote = pacoteDe(atual);
    $("#destinoNome").textContent = "→ " + atual.nome + (pacote && !preferirWeb ? " (app)" : " (site)");
  }
}

function escolherAlvo(id) {
  alvo = id; C.salvar("alvo", id); desenharAlvos();
  const b = $(`#alvos [aria-checked="true"]`);
  if (b) b.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
}

function enviar() {
  const texto = $("#prompt").value.trim();
  if (!texto) { $("#prompt").focus(); return; }
  const ia = IAS.find(i => i.id === alvo) || IAS[0];
  C.enviar(pacoteDe(ia) || ia.pkg, ia.busca, ia.site, texto, preferirWeb);
  // guarda os últimos prompts enviados
  const hist = lerJson("historico", []).filter(h => h !== texto);
  hist.unshift(texto); salvarJson("historico", hist.slice(0, 15));
  $("#prompt").value = ""; C.salvar("rascunho", "");
}

let tRascunho = null;
function ligarComando() {
  const ta = $("#prompt");
  ta.value = C.ler("rascunho");
  const ajustar = () => { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight + 2, innerHeight * .4) + "px"; };
  ta.addEventListener("input", () => {
    ajustar();
    clearTimeout(tRascunho); tRascunho = setTimeout(() => C.salvar("rascunho", ta.value), 500);
  });
  ajustar();
  $("#btEnviar").onclick = enviar;
  $("#btColar").onclick = () => {
    const t = C.colar();
    if (!t) return C.aviso("Nada copiado");
    ta.value = ta.value ? ta.value.replace(/\s*$/, "\n\n") + t : t;
    ajustar(); ta.dispatchEvent(new Event("input"));
  };
  $("#btLimpar").onclick = () => { ta.value = ""; ajustar(); C.salvar("rascunho", ""); };
  $("#btPrompts").onclick = () => irPara("prompts");
}

/* ============================================================ prompts */
function usarPrompt(p, substituir = true) {
  let texto = p.p;
  if (substituir && texto.includes("{colar}")) texto = texto.split("{colar}").join(C.colar() || "");
  irPara("inicio");
  const ta = $("#prompt");
  ta.value = texto;
  ta.dispatchEvent(new Event("input"));
  ta.focus();
}

function desenharPrompts() {
  const box = $("#listaPrompts"); box.innerHTML = "";
  prompts.forEach((p, idx) => {
    const c = el("button", "cartao prompt-item");
    c.style.textAlign = "left";
    c.innerHTML = `<b>${esc(p.t)}</b><p>${esc(p.p)}</p>`;
    tocavel(c, () => usarPrompt(p), () => menuPrompt(p, idx));
    box.append(c);
  });
  const hist = lerJson("historico", []);
  if (hist.length) {
    box.append(el("h2", null, "Enviados recentemente"));
    hist.forEach(h => {
      const c = el("button", "cartao prompt-item");
      c.style.textAlign = "left";
      c.innerHTML = `<p>${esc(h)}</p>`;
      tocavel(c, () => usarPrompt({ p: h }, false), () => abrirFolha([el("b", null, "Prompt enviado")], [
        opcao("edit", "Usar de novo", () => usarPrompt({ p: h }, false)),
        opcao("plus", "Salvar como prompt", () => formPrompt({ t: h.slice(0, 32), p: h })),
        opcao("copy", "Copiar", () => C.copiar(h)),
      ]));
      box.append(c);
    });
  }
}

function menuPrompt(p, idx) {
  abrirFolha([el("b", null, esc(p.t))], [
    opcao("edit", "Usar", () => usarPrompt(p)),
    opcao("copy", "Copiar texto", () => C.copiar(p.p)),
    opcao("gear", "Editar", () => formPrompt(p, idx)),
    opcao("trash", "Apagar", () => { prompts.splice(idx, 1); salvarJson("prompts", prompts); desenharPrompts(); }, "perigo"),
  ]);
}

function formPrompt(p = { t: "", p: "" }, idx = -1) {
  const f = el("form");
  f.innerHTML = `<input class="campo" name="t" placeholder="Título" required>
    <textarea name="p" placeholder="Texto do prompt. Use {colar} onde entra o que estiver copiado." required></textarea>
    <div class="acoes"><button type="button" class="bt" data-x>Cancelar</button><button class="bt primario">${ic("check")}Salvar</button></div>`;
  f.t.value = p.t; f.p.value = p.p;
  f.querySelector("[data-x]").onclick = fecharFolha;
  f.onsubmit = e => {
    e.preventDefault();
    const novo = { t: f.t.value.trim(), p: f.p.value };
    if (idx >= 0) prompts[idx] = novo; else prompts.unshift(novo);
    salvarJson("prompts", prompts);
    fecharFolha(); desenharPrompts();
  };
  abrirFolha([el("b", null, idx >= 0 ? "Editar prompt" : "Novo prompt")], [f]);
  setTimeout(() => f.t.focus(), 200);
}

/* ============================================================ sistema */
function medidor(icone, rotulo, valor, unidade, pct) {
  return `<div class="medidor"><small>${ic(icone)}${rotulo}</small><b>${valor}<span>${unidade}</span></b>` +
    (pct == null ? "" : `<div class="barrinha"><div style="width:${Math.round(pct * 100)}%"></div></div>`) + `</div>`;
}

function desenharSistema(s) {
  // barras mostram o que sobra, como a bateria
  const livreRam = s.ramLivre / s.ramTotal;
  const livreArm = s.armLivre / s.armTotal;
  $("#medidores").innerHTML =
    medidor(s.carregando ? "charge" : "battery", "Bateria", s.bateria + "%", s.tempBat ? ` ${s.tempBat.toFixed(1)} °C` : "", s.bateria / 100) +
    medidor("ram", "Memória livre", gb(s.ramLivre).replace(" GB", ""), `GB de ${gb(s.ramTotal)}`, livreRam) +
    medidor("disk", "Armazenamento livre", gb(s.armLivre).replace(" GB", ""), `GB de ${gb(s.armTotal)}`, livreArm) +
    medidor("gauge", "Tela agora", s.hz, `Hz (máx. ${s.hzMax})`, null);
  $("#modelo").textContent = `${s.modelo} · Android ${s.android}`;
  $("#swFoco").checked = !!s.foco;
  $("#hzInfo").textContent = s.hzMax <= 60
    ? "A tela está em 60 Hz: ligue Suavidade de movimento › Adaptável"
    : `Usa ${s.hzMax} Hz aqui (agora: ${s.hz} Hz)`;
}

window.aoMemoriaLiberada = r => {
  const mb = Math.round(r.bytes / 1e6);
  $("#liberarInfo").textContent = mb > 0 ? `${mb} MB liberados (${r.apps} apps verificados)` : "A memória já estava livre";
  $("#btLiberar").disabled = false;
  atualizarEstado();
};

function ligarSistema() {
  $("#btLiberar").onclick = () => {
    $("#btLiberar").disabled = true;
    $("#liberarInfo").textContent = "Liberando…";
    C.liberarMemoria();
  };
  $("#swFoco").onchange = e => { C.modoFoco(e.target.checked); setTimeout(atualizarEstado, 600); };
  $("#swHz").checked = C.ler("hz") !== "0";
  $("#swHz").onchange = e => { C.salvar("hz", e.target.checked ? "1" : "0"); C.taxaMaxima(e.target.checked); };
  $("#swTela").checked = C.ler("tela") === "1";
  $("#swTela").onchange = e => { C.salvar("tela", e.target.checked ? "1" : "0"); C.manterTela(e.target.checked); };
  $("#swWeb").checked = preferirWeb;
  $("#swWeb").onchange = e => { preferirWeb = e.target.checked; C.salvar("web", preferirWeb ? "1" : "0"); desenharAlvos(); };

  const cores = $("#cores");
  CORES.forEach(c => {
    const b = el("button");
    b.style.background = c;
    b.setAttribute("aria-label", "Cor " + c);
    b.onclick = () => { aplicarCor(c); C.salvar("cor", c); };
    cores.append(b);
  });

  $("#btOcultos").onclick = () => {
    const todos = [...IAS, ...DEV].filter(i => ocultos.has(i.id));
    if (!todos.length) return C.aviso("Nenhum item oculto");
    abrirFolha([el("b", null, "Mostrar de novo")], todos.map(i => opcao("eye", i.nome, () => {
      ocultos.delete(i.id); salvarJson("ocultos", [...ocultos]); desenharInicio();
    })));
  };

  document.querySelectorAll("[data-ajuste]").forEach(b => b.addEventListener("click", () => C.abrirAjuste(b.dataset.ajuste)));
  document.querySelectorAll("[data-url]").forEach(b => b.addEventListener("click", () => C.abrirUrl(b.dataset.url)));
  document.querySelectorAll("[data-script]").forEach(b => b.addEventListener("click", () => C.copiarScript(b.dataset.script)));
  document.querySelectorAll("[data-app]").forEach(b => b.addEventListener("click", () => {
    const termux = DEV.find(d => d.pkg === b.dataset.app);
    termux ? abrirItem(termux) : C.abrirApp(b.dataset.app);
  }));
}

function aplicarCor(c) {
  const r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16);
  document.documentElement.style.setProperty("--cor", c);
  document.documentElement.style.setProperty("--cor-suave", `rgba(${r},${g},${b},.14)`);
  document.querySelectorAll("#cores button").forEach(x => x.setAttribute("aria-pressed", String(x.style.background === hexParaRgb(c))));
}
const hexParaRgb = c => `rgb(${parseInt(c.slice(1, 3), 16)}, ${parseInt(c.slice(3, 5), 16)}, ${parseInt(c.slice(5, 7), 16)})`;

/* ============================================================ apps */
window.aoApps = lista => { todosApps = lista; if (telaAtual === "apps") desenharApps(); };

function menuApp(a) {
  const fixo = fixados.some(f => f.pacote === a.pacote);
  const icone = el("div", "icone");
  const img = a.icone || instalados[a.pacote];
  if (img) { icone.classList.add("tem-img"); icone.innerHTML = `<img alt="" src="${img}">`; } else icone.textContent = a.nome.charAt(0);
  abrirFolha([icone, el("b", null, esc(a.nome))], [
    opcao("grid", "Abrir", () => C.abrirApp(a.pacote)),
    fixo
      ? opcao("pin", "Tirar do Início", () => { fixados = fixados.filter(f => f.pacote !== a.pacote); salvarJson("fixados", fixados); desenharInicio(); })
      : opcao("pin", "Fixar no Início", () => { fixados.push({ nome: a.nome, pacote: a.pacote }); salvarJson("fixados", fixados); atualizarInstalados(); desenharInicio(); }),
    opcao("info", "Informações do app", () => C.abrirAjuste("app:" + a.pacote)),
    opcao("trash", "Desinstalar", () => C.desinstalar(a.pacote), "perigo"),
  ]);
}

function desenharApps() {
  const g = $("#gradeApps");
  const termo = $("#busca").value.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const lista = (todosApps || []).filter(a => !termo || a.nome.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(termo));
  const frag = document.createDocumentFragment();
  lista.forEach(a => {
    const b = el("button", "item");
    const icone = el("div", "icone");
    if (a.icone) { icone.classList.add("tem-img"); icone.innerHTML = `<img alt="" decoding="async" src="${a.icone}">`; }
    else icone.textContent = a.nome.charAt(0);
    b.append(icone, el("span", "nome", esc(a.nome)));
    tocavel(b, () => C.abrirApp(a.pacote), () => menuApp(a));
    frag.append(b);
  });
  g.innerHTML = "";
  if (!lista.length) g.append(el("p", "sub", termo ? "Nenhum app encontrado" : "Carregando…"));
  g.append(frag);
}

/* ============================================================ início do app */
function iniciar() {
  pintarIcones();
  aplicarCor(C.ler("cor") || CORES[0]);
  document.querySelectorAll(".nav").forEach(n => n.addEventListener("click", () => irPara(n.dataset.tela)));
  $("#veu").addEventListener("click", fecharFolha);
  $("#btNovoPrompt").onclick = () => formPrompt();
  $("#busca").addEventListener("input", desenharApps);
  $("#busca").addEventListener("keydown", e => {
    if (e.key !== "Enter") return;
    const primeiro = $("#gradeApps .item");
    if (primeiro) primeiro.click();
  });
  ligarComando();
  ligarSistema();
  atualizarInstalados();
  desenharInicio();
  relogio();
  atualizarEstado();
  setInterval(() => { if (!document.hidden) atualizarEstado(); }, 30000);
}
iniciar();
