package expo.modules.cattrackaudionet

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
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.net.InetSocketAddress
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicReference

/**
 * OSC Yamaha DM7 : UDP uniquement.
 * Socket et requestNetwork séparés du connecteur TCP Eos (CattrackRemoteNet).
 * bindSocket uniquement — jamais bindProcessToNetwork.
 */
class CattrackAudioNetModule : Module() {
  private val socketRef = AtomicReference<DatagramSocket?>(null)
  private val io = Executors.newSingleThreadExecutor()
  private val wifiNetwork = AtomicReference<Network?>(null)
  private val cellNetwork = AtomicReference<Network?>(null)
  private val lastBoundToWifi = AtomicBoolean(false)
  private var wifiCb: ConnectivityManager.NetworkCallback? = null
  private var cellCb: ConnectivityManager.NetworkCallback? = null
  private var holding = false

  override fun definition() = ModuleDefinition {
    Name("CattrackAudioNet")
    Events("onPacket", "onClosed", "onError", "onWifiLost")

    AsyncFunction("bind") {
      closeInternal()
      attendreWifi(1200)
      val ds = DatagramSocket(null)
      ds.reuseAddress = true
      val wifi = wifiNetwork.get()
      var bound = false
      if (wifi != null) {
        try {
          // bindSocket uniquement — jamais bindProcessToNetwork (Accueil Pro / sync resteraient sans Internet).
          wifi.bindSocket(ds)
          bound = true
        } catch (_: Exception) {
          bound = false
        }
      }
      lastBoundToWifi.set(bound)
      ds.bind(InetSocketAddress(0))
      ds.soTimeout = 0
      socketRef.set(ds)
      io.execute { recvLoop(ds) }
    }

    Function("close") {
      closeInternal()
    }

    AsyncFunction("sendBase64") { host: String, port: Int, data: String ->
      val bytes = Base64.decode(data, Base64.NO_WRAP)
      val ds = socketRef.get() ?: throw IOException("Non connecté")
      val packet = DatagramPacket(bytes, bytes.size, InetAddress.getByName(host), port)
      ds.send(packet)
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

    OnDestroy {
      closeInternal()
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

  private fun recvLoop(ds: DatagramSocket) {
    val buf = ByteArray(2048)
    try {
      while (!ds.isClosed) {
        val packet = DatagramPacket(buf, buf.size)
        ds.receive(packet)
        val n = packet.length
        if (n <= 0) continue
        val b64 = Base64.encodeToString(buf.copyOf(n), Base64.NO_WRAP)
        val host = packet.address?.hostAddress ?: ""
        sendEvent(
          "onPacket",
          mapOf("data" to b64, "host" to host, "port" to packet.port)
        )
      }
    } catch (_: Exception) {
      // fermeture volontaire ou coupure
    } finally {
      sendEvent("onClosed", emptyMap<String, Any>())
    }
  }

  private fun closeInternal() {
    val ds = socketRef.getAndSet(null)
    try {
      ds?.close()
    } catch (_: Exception) {
    }
  }
}
