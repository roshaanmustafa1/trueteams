"use client"

import { useEffect } from "react"

/** Tells the inline recovery script that the app's JavaScript is running. */
export function AppReady() {
  useEffect(() => {
    window.dispatchEvent(new Event("trueteams:ready"))
  }, [])
  return null
}
