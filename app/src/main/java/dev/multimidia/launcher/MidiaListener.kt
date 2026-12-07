package dev.multimidia.launcher

import android.service.notification.NotificationListenerService

/**
 * Serviço vazio. Existe só para o Android liberar a leitura de "o que está tocando"
 * (MediaSessionManager.getActiveSessions exige um NotificationListener autorizado).
 * O usuário autoriza em Ajustes › Acesso a notificações.
 */
class MidiaListener : NotificationListenerService()
