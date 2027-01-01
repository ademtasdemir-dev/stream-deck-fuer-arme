package dev.ademtasdemir.streamdeckarm

import com.google.zxing.BarcodeFormat
import com.google.zxing.EncodeHintType
import com.google.zxing.qrcode.QRCodeWriter
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import java.util.Random

/** Der eingebaute Scanner liest den Kopplungs-QR-Code aus einem Kamerabild, auch gedreht, klein, grau und verrauscht. */
class ScanDecodeTest {
    private val link = "streamdeckarm://pair?v=1&pc=ADEM-PC&fp=" + "ab12cd34".repeat(8) + "&port=8766&h=192.168.0.186,100.101.102.103&c=A1b2C3d4E5f6G7h8I9j0K1"
    private val w = 1280
    private val h = 720

    private fun frame(size: Int, turns: Int, dark: Int = 40, light: Int = 200, noise: Int = 12): ByteArray {
        val m = QRCodeWriter().encode(link, BarcodeFormat.QR_CODE, size, size, mapOf(EncodeHintType.ERROR_CORRECTION to ErrorCorrectionLevel.M))
        val r = Random(7); val out = ByteArray(w * h * 3 / 2) { 128.toByte() }
        val ox = (w - size) / 2; val oy = (h - size) / 2
        for (y in 0 until h) for (x in 0 until w) {
            val a = x - ox; val b = y - oy
            val on = a in 0 until size && b in 0 until size && when (turns) { 0 -> m[a, b]; 1 -> m[b, size - 1 - a]; 2 -> m[size - 1 - a, size - 1 - b]; else -> m[size - 1 - b, a] }
            out[y * w + x] = ((if (on) dark else light) + r.nextInt(2 * noise + 1) - noise).coerceIn(0, 255).toByte()
        }
        return out
    }

    @Test fun readsTheCodeInEveryDirection() { for (t in 0..3) assertEquals("Drehung $t", link, ScanActivity.decode(frame(500, t), w, h)) }
    @Test fun readsASmallCode() = assertEquals(link, ScanActivity.decode(frame(260, 1), w, h))
    @Test fun readsALowContrastCode() = assertEquals(link, ScanActivity.decode(frame(500, 0, dark = 90, light = 150, noise = 8), w, h))
    @Test fun aPictureWithoutACodeIsNull() = assertNull(ScanActivity.decode(ByteArray(w * h * 3 / 2) { (it * 31 % 251).toByte() }, w, h))
}
