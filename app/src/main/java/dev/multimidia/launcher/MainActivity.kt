package dev.multimidia.launcher

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ResolveInfo
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Rect
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.media.AudioManager
import android.media.MediaMetadata
import android.media.session.MediaController
import android.media.session.MediaSessionManager
import android.media.session.PlaybackState
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.provider.Settings
import android.util.Base64
import android.view.KeyEvent
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import kotlin.math.max

/**
 * Tela inicial (launcher) da central multimídia.
 * A interface é o HTML em assets/www; esta Activity entrega a ele:
 *  - apps instalados e atalhos para os apps de fábrica
 *  - GPS (velocidade, direção, altitude) e temperatura externa
 *  - música tocando (título, artista, capa) e controles
 *  - papel de parede personalizado e preferências
 */
class MainActivity : Activity() {

    private lateinit var web: WebView
    private lateinit var capa: android.view.View
    private fun mostrarCapa() { capa.animate().cancel(); capa.alpha = 1f; capa.visibility = android.view.View.VISIBLE }
    private fun esconderCapa() {
        if (capa.visibility != android.view.View.VISIBLE) return
        capa.animate().cancel()
        capa.animate().alpha(0f).setDuration(180).withEndAction { capa.visibility = android.view.View.GONE }.start()
    }
    private val main = Handler(Looper.getMainLooper())
    private val atalhosPrefs by lazy { getSharedPreferences("atalhos", Context.MODE_PRIVATE) }
    private val uiPrefs by lazy { getSharedPreferences("ui", Context.MODE_PRIVATE) }
    private var paginaPronta = false

    // ---------------------------------------------------------------- atalhos

    private data class Atalho(val titulo: String, val pacotes: List<String>, val palavras: List<String>)

    private val atalhos = mapOf(
        "carplay" to Atalho("CarPlay / Android Auto", emptyList(),
            listOf("carplay", "zlink", "carlink", "carbit", "autolink", "tlink", "espelh", "phonelink", "smartlink")),
        "camera" to Atalho("Câmera de ré", emptyList(),
            listOf("câmera", "camera", "avm", "reverse", "ré")),
        "radio" to Atalho("Rádio FM", emptyList(), listOf("rádio", "radio", " fm")),
        "bluetooth" to Atalho("Bluetooth / Telefone", emptyList(),
            listOf("bluetooth", "telefone", "phone", "discador")),
        "btmusic" to Atalho("Música Bluetooth", emptyList(),
            listOf("bt music", "música bt", "musica bt", "bluetooth music", "a2dp", "bluetooth")),
        "usb" to Atalho("Música USB", emptyList(), listOf("música", "musica", "music", "player", "usb")),
        "eq" to Atalho("Equalizador", emptyList(), listOf("equaliz", "dsp", "som", "áudio", "audio", "eq")),
        "carset" to Atalho("Ajustes do carro", emptyList(),
            listOf("veículo", "veiculo", "carro", "car setting", "canbus", "car info")),
        "spotify" to Atalho("Spotify", listOf("com.spotify.music"), listOf("spotify")),
        "waze" to Atalho("Waze", listOf("com.waze"), listOf("waze")),
        "maps" to Atalho("Google Maps", listOf("com.google.android.apps.maps"), listOf("maps")),
        "youtube" to Atalho("YouTube", listOf("com.google.android.youtube"), listOf("youtube")),
    )

    // ---------------------------------------------------------------- ciclo de vida

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        web = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#040506"))
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = true
            settings.mediaPlaybackRequiresUserGesture = false
            webViewClient = object : WebViewClient() {
                override fun onPageFinished(view: WebView?, url: String?) {
                    paginaPronta = true
                    ultimoGps?.let { enviarGps(it) }
                    ultimoClima?.let { js("aoClima", it) }
                    enviarMidia()
                }
            }
            webChromeClient = WebChromeClient()
            isLongClickable = false
            setOnLongClickListener { true }
            addJavascriptInterface(Ponte(), "Adak")
            loadUrl("file:///android_asset/www/index.html")
        }
        // capa preta nativa por cima de tudo: cobre a tela até a abertura estar desenhada
        capa = android.view.View(this).apply { setBackgroundColor(Color.BLACK); isClickable = true }
        setContentView(android.widget.FrameLayout(this).apply {
            setBackgroundColor(Color.BLACK)
            addView(web, android.widget.FrameLayout.LayoutParams(-1, -1))
            addView(capa, android.widget.FrameLayout.LayoutParams(-1, -1))
        })
        main.postDelayed({ esconderCapa() }, 5000)
        // ao ligar a tela, o Android mostraria a última "foto" do launcher; assim ele usa o fundo preto
        if (Build.VERSION.SDK_INT >= 33) try { setRecentsScreenshotEnabled(false) } catch (e: Exception) {}
        pedirLocalizacaoSeNecessario()
        main.postDelayed(relogioMidia, 1000)
        MidiaListener.aoMudar = { main.post { usarSessaoDaNotificacao(); enviarMidia() } }
        registrarMeta()
        registerReceiver(ouvinteTela, android.content.IntentFilter().apply {
            addAction(Intent.ACTION_SCREEN_ON); addAction(Intent.ACTION_SCREEN_OFF)
        })
        iniciarTts()
    }

    override fun onResume() {
        super.onResume()
        iniciarGps()
        conectarMidia()
        if (estadoVoz != "" && estadoVoz != "ok") reiniciarTts()
        js("aoVoltar", "null")
    }

    override fun onDestroy() {
        pararGps()
        desconectarMidia()
        try { unregisterReceiver(ouvinteMeta) } catch (e: Exception) {}
        MidiaListener.aoMudar = null
        try { tts?.shutdown() } catch (e: Exception) {}
        try { unregisterReceiver(ouvinteTela) } catch (e: Exception) {}
        super.onDestroy()
    }

    @Deprecated("Mantido para compatibilidade com Android 7–13")
    override fun onBackPressed() {
        web.evaluateJavascript("window.voltar && voltar()", null)
    }

    override fun onNewIntent(intent: Intent?) {
        super.onNewIntent(intent)
        web.evaluateJavascript("window.voltar && voltar(true)", null)
    }

    /** Chama window.<fn>(arg) na página, se ela já carregou. arg já vem em JSON. */
    private fun js(fn: String, arg: String) {
        if (!paginaPronta) return
        main.post { web.evaluateJavascript("window.$fn && $fn($arg)", null) }
    }

    // ---------------------------------------------------------------- apps

    private fun appsInstalados(): List<ResolveInfo> {
        val i = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        return packageManager.queryIntentActivities(i, 0)
            .filter { it.activityInfo.packageName != packageName }
            .sortedBy { it.loadLabel(packageManager).toString().lowercase() }
    }

    private fun instalado(pkg: String) = packageManager.getLaunchIntentForPackage(pkg) != null

    private fun abrirPacote(pkg: String): Boolean {
        val i = packageManager.getLaunchIntentForPackage(pkg) ?: return false
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED)
        return try { startActivity(i); true } catch (e: Exception) { false }
    }

    private fun paraBase64(bmp: Bitmap, png: Boolean, qualidade: Int = 85): String {
        val out = ByteArrayOutputStream()
        bmp.compress(if (png) Bitmap.CompressFormat.PNG else Bitmap.CompressFormat.JPEG, qualidade, out)
        val mime = if (png) "image/png" else "image/jpeg"
        return "data:$mime;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
    }

    private fun iconeBase64(info: ResolveInfo): String {
        val d = info.loadIcon(packageManager)
        val bmp = Bitmap.createBitmap(96, 96, Bitmap.Config.ARGB_8888)
        d.setBounds(0, 0, 96, 96)
        d.draw(Canvas(bmp))
        return paraBase64(bmp, png = true)
    }

    private fun abrirAtalho(chave: String) {
        if (chave == "settings") {
            startActivity(Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            return
        }
        val a = atalhos[chave] ?: return
        if (chave in setOf("btmusic", "usb", "spotify", "radio")) {
            uiPrefs.edit().putString("fonteMidia", chave).apply()
        }
        atalhosPrefs.getString(chave, null)?.let { if (instalado(it) && abrirPacote(it)) return }
        a.pacotes.firstOrNull { instalado(it) }?.let { if (abrirPacote(it)) return }
        val todos = appsInstalados()
        val achados = todos.filter { r ->
            val nome = " " + r.loadLabel(packageManager).toString().lowercase()
            val pkg = r.activityInfo.packageName.lowercase()
            a.palavras.any { p -> nome.contains(p) || pkg.contains(p.trim()) }
        }
        if (achados.size == 1) {
            val pkg = achados[0].activityInfo.packageName
            atalhosPrefs.edit().putString(chave, pkg).apply()
            abrirPacote(pkg)
            return
        }
        escolherApp(chave, achados + (todos - achados.toSet()))
    }

    private fun escolherApp(chave: String, lista: List<ResolveInfo> = appsInstalados()) {
        val titulo = atalhos[chave]?.titulo ?: return
        val nomes = lista.map { it.loadLabel(packageManager).toString() }.toTypedArray()
        AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
            .setTitle("Qual app abre \"$titulo\"?")
            .setItems(nomes) { _, idx ->
                val pkg = lista[idx].activityInfo.packageName
                atalhosPrefs.edit().putString(chave, pkg).apply()
                Toast.makeText(this, "$titulo → ${nomes[idx]}", Toast.LENGTH_SHORT).show()
                abrirPacote(pkg)
            }
            .setNegativeButton("Cancelar", null)
            .show()
    }

    // ---------------------------------------------------------------- GPS e clima

    private val lm by lazy { getSystemService(Context.LOCATION_SERVICE) as LocationManager }
    private var gpsAtivo = false
    private var ultimoGps: Location? = null
    private var ultimoClima: String? = null
    private var climaEm = 0L
    private var climaLocal: Location? = null

    private fun temLocalizacao() =
        Build.VERSION.SDK_INT < 23 ||
            checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED

    private fun pedirLocalizacaoSeNecessario() {
        if (!temLocalizacao() && Build.VERSION.SDK_INT >= 23) {
            requestPermissions(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION,
                Manifest.permission.ACCESS_COARSE_LOCATION), 1)
        }
    }

    override fun onRequestPermissionsResult(code: Int, perms: Array<out String>, res: IntArray) {
        super.onRequestPermissionsResult(code, perms, res)
        if (code == 1) iniciarGps()
        if (code == 3 && res.isNotEmpty() && res[0] == PackageManager.PERMISSION_GRANTED) js("aoPermissaoAudio", "null")
    }

    // ---- músicas do aparelho e do pendrive, para a trilha da abertura (a central não tem seletor de arquivos)
    private fun permissaoAudio() =
        if (Build.VERSION.SDK_INT >= 33) "android.permission.READ_MEDIA_AUDIO" else Manifest.permission.READ_EXTERNAL_STORAGE

    private val EXT_AUDIO = setOf("mp3", "m4a", "aac", "ogg", "wav", "flac", "opus", "wma")

    private fun listarAudios(): String {
        if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(permissaoAudio()) != PackageManager.PERMISSION_GRANTED) {
            main.post { requestPermissions(arrayOf(permissaoAudio()), 3) }
            return "sem-permissao"
        }
        val achados = LinkedHashMap<String, File>()
        // 1) o que o Android já catalogou
        try {
            @Suppress("DEPRECATION")
            contentResolver.query(android.provider.MediaStore.Audio.Media.EXTERNAL_CONTENT_URI,
                arrayOf(android.provider.MediaStore.Audio.Media.DATA), null, null,
                android.provider.MediaStore.Audio.Media.DATE_ADDED + " DESC")?.use { c ->
                while (c.moveToNext() && achados.size < 400) {
                    val f = File(c.getString(0) ?: continue)
                    if (f.exists()) achados[f.absolutePath] = f
                }
            }
        } catch (e: Exception) {}
        // 2) procura nas pastas (memória interna, cartão e pendrive)
        val raizes = mutableListOf(android.os.Environment.getExternalStorageDirectory())
        try { File("/storage").listFiles()?.filter { it.isDirectory && it.canRead() && it.name != "emulated" && it.name != "self" }?.let { raizes.addAll(it) } } catch (e: Exception) {}
        fun varrer(d: File, nivel: Int) {
            if (nivel > 4 || achados.size >= 400) return
            val itens = try { d.listFiles() } catch (e: Exception) { null } ?: return
            for (f in itens) {
                if (f.name.startsWith(".") || f.name == "Android") continue
                if (f.isDirectory) varrer(f, nivel + 1)
                else if (f.extension.lowercase() in EXT_AUDIO && f.length() > 50_000) achados[f.absolutePath] = f
            }
        }
        for (r in raizes) varrer(r, 0)
        val raizTxt = android.os.Environment.getExternalStorageDirectory().absolutePath
        val arr = JSONArray()
        achados.values.sortedByDescending { it.lastModified() }.forEach { f ->
            arr.put(JSONObject().put("nome", f.nameWithoutExtension).put("caminho", f.absolutePath)
                .put("pasta", (f.parentFile?.absolutePath ?: "").removePrefix(raizTxt).trimStart('/').ifEmpty { "Memória interna" }))
        }
        return arr.toString()
    }

    private var trilhaPlayer: android.media.MediaPlayer? = null
    private fun tocarTrilha(inicioMs: Int) {
        pararTrilha()
        if (!arquivoTrilha.exists()) return
        try {
            trilhaPlayer = android.media.MediaPlayer().apply {
                setAudioAttributes(android.media.AudioAttributes.Builder()
                    .setUsage(android.media.AudioAttributes.USAGE_MEDIA)
                    .setContentType(android.media.AudioAttributes.CONTENT_TYPE_MUSIC).build())
                setDataSource(arquivoTrilha.absolutePath)
                setVolume(0.9f, 0.9f)
                setOnCompletionListener { pararTrilha() }
                prepare()
                if (inicioMs > 0) seekTo(inicioMs)
                start()
            }
        } catch (e: Exception) { pararTrilha() }
    }
    private fun pararTrilha() {
        try { trilhaPlayer?.release() } catch (e: Exception) {}
        trilhaPlayer = null
    }

    private fun usarAudio(caminho: String) {
        Thread {
            val f = File(caminho)
            val ok = try {
                val tmp = File(filesDir, "trilha.tmp")
                f.inputStream().use { inp -> tmp.outputStream().use { inp.copyTo(it) } }
                tmp.length() > 0 && tmp.renameTo(arquivoTrilha)
            } catch (e: Exception) { false }
            main.post {
                if (ok) {
                    uiPrefs.edit().putString("nomeTrilha", f.nameWithoutExtension).apply()
                    js("aoTrilhaPersonalizada", JSONObject.quote(f.nameWithoutExtension))
                } else Toast.makeText(this, "Não foi possível usar essa música", Toast.LENGTH_LONG).show()
            }
        }.start()
    }

    // Os quatro métodos são implementados: no Android < 11 eles não têm padrão.
    private val ouvinteGps = object : LocationListener {
        override fun onLocationChanged(loc: Location) {
            if (loc.provider == LocationManager.NETWORK_PROVIDER &&
                ultimoGps?.provider == LocationManager.GPS_PROVIDER &&
                loc.time - (ultimoGps?.time ?: 0) < 10_000) return // GPS manda
            ultimoGps = loc
            enviarGps(loc)
            talvezBuscarClima(loc)
        }
        @Deprecated("API antiga") override fun onStatusChanged(p: String?, s: Int, e: Bundle?) {}
        override fun onProviderEnabled(p: String) {}
        override fun onProviderDisabled(p: String) {}
    }

    @SuppressLint("MissingPermission")
    private fun iniciarGps() {
        if (gpsAtivo || !temLocalizacao()) return
        try {
            if (lm.allProviders.contains(LocationManager.GPS_PROVIDER))
                lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000L, 0f, ouvinteGps, Looper.getMainLooper())
            if (lm.allProviders.contains(LocationManager.NETWORK_PROVIDER))
                lm.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 60_000L, 50f, ouvinteGps, Looper.getMainLooper())
            gpsAtivo = true
            (lm.getLastKnownLocation(LocationManager.GPS_PROVIDER)
                ?: lm.getLastKnownLocation(LocationManager.NETWORK_PROVIDER))?.let { talvezBuscarClima(it) }
        } catch (e: Exception) { /* central sem GPS ou permissão negada */ }
    }

    private fun pararGps() {
        try { lm.removeUpdates(ouvinteGps) } catch (e: Exception) {}
        gpsAtivo = false
    }

    private fun enviarGps(loc: Location) {
        val idade = (SystemClock.elapsedRealtimeNanos() - loc.elapsedRealtimeNanos) / 1_000_000_000.0
        val o = JSONObject()
            .put("kmh", if (loc.hasSpeed() && idade < 5) loc.speed * 3.6 else 0.0)
            .put("rumo", if (loc.hasBearing()) loc.bearing.toDouble() else JSONObject.NULL)
            .put("alt", if (loc.hasAltitude()) loc.altitude else JSONObject.NULL)
            .put("precisao", if (loc.hasAccuracy()) loc.accuracy.toDouble() else JSONObject.NULL)
            .put("fonte", loc.provider ?: "")
        js("aoGps", o.toString())
    }

    private fun talvezBuscarClima(loc: Location) {
        val agora = System.currentTimeMillis()
        val longe = climaLocal?.let { it.distanceTo(loc) > 10_000 } ?: true
        if (agora - climaEm < 15 * 60_000 && !longe) return
        climaEm = agora
        climaLocal = loc
        Thread {
            try {
                val url = URL("https://api.open-meteo.com/v1/forecast?latitude=%.3f&longitude=%.3f&current=temperature_2m,weather_code&timezone=auto"
                    .format(java.util.Locale.US, loc.latitude, loc.longitude))
                val c = url.openConnection() as HttpURLConnection
                c.connectTimeout = 8000; c.readTimeout = 8000
                val txt = c.inputStream.bufferedReader().use { it.readText() }
                c.disconnect()
                val cur = JSONObject(txt).getJSONObject("current")
                val o = JSONObject()
                    .put("temp", cur.getDouble("temperature_2m"))
                    .put("codigo", cur.optInt("weather_code", -1))
                ultimoClima = o.toString()
                js("aoClima", ultimoClima!!)
            } catch (e: Exception) {
                climaEm = 0 // sem internet: tenta de novo na próxima posição
            }
        }.start()
    }

    // ---------------------------------------------------------------- música tocando

    private val msm by lazy { getSystemService(Context.MEDIA_SESSION_SERVICE) as MediaSessionManager }
    private val componente by lazy { ComponentName(this, MidiaListener::class.java) }
    private var controle: MediaController? = null
    private var capaId = -1
    private var capaB64 = ""
    private var midiaConectada = false
    // voz de boas-vindas (TextToSpeech do Android, funciona offline se a voz pt-BR estiver instalada)
    private var tts: android.speech.tts.TextToSpeech? = null
    private var ttsPronto = false
    private var falaPendente: String? = null
    private var estadoVoz = ""
    private val MOTOR_GOOGLE = "com.google.android.tts"
    private fun temPacote(p: String) = try { packageManager.getPackageInfo(p, 0); true } catch (e: Exception) { false }

    /** Usa o motor de voz do Google direto (a central não tem a tela "Saída de texto para fala"). */
    private fun iniciarTts() {
        if (tts != null) return
        val ouvinte = android.speech.tts.TextToSpeech.OnInitListener { st ->
            if (st == android.speech.tts.TextToSpeech.SUCCESS) {
                val r = tts?.setLanguage(java.util.Locale("pt", "BR")) ?: android.speech.tts.TextToSpeech.LANG_NOT_SUPPORTED
                estadoVoz = if (r == android.speech.tts.TextToSpeech.LANG_MISSING_DATA || r == android.speech.tts.TextToSpeech.LANG_NOT_SUPPORTED) "sem-dados" else "ok"
                tts?.setSpeechRate(0.98f)
                ttsPronto = estadoVoz == "ok"
                falaPendente = null
                if (ttsPronto) textoParaGravar?.let { main.postDelayed({ gravarSaudacao(it) }, 4000) }
            } else { estadoVoz = "sem-motor"; ttsPronto = false }
        }
        tts = try {
            if (temPacote(MOTOR_GOOGLE)) android.speech.tts.TextToSpeech(this, ouvinte, MOTOR_GOOGLE)
            else android.speech.tts.TextToSpeech(this, ouvinte)
        } catch (e: Exception) { estadoVoz = "sem-motor"; null }
    }

    /** Recomeça a voz (ex.: depois de instalar o motor ou baixar o português). */
    private fun reiniciarTts() {
        try { tts?.shutdown() } catch (e: Exception) {}
        tts = null; ttsPronto = false; estadoVoz = ""
        iniciarTts()
    }

    private fun configurarVoz() {
        val tentativas = mutableListOf<Intent>()
        if (temPacote(MOTOR_GOOGLE)) {
            tentativas.add(Intent(android.speech.tts.TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA).setPackage(MOTOR_GOOGLE))
            tentativas.add(Intent("com.android.settings.TTS_SETTINGS"))
        } else {
            tentativas.add(Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=$MOTOR_GOOGLE")))
            tentativas.add(Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=$MOTOR_GOOGLE")))
        }
        for (i in tentativas) {
            try { startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return } catch (e: Exception) {}
        }
        Toast.makeText(this, "Não foi possível abrir as opções de voz", Toast.LENGTH_LONG).show()
    }

    // ---- saudação gravada: a voz é gerada uma vez e guardada, para tocar na hora certa logo que a central liga
    private val arquivoSaudacao by lazy { File(filesDir, "saudacao.wav") }
    private var textoParaGravar: String? = null
    private fun saudacaoPronta(t: String) = arquivoSaudacao.exists() && arquivoSaudacao.length() > 1000 &&
        uiPrefs.getString("saudacaoTxt", "") == t
    private fun gravarSaudacao(t: String) {
        if (!ttsPronto) { textoParaGravar = t; return }
        if (saudacaoPronta(t)) return
        val tmp = File(filesDir, "saudacao.tmp.wav")
        tts?.setOnUtteranceProgressListener(object : android.speech.tts.UtteranceProgressListener() {
            override fun onStart(id: String?) {}
            override fun onError(id: String?) {}
            override fun onDone(id: String?) {
                if (id == "gravar" && tmp.length() > 1000 && tmp.renameTo(arquivoSaudacao))
                    uiPrefs.edit().putString("saudacaoTxt", t).apply()
            }
        })
        try { tts?.synthesizeToFile(t, android.os.Bundle(), tmp, "gravar") } catch (e: Exception) {}
    }

    private var playerSaudacao: android.media.MediaPlayer? = null

    /** Toca a saudação gravada pelo próprio Android (não pelo navegador interno). Se falhar, fala ao vivo. */
    private fun tocarSaudacao(t: String): Boolean {
        if (saudacaoPronta(t)) {
            try {
                playerSaudacao?.release()
                playerSaudacao = android.media.MediaPlayer().apply {
                    setAudioAttributes(android.media.AudioAttributes.Builder()
                        .setUsage(android.media.AudioAttributes.USAGE_MEDIA)
                        .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SPEECH).build())
                    setDataSource(arquivoSaudacao.absolutePath)
                    setVolume(1f, 1f)
                    setOnCompletionListener { it.release(); if (playerSaudacao === it) playerSaudacao = null }
                    setOnErrorListener { mp, _, _ ->
                        mp.release(); playerSaudacao = null
                        arquivoSaudacao.delete(); falarAoVivo(t); true
                    }
                    prepare(); start()
                }
                return true
            } catch (e: Exception) {
                arquivoSaudacao.delete()
            }
        }
        return falarAoVivo(t)
    }

    private fun falarAoVivo(t: String): Boolean {
        if (!ttsPronto) { falar(t); return false }
        val r = try { tts?.speak(t, android.speech.tts.TextToSpeech.QUEUE_FLUSH, null, "boasvindas") } catch (e: Exception) { null }
        if (r != android.speech.tts.TextToSpeech.SUCCESS) { reiniciarTts(); textoParaGravar = t; return false }
        main.postDelayed({ gravarSaudacao(t) }, 6000)
        return true
    }

    private fun falar(t: String) {
        // se a voz ainda não carregou, não fala atrasado no meio da música: só prepara para a próxima vez
        if (!ttsPronto) { textoParaGravar = t; if (estadoVoz != "") reiniciarTts() else iniciarTts(); return }
        tts?.speak(t, android.speech.tts.TextToSpeech.QUEUE_FLUSH, null, "boasvindas")
    }

    // abertura: toca de novo quando a tela volta depois de um tempo apagada (ignição)
    private var telaApagouEm = 0L
    private val ouvinteTela = object : android.content.BroadcastReceiver() {
        override fun onReceive(c: Context?, i: Intent?) {
            when (i?.action) {
                Intent.ACTION_SCREEN_OFF -> { telaApagouEm = System.currentTimeMillis(); mostrarCapa(); js("prepararAbertura", "null") }
                Intent.ACTION_SCREEN_ON -> {
                    mostrarCapa()
                    if (telaApagouEm > 0 && System.currentTimeMillis() - telaApagouEm > 120_000) {
                        js("prepararAbertura", "null")
                        main.postDelayed({ js("abertura", "null") }, 1500)
                    } else js("cancelarAbertura", "null")
                    main.postDelayed({ esconderCapa() }, 4000)   // garantia, caso a página não avise
                }
            }
        }
    }
    private val relogioMidia = object : Runnable {
        override fun run() {
            if (controle?.playbackState?.state == PlaybackState.STATE_PLAYING) enviarMidia()
            main.postDelayed(this, 1000)
        }
    }

    // ---- apps que avisam a música por broadcast (players antigos/de fábrica)
    private data class Meta(val titulo: String, val artista: String, val tocando: Boolean?, val pacote: String, val quando: Long)
    private var meta: Meta? = null
    private val acoesMeta = listOf("com.android.music.metachanged", "com.android.music.playstatechanged",
        "com.android.music.playbackcomplete", "com.spotify.music.metadatachanged", "com.spotify.music.playbackstatechanged",
        "com.miui.player.metachanged", "com.htc.music.metachanged", "com.sec.android.app.music.metachanged",
        "com.android.bluetooth.music.metachanged", "com.android.bluetooth.a2dpsink.metachanged",
        "com.nwd.action.ACTION_MUSIC_ID3", "com.syu.music.metachanged", "com.android.mediacenter.metachanged")
    private val ouvinteMeta = object : android.content.BroadcastReceiver() {
        override fun onReceive(c: Context?, i: Intent?) {
            val ex = i?.extras ?: return
            fun txt(vararg k: String) = k.firstNotNullOfOrNull { ex.get(it)?.toString()?.takeIf { v -> v.isNotBlank() } } ?: ""
            val titulo = txt("track", "title", "TITLE", "name", "musicName")
            val artista = txt("artist", "ARTIST", "singer", "artistName")
            val tocando = if (ex.containsKey("playing")) ex.getBoolean("playing")
                else if (ex.containsKey("isPlaying")) ex.getBoolean("isPlaying") else null
            val antes = meta
            meta = Meta(titulo.ifEmpty { antes?.titulo ?: "" }, artista.ifEmpty { antes?.artista ?: "" },
                tocando ?: antes?.tocando, i.action?.substringBeforeLast('.') ?: "", System.currentTimeMillis())
            enviarMidia()
        }
    }
    private fun registrarMeta() {
        val f = android.content.IntentFilter(); acoesMeta.forEach { f.addAction(it) }
        try {
            if (Build.VERSION.SDK_INT >= 33) registerReceiver(ouvinteMeta, f, Context.RECEIVER_EXPORTED)
            else registerReceiver(ouvinteMeta, f)
        } catch (e: Exception) {}
    }

    /** Se a notificação do app de fábrica traz uma MediaSession, passa a controlar por ela. */
    private fun usarSessaoDaNotificacao() {
        val tk = MidiaListener.atual?.sessao ?: return
        if (controle?.sessionToken == tk) return
        if (controle?.playbackState?.state == PlaybackState.STATE_PLAYING) return
        try {
            controle?.unregisterCallback(ouvinteControle)
            controle = MediaController(this, tk).also { it.registerCallback(ouvinteControle, main) }
        } catch (e: Exception) {}
    }

    private fun temAcessoMidia(): Boolean {
        val lista = Settings.Secure.getString(contentResolver, "enabled_notification_listeners") ?: return false
        return lista.contains(packageName)
    }

    private val ouvinteSessoes = MediaSessionManager.OnActiveSessionsChangedListener { lista ->
        escolherSessao(lista ?: emptyList())
    }

    private val ouvinteControle = object : MediaController.Callback() {
        override fun onMetadataChanged(metadata: MediaMetadata?) = enviarMidia()
        override fun onPlaybackStateChanged(state: PlaybackState?) {
            // se outra sessão começou a tocar, troca para ela
            try { escolherSessao(msm.getActiveSessions(componente)) } catch (e: Exception) {}
            enviarMidia()
        }
        override fun onSessionDestroyed() {
            controle = null
            enviarMidia()
        }
    }

    private fun conectarMidia() {
        if (!temAcessoMidia()) { enviarMidia(); return }
        try {
            if (!midiaConectada) {
                msm.addOnActiveSessionsChangedListener(ouvinteSessoes, componente, main)
                midiaConectada = true
            }
            escolherSessao(msm.getActiveSessions(componente))
        } catch (e: SecurityException) { midiaConectada = false }
    }

    private fun desconectarMidia() {
        try { msm.removeOnActiveSessionsChangedListener(ouvinteSessoes) } catch (e: Exception) {}
        controle?.unregisterCallback(ouvinteControle)
        controle = null
        midiaConectada = false
    }

    private fun escolherSessao(todas: List<MediaController>) {
        val lista = todas.filter { it.packageName != packageName }
        val tocando = lista.firstOrNull { it.playbackState?.state == PlaybackState.STATE_PLAYING }
        val nova = tocando ?: controle?.takeIf { c -> lista.any { it.sessionToken == c.sessionToken } } ?: lista.firstOrNull()
        if (nova?.sessionToken != controle?.sessionToken) {
            controle?.unregisterCallback(ouvinteControle)
            controle = nova
            controle?.registerCallback(ouvinteControle, main)
        }
        enviarMidia()
    }

    private var capaNotifDe = -1
    private fun capaB64De(b: Bitmap?, ehNotif: Boolean): String {
        if (b == null) { if (!ehNotif) capaId = -1 else capaNotifDe = -1; return "" }
        val h = System.identityHashCode(b)
        if (h == (if (ehNotif) capaNotifDe else capaId)) return capaB64
        if (ehNotif) { capaNotifDe = h; capaId = -1 } else { capaId = h; capaNotifDe = -1 }
        val lado = 320
        capaB64 = paraBase64(Bitmap.createScaledBitmap(b, lado, max(1, lado * b.height / max(1, b.width)), true), png = false, qualidade = 82)
        return capaB64
    }

    private fun nomeApp(pkg: String) = try {
        packageManager.getApplicationLabel(packageManager.getApplicationInfo(pkg, 0)).toString()
    } catch (e: Exception) { "" }

    private fun enviarMidia() {
        val o = JSONObject().put("acesso", temAcessoMidia())
        val c = controle
        val n = MidiaListener.atual
        val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
        val cTocando = c?.playbackState?.state == PlaybackState.STATE_PLAYING
        val cTemTitulo = !(c?.metadata?.getString(MediaMetadata.METADATA_KEY_TITLE).isNullOrBlank())
        if (c != null && (cTocando || (cTemTitulo && n == null))) {
            val md = c.metadata
            val st = c.playbackState
            val titulo = md?.getString(MediaMetadata.METADATA_KEY_DISPLAY_TITLE)
                ?: md?.getString(MediaMetadata.METADATA_KEY_TITLE) ?: n?.titulo ?: ""
            val artista = md?.getString(MediaMetadata.METADATA_KEY_ARTIST)
                ?: md?.getString(MediaMetadata.METADATA_KEY_ALBUM_ARTIST)
                ?: md?.getString(MediaMetadata.METADATA_KEY_DISPLAY_SUBTITLE) ?: n?.artista ?: ""
            val capa = md?.getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART)
                ?: md?.getBitmap(MediaMetadata.METADATA_KEY_ART)
                ?: md?.getBitmap(MediaMetadata.METADATA_KEY_DISPLAY_ICON)
            var pos = st?.position ?: 0L
            if (st != null && st.state == PlaybackState.STATE_PLAYING && st.lastPositionUpdateTime > 0) {
                pos += ((SystemClock.elapsedRealtime() - st.lastPositionUpdateTime) * st.playbackSpeed).toLong()
            }
            o.put("titulo", titulo).put("artista", artista).put("app", nomeApp(c.packageName)).put("capa", capaB64De(capa, false))
                .put("tocando", cTocando).put("pos", pos)
                .put("dur", md?.getLong(MediaMetadata.METADATA_KEY_DURATION) ?: 0L)
        } else if (n != null) {
            o.put("titulo", n.titulo).put("artista", n.artista).put("app", nomeApp(n.pacote)).put("capa", capaB64De(n.capa, true))
                .put("tocando", am.isMusicActive).put("pos", 0).put("dur", 0)
        } else meta?.let { m ->
            o.put("titulo", m.titulo).put("artista", m.artista).put("app", "").put("capa", "")
                .put("tocando", m.tocando ?: am.isMusicActive).put("pos", 0).put("dur", 0)
        }
        js("aoMidia", o.toString())
    }

    private fun teclaMidia(codigo: Int) {
        val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
        val t = SystemClock.uptimeMillis()
        am.dispatchMediaKeyEvent(KeyEvent(t, t, KeyEvent.ACTION_DOWN, codigo, 0))
        am.dispatchMediaKeyEvent(KeyEvent(t, t, KeyEvent.ACTION_UP, codigo, 0))
    }

    private val TECLAS = mapOf("play" to KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE,
        "proxima" to KeyEvent.KEYCODE_MEDIA_NEXT, "anterior" to KeyEvent.KEYCODE_MEDIA_PREVIOUS)

    /** Manda o botão direto ao app de fábrica (Música BT, Música...), que costuma ouvir MEDIA_BUTTON. */
    private var ultimaRota = ""

    /** Pacotes que provavelmente tocam música na central (o escolhido como fonte primeiro). */
    private fun pacotesDeMusica(): List<String> {
        val lista = mutableListOf<String>()
        val chave = uiPrefs.getString("fonteMidia", "") ?: ""
        atalhosPrefs.getString(chave, null)?.let { lista.add(it) }
        for (k in listOf("btmusic", "usb")) atalhosPrefs.getString(k, null)?.let { if (it !in lista) lista.add(it) }
        val chaves = listOf("música", "musica", "music", "bt", "bluetooth", "player", "media", "mídia")
        for (r in appsInstalados()) {
            val nome = r.loadLabel(packageManager).toString().lowercase()
            val pkg = r.activityInfo.packageName
            if (pkg !in lista && chaves.any { nome.contains(it) || pkg.lowercase().contains(it) }) lista.add(pkg)
        }
        return lista.take(8)
    }

    /** Manda o botão direto aos apps de fábrica (Música BT, Música...), pelos caminhos que esses apps costumam ouvir. */
    private fun botaoParaApp(codigo: Int) {
        val t = SystemClock.uptimeMillis()
        val comando = when (codigo) {
            KeyEvent.KEYCODE_MEDIA_NEXT -> "next"; KeyEvent.KEYCODE_MEDIA_PREVIOUS -> "previous"; else -> "togglepause"
        }
        val alvos = pacotesDeMusica()
        for (pkg in alvos) {
            val receptores = try {
                packageManager.queryBroadcastReceivers(Intent(Intent.ACTION_MEDIA_BUTTON).setPackage(pkg), 0)
            } catch (e: Exception) { emptyList() }
            for (acaoTecla in intArrayOf(KeyEvent.ACTION_DOWN, KeyEvent.ACTION_UP)) {
                val ev = KeyEvent(t, t, acaoTecla, codigo, 0)
                if (receptores.isEmpty()) {
                    try { sendBroadcast(Intent(Intent.ACTION_MEDIA_BUTTON).setPackage(pkg).putExtra(Intent.EXTRA_KEY_EVENT, ev)) } catch (e: Exception) {}
                } else for (r in receptores) {
                    try {
                        sendBroadcast(Intent(Intent.ACTION_MEDIA_BUTTON)
                            .setComponent(ComponentName(r.activityInfo.packageName, r.activityInfo.name))
                            .putExtra(Intent.EXTRA_KEY_EVENT, ev))
                    } catch (e: Exception) {}
                }
            }
            // players baseados no player do Android antigo
            try { sendBroadcast(Intent("com.android.music.musicservicecommand").setPackage(pkg).putExtra("command", comando)) } catch (e: Exception) {}
        }
        try { sendBroadcast(Intent("com.android.music.musicservicecommand").putExtra("command", comando)) } catch (e: Exception) {}
        try { sendBroadcast(Intent("com.android.music.musicservicecommand.$comando")) } catch (e: Exception) {}
        ultimaRota = "tecla+broadcast → " + alvos.joinToString(", ")
    }

    private val PALAVRAS = mapOf(
        "play" to listOf("play", "paus", "tocar", "reproduz", "播放", "暂停"),
        "proxima" to listOf("next", "próx", "prox", "seguinte", "avan", "下一"),
        "anterior" to listOf("prev", "anterior", "volt", "back", "上一"))

    /** Aperta o botão da notificação do app de fábrica. */
    private fun acaoDaNotificacao(acao: String): Boolean {
        val acs = MidiaListener.atual?.acoes ?: return false
        if (acs.isEmpty()) return false
        val chaves = PALAVRAS[acao] ?: return false
        var alvo = acs.firstOrNull { (t, _) -> val l = t.lowercase(); chaves.any { l.contains(it) } }?.second
        if (alvo == null) {
            val idx = when {
                acs.size >= 5 -> mapOf("anterior" to 1, "play" to 2, "proxima" to 3)
                acs.size >= 3 -> mapOf("anterior" to 0, "play" to 1, "proxima" to 2)
                acs.size == 2 -> mapOf("play" to 0, "proxima" to 1)
                else -> mapOf("play" to 0)
            }[acao] ?: return false
            alvo = acs.getOrNull(idx)?.second
        }
        return try { alvo?.send(); alvo != null } catch (e: Exception) { false }
    }

    private fun comandoMidia(acao: String) {
        val c = controle
        val n = MidiaListener.atual
        val musicaAtiva = (getSystemService(Context.AUDIO_SERVICE) as AudioManager).isMusicActive
        // se algo toca e não é a sessão conhecida (ex.: Música BT de fábrica), a sessão antiga não manda
        val cServe = c != null && (c.playbackState?.state == PlaybackState.STATE_PLAYING ||
            c.packageName == n?.pacote || (n == null && !musicaAtiva))
        if (cServe && c != null) {
            ultimaRota = "sessão de mídia: " + c.packageName
            val t = c.transportControls
            when (acao) {
                "play" -> if (c.playbackState?.state == PlaybackState.STATE_PLAYING) t.pause() else t.play()
                "proxima" -> t.skipToNext()
                "anterior" -> t.skipToPrevious()
            }
        } else if (acaoDaNotificacao(acao)) {
            ultimaRota = "botão da notificação: " + (MidiaListener.atual?.pacote ?: "")
        } else {
            val k = TECLAS[acao] ?: return
            teclaMidia(k)
            botaoParaApp(k)
        }
        main.postDelayed({ enviarMidia() }, 600)
        main.postDelayed({ enviarMidia() }, 1600)
    }


    // ---------------------------------------------------------------- papel de parede

    private val arquivoPapel by lazy { File(filesDir, "papel.jpg") }

    private fun escolherImagem() {
        val i = Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*")
        try { startActivityForResult(i, 7) } catch (e: Exception) {
            try { startActivityForResult(Intent(Intent.ACTION_GET_CONTENT).setType("image/*"), 7) }
            catch (e2: Exception) { Toast.makeText(this, "Nenhum app de arquivos encontrado", Toast.LENGTH_LONG).show() }
        }
    }

    private val arquivoTrilha by lazy { File(filesDir, "trilha.audio") }

    private fun escolherAudio() {
        val i = Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("audio/*")
        try { startActivityForResult(i, 8) } catch (e: Exception) {
            try { startActivityForResult(Intent(Intent.ACTION_GET_CONTENT).setType("audio/*"), 8) }
            catch (e2: Exception) { Toast.makeText(this, "Nenhum app de arquivos encontrado", Toast.LENGTH_LONG).show() }
        }
    }

    private fun nomeDoArquivo(uri: Uri): String = try {
        contentResolver.query(uri, arrayOf(android.provider.OpenableColumns.DISPLAY_NAME), null, null, null)?.use {
            if (it.moveToFirst()) it.getString(0) else null
        } ?: (uri.lastPathSegment ?: "Música")
    } catch (e: Exception) { uri.lastPathSegment ?: "Música" }

    override fun onActivityResult(code: Int, result: Int, data: Intent?) {
        super.onActivityResult(code, result, data)
        val uri = data?.data
        if (code == 8 && result == RESULT_OK && uri != null) {
            Thread {
                val ok = try {
                    val tmp = File(filesDir, "trilha.tmp")
                    contentResolver.openInputStream(uri)?.use { inp -> tmp.outputStream().use { inp.copyTo(it) } }
                    tmp.length() > 0 && tmp.renameTo(arquivoTrilha)
                } catch (e: Exception) { false }
                val nome = nomeDoArquivo(uri).substringBeforeLast('.')
                main.post {
                    if (ok) {
                        uiPrefs.edit().putString("nomeTrilha", nome).apply()
                        js("aoTrilhaPersonalizada", JSONObject.quote(nome))
                    } else Toast.makeText(this, "Não foi possível usar essa música", Toast.LENGTH_LONG).show()
                }
            }.start()
            return
        }
        if (code != 7 || result != RESULT_OK || uri == null) return
        Thread {
            val ok = salvarPapel(uri)
            main.post {
                if (ok) {
                    uiPrefs.edit().putString("papel", "personalizado").apply()
                    js("aoPapelPersonalizado", JSONObject.quote(lerPapelBase64()))
                } else Toast.makeText(this, "Não foi possível usar essa imagem", Toast.LENGTH_LONG).show()
            }
        }.start()
    }

    /** Recorta no centro em 16:9 e salva 1280×720. */
    private fun salvarPapel(uri: Uri): Boolean = try {
        val opt = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, opt) }
        var amostra = 1
        while (opt.outWidth / (amostra * 2) >= 1280 && opt.outHeight / (amostra * 2) >= 720) amostra *= 2
        val bmp = contentResolver.openInputStream(uri)?.use {
            BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = amostra })
        } ?: throw IllegalStateException()
        val alvo = 16f / 9f
        val (w, h) = if (bmp.width.toFloat() / bmp.height > alvo)
            Pair((bmp.height * alvo).toInt(), bmp.height) else Pair(bmp.width, (bmp.width / alvo).toInt())
        val src = Rect((bmp.width - w) / 2, (bmp.height - h) / 2, (bmp.width + w) / 2, (bmp.height + h) / 2)
        val out = Bitmap.createBitmap(1280, 720, Bitmap.Config.RGB_565)
        Canvas(out).drawBitmap(bmp, src, Rect(0, 0, 1280, 720), null)
        arquivoPapel.outputStream().use { out.compress(Bitmap.CompressFormat.JPEG, 86, it) }
        true
    } catch (e: Exception) { false }

    private fun lerPapelBase64(): String =
        if (arquivoPapel.exists())
            "data:image/jpeg;base64," + Base64.encodeToString(arquivoPapel.readBytes(), Base64.NO_WRAP)
        else ""

    // ---------------------------------------------------------------- ponte com o JavaScript

    inner class Ponte {
        @JavascriptInterface
        fun listarApps(): String {
            val arr = JSONArray()
            for (r in appsInstalados()) {
                arr.put(JSONObject()
                    .put("nome", r.loadLabel(packageManager).toString())
                    .put("pacote", r.activityInfo.packageName)
                    .put("icone", iconeBase64(r)))
            }
            return arr.toString()
        }

        @JavascriptInterface fun iconeApp(pacote: String): String = try {
            val d = packageManager.getApplicationIcon(pacote)
            val bmp = Bitmap.createBitmap(96, 96, Bitmap.Config.ARGB_8888)
            d.setBounds(0, 0, 96, 96); d.draw(Canvas(bmp)); paraBase64(bmp, png = true)
        } catch (e: Exception) { "" }
        @JavascriptInterface fun abrir(chave: String) = main.post { abrirAtalho(chave) }
        @JavascriptInterface fun abrirApp(pacote: String) = main.post {
            if (!abrirPacote(pacote)) Toast.makeText(this@MainActivity, "Não foi possível abrir", Toast.LENGTH_SHORT).show()
        }
        @JavascriptInterface fun trocarApp(chave: String) = main.post { escolherApp(chave) }

        @JavascriptInterface fun midia(acao: String) = main.post { comandoMidia(acao) }
        @JavascriptInterface fun falar(texto: String) = main.post { this@MainActivity.falar(texto) }
        @JavascriptInterface fun estadoVoz(): String = this@MainActivity.estadoVoz
        @JavascriptInterface fun vozPronta(): Boolean = ttsPronto
        @JavascriptInterface fun telaPronta() = main.postDelayed({ esconderCapa() }, 120)
        @JavascriptInterface fun tocarSaudacao(texto: String): Boolean {
            val pronta = saudacaoPronta(texto) || ttsPronto
            main.post { this@MainActivity.tocarSaudacao(texto) }
            return pronta
        }
        @JavascriptInterface fun musicaTocando(): Boolean =
            (getSystemService(Context.AUDIO_SERVICE) as AudioManager).isMusicActive
        @JavascriptInterface fun audioSaudacao(texto: String): String {
            if (saudacaoPronta(texto)) return "file://" + arquivoSaudacao.absolutePath + "?v=" + arquivoSaudacao.lastModified()
            main.post { gravarSaudacao(texto) }
            return ""
        }
        @JavascriptInterface fun configurarVoz() = main.post { this@MainActivity.configurarVoz() }
        @JavascriptInterface fun pararFala() = main.post {
            try { tts?.stop() } catch (e: Exception) {}
            try { playerSaudacao?.release() } catch (e: Exception) {}
            playerSaudacao = null
        }
        @JavascriptInterface fun nomesApps(): String {
            val arr = JSONArray()
            for (r in appsInstalados()) arr.put(JSONObject().put("nome", r.loadLabel(packageManager).toString()).put("pacote", r.activityInfo.packageName))
            return arr.toString()
        }
        @JavascriptInterface fun buscarMidia(ms: Long) = main.post { controle?.transportControls?.seekTo(ms) }
        @JavascriptInterface fun escolherTrilha() = main.post { escolherAudio() }
        @JavascriptInterface fun tocarTrilha(inicioMs: Int) = main.post { this@MainActivity.tocarTrilha(inicioMs) }
        @JavascriptInterface fun pararTrilha() = main.post { this@MainActivity.pararTrilha() }
        @JavascriptInterface fun volumeTrilha(v: Float) = main.post { try { trilhaPlayer?.setVolume(v, v) } catch (e: Exception) {} }
        @JavascriptInterface fun listarAudios(): String = this@MainActivity.listarAudios()
        @JavascriptInterface fun usarAudio(caminho: String) = main.post { this@MainActivity.usarAudio(caminho) }
        @JavascriptInterface fun trilhaPersonalizada(): String =
            if (arquivoTrilha.exists()) "file://" + arquivoTrilha.absolutePath + "?v=" + arquivoTrilha.lastModified() else ""
        @JavascriptInterface fun nomeTrilha(): String = uiPrefs.getString("nomeTrilha", "") ?: ""
        @JavascriptInterface fun diagnosticoMidia(): String {
            val o = JSONObject().put("acesso", temAcessoMidia())
                .put("fonte", uiPrefs.getString("fonteMidia", ""))
                .put("musicaAtiva", (getSystemService(Context.AUDIO_SERVICE) as AudioManager).isMusicActive)
            val arr = JSONArray()
            try {
                for (c in msm.getActiveSessions(componente)) arr.put(JSONObject().put("app", c.packageName)
                    .put("estado", c.playbackState?.state ?: -1).put("titulo", c.metadata?.getString(MediaMetadata.METADATA_KEY_TITLE) ?: ""))
            } catch (e: Exception) {}
            o.put("sessoes", arr)
            val chave = uiPrefs.getString("fonteMidia", "") ?: ""
            o.put("appFonte", atalhosPrefs.getString(chave, "") ?: "")
            MidiaListener.atual?.let { o.put("notificacao", JSONObject().put("app", it.pacote).put("titulo", it.titulo)
                .put("botoes", JSONArray(it.acoes.map { a -> a.first }))) }
            o.put("ouvinte", MidiaListener.instancia != null)
            o.put("rota", ultimaRota)
            return o.toString()
        }
        @JavascriptInterface fun tocando(): Boolean =
            controle?.playbackState?.state == PlaybackState.STATE_PLAYING ||
                (getSystemService(Context.AUDIO_SERVICE) as AudioManager).isMusicActive
        @JavascriptInterface fun volume(direcao: String) = main.post {
            val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
            val dir = if (direcao == "mais") AudioManager.ADJUST_RAISE else AudioManager.ADJUST_LOWER
            am.adjustStreamVolume(AudioManager.STREAM_MUSIC, dir, AudioManager.FLAG_SHOW_UI)
        }

        @JavascriptInterface fun temAcessoMidia(): Boolean = this@MainActivity.temAcessoMidia()
        @JavascriptInterface fun pedirAcessoMidia() = main.post {
            try { startActivity(Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS")) }
            catch (e: Exception) { startActivity(Intent(Settings.ACTION_SETTINGS)) }
        }
        @JavascriptInterface fun temLocalizacao(): Boolean = this@MainActivity.temLocalizacao()
        @JavascriptInterface fun pedirLocalizacao() = main.post {
            if (Build.VERSION.SDK_INT >= 23 && !temLocalizacao() &&
                !shouldShowRequestPermissionRationale(Manifest.permission.ACCESS_FINE_LOCATION) &&
                uiPrefs.getBoolean("pediuGps", false)) {
                // negado para sempre: abre a tela do app nas configurações
                startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))
            } else {
                uiPrefs.edit().putBoolean("pediuGps", true).apply()
                pedirLocalizacaoSeNecessario()
            }
        }

        @JavascriptInterface fun escolherPapel() = main.post { escolherImagem() }
        @JavascriptInterface fun papelPersonalizado(): String = lerPapelBase64()

        @JavascriptInterface fun salvar(chave: String, valor: String) =
            uiPrefs.edit().putString("p_$chave", valor).apply()
        @JavascriptInterface fun ler(chave: String): String = uiPrefs.getString("p_$chave", "") ?: ""

        @JavascriptInterface fun manterTela(ligada: Boolean) = main.post {
            if (ligada) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }
    }
}
