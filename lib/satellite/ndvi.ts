export interface NdviResult {
  average: number
  min: number
  max: number
}

// Simple pseudo-NDVI from RGB (placeholder when NIR not available)
// Uses (G - R) / (G + R) as a proxy. Values clamped to [-1, 1].
export async function computePseudoNdviFromImage(imageUrl: string): Promise<NdviResult> {
  const image = await loadImage(imageUrl)
  const { canvas, ctx } = createCanvas(image.width, image.height)
  ctx.drawImage(image, 0, 0)
  const { data } = ctx.getImageData(0, 0, image.width, image.height)

  let sum = 0
  let count = 0
  let min = 1
  let max = -1

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const denom = g + r
    if (denom === 0) continue
    let ndvi = (g - r) / denom
    if (ndvi > 1) ndvi = 1
    if (ndvi < -1) ndvi = -1
    sum += ndvi
    count++
    if (ndvi < min) min = ndvi
    if (ndvi > max) max = ndvi
  }

  return {
    average: count ? Number((sum / count).toFixed(2)) : 0,
    min: Number(min.toFixed(2)),
    max: Number(max.toFixed(2)),
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

function createCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")!
  return { canvas, ctx }
}


