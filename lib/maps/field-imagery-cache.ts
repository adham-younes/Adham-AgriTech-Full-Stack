export interface FieldImageryRecord {
  fieldId: string
  sceneId: string
  imageUrl: string
  bounds: [number, number, number, number]
  index?: string
  capturedAt?: string
  provider?: string
  cloudCover?: number
  statistics?: {
    index: string
    mean?: number
    min?: number
    max?: number
    stdDev?: number
  }
}

const fieldImageryStore = new Map<string, FieldImageryRecord>()

export function setFieldImagery(record: FieldImageryRecord) {
  fieldImageryStore.set(record.fieldId, record)
}

export function getFieldImagery(fieldId: string): FieldImageryRecord | undefined {
  return fieldImageryStore.get(fieldId)
}

export function listFieldImagery(): FieldImageryRecord[] {
  return Array.from(fieldImageryStore.values())
}
