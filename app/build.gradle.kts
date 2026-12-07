plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "dev.multimidia.launcher"
    compileSdk = 34

    defaultConfig {
        applicationId = "dev.multimidia.launcher"
        minSdk = 24
        targetSdk = 34
        versionCode = 1
        versionName = "1.0"
        // só processadores ARM (centrais multimídia); deixa o APK bem menor
        ndk { abiFilters += listOf("arm64-v8a", "armeabi-v7a") }
    }

    // Chave fixa: cada APK novo instala por cima do anterior, sem precisar desinstalar.
    // Uso pessoal (instalação manual na central); não é para loja.
    signingConfigs {
        create("pessoal") {
            storeFile = file("assinatura.jks")
            storePassword = "multimidia123"
            keyAlias = "launcher"
            keyPassword = "multimidia123"
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("pessoal")
        }
        debug {
            signingConfig = signingConfigs.getByName("pessoal")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }

}

dependencies {
    // Reconhecimento de voz offline (modelo de português em assets/model-pt, baixado no build)
    implementation("com.alphacephei:vosk-android:0.3.47@aar")
    implementation("net.java.dev.jna:jna:5.13.0@aar")
}
