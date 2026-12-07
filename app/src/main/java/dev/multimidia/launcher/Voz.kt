package dev.multimidia.launcher

import android.content.Context
import android.speech.tts.TextToSpeech
import org.json.JSONObject
import org.vosk.LibVosk
import org.vosk.LogLevel
import org.vosk.Model
import org.vosk.Recognizer
import org.vosk.android.RecognitionListener
import org.vosk.android.SpeechService
import org.vosk.android.StorageService
import java.util.Locale

/**
 * Assistente de voz 100% offline: reconhecimento com Vosk (modelo pequeno de português,
 * em assets/model-pt) e resposta falada com o TextToSpeech do próprio Android.
 * A interpretação dos comandos fica no JavaScript (app.js), que recebe o texto ouvido.
 */
class Voz(private val ctx: Context, private val enviar: (String, String) -> Unit) {

    private var modelo: Model? = null
    private var servico: SpeechService? = null
    private var tts: TextToSpeech? = null
    private var ttsPronto = false
    var estado = "desligado"; private set

    fun preparar() {
        if (modelo != null || estado == "carregando") return
        estado = "carregando"
        try { LibVosk.setLogLevel(LogLevel.WARNINGS) } catch (e: Throwable) {}
        try {
            StorageService.unpack(ctx, "model-pt", "model",
                { m -> modelo = m; estado = "pronto"; enviar("aoVozEstado", JSONObject.quote("pronto")) },
                { e -> estado = "erro"; enviar("aoVozEstado", JSONObject.quote("erro: " + (e.message ?: ""))) })
        } catch (e: Throwable) {
            estado = "erro"; enviar("aoVozEstado", JSONObject.quote("erro: " + (e.message ?: "")))
        }
        if (tts == null) {
            tts = TextToSpeech(ctx) { st ->
                if (st == TextToSpeech.SUCCESS) {
                    tts?.language = Locale("pt", "BR")
                    tts?.setSpeechRate(1.05f)
                    ttsPronto = true
                }
            }
        }
    }

    fun ouvir() {
        val m = modelo ?: run { preparar(); enviar("aoVozEstado", JSONObject.quote("carregando")); return }
        parar()
        try {
            val rec = Recognizer(m, 16000f)
            servico = SpeechService(rec, 16000f).also { s ->
                s.startListening(object : RecognitionListener {
                    override fun onPartialResult(h: String?) {
                        val t = texto(h, "partial"); if (t.isNotEmpty()) enviar("aoVozParcial", JSONObject.quote(t))
                    }
                    override fun onResult(h: String?) {
                        val t = texto(h, "text")
                        if (t.isNotEmpty()) { parar(); enviar("aoVozFinal", JSONObject.quote(t)) }
                    }
                    override fun onFinalResult(h: String?) {
                        val t = texto(h, "text"); parar(); enviar("aoVozFinal", JSONObject.quote(t))
                    }
                    override fun onError(e: Exception?) { parar(); enviar("aoVozEstado", JSONObject.quote("erro: " + (e?.message ?: ""))) }
                    override fun onTimeout() { parar(); enviar("aoVozFinal", JSONObject.quote("")) }
                }, 8000)
            }
            estado = "ouvindo"
            enviar("aoVozEstado", JSONObject.quote("ouvindo"))
        } catch (e: Throwable) {
            estado = "erro"; enviar("aoVozEstado", JSONObject.quote("erro: " + (e.message ?: "")))
        }
    }

    private fun texto(json: String?, campo: String): String =
        try { JSONObject(json ?: "{}").optString(campo, "").trim() } catch (e: Exception) { "" }

    fun parar() {
        try { servico?.stop(); servico?.shutdown() } catch (e: Throwable) {}
        servico = null
        if (estado == "ouvindo") estado = "pronto"
    }

    fun falar(t: String) {
        if (ttsPronto) tts?.speak(t, TextToSpeech.QUEUE_FLUSH, null, "resposta")
    }

    fun liberar() {
        parar()
        try { tts?.shutdown() } catch (e: Throwable) {}
        try { modelo?.close() } catch (e: Throwable) {}
    }
}
