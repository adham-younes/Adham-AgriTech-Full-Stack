import { areRemoteServicesDisabled } from "@/lib/utils"

interface RemoteSensingStatus {
  status: "success" | "error" | "skipped"
  message: string
}

export async function testRemoteSensingConnection(): Promise<RemoteSensingStatus> {
  if (areRemoteServicesDisabled()) {
    return {
      status: "skipped",
      message: "Remote services disabled during build",
    }
  }

  const hasServiceAccount = Boolean(process.env.GOOGLE_EARTHENGINE_SERVICE_ACCOUNT)
  const hasPrivateKey = Boolean(process.env.GOOGLE_EARTHENGINE_PRIVATE_KEY)

  if (!hasServiceAccount || !hasPrivateKey) {
    return {
      status: "error",
      message: "Google Earth Engine credentials not configured",
    }
  }

  return {
    status: "success",
    message: "Google Earth Engine credentials configured",
  }
}
