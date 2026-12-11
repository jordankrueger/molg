'use client'
import { useEffect } from 'react'
import { startErrorReporting } from './error-reporting.mjs'

// Sends browser errors to GlitchTip; the DSN is baked in at build time (none = no reporting).
export default function ErrorReporting() {
  useEffect(() => startErrorReporting(process.env.NEXT_PUBLIC_GLITCHTIP_DSN), [])
  return null
}
