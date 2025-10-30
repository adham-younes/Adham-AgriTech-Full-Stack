import { fieldDataHub } from "@/lib/field-data/hub"

export async function GET() {
  return Response.json({ images: fieldDataHub.listImages() })
}

export async function POST(request: Request) {
  const body = await request.json()
  const { fieldId, url, uploadedBy, notes, spectralBands } = body

  if (!fieldId || !url || !uploadedBy || !spectralBands) {
    return Response.json(
      { message: "fieldId, url, uploadedBy, and spectralBands are required" },
      { status: 400 },
    )
  }

  const image = await fieldDataHub.registerImage({
    fieldId,
    url,
    uploadedBy,
    notes,
    spectralBands,
  })

  return Response.json(image, { status: 201 })
}
