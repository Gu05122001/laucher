#!/data/data/com.termux/files/usr/bin/env bash
# Central de IA — desfaz tudo o que otimizar-s21fe.sh mudou.

command -v adb >/dev/null 2>&1 || pkg install -y android-tools
if [ "$(adb get-state 2>/dev/null)" != "device" ]; then
  echo "Conecte o adb primeiro (Opções do desenvolvedor > Depuração por Wi-Fi)."
  exit 1
fi
cel() { adb shell "$@" </dev/null; }

echo "Animações: 1x"
cel settings put global window_animation_scale 1
cel settings put global transition_animation_scale 1
cel settings put global animator_duration_scale 1

echo "Limite de processos do Android: padrão"
cel device_config set_sync_disabled_for_tests none
cel device_config delete activity_manager max_phantom_processes
cel settings delete global settings_enable_monitor_phantom_procs

echo "Reativando apps desativados..."
for p in $(cel pm list packages -d | tr -d '\r' | sed 's/^package://'); do
  case "$p" in
    com.samsung.*|com.sec.*|com.facebook.*|com.microsoft.skydrive|com.netflix.*|com.linkedin.android)
      cel pm enable "$p" >/dev/null 2>&1 && echo "  reativado: $p" ;;
  esac
done

echo "Pronto. Reinicie o celular."
