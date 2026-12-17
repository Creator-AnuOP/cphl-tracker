package com.anurag.cphltracker

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

class SyncWorker(
    appContext: Context,
    workerParams: WorkerParameters
) : CoroutineWorker(appContext, workerParams) {

    override suspend fun doWork(): Result = withContext(Dispatchers.IO) {
        val prefs = applicationContext.getSharedPreferences("cphl_native_prefs", Context.MODE_PRIVATE)
        val baseUrl = prefs.getString("sync_url", "") ?: ""
        val secretKey = prefs.getString("sync_key", "cphl-2027") ?: "cphl-2027"
        if (baseUrl.isBlank()) return@withContext Result.success()

        try {
            val fullUrl = "$baseUrl?action=getAll&key=${URLEncoder.encode(secretKey, "UTF-8")}"
            val conn = URL(fullUrl).openConnection() as HttpURLConnection
            conn.instanceFollowRedirects = true
            conn.connectTimeout = 15000
            conn.readTimeout = 15000
            conn.requestMethod = "GET"
            conn.responseCode
            conn.disconnect()
            Result.success()
        } catch (_: Exception) {
            Result.retry()
        }
    }
}
