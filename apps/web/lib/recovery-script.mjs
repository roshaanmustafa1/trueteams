/**
 * Runs inline, before and without the app's own bundles, so a page whose
 * JavaScript never arrives (a chunk replaced by a deploy, a blocked file) does
 * not sit on its server-drawn skeleton for ever. Plain ES5, no imports.
 * It reloads once for a missing chunk, then offers a Reload button.
 */
export const recoveryScript = `(function () {
  var KEY = "trueteams:reloaded-at"
  var box = null
  var ready = false
  function show() {
    if (box) return
    if (!document.body)
      return document.addEventListener("DOMContentLoaded", show)
    box = document.createElement("div")
    box.setAttribute("role", "alert")
    box.style.cssText = "position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center;background:var(--background,#fff);color:var(--foreground,#111);font-family:system-ui,sans-serif"
    var text = document.createElement("p")
    text.textContent = "This page did not load properly. Check your connection and reload."
    var button = document.createElement("button")
    button.type = "button"
    button.textContent = "Reload"
    button.style.cssText = "cursor:pointer;border:1px solid currentColor;border-radius:999px;padding:10px 24px;background:transparent;color:inherit;font:inherit"
    button.onclick = function () { location.reload() }
    box.appendChild(text)
    box.appendChild(button)
    document.body.appendChild(box)
  }
  function missing() {
    try {
      var last = Number(sessionStorage.getItem(KEY)) || 0
      // Once in five minutes, so a file that stays missing cannot loop.
      if (Date.now() - last > 300000) {
        sessionStorage.setItem(KEY, String(Date.now()))
        return location.reload()
      }
    } catch (error) {
      // Without storage a loop could not be stopped, so only ask.
    }
    show()
  }
  function isChunk(reason) {
    return /ChunkLoadError|Loading chunk|Failed to load chunk|dynamically imported module|Importing a module script failed/i.test(
      reason ? (reason.name || "") + " " + (reason.message || reason) : ""
    )
  }
  window.addEventListener("error", function (event) {
    var node = event.target
    if (node && node.tagName === "SCRIPT") {
      if (String(node.src).indexOf("/_next/") !== -1) missing()
    } else if (isChunk(event.error || event.message)) missing()
  }, true)
  window.addEventListener("unhandledrejection", function (event) {
    if (isChunk(event.reason)) missing()
  })
  var timer = setTimeout(function () { if (!ready) show() }, 25000)
  // The app says it is running; a slow page that arrives late takes over.
  window.addEventListener("trueteams:ready", function () {
    ready = true
    clearTimeout(timer)
    if (box && box.parentNode) box.parentNode.removeChild(box)
    box = null
  })
})()`
