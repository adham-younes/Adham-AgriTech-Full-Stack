import { areRemoteServicesDisabled } from "@/lib/utils"

interface DiagnosisStatus {
  status: "success" | "error" | "skipped"
  message: string
}

export async function testCropDiagnosisConnection(): Promise<DiagnosisStatus> {
  if (areRemoteServicesDisabled()) {
    return {
      status: "skipped",
      message: "Remote services disabled during build",
    }
  }

  const openAiKey = process.env.OPENAI_API_KEY

  if (!openAiKey) {
    return {
      status: "error",
      message: "OpenAI API key not configured",
    }
  }

  return {
    status: "success",
    message: "Crop diagnosis AI credentials configured",
  }
}
