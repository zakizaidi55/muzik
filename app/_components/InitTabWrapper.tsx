"use client"

import { useEffect } from "react"
import { initNetTab } from "netlens"

export default function InitTabWrapper() {
  useEffect(() => {
    initNetTab({ enableOverlay: true })
  }, [])

  return null 
}
