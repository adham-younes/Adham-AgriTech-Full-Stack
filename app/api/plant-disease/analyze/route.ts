import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const image = formData.get('image') as File
    
    if (!image) {
      return NextResponse.json({ error: 'No image provided' }, { status: 400 })
    }

    // For demo purposes, return mock analysis
    // In production, this would call Google Cloud Vision API or TensorFlow model
    const mockAnalysis = {
      healthy: Math.random() > 0.3,
      diseases: [
        {
          disease: 'Powdery Mildew',
          confidence: 0.85,
          description: 'Fungal disease causing white powdery spots on leaves',
          treatment: 'Apply fungicide and improve air circulation. Remove affected leaves.',
          severity: 'medium' as const
        }
      ],
      recommendations: [
        'Apply fungicide spray early morning',
        'Improve air circulation around plants',
        'Remove heavily infected leaves',
        'Monitor humidity levels'
      ],
      overallHealth: Math.floor(Math.random() * 30) + 70
    }

    return NextResponse.json(mockAnalysis)
  } catch (error) {
    console.error('Error analyzing plant disease:', error)
    return NextResponse.json({ error: 'Failed to analyze image' }, { status: 500 })
  }
}
