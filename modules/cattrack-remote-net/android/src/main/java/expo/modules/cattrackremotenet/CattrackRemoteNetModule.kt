package expo.modules.cattrackremotenet

import android.content.pm.ActivityInfo
import android.util.Base64
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.IOException
import java.net.InetSocketAddress
import java.net.Socket
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicReference

class CattrackRemoteNetModule : Module() {
  private val socketRef = AtomicReference<Socket?>(null)
  private val io = Executors.newSingleThreadExecutor()

  override fun definition() = ModuleDefinition {
    Name("CattrackRemoteNet")
    Events("onData", "onClosed", "onError")

    AsyncFunction("connect") { host: String, port: Int, timeoutMs: Int ->
      disconnectInternal()
      val s = Socket()
      s.tcpNoDelay = true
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
        if (mode == "landscape") ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
        else ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
      act.runOnUiThread { act.requestedOrientation = orient }
    }

    OnDestroy {
      disconnectInternal()
    }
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
}
