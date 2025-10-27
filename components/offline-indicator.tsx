"use client"

import { useState, useEffect } from "react"
import { Camera, MapPin, Cloud, Wifi, WifiOff, AlertCircle } from "lucide-react"

export default function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(true)
  const [showOfflineAlert, setShowOfflineAlert] = useState(false)

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true)
      setShowOfflineAlert(false)
    }

    const handleOffline = () => {
      setIsOnline(false)
      setShowOfflineAlert(true)
    }

    // Set initial state
    setIsOnline(navigator.onLine)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  if (isOnline) return null

  return (
    <>
      {/* Offline Alert */}
      {showOfflineAlert && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-orange-500 text-white px-4 py-3">
          <div className="max-w-4xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2">
              <WifiOff className="h-4 w-4" />
              <span className="text-sm font-medium">
                أنت الآن في وضع عدم الاتصال - التطبيق يعمل بشكل طبيعي
              </span>
            </div>
            <button
              onClick={() => setShowOfflineAlert(false)}
              className="text-white/80 hover:text-white"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Offline Status Bar */}
      <div className="fixed bottom-20 left-4 right-4 z-40">
        <div className="bg-gray-900/90 text-white px-3 py-2 rounded-full flex items-center gap-2 text-xs">
          <WifiOff className="h-3 w-3" />
          <span>وضع عدم الاتصال</span>
          <span className="text-green-400">✓ يعمل</span>
        </div>
      </div>
    </>
  )
}

// Quick Access Floating Button
export function QuickAccess() {
  const [showMenu, setShowMenu] = useState(false)

  return (
    <div className="fixed bottom-24 right-4 z-40">
      {showMenu && (
        <div className="absolute bottom-16 right-0 space-y-2">
          <button
            onClick={() => window.location.href = '/camera-analysis'}
            className="bg-green-600 text-white p-3 rounded-full shadow-lg hover:bg-green-700 transition-all"
          >
            <Camera className="h-5 w-5" />
          </button>
          <button
            onClick={() => window.location.href = '/satellite-map'}
            className="bg-blue-600 text-white p-3 rounded-full shadow-lg hover:bg-blue-700 transition-all"
          >
            <MapPin className="h-5 w-5" />
          </button>
          <button
            onClick={() => window.location.href = '/weather'}
            className="bg-orange-600 text-white p-3 rounded-full shadow-lg hover:bg-orange-700 transition-all"
          >
            <Cloud className="h-5 w-5" />
          </button>
        </div>
      )}
      
      <button
        onClick={() => setShowMenu(!showMenu)}
        className="bg-green-600 text-white p-4 rounded-full shadow-lg hover:bg-green-700 transition-all"
      >
        <div className={`h-6 w-6 flex flex-col justify-center items-center gap-1 ${showMenu ? 'rotate-45' : ''}`}>
          <div className="h-0.5 w-4 bg-white"></div>
          <div className={`h-0.5 w-4 bg-white ${showMenu ? 'opacity-0' : ''}`}></div>
          <div className="h-0.5 w-4 bg-white"></div>
        </div>
      </button>
    </div>
  )
}
