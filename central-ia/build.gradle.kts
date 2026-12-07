plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "dev.centralia"
    compileSdk = 34

    defaultConfig {
        applicationId = "dev.centralia"
        minSdk = 26
        targetSdk = 34
        versionCode = 1
        versionName = "1.0"
    }

    // Mesma chave do launcher da multimídia: cada APK novo instala por cima do anterior.
    signingConfigs {
        create("pessoal") {
            storeFile = file("../app/assinatura.jks")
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
