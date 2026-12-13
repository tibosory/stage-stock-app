package expo.modules.cattrackremotenet

import android.content.Context
import android.content.pm.ActivityInfo
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.util.Base64
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.IOException
import java.net.InetSocketAddress
import java.net.Socket
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicReference

class CattrackRemoteNetModule : Module() {
  private val socketRef = AtomicReference<Socket?>(null)
  private val videoSocketRef = AtomicReference<Socket?>(null)
  private val io = Executors.newSingleThreadExecutor()
  private val wifiNetwork = AtomicReference<Network?>(null)
  private val cellNetwork = AtomicReference<Network?>(null)
  private val lastBoundToWifi = AtomicBoolean(false)
  private var wifiCb: ConnectivityManager.NetworkCallback? = null
  private var cellCb: ConnectivityManager.NetworkCallback? = null
  private var holding = false

  override fun definition() = ModuleDefinition {
    Name("CattrackRemoteNet")
    Events("onData", "onClosed", "onError", "onWifiLost")

    AsyncFunction("connect") { host: String, port: Int, timeoutMs: Int ->
      disconnectInternal()
      attendreWifi(1200)
      val s = Socket()
      s.tcpNoDelay = true
      val wifi = wifiNetwork.get()
      var bound = false
      if (wifi != null) {
        try {
          // bindSocket uniquement — jamais bindProcessToNetwork (Accueil Pro / sync resteraient sans Internet).
          wifi.bindSocket(s)
          bound = true
        } catch (_: Exception) {
          bound = false
        }
      }
      lastBoundToWifi.set(bound)
      s.connect(InetSocketAddress(host, port), timeoutMs.coerceIn(500, 20000))
      s.soTimeout = 0
      socketRef.set(s)
      io.execute { readLoop(s) }
    }

    Function("disconnect") {
      disconnectInternal()
    }

    AsyncFunction("sendBase64") { data: String ->
      val bytes = Base64.decode(data, Base64.NO_WRAP)
      val s = socketRef.get() ?: throw IOException("Non connecté")
      val out = s.getOutputStream()
      out.write(bytes)
      out.flush()
    }

    Function("setOrientation") { mode: String ->
      val act = appContext.currentActivity ?: return@Function
      val orient =
        when (mode) {
          "landscape" -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
          "sensor" -> ActivityInfo.SCREEN_ORIENTATION_SENSOR
          else -> ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
        }
      act.runOnUiThread { act.requestedOrientation = orient }
    }

    Function("holdDualNetworks") {
      holdDual()
    }

    Function("releaseDualNetworks") {
      releaseDual()
    }

    Function("describeNetworks") {
      mapOf(
        "wifiHeld" to (wifiNetwork.get() != null),
        "cellularHeld" to (cellNetwork.get() != null),
        "vpn" to hasVpn(),
        "boundSocketToWifi" to lastBoundToWifi.get()
      )
    }

    /** Session TCP vidéoprojecteur (PT-RZ120) : socket dédié, pas le socket Eos. */
    AsyncFunction("videoOpen") { host: String, port: Int, timeoutMs: Int ->
      videoCloseInternal()
      attendreWifi(1200)
      val s = Socket()
      s.tcpNoDelay = true
      val wifi = wifiNetwork.get()
      if (wifi != null) {
        try {
          wifi.bindSocket(s)
        } catch (_: Exception) {
        }
      }
      val t = timeoutMs.coerceIn(500, 20000)
      s.connect(InetSocketAddress(host, port), t)
      s.soTimeout = t
      videoSocketRef.set(s)
      lireJusquaCr(s)
    }

    AsyncFunction("videoWrite") { data: String ->
      val s = videoSocketRef.get() ?: throw IOException("Vidéo non connectée")
      val bytes = Base64.decode(data, Base64.NO_WRAP)
      val out = s.getOutputStream()
      out.write(bytes)
      out.flush()
      lireJusquaCr(s)
    }

    Function("videoClose") {
      videoCloseInternal()
    }

    OnDestroy {
      disconnectInternal()
      videoCloseInternal()
      releaseDual()
    }
  }

  private fun holdDual() {
    if (holding) return
    val cm = connectivity() ?: return
    val wifiReq = NetworkRequest.Builder()
      .addTransportType(NetworkCapabilities.TRANSPORT_WIFI)
      .build()
    val cellReq = NetworkRequest.Builder()
      .addTransportType(NetworkCapabilities.TRANSPORT_CELLULAR)
      .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
      .build()
    val wcb = object : ConnectivityManager.NetworkCallback() {
      override fun onAvailable(network: Network) {
        wifiNetwork.set(network)
      }
      override fun onLost(network: Network) {
        if (wifiNetwork.get() == network) {
          wifiNetwork.set(null)
          sendEvent("onWifiLost", emptyMap<String, Any>())
        }
      }
    }
    val ccb = object : ConnectivityManager.NetworkCallback() {
      override fun onAvailable(network: Network) {
        cellNetwork.set(network)
      }
      override fun onLost(network: Network) {
        if (cellNetwork.get() == network) cellNetwork.set(null)
      }
    }
    try {
      cm.requestNetwork(wifiReq, wcb)
      cm.requestNetwork(cellReq, ccb)
      wifiCb = wcb
      cellCb = ccb
      holding = true
    } catch (_: Exception) {
      try { cm.unregisterNetworkCallback(wcb) } catch (_: Exception) {}
      try { cm.unregisterNetworkCallback(ccb) } catch (_: Exception) {}
    }
  }

  private fun releaseDual() {
    val cm = connectivity()
    wifiCb?.let { cb ->
      try { cm?.unregisterNetworkCallback(cb) } catch (_: Exception) {}
    }
    cellCb?.let { cb ->
      try { cm?.unregisterNetworkCallback(cb) } catch (_: Exception) {}
    }
    wifiCb = null
    cellCb = null
    wifiNetwork.set(null)
    cellNetwork.set(null)
    holding = false
    lastBoundToWifi.set(false)
  }

  private fun lireJusquaCr(s: Socket): String {
    val inp = s.getInputStream()
    val buf = StringBuilder()
    while (true) {
      val b = inp.read()
      if (b < 0) break
      if (b == 0x0d) break
      if (b == 0x0a) continue
      buf.append(b.toChar())
      if (buf.length > 512) break
    }
    return buf.toString()
  }

  private fun attendreWifi(ms: Int) {
    val deadline = System.currentTimeMillis() + ms
    while (wifiNetwork.get() == null && System.currentTimeMillis() < deadline) {
      try {
        Thread.sleep(40)
      } catch (_: InterruptedException) {
        break
      }
    }
  }

  private fun hasVpn(): Boolean {
    val cm = connectivity() ?: return false
    return try {
      cm.allNetworks.any { n ->
        val caps = cm.getNetworkCapabilities(n) ?: return@any false
        caps.hasTransport(NetworkCapabilities.TRANSPORT_VPN)
      }
    } catch (_: Exception) {
      false
    }
  }

  private fun connectivity(): ConnectivityManager? {
    val ctx: Context = appContext.reactContext ?: appContext.currentActivity ?: return null
    return ctx.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
  }

  private fun readLoop(s: Socket) {
    val buf = ByteArray(8192)
    try {
      val input = s.getInputStream()
      while (true) {
        val n = input.read(buf)
        if (n < 0) break
        val b64 = Base64.encodeToString(buf.copyOf(n), Base64.NO_WRAP)
        sendEvent("onData", mapOf("data" to b64))
      }
    } catch (_: Exception) {
      // fermeture volontaire ou coupure
    } finally {
      sendEvent("onClosed", emptyMap<String, Any>())
    }
  }

  private fun disconnectInternal() {
    val s = socketRef.getAndSet(null)
    try {
      s?.close()
    } catch (_: Exception) {
    }
  }

  private fun videoCloseInternal() {
    val s = videoSocketRef.getAndSet(null)
    try {
      s?.close()
    } catch (_: Exception) {
    }
  }
}
