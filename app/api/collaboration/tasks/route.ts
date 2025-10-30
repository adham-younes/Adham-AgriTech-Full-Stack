import { fieldDataHub } from "@/lib/field-data/hub"

export async function GET() {
  return Response.json({ tasks: fieldDataHub.listTasks() })
}

export async function POST(request: Request) {
  const body = await request.json()
  const { fieldId, assignee, role, title, dueDate, status } = body

  if (!fieldId || !assignee || !role || !title || !dueDate) {
    return Response.json(
      { message: "fieldId, assignee, role, title, and dueDate are required" },
      { status: 400 },
    )
  }

  const task = await fieldDataHub.createTask({
    fieldId,
    assignee,
    role,
    title,
    dueDate,
    status: status ?? "open",
  })

  return Response.json(task, { status: 201 })
}
