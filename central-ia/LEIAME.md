# Central de IA

Tela inicial (launcher) para o Galaxy S21 FE usado só para programar com IA.

- **Início:** caixa de comando que manda o prompt direto para Claude, ChatGPT, Gemini, Perplexity, Copilot,
  DeepSeek, Grok ou Le Chat (pelo app, se instalado, ou pelo site). Grade de IAs e de ferramentas de
  programação (Claude Code, Termux, GitHub, Acode, AI Studio…), atalhos web próprios e apps fixados.
- **Prompts:** biblioteca editável; `{colar}` é trocado pelo que estiver copiado. Guarda os últimos enviados.
- **Sistema:** bateria, memória, armazenamento e Hz da tela; liberar memória (poupa o Termux), Modo Foco,
  120 Hz forçado na central, tela sempre ligada, cor de destaque.
- **Apps:** gaveta com busca; toque e segure para fixar, ver informações ou desinstalar.

## Instalar

Baixe `CentralIA.apk` na última versão (Releases) e instale. Depois: Sistema › Definir como tela inicial.

## Turbo via ADB (pelo próprio celular)

Em Sistema › "Copiar script turbo", cole no Termux. Na primeira vez ele explica como parear a
Depuração por Wi-Fi. O script (`src/main/assets/scripts/otimizar-s21fe.sh`) deixa as animações em 0.5×,
impede o Android de matar processos do Termux, desativa (sem apagar) Bixby, AR, Game Launcher e
pré-instalados, e define a Central como tela inicial. `--compilar` também otimiza todos os apps.
"Desfazer" volta tudo ao padrão.
