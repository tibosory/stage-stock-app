package expo.modules.cattrackwireguard

import android.app.Activity
import android.content.Context
import android.net.VpnService
import android.os.SystemClock
import com.wireguard.android.backend.GoBackend
import com.wireguard.android.backend.Tunnel
import com.wireguard.config.Config
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.CancellableContinuation
import kotlinx.coroutines.delay
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withTimeoutOrNull
import java.io.BufferedReader
import java.io.StringReader
import java.util.concurrent.atomic.AtomicReference
import kotlin.coroutines.resume

private const val VPN_PREPARE_REQ = 0x5717

private class CattrackTunnel : Tunnel {
  override fun getName(): String = "cattrack"

  override fun onStateChange(newState: Tunnel.State) {}
}

class CattrackWireguardModule : Module() {
  private val tunnel = CattrackTunnel()
  private val lastConfig = AtomicReference<String?>(null)
  private var backend: GoBackend? = null
  private var prepareCont: CancellableContinuation<Boolean>? = null
  private var prepareStartedAt = 0L

  private fun appCtx(): Context {
    return appContext.reactContext?.applicationContext
      ?: throw IllegalStateException("Application indisponible.")
  }

  private suspend fun waitActivity(): Activity {
    repeat(25) {
      val a = appContext.currentActivity
      if (a != null) return a
      delay(80)
    }
    throw IllegalStateException("Ouvrez CATRACK au premier plan pour autoriser le tunnel.")
  }

  private fun backend(): GoBackend {
    val existing = backend
    if (existing != null) return existing
    val created = GoBackend(appCtx())
    backend = created
    return created
  }

  override fun definition() = ModuleDefinition {
    Name("CattrackWireguard")

    AsyncFunction("prepare") Coroutine { ->
      val activity = waitActivity()
      val intent = VpnService.prepare(activity)
      if (intent == null) {
        return@Coroutine "ready"
      }
      val ok = withTimeoutOrNull(90_000L) {
        suspendCancellableCoroutine { cont: CancellableContinuation<Boolean> ->
          prepareCont?.cancel()
          prepareCont = cont
          prepareStartedAt = SystemClock.elapsedRealtime()
          activity.runOnUiThread {
            activity.startActivityForResult(intent, VPN_PREPARE_REQ)
          }
        }
      }
      if (ok == true) "ready" else "refused"
    }

    AsyncFunction("up") { configText: String ->
      val parsed = Config.parse(BufferedReader(StringReader(configText)))
      val b = backend()
      if (b.getState(tunnel) == Tunnel.State.UP && lastConfig.get() == configText) {
        return@AsyncFunction null
      }
      b.setState(tunnel, Tunnel.State.UP, parsed)
      lastConfig.set(configText)
      null
    }

    AsyncFunction("down") {
      val b = backend ?: return@AsyncFunction null
      b.setState(tunnel, Tunnel.State.DOWN, null)
      lastConfig.set(null)
      null
    }

    Function("isUp") {
      val b = backend ?: return@Function false
      b.getState(tunnel) == Tunnel.State.UP
    }

    OnActivityResult { _: Activity, payload ->
      val cont = prepareCont ?: return@OnActivityResult
      val ageMs = SystemClock.elapsedRealtime() - prepareStartedAt
      // La caméra / un Modal RN envoie souvent un RESULT_CANCELED tout de suite,
      // avant la vraie boîte VPN Android. On l’ignore.
      if (payload.resultCode != Activity.RESULT_OK && ageMs < 800L) {
        return@OnActivityResult
      }
      prepareCont = null
      if (cont.isActive) {
        cont.resume(payload.resultCode == Activity.RESULT_OK)
      }
    }
  }
}
