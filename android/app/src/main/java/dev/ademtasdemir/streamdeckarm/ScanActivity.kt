@file:Suppress("DEPRECATION") // android.hardware.Camera: läuft ab Android 5 auf jedem Gerät, ganz ohne Zusatzbibliothek

package dev.ademtasdemir.streamdeckarm

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.hardware.Camera
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.HandlerThread
import android.os.Looper
import android.provider.Settings
import android.view.Gravity
import android.view.Surface
import android.view.SurfaceHolder
import android.view.SurfaceView
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import com.google.zxing.BinaryBitmap
import com.google.zxing.DecodeHintType
import com.google.zxing.PlanarYUVLuminanceSource
import com.google.zxing.common.HybridBinarizer
import com.google.zxing.qrcode.QRCodeReader
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

/**
 * Scannt den Kopplungs-QR-Code vom PC. Die Kamera läuft nur, solange dieser Bildschirm offen ist, kein Bild wird
 * gespeichert. Ein gültiger Code geht als Link an [MainActivity] zurück, die vor dem Koppeln noch einmal fragt.
 */
class ScanActivity : Activity(), SurfaceHolder.Callback {
    private val main = Handler(Looper.getMainLooper())
    private var thread: HandlerThread? = null
    private var camera: Camera? = null
    private var cameraId = 0
    private var size = intArrayOf(0, 0)
    private var surfaceReady = false
    private var resumed = false
    private var asked = false
    private var done = false
    private var continuousFocus = false
    private lateinit var preview: SurfaceView
    private lateinit var root: FrameLayout
    private lateinit var message: TextView
    private lateinit var action: Button

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        asked = savedInstanceState?.getBoolean("asked") ?: false
        val d = resources.displayMetrics.density
        fun dp(v: Int) = (v * d).toInt()
        fun pill(color: Int) = GradientDrawable().apply { setColor(color); cornerRadius = 14 * d }
        root = FrameLayout(this).apply { setBackgroundColor(Color.BLACK); keepScreenOn = true }
        preview = SurfaceView(this).apply { holder.addCallback(this@ScanActivity) }
        root.addView(preview, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT, Gravity.CENTER))
        val side = min(resources.displayMetrics.widthPixels, resources.displayMetrics.heightPixels) * 6 / 10
        root.addView(View(this).apply {
            background = GradientDrawable().apply { setColor(Color.TRANSPARENT); cornerRadius = 20 * d; setStroke(dp(3), ACCENT) }
        }, FrameLayout.LayoutParams(side, side, Gravity.CENTER))
        message = TextView(this).apply {
            setTextColor(Color.WHITE); textSize = 16f; gravity = Gravity.CENTER
            setPadding(dp(16), dp(10), dp(16), dp(10)); background = pill(0xCC16181D.toInt())
        }
        root.addView(message, FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT,
            Gravity.TOP or Gravity.CENTER_HORIZONTAL).apply { setMargins(dp(20), dp(44), dp(20), 0) })
        fun button(label: Int, color: Int) = Button(this).apply {
            setText(label); isAllCaps = false; setTextColor(Color.WHITE); textSize = 16f; background = pill(color)
            setPadding(dp(20), dp(10), dp(20), dp(10))
        }
        action = button(R.string.scan_allow, ACCENT).apply { visibility = View.GONE }
        val row = LinearLayout(this).apply {
            gravity = Gravity.CENTER
            addView(action, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { marginEnd = dp(12) })
            addView(button(R.string.pair_negative, 0xFF2A2D34.toInt()).apply { setOnClickListener { finish() } })
        }
        root.addView(row, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM)
            .apply { bottomMargin = dp(44) })
        setContentView(root)
        hint(R.string.scan_hint)
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putBoolean("asked", asked)
    }

    private fun hint(text: Int) { message.setText(text) }

    private fun allowed() = Build.VERSION.SDK_INT < Build.VERSION_CODES.M ||
        checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED

    override fun onResume() {
        super.onResume()
        resumed = true
        if (allowed()) { action.visibility = View.GONE; hint(R.string.scan_hint); open() }
        else if (!asked && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) { asked = true; requestPermissions(arrayOf(Manifest.permission.CAMERA), 1) }
        else needsPermission()
    }

    /** Ohne Erlaubnis: erneut fragen oder, wenn Android nicht mehr fragt, die App-Einstellungen öffnen. */
    private fun needsPermission() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return
        hint(R.string.scan_denied)
        action.visibility = View.VISIBLE
        action.setOnClickListener {
            if (shouldShowRequestPermissionRationale(Manifest.permission.CAMERA)) requestPermissions(arrayOf(Manifest.permission.CAMERA), 1)
            else try { startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", packageName, null))) } catch (_: Exception) {}
        }
    }

    override fun onPause() {
        resumed = false
        close()
        super.onPause()
    }

    override fun surfaceCreated(holder: SurfaceHolder) { surfaceReady = true; open() }
    override fun surfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) { camera?.let(::orient) }
    override fun surfaceDestroyed(holder: SurfaceHolder) { surfaceReady = false; close() }

    private fun open() {
        if (camera != null || done || !resumed || !surfaceReady || !allowed()) return
        var c: Camera? = null
        try {
            val info = Camera.CameraInfo()
            val ids = (0 until Camera.getNumberOfCameras()).toList()
            cameraId = ids.firstOrNull { Camera.getCameraInfo(it, info); info.facing == Camera.CameraInfo.CAMERA_FACING_BACK }
                ?: ids.firstOrNull() ?: run { hint(R.string.scan_no_camera); return }
            c = Camera.open(cameraId)
            val p = c.parameters
            // groß genug für einen dichten QR-Code, klein genug, um flüssig zu lesen
            val best = p.supportedPreviewSizes.minByOrNull { abs(it.width * it.height - 1280 * 720) }!!
            p.setPreviewSize(best.width, best.height)
            size = intArrayOf(best.width, best.height)
            val modes = p.supportedFocusModes.orEmpty()
            continuousFocus = Camera.Parameters.FOCUS_MODE_CONTINUOUS_PICTURE in modes
            if (continuousFocus) p.focusMode = Camera.Parameters.FOCUS_MODE_CONTINUOUS_PICTURE
            else if (Camera.Parameters.FOCUS_MODE_AUTO in modes) p.focusMode = Camera.Parameters.FOCUS_MODE_AUTO
            c.parameters = p
            c.setPreviewDisplay(preview.holder)
            camera = c
            orient(c)
            c.startPreview()
            thread = HandlerThread("qr-scan").also { it.start() }
            if (!continuousFocus && p.focusMode == Camera.Parameters.FOCUS_MODE_AUTO) main.post(refocus)
            next()
        } catch (_: Exception) { // von einer anderen App belegt, vom Administrator gesperrt …
            try { c?.release() } catch (_: Exception) {}
            camera = null
            hint(R.string.scan_no_camera)
        }
    }

    private val refocus = object : Runnable {
        override fun run() {
            val c = camera ?: return
            try { c.autoFocus { _, _ -> } } catch (_: Exception) {}
            main.postDelayed(this, 2000)
        }
    }

    private fun close() {
        main.removeCallbacksAndMessages(null)
        camera?.let { c ->
            camera = null
            try { c.setOneShotPreviewCallback(null); c.stopPreview() } catch (_: Exception) {}
            try { c.release() } catch (_: Exception) {}
        }
        thread?.quitSafely(); thread = null
    }

    /** Dreht das Kamerabild passend zum Gerät und füllt den Bildschirm ohne Verzerrung. */
    private fun orient(c: Camera) {
        val info = Camera.CameraInfo().also { Camera.getCameraInfo(cameraId, it) }
        val turned = when (windowManager.defaultDisplay.rotation) {
            Surface.ROTATION_90 -> 90; Surface.ROTATION_180 -> 180; Surface.ROTATION_270 -> 270; else -> 0
        }
        val angle = if (info.facing == Camera.CameraInfo.CAMERA_FACING_FRONT) (360 - (info.orientation + turned) % 360) % 360
            else (info.orientation - turned + 360) % 360
        try { c.setDisplayOrientation(angle) } catch (_: Exception) {}
        val w = root.width; val h = root.height
        if (w == 0 || h == 0 || size[0] == 0) return
        val (pw, ph) = if (angle % 180 == 90) size[1] to size[0] else size[0] to size[1]
        val scale = max(w.toFloat() / pw, h.toFloat() / ph)
        val lp = preview.layoutParams as FrameLayout.LayoutParams
        val nw = (pw * scale).toInt(); val nh = (ph * scale).toInt()
        if (lp.width != nw || lp.height != nh) { lp.width = nw; lp.height = nh; main.post { preview.layoutParams = lp } }
    }

    /** Nimmt das nächste Bild, liest es im Hintergrund und holt danach erst das übernächste. */
    private fun next() {
        val c = camera ?: return
        val worker = thread?.looper?.let(::Handler) ?: return
        val (w, h) = size
        try {
            c.setOneShotPreviewCallback { data, _ ->
                worker.post {
                    val text = decode(data, w, h)
                    main.post { if (camera != null && !done) found(text) }
                }
            }
        } catch (_: Exception) {}
    }

    private fun found(text: String?) {
        if (text == null) { next(); return }
        val uri = Uri.parse(text)
        if (AgentLink.PairLink.parse(uri) == null) {
            hint(R.string.scan_other)
            main.postDelayed({ next() }, 400)
            return
        }
        done = true
        setResult(RESULT_OK, Intent().setData(uri))
        finish()
    }

    companion object {
        const val REQUEST = 4711
        private val ACCENT = 0xFFE11D2A.toInt()

        /** Der Text des QR-Codes in einem NV21-Kamerabild, oder null. QR-Codes dürfen dabei beliebig gedreht sein. */
        fun decode(nv21: ByteArray, width: Int, height: Int): String? = try {
            val source = PlanarYUVLuminanceSource(nv21, width, height, 0, 0, width, height, false)
            QRCodeReader().decode(BinaryBitmap(HybridBinarizer(source)), mapOf(DecodeHintType.TRY_HARDER to true)).text
        } catch (_: Exception) { null } // kein QR-Code im Bild
    }
}
