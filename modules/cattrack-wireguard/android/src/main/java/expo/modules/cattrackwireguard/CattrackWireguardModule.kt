package expo.modules.cattrackwireguard

import android.app.Activity
import android.content.Context
import com.wireguard.android.backend.GoBackend
import com.wireguard.android.backend.Tunnel
import com.wireguard.config.Config
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.CancellableContinuation
import kotlinx.coroutines.suspendCancellableCoroutine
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

  private fun appCtx(): Context {
    return appContext.reactContext?.applicationContext
      ?: throw IllegalStateException("Application indisponible.")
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
      val activity = appContext.currentActivity
        ?: throw IllegalStateException("Ouvrez CATRACK au premier plan pour autoriser le tunnel.")
      val intent = GoBackend.VpnService.prepare(activity)
      if (intent == null) {
        return@Coroutine "ready"
      }
      val ok = suspendCancellableCoroutine { cont: CancellableContinuation<Boolean> ->
        prepareCont?.cancel()
        prepareCont = cont
        activity.runOnUiThread {
          activity.startActivityForResult(intent, VPN_PREPARE_REQ)
        }
      }
      if (ok) "ready" else "refused"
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
      if (payload.requestCode != VPN_PREPARE_REQ) return@OnActivityResult
      val cont = prepareCont
      prepareCont = null
      if (cont?.isActive == true) {
        cont.resume(payload.resultCode == Activity.RESULT_OK)
      }
    }
  }
}
