import { getFunctions, httpsCallable } from 'firebase/functions'
import { app } from './config'

const functions = getFunctions(app)

export interface PlantDiseaseResult {
  disease: string
  confidence: number
  description: string
  treatment: string
  severity: 'low' | 'medium' | 'high'
}

export interface PlantAnalysis {
  healthy: boolean
  diseases: PlantDiseaseResult[]
  recommendations: string[]
  overallHealth: number
}

export async function analyzePlantDisease(imageFile: File): Promise<PlantAnalysis> {
  try {
    // Convert image to base64
    const base64 = await fileToBase64(imageFile)
    
    // Call Firebase Cloud Function for plant disease detection
    const analyzePlant = httpsCallable(functions, 'analyzePlantDisease')
    const result = await analyzePlant({ image: base64 })
    
    return result.data as PlantAnalysis
  } catch (error) {
    console.error('Error analyzing plant disease:', error)
    throw new Error('Failed to analyze plant disease')
  }
}

export async function detectPlantHealth(imageFile: File): Promise<{
  healthScore: number
  issues: string[]
  recommendations: string[]
}> {
  try {
    const base64 = await fileToBase64(imageFile)
    
    const detectHealth = httpsCallable(functions, 'detectPlantHealth')
    const result = await detectHealth({ image: base64 })
    
    return result.data as {
      healthScore: number
      issues: string[]
      recommendations: string[]
    }
  } catch (error) {
    console.error('Error detecting plant health:', error)
    throw new Error('Failed to detect plant health')
  }
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.readAsDataURL(file)
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = (error) => reject(error)
  })
}

export const DISEASE_TREATMENTS = {
  'Powdery Mildew': {
    description: 'Fungal disease causing white powdery spots on leaves',
    treatment: 'Apply fungicide and improve air circulation. Remove affected leaves.',
    severity: 'medium' as const
  },
  'Leaf Rust': {
    description: 'Fungal disease causing orange-brown pustules on leaves',
    treatment: 'Apply appropriate fungicide and ensure proper irrigation.',
    severity: 'high' as const
  },
  'Bacterial Blight': {
    description: 'Bacterial infection causing water-soaked lesions on leaves',
    treatment: 'Remove infected plants, apply copper-based bactericide.',
    severity: 'high' as const
  },
  'Aphid Damage': {
    description: 'Insect damage causing curling and yellowing of leaves',
    treatment: 'Apply insecticidal soap or neem oil. Introduce beneficial insects.',
    severity: 'low' as const
  },
  'Nutrient Deficiency': {
    description: 'Lack of essential nutrients causing yellowing or stunted growth',
    treatment: 'Apply balanced fertilizer with specific nutrients based on soil test.',
    severity: 'medium' as const
  }
}
