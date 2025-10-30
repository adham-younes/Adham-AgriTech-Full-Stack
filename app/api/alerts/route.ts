import { fieldDataHub } from "@/lib/field-data/hub"

export async function GET() {
  return Response.json({ alerts: fieldDataHub.listAlerts() })
}

export async function POST(request: Request) {
  const body = await request.json()
  const { fieldId, priority, title, message, acknowledged } = body

  if (!fieldId || !priority || !title || !message) {
    return Response.json(
      { message: "fieldId, priority, title, and message are required" },
      { status: 400 },
    )
  }

  const alert = await fieldDataHub.pushAlert({ fieldId, priority, title, message, acknowledged })
  return Response.json(alert, { status: 201 })
}

export async function PATCH(request: Request) {
  const body = await request.json()
  const { alertId } = body

  if (!alertId) {
    return Response.json({ message: "alertId is required" }, { status: 400 })
  }

  const updated = fieldDataHub.markAlertAcknowledged(alertId)
  if (!updated) {
    return Response.json({ message: "Alert not found" }, { status: 404 })
  }

  return Response.json(updated)
}
