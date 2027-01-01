package com.leviutima.sphere

import android.graphics.Color
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class SphereModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("Sphere")

    View(SphereView::class) {
      Prop("mode") { view: SphereView, mode: String -> view.setMode(mode) }
      Prop("level") { view: SphereView, level: Float -> view.setLevel(level) }
      Prop("ink") { view: SphereView, ink: String -> view.setInk(Color.parseColor(ink)) }
      Prop("tone") { view: SphereView, tone: String -> view.setTone(Color.parseColor(tone)) }
    }
  }
}
