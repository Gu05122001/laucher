package dev.multimidia.launcher

import android.content.ContentUris
import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaMetadata
import android.media.MediaMetadataRetriever
import android.media.MediaPlayer
import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.MediaStore
import android.util.Size

/**
 * Player de música do próprio launcher: toca as músicas que o Android indexou
 * (memória interna, cartão e pendrive/USB) e publica uma MediaSession, para que
 * botões de mídia e o volante consigam controlá-lo.
 */
class Tocador(private val ctx: Context, private val aoMudar: () -> Unit) {

    data class Faixa(val id: Long, val titulo: String, val artista: String, val album: String,
                     val dur: Long, val albumId: Long) {
        val uri: Uri get() = ContentUris.withAppendedId(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, id)
    }

    var biblioteca: List<Faixa> = emptyList(); private set
    private var fila: List<Faixa> = emptyList()
    private var ordem: List<Int> = emptyList()   // ordem de reprodução (embaralhada ou não)
    private var pos = -1                          // posição dentro de "ordem"
    private var mp: MediaPlayer? = null
    private var preparado = false
    var aleatorio = false; private set
    var repetir = 0; private set                  // 0 nada, 1 tudo, 2 uma
    var ultimaAcao = 0L; private set              // quando foi usado por último

    val atual: Faixa? get() = ordem.getOrNull(pos)?.let { fila.getOrNull(it) }
    val tocando: Boolean get() = try { mp?.isPlaying == true } catch (e: Exception) { false }
    val posicao: Long get() = try { if (preparado) mp?.currentPosition?.toLong() ?: 0L else 0L } catch (e: Exception) { 0L }

    private val am = ctx.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    private val atributos = AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_MEDIA)
        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
        .build()

    private val ouvinteFoco = AudioManager.OnAudioFocusChangeListener { f ->
        when (f) {
            AudioManager.AUDIOFOCUS_LOSS, AudioManager.AUDIOFOCUS_LOSS_TRANSIENT -> pausar()
            AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK -> mp?.setVolume(0.3f, 0.3f)
            AudioManager.AUDIOFOCUS_GAIN -> mp?.setVolume(1f, 1f)
        }
    }
    private var pedidoFoco: AudioFocusRequest? = null

    val sessao: MediaSession = MediaSession(ctx, "InicioMultimidia").apply {
        setCallback(object : MediaSession.Callback() {
            override fun onPlay() = tocar()
            override fun onPause() = pausar()
            override fun onSkipToNext() = proxima()
            override fun onSkipToPrevious() = anterior()
            override fun onSeekTo(p: Long) = buscar(p)
            override fun onStop() = pausar()
        })
    }

    // ------------------------------------------------------------ biblioteca

    fun carregarBiblioteca(): List<Faixa> {
        val lista = ArrayList<Faixa>()
        val col = arrayOf(MediaStore.Audio.Media._ID, MediaStore.Audio.Media.TITLE, MediaStore.Audio.Media.ARTIST,
            MediaStore.Audio.Media.ALBUM, MediaStore.Audio.Media.DURATION, MediaStore.Audio.Media.ALBUM_ID)
        try {
            ctx.contentResolver.query(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, col,
                "${MediaStore.Audio.Media.IS_MUSIC} != 0 AND ${MediaStore.Audio.Media.DURATION} > 20000", null,
                "${MediaStore.Audio.Media.TITLE} COLLATE NOCASE ASC")?.use { c ->
                while (c.moveToNext()) {
                    val artista = c.getString(2)?.takeIf { it != "<unknown>" } ?: ""
                    lista.add(Faixa(c.getLong(0), c.getString(1) ?: "Sem título", artista,
                        c.getString(3) ?: "", c.getLong(4), c.getLong(5)))
                }
            }
        } catch (e: Exception) { /* sem permissão ou sem armazenamento */ }
        biblioteca = lista
        return lista
    }

    // ------------------------------------------------------------ reprodução

    fun tocarDaBiblioteca(indice: Int, embaralhar: Boolean) {
        if (biblioteca.isEmpty()) carregarBiblioteca()
        if (biblioteca.isEmpty()) return
        fila = biblioteca
        aleatorio = embaralhar
        montarOrdem(indice.coerceIn(0, fila.size - 1))
        abrirAtual()
    }

    private fun montarOrdem(primeiro: Int) {
        val idx = fila.indices.toMutableList()
        if (aleatorio) { idx.remove(primeiro); idx.shuffle(); idx.add(0, primeiro); pos = 0 }
        else pos = primeiro
        ordem = idx
    }

    private fun abrirAtual() {
        val f = atual ?: return
        ultimaAcao = System.currentTimeMillis()
        try { mp?.release() } catch (e: Exception) {}
        preparado = false
        mp = MediaPlayer().apply {
            setAudioAttributes(atributos)
            setWakeMode(ctx, PowerManager.PARTIAL_WAKE_LOCK)
            setDataSource(ctx, f.uri)
            setOnPreparedListener { preparado = true; tocar() }
            setOnCompletionListener { aoTerminar() }
            setOnErrorListener { _, _, _ -> proxima(); true }
            prepareAsync()
        }
        capaCache = null; capaDe = -1
        publicar()
    }

    private fun aoTerminar() {
        when {
            repetir == 2 -> { buscar(0); tocar() }
            pos < ordem.size - 1 -> { pos++; abrirAtual() }
            repetir == 1 -> { pos = 0; abrirAtual() }
            else -> { preparado = true; publicar() }
        }
    }

    fun tocar() {
        val p = mp ?: run { if (biblioteca.isNotEmpty() || carregarBiblioteca().isNotEmpty()) tocarDaBiblioteca(0, false); return }
        if (!preparado) return
        if (!pedirFoco()) return
        p.setVolume(1f, 1f)
        p.start()
        sessao.isActive = true
        ultimaAcao = System.currentTimeMillis()
        publicar()
    }

    fun pausar() {
        try { if (mp?.isPlaying == true) mp?.pause() } catch (e: Exception) {}
        ultimaAcao = System.currentTimeMillis()
        publicar()
    }

    fun alternar() = if (tocando) pausar() else tocar()

    fun proxima() {
        if (ordem.isEmpty()) return
        pos = if (pos < ordem.size - 1) pos + 1 else 0
        abrirAtual()
    }

    fun anterior() {
        if (ordem.isEmpty()) return
        if (posicao > 4000) { buscar(0); return }
        pos = if (pos > 0) pos - 1 else ordem.size - 1
        abrirAtual()
    }

    fun buscar(ms: Long) {
        try { if (preparado) mp?.seekTo(ms.toInt()) } catch (e: Exception) {}
        publicar()
    }

    fun trocarAleatorio() {
        val atualIdx = ordem.getOrNull(pos) ?: return run { aleatorio = !aleatorio; publicar() }
        aleatorio = !aleatorio
        montarOrdem(atualIdx)
        publicar()
    }

    fun trocarRepetir() { repetir = (repetir + 1) % 3; publicar() }

    private fun pedirFoco(): Boolean {
        val r = if (Build.VERSION.SDK_INT >= 26) {
            val req = pedidoFoco ?: AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                .setAudioAttributes(atributos).setOnAudioFocusChangeListener(ouvinteFoco).build().also { pedidoFoco = it }
            am.requestAudioFocus(req)
        } else {
            @Suppress("DEPRECATION")
            am.requestAudioFocus(ouvinteFoco, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN)
        }
        return r == AudioManager.AUDIOFOCUS_REQUEST_GRANTED
    }

    // ------------------------------------------------------------ capa e estado

    private var capaCache: Bitmap? = null
    private var capaDe = -1L

    fun capa(): Bitmap? {
        val f = atual ?: return null
        if (capaDe == f.id) return capaCache
        capaDe = f.id
        capaCache = try {
            if (Build.VERSION.SDK_INT >= 29) ctx.contentResolver.loadThumbnail(f.uri, Size(320, 320), null)
            else MediaMetadataRetriever().run {
                setDataSource(ctx, f.uri)
                val b = embeddedPicture; release()
                b?.let { BitmapFactory.decodeByteArray(it, 0, it.size) }
            }
        } catch (e: Exception) { null }
        return capaCache
    }

    private fun publicar() {
        val f = atual
        val st = PlaybackState.Builder()
            .setActions(PlaybackState.ACTION_PLAY or PlaybackState.ACTION_PAUSE or PlaybackState.ACTION_PLAY_PAUSE or
                PlaybackState.ACTION_SKIP_TO_NEXT or PlaybackState.ACTION_SKIP_TO_PREVIOUS or PlaybackState.ACTION_SEEK_TO)
            .setState(if (tocando) PlaybackState.STATE_PLAYING else PlaybackState.STATE_PAUSED, posicao, 1f)
            .build()
        sessao.setPlaybackState(st)
        if (f != null) {
            sessao.setMetadata(MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE, f.titulo)
                .putString(MediaMetadata.METADATA_KEY_ARTIST, f.artista)
                .putString(MediaMetadata.METADATA_KEY_ALBUM, f.album)
                .putLong(MediaMetadata.METADATA_KEY_DURATION, f.dur)
                .build())
        }
        aoMudar()
    }

    fun liberar() {
        try { mp?.release() } catch (e: Exception) {}
        mp = null
        sessao.release()
    }
}
