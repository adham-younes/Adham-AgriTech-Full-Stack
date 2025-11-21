"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Upload, Activity, Sprout, Bug, CheckCircle, BarChart3 } from "lucide-react"
import { useTranslation } from "@/lib/i18n/use-language"
import Image from "next/image"

export default function AIDiagnosticsPage() {
    const { t, language } = useTranslation()
    const [activeTab, setActiveTab] = useState("disease")
    const [isAnalyzing, setIsAnalyzing] = useState(false)
    const [selectedImage, setSelectedImage] = useState<string | null>(null)
    const [result, setResult] = useState<any>(null)
    const [models, setModels] = useState<any[]>([])

    // Fetch models on load
    useEffect(() => {
        fetch('/api/ai/models')
            .then(res => res.json())
            .then(data => {
                if (data.success) setModels(data.data)
            })
    }, [])

    const handleImageUpload = (e: any) => {
        const file = e.target.files[0]
        if (file) {
            const reader = new FileReader()
            reader.onloadend = () => {
                setSelectedImage(reader.result as string)
                setResult(null)
            }
            reader.readAsDataURL(file)
        }
    }

    const analyzeDisease = async () => {
        if (!selectedImage) return
        setIsAnalyzing(true)
        try {
            const res = await fetch('/api/ai/predict-disease', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    image_url: "demo_image.jpg", // In real app, upload to storage first
                    field_id: null // Optional
                })
            })
            const data = await res.json()
            if (data.success) {
                setResult(data.data)
            }
        } catch (error) {
            console.error("Analysis failed", error)
        } finally {
            setIsAnalyzing(false)
        }
    }

    const analyzeSoil = async () => {
        if (!selectedImage) return
        setIsAnalyzing(true)
        try {
            const res = await fetch('/api/ai/analyze-soil', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    image_url: "demo_soil.jpg",
                    field_id: null
                })
            })
            const data = await res.json()
            if (data.success) {
                setResult(data.data)
            }
        } catch (error) {
            console.error("Analysis failed", error)
        } finally {
            setIsAnalyzing(false)
        }
    }

    return (
        <div className="container mx-auto p-6 space-y-8">
            <div className="flex flex-col gap-2">
                <h1 className="text-3xl font-bold tracking-tight">
                    {language === 'ar' ? 'المركز الذكي للتشخيص' : 'AI Diagnostics Hub'}
                </h1>
                <p className="text-muted-foreground">
                    {language === 'ar'
                        ? 'استخدم أحدث نماذج الذكاء الاصطناعي لتشخيص الأمراض وتحليل التربة بدقة عالية'
                        : 'Leverage state-of-the-art AI models for disease diagnosis and soil analysis'}
                </p>
            </div>

            <div className="grid gap-6 md:grid-cols-4">
                {/* Stats Cards */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            {language === 'ar' ? 'النماذج النشطة' : 'Active Models'}
                        </CardTitle>
                        <Activity className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{models.length}</div>
                        <p className="text-xs text-muted-foreground">
                            {language === 'ar' ? 'جاهزة للعمل' : 'Operational'}
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            {language === 'ar' ? 'دقة التشخيص' : 'Avg Accuracy'}
                        </CardTitle>
                        <CheckCircle className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {Array.isArray(models) && models.length > 0
                                ? (models.reduce((acc, m) => acc + Number(m.accuracy || 0), 0) / models.length).toFixed(1) + '%'
                                : '0%'}
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Tabs defaultValue="disease" className="space-y-4" onValueChange={(v) => { setActiveTab(v); setResult(null); setSelectedImage(null) }}>
                <TabsList>
                    <TabsTrigger value="disease" className="gap-2">
                        <Bug className="h-4 w-4" />
                        {language === 'ar' ? 'كشف الأمراض' : 'Disease Detection'}
                    </TabsTrigger>
                    <TabsTrigger value="soil" className="gap-2">
                        <Sprout className="h-4 w-4" />
                        {language === 'ar' ? 'تحليل التربة' : 'Soil Analysis'}
                    </TabsTrigger>
                    <TabsTrigger value="models" className="gap-2">
                        <BarChart3 className="h-4 w-4" />
                        {language === 'ar' ? 'سجل النماذج' : 'Model Registry'}
                    </TabsTrigger>
                </TabsList>

                {/* Disease Detection Tab */}
                <TabsContent value="disease" className="space-y-4">
                    <div className="grid gap-6 md:grid-cols-2">
                        <Card>
                            <CardHeader>
                                <CardTitle>{language === 'ar' ? 'رفع صورة النبات' : 'Upload Plant Image'}</CardTitle>
                                <CardDescription>
                                    {language === 'ar'
                                        ? 'التقط صورة واضحة للورقة أو الجزء المصاب'
                                        : 'Take a clear photo of the affected leaf or plant part'}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-center w-full">
                                    <label className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 dark:hover:bg-gray-800 dark:bg-gray-900 border-gray-300 dark:border-gray-700">
                                        {selectedImage ? (
                                            <img src={selectedImage} alt="Preview" className="h-full object-contain" />
                                        ) : (
                                            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                                <Upload className="w-8 h-8 mb-4 text-gray-500" />
                                                <p className="mb-2 text-sm text-gray-500">
                                                    <span className="font-semibold">{language === 'ar' ? 'اضغط للرفع' : 'Click to upload'}</span>
                                                </p>
                                            </div>
                                        )}
                                        <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                                    </label>
                                </div>
                                <Button
                                    className="w-full"
                                    disabled={!selectedImage || isAnalyzing}
                                    onClick={analyzeDisease}
                                >
                                    {isAnalyzing
                                        ? (language === 'ar' ? 'جاري التحليل...' : 'Analyzing...')
                                        : (language === 'ar' ? 'تشخيص المرض' : 'Diagnose Disease')}
                                </Button>
                            </CardContent>
                        </Card>

                        {result && (
                            <Card className="border-l-4 border-l-primary">
                                <CardHeader>
                                    <CardTitle className="flex items-center justify-between">
                                        <span>{language === 'ar' ? 'نتيجة التشخيص' : 'Diagnosis Result'}</span>
                                        {result.prediction && (
                                            <Badge variant={result.prediction.confidence_score > 90 ? "default" : "secondary"}>
                                                {result.prediction.confidence_score.toFixed(1)}% {language === 'ar' ? 'ثقة' : 'Confidence'}
                                            </Badge>
                                        )}
                                    </CardTitle>
                                    <CardDescription>
                                        {language === 'ar' ? 'تم التحليل بواسطة: ' : 'Analyzed by: '}
                                        {result.model?.name} ({result.model?.version})
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div>
                                        <h3 className="font-bold text-lg text-red-600 dark:text-red-400">
                                            {result.disease ? (language === 'ar' ? result.disease.name_ar : result.disease.name_en) : ''}
                                        </h3>
                                    </div>

                                    <div className="space-y-2">
                                        <h4 className="font-semibold text-sm">{language === 'ar' ? 'الإجراء الموصى به:' : 'Recommended Action:'}</h4>
                                        <p className="text-sm text-muted-foreground">
                                            {language === 'ar'
                                                ? 'يرجى مراجعة قسم "قاعدة المعرفة" للحصول على تفاصيل العلاج الكاملة.'
                                                : 'Please check the "Knowledge Base" section for full treatment details.'}
                                        </p>
                                    </div>

                                    <div className="pt-4">
                                        <div className="flex items-center justify-between text-sm mb-1">
                                            <span>{language === 'ar' ? 'مستوى الخطر' : 'Severity Level'}</span>
                                            <span className="font-medium">High</span>
                                        </div>
                                        <Progress value={85} className="h-2 bg-red-100 dark:bg-red-900" />
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </TabsContent>

                {/* Soil Analysis Tab */}
                <TabsContent value="soil" className="space-y-4">
                    <div className="grid gap-6 md:grid-cols-2">
                        <Card>
                            <CardHeader>
                                <CardTitle>{language === 'ar' ? 'رفع صورة التربة' : 'Upload Soil Image'}</CardTitle>
                                <CardDescription>
                                    {language === 'ar'
                                        ? 'التقط صورة قريبة للتربة لتحليل القوام واللون'
                                        : 'Take a close-up photo of the soil for texture and color analysis'}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-center w-full">
                                    <label className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 dark:hover:bg-gray-800 dark:bg-gray-900 border-gray-300 dark:border-gray-700">
                                        {selectedImage ? (
                                            <img src={selectedImage} alt="Preview" className="h-full object-contain" />
                                        ) : (
                                            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                                <Upload className="w-8 h-8 mb-4 text-gray-500" />
                                                <p className="mb-2 text-sm text-gray-500">
                                                    <span className="font-semibold">{language === 'ar' ? 'اضغط للرفع' : 'Click to upload'}</span>
                                                </p>
                                            </div>
                                        )}
                                        <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                                    </label>
                                </div>
                                <Button
                                    className="w-full"
                                    disabled={!selectedImage || isAnalyzing}
                                    onClick={analyzeSoil}
                                >
                                    {isAnalyzing
                                        ? (language === 'ar' ? 'جاري التحليل...' : 'Analyzing...')
                                        : (language === 'ar' ? 'تحليل التربة' : 'Analyze Soil')}
                                </Button>
                            </CardContent>
                        </Card>

                        {result && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center justify-between">
                                        <span>{language === 'ar' ? 'تقرير التربة' : 'Soil Report'}</span>
                                        <Badge variant="outline">
                                            {result.analysis.confidence_score.toFixed(1)}% {language === 'ar' ? 'دقة' : 'Accuracy'}
                                        </Badge>
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="p-4 bg-muted rounded-lg text-center">
                                            <div className="text-2xl font-bold text-primary">{result.analysis.predicted_ph}</div>
                                            <div className="text-xs text-muted-foreground">pH Level</div>
                                        </div>
                                        <div className="p-4 bg-muted rounded-lg text-center">
                                            <div className="text-2xl font-bold text-blue-500">{result.analysis.predicted_moisture}%</div>
                                            <div className="text-xs text-muted-foreground">Moisture</div>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <div className="space-y-1">
                                            <div className="flex justify-between text-sm">
                                                <span>Nitrogen (N)</span>
                                                <span>{result.analysis.predicted_nitrogen} ppm</span>
                                            </div>
                                            <Progress value={(result.analysis.predicted_nitrogen / 100) * 100} />
                                        </div>
                                        <div className="space-y-1">
                                            <div className="flex justify-between text-sm">
                                                <span>Phosphorus (P)</span>
                                                <span>{result.analysis.predicted_phosphorus} ppm</span>
                                            </div>
                                            <Progress value={(result.analysis.predicted_phosphorus / 60) * 100} />
                                        </div>
                                        <div className="space-y-1">
                                            <div className="flex justify-between text-sm">
                                                <span>Potassium (K)</span>
                                                <span>{result.analysis.predicted_potassium} ppm</span>
                                            </div>
                                            <Progress value={(result.analysis.predicted_potassium / 300) * 100} />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </TabsContent>

                {/* Models Registry Tab */}
                <TabsContent value="models">
                    <Card>
                        <CardHeader>
                            <CardTitle>{language === 'ar' ? 'سجل نماذج الذكاء الاصطناعي' : 'AI Models Registry'}</CardTitle>
                            <CardDescription>
                                {language === 'ar'
                                    ? 'قائمة بجميع النماذج النشطة وإحصائيات أدائها'
                                    : 'List of all active models and their performance stats'}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {models.map((model, i) => (
                                    <div key={i} className="flex items-center justify-between p-4 border rounded-lg">
                                        <div>
                                            <h4 className="font-bold">{model.model_name}</h4>
                                            <p className="text-sm text-muted-foreground">
                                                {language === 'ar' ? model.description_ar : model.description_en}
                                            </p>
                                            <div className="flex gap-2 mt-2">
                                                <Badge variant="secondary">{model.framework}</Badge>
                                                <Badge variant="outline">{model.model_version}</Badge>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-2xl font-bold text-green-600">{model.accuracy}%</div>
                                            <div className="text-xs text-muted-foreground">Accuracy</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    )
}
