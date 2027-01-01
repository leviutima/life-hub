package com.leviutima.sphere

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.view.Choreographer
import android.view.View
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt

private const val DOTS = 900
private const val GOLDEN_ANGLE = 2.39996f
private const val LONGEST_STEP = 0.05f
private const val SHORTEST_FRAME = 14_000_000L
private const val SETTLE_SPEED = 6f
private const val COLOR_SPEED = 4f
private const val VOLUME_SPEED = 18f

private class Motion(val swell: Float, val size: Float, val twist: Float, val turn: Float)

class SphereView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private val points = FloatArray(DOTS * 3)
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
  private val density = resources.displayMetrics.density
  private val choreographer = Choreographer.getInstance()
  private var mode = "idle"
  private var level = -1f
  private var volume = 0f
  private var ink = Color.WHITE
  private var tone = Color.WHITE
  private val shown = floatArrayOf(255f, 255f, 255f)
  private var swell = 0.05f
  private var size = 0.62f
  private var twist = 0f
  private var turn = 0f
  private var time = 0f
  private var last = 0L
  private var running = false

  private val frame = object : Choreographer.FrameCallback {
    override fun doFrame(now: Long) {
      if (!running) return
      if (last != 0L && now - last < SHORTEST_FRAME) {
        choreographer.postFrameCallback(this)
        return
      }
      val step = if (last == 0L) 0f else min(LONGEST_STEP, (now - last) / 1_000_000_000f)
      last = now
      advance(step)
      invalidate()
      choreographer.postFrameCallback(this)
    }
  }

  init {
    setWillNotDraw(false)
    importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
    for (index in 0 until DOTS) {
      val y = 1 - 2 * (index + 0.5f) / DOTS
      val radius = sqrt(1 - y * y)
      val angle = index * GOLDEN_ANGLE
      points[index * 3] = cos(angle) * radius
      points[index * 3 + 1] = y
      points[index * 3 + 2] = sin(angle) * radius
    }
  }

  fun setMode(value: String) {
    mode = value
    refresh()
  }

  fun setLevel(value: Float) {
    level = value
  }

  fun setInk(value: Int) {
    ink = value
    refresh()
  }

  fun setTone(value: Int) {
    tone = value
    refresh()
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    refresh()
  }

  override fun onDetachedFromWindow() {
    stop()
    super.onDetachedFromWindow()
  }

  override fun onWindowVisibilityChanged(visibility: Int) {
    super.onWindowVisibilityChanged(visibility)
    refresh()
  }

  private fun refresh() {
    val moving = ValueAnimator.areAnimatorsEnabled()
    if (isAttachedToWindow && windowVisibility == View.VISIBLE && moving) {
      if (!running) {
        running = true
        last = 0L
        choreographer.postFrameCallback(frame)
      }
      return
    }
    stop()
    settle()
    invalidate()
  }

  private fun stop() {
    running = false
    choreographer.removeFrameCallback(frame)
  }

  private fun motion(): Motion {
    val beat = if (level < 0f) abs(sin(time * 5.1f) * sin(time * 2.3f + 1)) else volume
    return when (mode) {
      "listen" -> Motion(0.1f + 0.2f * beat, 0.84f, 0f, 0.4f)
      "think" -> Motion(0.06f, 0.62f, 2.6f, 1.7f)
      "speak" -> Motion(0.08f + 0.34f * beat, 0.8f, 0.5f, 0.5f)
      "wait" -> Motion(0.05f, 0.74f, 0f, 0.2f)
      else -> Motion(0.05f, 0.78f, 0f, 0.25f)
    }
  }

  private fun advance(step: Float) {
    volume += (max(0f, level) - volume) * min(1f, step * VOLUME_SPEED)
    val goal = motion()
    val pace = min(1f, step * SETTLE_SPEED)
    time += step
    swell += (goal.swell - swell) * pace
    size += (goal.size - size) * pace
    twist += (goal.twist - twist) * pace
    turn += step * goal.turn
    blend(min(1f, step * COLOR_SPEED))
  }

  private fun settle() {
    val goal = motion()
    size = goal.size
    swell = goal.swell
    twist = goal.twist
    blend(1f)
  }

  private fun blend(pace: Float) {
    shown[0] += (Color.red(tone) - shown[0]) * pace
    shown[1] += (Color.green(tone) - shown[1]) * pace
    shown[2] += (Color.blue(tone) - shown[2]) * pace
  }

  override fun onDraw(canvas: Canvas) {
    super.onDraw(canvas)
    val radius = min(width, height) / 2f * 0.92f
    if (radius <= 0) return
    val centerX = width / 2f
    val centerY = height / 2f
    val dot = radius / 95f * min(1.6f, max(1f, 110 * density / radius))
    val toneColor = Color.rgb(shown[0].toInt(), shown[1].toInt(), shown[2].toInt())
    for (index in 0 until DOTS) {
      val x = points[index * 3]
      val y = points[index * 3 + 1]
      val z = points[index * 3 + 2]
      val wave = sin(3.1f * x + time * 1.4f) * cos(2.6f * y - time * 1.1f) + sin(2.9f * z + time * 0.8f) * 0.6f
      val angle = turn + y * twist
      val acrossX = x * cos(angle) - z * sin(angle)
      val depth = (x * sin(angle) + z * cos(angle) + 1.6f) / 2.6f
      val reach = radius * min(1.08f, size + wave * swell * 0.6f)
      paint.color = if (wave > 0.1f) toneColor else ink
      paint.alpha = (max(0.1f, min(1f, depth * depth * 0.95f)) * 255).toInt()
      canvas.drawCircle(centerX + acrossX * reach, centerY + y * reach, dot * (0.45f + depth), paint)
    }
  }
}
