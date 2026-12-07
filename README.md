# Início Multimídia — launcher para ADAK PLAY-VW01C/G2

Tela inicial própria para a central Android ADAK G2 9" (1280×720).
Telas: **Início** (Jetta MK5 em 3D girando, velocidade, temperatura, direção, música tocando, CarPlay, dock), **Apps** (todos os apps instalados, com ícones reais), **Mídia**, **Ajustes** e **Tela de espera** (papel de parede com fotos do carro, relógio, velocímetro e música).

CarPlay/Android Auto, rádio, câmera e Bluetooth continuam sendo os apps de fábrica da central — o launcher só os abre.

## 1. Gerar o APK (uma vez, pelo computador)

1. Crie um repositório no GitHub (ex.: `multimidia-launcher`) e envie esta pasta inteira para a branch `main`.
   Pelo site: *Add file › Upload files*, arraste o conteúdo da pasta e confirme.
2. O GitHub compila sozinho (aba **Actions**, ~5 min) e publica uma **versão** com o `MultimidiaLauncher.apk`.
3. Link fixo, sempre da versão mais nova:
   `https://github.com/Gu05122001/laucher/releases/latest/download/MultimidiaLauncher.apk`
   Abra esse link no navegador da central para baixar.

Cada alteração enviada gera uma versão nova no mesmo link. O APK é assinado sempre com a mesma chave (`app/assinatura.jks`), então instala **por cima** da anterior, sem desinstalar.

> Se o repositório for privado, o link exige login. Para baixar pela central sem login, deixe o repositório público (a chave é só para este app pessoal).

## 2. Instalar na central

1. Baixe pelo link acima no navegador da central (ou copie o APK por pendrive).
2. Em Ajustes, libere a instalação de apps de fontes desconhecidas para o gerenciador de arquivos.
3. Abra o APK (pela notificação do download ou pelo gerenciador de arquivos) e instale.
4. Aperte **Home** → escolha **Início Multimídia** → **Sempre**.
   Se não aparecer a pergunta: Ajustes › Apps › Apps padrão › App de início.

Para voltar à tela original: mesmo caminho, escolha o launcher de fábrica.

## 3. Primeiro uso

- Ao abrir, o app pede **localização**: é dela que vêm velocidade, direção, altitude e a temperatura externa (a temperatura precisa de internet — 4G ou Wi-Fi).
- Para mostrar **título, artista e capa** da música, vá em Ajustes do launcher (ícone de controles no topo) › Permissões › Música tocando, e ative **Início Multimídia** na lista de acesso a notificações.
- **Tela de espera**: ícone de lua no topo, ou automática após 1–10 min sem toque (Ajustes). Toque em qualquer lugar para sair; os botões da música continuam funcionando.
- **Papel de parede**: 4 fotos do carro já incluídas ou qualquer imagem da galeria.


- Na primeira vez que tocar em **CarPlay**, **Câmera**, **Rádio**, **Bluetooth**, **Equalizador** ou **Ajustes do carro**, o app tenta achar sozinho o app de fábrica pelo nome. Se houver dúvida, mostra a lista para você escolher — a escolha fica salva.
- **Segure 1 segundo** em qualquer atalho para trocar o app que ele abre.
- O botão **Voltar** leva para a tela Início.

## Observações

- Temperatura do motor e dados do painel do carro não ficam disponíveis para apps na central; a temperatura mostrada é a externa (previsão da sua localização, via Open-Meteo).
- A imagem de ré entra sozinha quando você engata a ré (é o sistema da central que faz isso, não o launcher).
- Uma atualização de firmware pode voltar para a tela de fábrica: basta escolher este launcher de novo.
- Para mudar o visual, edite `app/src/main/assets/www/` (HTML/CSS/JS) e gere o APK de novo.
