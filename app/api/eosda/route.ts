export const runtime = "nodejs"
import { NextResponse } from 'next/server'
import { 
  fetchEOSDASatelliteImage, 
  fetchEOSDANDVI,
  fetchEOSDAWeather,
  isEOSDAConfigured 
} from '@/lib/services/eosda'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') || 'satellite'
    const lat = parseFloat(searchParams.get('lat') || '30.0444')
    const lng = parseFloat(searchParams.get('lng') || '31.2357')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const cloud = Number.parseInt(searchParams.get('cloud') || '20')
    const width = Number.parseInt(searchParams.get('width') || '1024')
    const height = Number.parseInt(searchParams.get('height') || '1024')

    // Provide a sensible default window (last 14 days) if no dates supplied
    const now = new Date()
    const defaultStart = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000)
    const rangeStartISO = (startDate || defaultStart.toISOString())
    const rangeEndISO = (endDate || now.toISOString())

    if (!isEOSDAConfigured()) {
      return NextResponse.json(
        { error: 'EOS Data Analytics API is not configured' },
        { status: 503 }
      )
    }

    const center = { latitude: lat, longitude: lng }

    switch (type) {
      case 'satellite': {
        const data = await fetchEOSDASatelliteImage({
          center,
          zoom: 15,
          size: { width: Number.isFinite(width) ? width : 1024, height: Number.isFinite(height) ? height : 1024 },
          startDate: rangeStartISO,
          endDate: rangeEndISO,
          cloudCoverage: Number.isFinite(cloud) ? cloud : 20,
        })
        return NextResponse.json(data)
      }

      case 'ndvi': {
        const data = await fetchEOSDANDVI({
          center,
          startDate: new Date(rangeStartISO),
          endDate: new Date(rangeEndISO)
        })
        return NextResponse.json(data)
      }

      case 'weather': {
        const data = await fetchEOSDAWeather({
          center,
          startDate: startDate ? new Date(startDate) : undefined,
          endDate: endDate ? new Date(endDate) : undefined
        })
        return NextResponse.json(data)
      }

      default:
        return NextResponse.json(
          { error: 'Invalid type parameter. Use: satellite, ndvi, or weather' },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('EOSDA API error:', error)
    return NextResponse.json(
      { 
        error: 'Failed to fetch data from EOS Data Analytics',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { type, center, startDate, endDate, options } = body

    if (!isEOSDAConfigured()) {
      return NextResponse.json(
        { error: 'EOS Data Analytics API is not configured' },
        { status: 503 }
      )
    }

    if (!center || !center.latitude || !center.longitude) {
      return NextResponse.json(
        { error: 'Center coordinates (latitude, longitude) are required' },
        { status: 400 }
      )
    }

    switch (type) {
      case 'satellite': {
        const data = await fetchEOSDASatelliteImage({
          center,
          zoom: options?.zoom || 15,
          size: options?.size || { width: 1024, height: 1024 },
          startDate,
          endDate,
          cloudCoverage: options?.cloudCoverage || 20
        })
        return NextResponse.json(data)
      }

      case 'ndvi': {
        const data = await fetchEOSDANDVI({
          center,
          startDate: startDate ? new Date(startDate) : undefined,
          endDate: endDate ? new Date(endDate) : undefined
        })
        return NextResponse.json(data)
      }

      case 'weather': {
        const data = await fetchEOSDAWeather({
          center,
          startDate: startDate ? new Date(startDate) : undefined,
          endDate: endDate ? new Date(endDate) : undefined
        })
        return NextResponse.json(data)
      }

      default:
        return NextResponse.json(
          { error: 'Invalid type. Use: satellite, ndvi, or weather' },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('EOSDA API error:', error)
    return NextResponse.json(
      { 
        error: 'Failed to process EOS Data Analytics request',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
