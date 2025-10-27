"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Camera, Upload, AlertCircle, CheckCircle, Loader2 } from "lucide-react"
import Image from "next/image"

export default function CameraAnalysisPage() {
  const [image, setImage] = useState<string | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [result, setResult] = useState<any>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleImageCapture = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (e) => {
        setImage(e.target?.result as string)
        setResult(null)
      }
      reader.readAsDataURL(file)
    }
  }

  const analyzeImage = async () => {
    if (!image) return

    setAnalyzing(true)
    try {
      // Simulate API call to ML service
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      // Mock analysis result
      setResult({
        disease: "Leaf Blight",
        confidence: 87,
        severity: "Moderate",
        treatment: "Apply copper-based fungicide and improve air circulation",
        status: "warning"
      })
    } catch (error) {
      setResult({
        disease: "Unknown",
        confidence: 0,
        severity: "Analysis failed",
        treatment: "Please try again with a clearer image",
        status: "error"
      })
    } finally {
      setAnalyzing(false)
    }
  }

  const resetAnalysis = () => {
    setImage(null)
    setResult(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 p-4">
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <div className="bg-white rounded-2xl p-6 shadow-lg mb-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="h-12 w-12 bg-green-100 rounded-full flex items-center justify-center">
              <Camera className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Plant Disease Analysis</h1>
              <p className="text-gray-600">Take or upload a photo for instant AI analysis</p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Image Capture Section */}
          <div className="bg-white rounded-2xl p-6 shadow-lg">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Capture Image</h2>
            
            {!image ? (
              <div className="border-2 border-dashed border-green-300 rounded-xl p-8 text-center">
                <div className="h-16 w-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Camera className="h-8 w-8 text-green-600" />
                </div>
                <p className="text-gray-600 mb-4">
                  Take a clear photo of the affected plant part
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleImageCapture}
                  className="hidden"
                  id="image-capture"
                />
                <label htmlFor="image-capture">
                  <Button className="bg-green-600 hover:bg-green-700 cursor-pointer">
                    <Camera className="mr-2 h-4 w-4" />
                    Take Photo
                  </Button>
                </label>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative rounded-xl overflow-hidden">
                  <Image
                    src={image}
                    alt="Captured plant"
                    width={400}
                    height={300}
                    className="w-full h-64 object-cover"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={analyzeImage}
                    disabled={analyzing}
                    className="flex-1 bg-green-600 hover:bg-green-700"
                  >
                    {analyzing ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Camera className="mr-2 h-4 w-4" />
                        Analyze
                      </>
                    )}
                  </Button>
                  <Button variant="outline" onClick={resetAnalysis}>
                    Retake
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Results Section */}
          <div className="bg-white rounded-2xl p-6 shadow-lg">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Analysis Results</h2>
            
            {!result ? (
              <div className="text-center py-12">
                <div className="h-16 w-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <AlertCircle className="h-8 w-8 text-gray-400" />
                </div>
                <p className="text-gray-500">
                  {image ? "Click 'Analyze' to get results" : "Upload an image to start analysis"}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className={`p-4 rounded-xl ${
                  result.status === 'error' 
                    ? 'bg-red-50 border border-red-200' 
                    : result.status === 'warning'
                    ? 'bg-yellow-50 border border-yellow-200'
                    : 'bg-green-50 border border-green-200'
                }`}>
                  <div className="flex items-center gap-2 mb-2">
                    {result.status === 'error' ? (
                      <AlertCircle className="h-5 w-5 text-red-600" />
                    ) : result.status === 'warning' ? (
                      <AlertCircle className="h-5 w-5 text-yellow-600" />
                    ) : (
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    )}
                    <span className={`font-semibold ${
                      result.status === 'error' 
                        ? 'text-red-900' 
                        : result.status === 'warning'
                        ? 'text-yellow-900'
                        : 'text-green-900'
                    }`}>
                      {result.disease}
                    </span>
                  </div>
                  
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Confidence:</span>
                      <span className="font-medium">{result.confidence}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Severity:</span>
                      <span className="font-medium">{result.severity}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                  <h3 className="font-semibold text-blue-900 mb-2">Recommended Treatment</h3>
                  <p className="text-sm text-blue-800">{result.treatment}</p>
                </div>

                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1">
                    Save Results
                  </Button>
                  <Button variant="outline" className="flex-1">
                    Get Expert Advice
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
