package dev.centralia

import android.annotation.SuppressLint
import android.app.Activity
import android.app.ActivityManager
import android.app.NotificationManager
import android.content.ActivityNotFoundException
import android.content.BroadcastReceiver
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.BatteryManager
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.os.StatFs
import android.os.SystemClock
import android.provider.Settings
import android.util.Base64
import android.view.View
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream

/**
 * Central de comando de IAs: tela inicial (launcher) para um celular dedicado a programar com IA.
 * A interface é o HTML em assets/www; esta Activity entrega a ele, pela ponte "Central":
 *  - apps instalados, ícones e abertura de apps/links
 *  - envio de prompts para o app de IA escolhido (compartilhar texto) ou para a web
 *  - estado do aparelho (bateria, memória, armazenamento, rede, taxa de atualização)
 *  - Modo Foco, tela sempre ligada, 120 Hz forçado, liberar memória
 *  - scripts de otimização via ADB (Termux) prontos para copiar
 */
class MainActivity : Activity() {

    private lateinit var web: WebView
    private val main = Handler(Looper.getMainLooper())
    private val prefs by lazy { getSharedPreferences("central", Context.MODE_PRIVATE) }
    private var paginaPronta = false

    // ---------------------------------------------------------------- ciclo de vida

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        web = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#0A0B0E"))
            overScrollMode = View.OVER_SCROLL_NEVER
            isVerticalScrollBarEnabled = false
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = true
            settings.textZoom = 100 // ignora o tamanho de fonte do sistema: layout fixo e previsível
            webViewClient = object : WebViewClient() {
                override fun onPageFinished(view: WebView?, url: String?) {
                    paginaPronta = true
                }
            }
            webChromeClient = WebChromeClient()
            addJavascriptInterface(Ponte(), "Central")
            loadUrl("file:///android_asset/www/index.html")
        }
        setContentView(web)
        aplicarTaxaMaxima(prefs.getString("p_hz", "1") != "0")
        if (prefs.getString("p_tela", "0") == "1") window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        registrarMudancaDeApps()
    }

    override fun onResume() {
        super.onResume()
        js("aoVoltar", "null")
    }

    override fun onDestroy() {
        try { unregisterReceiver(receptorApps) } catch (e: Exception) {}
        super.onDestroy()
    }

    @Deprecated("Mantido para Android 8–13")
    override fun onBackPressed() {
        web.evaluateJavascript("window.voltar && voltar()", null)
    }

    /** Botão Home pressionado com a central já aberta: volta para o início. */
    override fun onNewIntent(intent: Intent?) {
        super.onNewIntent(intent)
        web.evaluateJavascript("window.voltar && voltar(true)", null)
    }

    /** Chama window.<fn>(arg) na página, se ela já carregou. arg já vem em JSON. */
    private fun js(fn: String, arg: String) {
        if (!paginaPronta) return
        main.post { web.evaluateJavascript("window.$fn && $fn($arg)", null) }
    }

    private fun aviso(txt: String) = main.post { Toast.makeText(this, txt, Toast.LENGTH_SHORT).show() }

    // ---------------------------------------------------------------- 120 Hz

    /** Pede ao sistema o modo de tela com a maior taxa de atualização enquanto a central está aberta. */
    @Suppress("DEPRECATION")
    private fun aplicarTaxaMaxima(ligado: Boolean) {
        val d = windowManager.defaultDisplay
        val atual = d.mode
        val melhor = d.supportedModes
            .filter { it.physicalWidth == atual.physicalWidth && it.physicalHeight == atual.physicalHeight }
            .maxByOrNull { it.refreshRate }
        val lp = window.attributes
        lp.preferredDisplayModeId = if (ligado) melhor?.modeId ?: 0 else 0
        lp.preferredRefreshRate = if (ligado) melhor?.refreshRate ?: 0f else 0f
        window.attributes = lp
    }

    @Suppress("DEPRECATION")
    private fun infoTela(): JSONObject {
        val d = windowManager.defaultDisplay
        val max = d.supportedModes.maxOfOrNull { it.refreshRate } ?: d.refreshRate
        return JSONObject().put("hz", Math.round(d.refreshRate)).put("hzMax", Math.round(max))
    }

    // ---------------------------------------------------------------- apps

    private fun appsInstalados() =
        packageManager.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
            .filter { it.activityInfo.packageName != packageName }

    private fun instalado(pkg: String) = pkg.isNotEmpty() && packageManager.getLaunchIntentForPackage(pkg) != null

    private fun abrirPacote(pkg: String): Boolean {
        val i = packageManager.getLaunchIntentForPackage(pkg) ?: return false
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED)
        return try { startActivity(i); true } catch (e: Exception) { false }
    }

    private fun abrirUrl(url: String): Boolean = try {
        startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        true
    } catch (e: Exception) { false }

    private fun abrirLoja(pkg: String) {
        if (!abrirUrl("market://details?id=$pkg")) abrirUrl("https://play.google.com/store/apps/details?id=$pkg")
    }

    private val icones = HashMap<String, String>()

    private fun iconeBase64(pkg: String): String = synchronized(icones) {
        icones[pkg]?.let { return it }
        val b64 = try {
            val d = packageManager.getApplicationIcon(pkg)
            val bmp = Bitmap.createBitmap(112, 112, Bitmap.Config.ARGB_8888)
            d.setBounds(0, 0, 112, 112)
            d.draw(Canvas(bmp))
            val out = ByteArrayOutputStream()
            bmp.compress(Bitmap.CompressFormat.PNG, 100, out)
            "data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
        } catch (e: Exception) { "" }
        icones[pkg] = b64
        b64
    }

    private fun enviarListaApps() = Thread {
        val arr = JSONArray()
        appsInstalados()
            .map { it.loadLabel(packageManager).toString() to it.activityInfo.packageName }
            .distinctBy { it.second }
            .sortedBy { it.first.lowercase() }
            .forEach { (nome, pkg) ->
                arr.put(JSONObject().put("nome", nome).put("pacote", pkg).put("icone", iconeBase64(pkg)))
            }
        js("aoApps", arr.toString())
    }.start()

    private val receptorApps = object : BroadcastReceiver() {
        override fun onReceive(c: Context?, i: Intent?) {
            i?.data?.schemeSpecificPart?.let { synchronized(icones) { icones.remove(it) } }
            js("aoAppsMudaram", "null")
        }
    }

    private fun registrarMudancaDeApps() {
        val f = IntentFilter().apply {
            addAction(Intent.ACTION_PACKAGE_ADDED)
            addAction(Intent.ACTION_PACKAGE_REMOVED)
            addAction(Intent.ACTION_PACKAGE_CHANGED)
            addDataScheme("package")
        }
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(receptorApps, f, Context.RECEIVER_EXPORTED)
        else registerReceiver(receptorApps, f)
    }

    // ---------------------------------------------------------------- prompts

    private fun copiar(texto: String) {
        val cm = getSystemService(ClipboardManager::class.java)
        cm.setPrimaryClip(ClipData.newPlainText("Central de IA", texto))
    }

    /**
     * Manda o prompt para a IA: 1) app instalado (compartilhar texto), 2) site com ?q=,
     * 3) copia e abre o site. O texto sempre fica copiado como garantia.
     */
    private fun enviarPrompt(pkg: String, urlBusca: String, urlSite: String, texto: String, preferirWeb: Boolean) {
        copiar(texto)
        if (!preferirWeb && instalado(pkg)) {
            val i = Intent(Intent.ACTION_SEND).setType("text/plain")
                .putExtra(Intent.EXTRA_TEXT, texto)
                .setPackage(pkg)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            try { startActivity(i); return } catch (e: ActivityNotFoundException) {}
            if (abrirPacote(pkg)) { aviso("Prompt copiado: é só colar"); return }
        }
        if (urlBusca.isNotEmpty() && abrirUrl(urlBusca + Uri.encode(texto))) return
        if (urlSite.isNotEmpty() && abrirUrl(urlSite)) { aviso("Prompt copiado: é só colar"); return }
        aviso("Prompt copiado")
    }

    // ---------------------------------------------------------------- sistema

    private fun memoria(): ActivityManager.MemoryInfo {
        val mi = ActivityManager.MemoryInfo()
        getSystemService(ActivityManager::class.java).getMemoryInfo(mi)
        return mi
    }

    private fun estado(): String {
        val bat = registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        val nivel = bat?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
        val escala = bat?.getIntExtra(BatteryManager.EXTRA_SCALE, 100) ?: 100
        val status = bat?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) ?: -1
        val temp = (bat?.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, 0) ?: 0) / 10.0
        val mi = memoria()
        val fs = StatFs(Environment.getDataDirectory().path)
        val cm = getSystemService(ConnectivityManager::class.java)
        val caps = cm.getNetworkCapabilities(cm.activeNetwork)
        val rede = when {
            caps == null -> "off"
            caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> "wifi"
            caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> "dados"
            caps.hasTransport(NetworkCapabilities.TRANSPORT_VPN) -> "vpn"
            else -> "rede"
        }
        val nm = getSystemService(NotificationManager::class.java)
        return infoTela()
            .put("bateria", if (nivel >= 0) nivel * 100 / escala else -1)
            .put("carregando", status == BatteryManager.BATTERY_STATUS_CHARGING || status == BatteryManager.BATTERY_STATUS_FULL)
            .put("tempBat", temp)
            .put("ramLivre", mi.availMem)
            .put("ramTotal", mi.totalMem)
            .put("ramBaixa", mi.lowMemory)
            .put("armLivre", fs.availableBytes)
            .put("armTotal", fs.totalBytes)
            .put("rede", rede)
            .put("foco", nm.currentInterruptionFilter != NotificationManager.INTERRUPTION_FILTER_ALL)
            .put("focoPermitido", nm.isNotificationPolicyAccessGranted)
            .put("ligadoHa", SystemClock.elapsedRealtime())
            .put("android", Build.VERSION.RELEASE)
            .put("modelo", Build.MODEL)
            .toString()
    }

    /** Encerra processos em segundo plano (menos Termux e a própria central) e informa quanto liberou. */
    private fun liberarMemoria() = Thread {
        val am = getSystemService(ActivityManager::class.java)
        val antes = memoria().availMem
        val protegidos = (prefs.getString("p_protegidos", "") ?: "").split(",").filter { it.isNotBlank() }.toSet()
        var n = 0
        for (r in appsInstalados()) {
            val pkg = r.activityInfo.packageName
            if (pkg.startsWith("com.termux") || pkg in protegidos) continue
            try { am.killBackgroundProcesses(pkg); n++ } catch (e: Exception) {}
        }
        SystemClock.sleep(1200)
        val liberado = (memoria().availMem - antes).coerceAtLeast(0)
        js("aoMemoriaLiberada", JSONObject().put("bytes", liberado).put("apps", n).toString())
    }.start()

    private fun modoFoco(ligar: Boolean): Boolean {
        val nm = getSystemService(NotificationManager::class.java)
        if (!nm.isNotificationPolicyAccessGranted) {
            abrirAjuste("foco")
            aviso("Permita o acesso a \"Não perturbe\" para a Central de IA")
            return false
        }
        nm.setInterruptionFilter(
            if (ligar) NotificationManager.INTERRUPTION_FILTER_PRIORITY else NotificationManager.INTERRUPTION_FILTER_ALL)
        return true
    }

    private fun abrirAjuste(qual: String) {
        val i = when {
            qual == "tela" -> Intent(Settings.ACTION_DISPLAY_SETTINGS)
            qual == "dev" -> Intent(Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS)
            qual == "bateria" -> Intent(Intent.ACTION_POWER_USAGE_SUMMARY)
            qual == "armazenamento" -> Intent(Settings.ACTION_INTERNAL_STORAGE_SETTINGS)
            qual == "inicio" -> Intent(Settings.ACTION_HOME_SETTINGS)
            qual == "sobre" -> Intent(Settings.ACTION_DEVICE_INFO_SETTINGS)
            qual == "otimizacao" -> Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
            qual == "foco" -> Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS)
            qual == "wifi" -> Intent(Settings.ACTION_WIFI_SETTINGS)
            qual.startsWith("app:") ->
                Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + qual.substring(4)))
            else -> Intent(Settings.ACTION_SETTINGS)
        }
        try { startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
        catch (e: Exception) { startActivity(Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
    }

    private fun lerAsset(caminho: String): String =
        try { assets.open(caminho).bufferedReader().use { it.readText() } } catch (e: Exception) { "" }

    // ---------------------------------------------------------------- ponte com o JavaScript

    inner class Ponte {
        @JavascriptInterface fun listarApps() = enviarListaApps()

        /** Recebe ["pacote", ...] e devolve só os instalados: {"pacote": "data:image/png..."}. */
        @JavascriptInterface fun instalados(json: String): String {
            val arr = JSONArray(json)
            val o = JSONObject()
            for (k in 0 until arr.length()) {
                val pkg = arr.getString(k)
                if (instalado(pkg)) o.put(pkg, iconeBase64(pkg))
            }
            return o.toString()
        }

        @JavascriptInterface fun abrirApp(pkg: String) = main.post {
            if (!abrirPacote(pkg)) aviso("Não foi possível abrir")
        }
        @JavascriptInterface fun abrirUrl(url: String) = main.post {
            if (!this@MainActivity.abrirUrl(url)) aviso("Nenhum navegador encontrado")
        }
        @JavascriptInterface fun abrirLoja(pkg: String) = main.post { this@MainActivity.abrirLoja(pkg) }
        @JavascriptInterface fun desinstalar(pkg: String) = main.post {
            try {
                startActivity(Intent(Intent.ACTION_DELETE, Uri.parse("package:$pkg")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            } catch (e: Exception) { abrirAjuste("app:$pkg") }
        }

        @JavascriptInterface fun enviar(pkg: String, urlBusca: String, urlSite: String, texto: String, preferirWeb: Boolean) =
            main.post { enviarPrompt(pkg, urlBusca, urlSite, texto, preferirWeb) }

        @JavascriptInterface fun copiar(texto: String) = main.post { this@MainActivity.copiar(texto) }
        @JavascriptInterface fun colar(): String = try {
            val cm = getSystemService(ClipboardManager::class.java)
            cm.primaryClip?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.coerceToText(this@MainActivity)?.toString() ?: ""
        } catch (e: Exception) { "" }

        @JavascriptInterface fun estado(): String = this@MainActivity.estado()
        @JavascriptInterface fun liberarMemoria() = this@MainActivity.liberarMemoria()
        @JavascriptInterface fun modoFoco(ligar: Boolean) = main.post {
            if (this@MainActivity.modoFoco(ligar)) js("aoEstadoMudou", "null")
        }
        @JavascriptInterface fun manterTela(ligada: Boolean) = main.post {
            if (ligada) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }
        @JavascriptInterface fun taxaMaxima(ligado: Boolean) = main.post {
            aplicarTaxaMaxima(ligado)
            main.postDelayed({ js("aoEstadoMudou", "null") }, 400)
        }
        @JavascriptInterface fun abrirAjuste(qual: String) = main.post { this@MainActivity.abrirAjuste(qual) }

        /** Copia um script de assets/scripts pronto para colar no Termux. */
        @JavascriptInterface fun copiarScript(nome: String) = main.post {
            val txt = lerAsset("scripts/$nome")
            if (txt.isEmpty()) { aviso("Script não encontrado"); return@post }
            // grava em ~/nome e executa: o arquivo fica no Termux para rodar de novo
            this@MainActivity.copiar("cat > ~/$nome <<'CENTRAL_IA'\n$txt\nCENTRAL_IA\nbash ~/$nome\n")
            aviso("Copiado. Cole no Termux e toque Enter")
        }

        @JavascriptInterface fun salvar(chave: String, valor: String) =
            prefs.edit().putString("p_$chave", valor).apply()
        @JavascriptInterface fun ler(chave: String): String = prefs.getString("p_$chave", "") ?: ""
        @JavascriptInterface fun aviso(txt: String) = this@MainActivity.aviso(txt)
    }
}
