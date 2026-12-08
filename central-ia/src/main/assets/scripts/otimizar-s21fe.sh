#!/data/data/com.termux/files/usr/bin/env bash
# Central de IA — otimização do Galaxy S21 FE para programar com IA.
# Roda no Termux (com "adb" pareado por Depuração por Wi-Fi) ou num PC com adb.
# Tudo aqui é reversível: rode desfazer-s21fe.sh para voltar ao padrão.

if ! command -v adb >/dev/null 2>&1; then
  echo "Instalando o adb (android-tools)..."
  pkg install -y android-tools || { echo "Falhou: rode 'pkg install android-tools' e tente de novo."; exit 1; }
fi

if [ "$(adb get-state 2>/dev/null)" != "device" ]; then
  echo
  echo "O adb ainda não está conectado ao celular. Faça uma vez:"
  echo " 1. Configurações > Opções do desenvolvedor > Depuração por Wi-Fi: ligar"
  echo " 2. Toque em 'Parear dispositivo com código de pareamento'"
  echo " 3. Aqui no Termux (tela dividida ajuda):  adb pair 127.0.0.1:PORTA_DO_PAREAMENTO CODIGO"
  echo " 4. Depois:  adb connect 127.0.0.1:PORTA_QUE_APARECE_NA_TELA_DE_DEPURACAO"
  echo " 5. Cole este script de novo."
  exit 1
fi

cel() { adb shell "$@" </dev/null; }
echo "Conectado a: $(cel getprop ro.product.model) (Android $(cel getprop ro.build.version.release))"

echo
echo "== 1. Animações mais rápidas (0.5x) =="
cel settings put global window_animation_scale 0.5
cel settings put global transition_animation_scale 0.5
cel settings put global animator_duration_scale 0.5

echo
echo "== 2. Termux não é mais encerrado em segundo plano =="
# Android 12+: o "phantom process killer" mata processos filhos do Termux (node, python, servidores).
cel device_config set_sync_disabled_for_tests persistent
cel device_config put activity_manager max_phantom_processes 2147483647
cel settings put global settings_enable_monitor_phantom_procs false
for p in com.termux dev.centralia; do
  cel dumpsys deviceidle whitelist +$p >/dev/null 2>&1 && echo "  sem restrição de bateria: $p"
done

echo
echo "== 3. Desativando apps que pesam e não servem para programar =="
# disable-user só desativa (não apaga). Volta com: adb shell pm enable NOME
INSTALADOS="$(cel pm list packages | tr -d '\r')"
for p in \
  com.samsung.android.bixby.agent \
  com.samsung.android.bixby.wakeup \
  com.samsung.android.bixbyvision.framework \
  com.samsung.android.visionintelligence \
  com.samsung.android.app.spage \
  com.samsung.android.app.tips \
  com.samsung.android.arzone \
  com.samsung.android.aremoji \
  com.samsung.android.aremojieditor \
  com.samsung.android.ardrawing \
  com.samsung.android.livestickers \
  com.samsung.android.game.gamehome \
  com.samsung.sree \
  com.samsung.android.kidsinstaller \
  com.sec.android.app.kidshome \
  com.samsung.android.mateagent \
  com.samsung.android.app.watchmanagerstub \
  com.facebook.appmanager \
  com.facebook.services \
  com.facebook.system \
  com.facebook.katana \
  com.microsoft.skydrive \
  com.netflix.mediaclient \
  com.netflix.partner.activation \
  com.linkedin.android
do
  if printf '%s\n' "$INSTALADOS" | grep -qx "package:$p"; then
    cel pm disable-user --user 0 "$p" >/dev/null 2>&1 && echo "  desativado: $p"
  fi
done
echo "$INSTALADOS" | grep -q "package:com.samsung.android.bixby" && echo "  (o botão lateral continua ligando/desligando a tela)"

echo
echo "== 4. Central de IA como tela inicial =="
if printf '%s\n' "$INSTALADOS" | grep -qx "package:dev.centralia"; then
  cel cmd package set-home-activity dev.centralia/.MainActivity && echo "  ok"
else
  echo "  Central de IA não instalada: pulei"
fi

if [ "${1:-}" = "--compilar" ]; then
  echo
  echo "== 5. Compilando os apps para o máximo de desempenho (demora alguns minutos) =="
  cel cmd package compile -m speed-profile -a
fi

echo
echo "Pronto! Reinicie o celular para tudo valer."
echo "Dica: Configurações > Tela > Suavidade de movimento > Adaptável (120 Hz)."
echo "Para desfazer: use 'Copiar script para desfazer' na Central de IA."
