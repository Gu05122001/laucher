package dev.multimidia.launcher

import android.app.Notification
import android.app.PendingIntent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.Icon
import android.media.session.MediaSession
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

/**
 * Lê as notificações dos apps de fábrica (Música BT, Música USB, Rádio...).
 * Muitos desses apps não publicam MediaSession; mas mostram uma notificação com
 * título, artista e botões. Daqui tiramos o "tocando agora" e acionamos os botões.
 * O usuário autoriza em Ajustes › Acesso a notificações.
 */
class MidiaListener : NotificationListenerService() {

    data class Faixa(
        val pacote: String, val titulo: String, val artista: String, val capa: Bitmap?,
        val acoes: List<Pair<String, PendingIntent>>, val sessao: MediaSession.Token?, val quando: Long
    )

    companion object {
        @Volatile var instancia: MidiaListener? = null
        @Volatile var atual: Faixa? = null
        @Volatile var aoMudar: (() -> Unit)? = null
        private val ignorar = setOf("android", "com.android.systemui", "dev.multimidia.launcher")
    }

    override fun onListenerConnected() { instancia = this; reavaliar() }
    override fun onListenerDisconnected() { if (instancia === this) instancia = null }
    override fun onNotificationPosted(sbn: StatusBarNotification?) = reavaliar()
    override fun onNotificationRemoved(sbn: StatusBarNotification?) = reavaliar()

    private fun reavaliar() {
        val lista = try { activeNotifications?.toList() ?: emptyList() } catch (e: Exception) { emptyList() }
        val melhor = lista.filter { it.packageName !in ignorar }
            .mapNotNull { converter(it) }
            .maxByOrNull { pontos(it) }
        atual = melhor
        aoMudar?.invoke()
    }

    private fun pontos(f: Faixa): Long =
        (if (f.sessao != null) 4_000_000_000_000L else 0L) + (if (f.acoes.size >= 3) 2_000_000_000_000L else 0L) + f.quando

    private fun converter(sbn: StatusBarNotification): Faixa? {
        val n = sbn.notification ?: return null
        val ex = n.extras ?: return null
        @Suppress("DEPRECATION")
        val sessao = ex.getParcelable<MediaSession.Token>(Notification.EXTRA_MEDIA_SESSION)
        val ehMidia = sessao != null || n.category == Notification.CATEGORY_TRANSPORT ||
            ((n.actions?.size ?: 0) >= 3 && (n.flags and Notification.FLAG_ONGOING_EVENT) != 0)
        if (!ehMidia) return null
        val titulo = ex.getCharSequence(Notification.EXTRA_TITLE)?.toString() ?: ""
        val artista = (ex.getCharSequence(Notification.EXTRA_TEXT) ?: ex.getCharSequence(Notification.EXTRA_SUB_TEXT))?.toString() ?: ""
        val acoes = (n.actions ?: emptyArray()).mapNotNull { a -> a.actionIntent?.let { (a.title?.toString() ?: "") to it } }
        val capa = try {
            @Suppress("DEPRECATION")
            (ex.getParcelable<Bitmap>(Notification.EXTRA_LARGE_ICON))
                ?: n.getLargeIcon()?.let { iconeParaBitmap(it) }
        } catch (e: Exception) { null }
        return Faixa(sbn.packageName, titulo, artista, capa, acoes, sessao, sbn.postTime)
    }

    private fun iconeParaBitmap(i: Icon): Bitmap? {
        return try {
            val d = i.loadDrawable(this) ?: return null
            val b = Bitmap.createBitmap(256, 256, Bitmap.Config.ARGB_8888)
            d.setBounds(0, 0, 256, 256); d.draw(Canvas(b)); b
        } catch (e: Exception) { null }
    }
}
