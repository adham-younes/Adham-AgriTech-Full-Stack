import { fieldDataHub } from "@/lib/field-data/hub"

export async function GET() {
  const snapshot = fieldDataHub.getSnapshot()

  return Response.json({
    insightSummary: snapshot.insightSummary,
    metrics: snapshot.metrics,
  })
}
