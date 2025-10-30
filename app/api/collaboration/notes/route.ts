import { fieldDataHub } from "@/lib/field-data/hub"

export async function GET() {
  return Response.json({ notes: fieldDataHub.listNotes() })
}

export async function POST(request: Request) {
  const body = await request.json()
  const { fieldId, author, role, content, attachments } = body

  if (!fieldId || !author || !role || !content) {
    return Response.json(
      { message: "fieldId, author, role, and content are required" },
      { status: 400 },
    )
  }

  const note = await fieldDataHub.addNote({ fieldId, author, role, content, attachments })
  return Response.json(note, { status: 201 })
}
