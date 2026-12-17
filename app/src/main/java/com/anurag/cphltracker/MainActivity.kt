package com.anurag.cphltracker

import android.annotation.SuppressLint
import android.content.Context
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import java.util.concurrent.TimeUnit

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView

    inner class AndroidBridge(private val ctx: Context) {
        @JavascriptInterface
        fun saveSyncConfig(url: String, key: String) {
            ctx.getSharedPreferences("cphl_native_prefs", Context.MODE_PRIVATE)
                .edit()
                .putString("sync_url", url)
                .putString("sync_key", key)
                .apply()
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        webView = WebView(this)
        setContentView(webView)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = true
            cacheMode = WebSettings.LOAD_DEFAULT
        }
        webView.addJavascriptInterface(AndroidBridge(this), "AndroidBridge")
        webView.webViewClient = WebViewClient()
        webView.webChromeClient = WebChromeClient()
        webView.loadUrl("file:///android_asset/www/index.html")

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                webView.evaluateJavascript(
                    "(function(){ if(typeof nav!=='undefined' && nav.level!=='semesters'){ " +

                    "if(nav.level==='units'){ if(hasExplicitPartForPaper(nav.paper)){ openPaper(nav.paper); } else { openSemester(nav.semester); } return 'handled'; } " +
                    "if(nav.level==='parts'){ openSemester(nav.semester); return 'handled'; } " +
                    "if(nav.level==='papers'){ goHome(); return 'handled'; } } return 'exit'; })()"
                ) { res ->
                    if (res == null || !res.contains("handled")) {
                        finish()
                    }
                }
            }
        })

        val constraints = Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .build()
        val syncReq = PeriodicWorkRequestBuilder<SyncWorker>(6, TimeUnit.HOURS)
            .setConstraints(constraints)
            .build()
        WorkManager.getInstance(this).enqueueUniquePeriodicWork(
            "cphl_bg_sync",
            ExistingPeriodicWorkPolicy.KEEP,
            syncReq
        )
    }
}
