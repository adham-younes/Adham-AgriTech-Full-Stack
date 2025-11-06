'use client'

import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { MapPin, Satellite, Layers, ZoomIn, ZoomOut, RefreshCw, Ruler } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import mapboxgl, { mapStyles } from '@/lib/mapbox-config';
import 'mapbox-gl/dist/mapbox-gl.css';

function getStyleUrl(style: string): string {
  // Using MapLibre demo style for a stable, tokenless base map
  return 'https://demotiles.maplibre.org/style.json'
}

export function SatelliteImageryCard() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [fieldId, setFieldId] = useState("");
  const [ndviValue, setNdviValue] = useState<number | null>(null);
  const [mapStyle, setMapStyle] = useState('satellite');
  const [coordinates, setCoordinates] = useState<[number, number]>([31.2357, 30.0444]); // Default to Cairo
  const [zoom, setZoom] = useState(15);
  const [showNDVI, setShowNDVI] = useState(false);
  const [dateRange, setDateRange] = useState({
    start: format(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
    end: format(new Date(), 'yyyy-MM-dd')
  });

  // Initialize map when component mounts
  useEffect(() => {
    if (!mapContainer.current || !process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN) {
      console.error('Mapbox token is not configured');
      return;
    }
    
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: `mapbox://styles/mapbox/${mapStyle}`,
      center: coordinates,
      zoom: zoom,
      maxZoom: 22,
      minZoom: 8,
      pitch: 45, // Tilt the map for a 3D effect
      bearing: 0,
      antialias: true,
      attributionControl: false
    });

    // Add navigation control
    map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');
    
    // Add scale control
    map.current.addControl(new mapboxgl.ScaleControl({
      maxWidth: 100,
      unit: 'metric'
    }));

    // Clean up on unmount
    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, []);

  // Update map style when it changes
  useEffect(() => {
    if (map.current) {
      map.current.setStyle(`mapbox://styles/mapbox/${mapStyle}`);
    }
  }, [mapStyle]);
  
  // Add 3D terrain when available
  useEffect(() => {
    if (!map.current) return;
    
    const add3DTerrain = () => {
      if (map.current?.style?._loaded) {
        map.current.addSource('mapbox-dem', {
          type: 'raster-dem',
          url: 'mapbox://mapbox.mapbox-terrain-dem-v1',
          tileSize: 512,
          maxzoom: 14
        });
        
        map.current.setTerrain({ source: 'mapbox-dem', exaggeration: 1.5 });
      } else {
        setTimeout(add3DTerrain, 100);
      }
    };
    
    if (mapStyle === 'satellite') {
      map.current.on('load', add3DTerrain);
    }
    
    return () => {
      if (map.current) {
        map.current.off('load', add3DTerrain);
      }
    };
  }, [mapStyle]);

  // Handle zoom changes
  useEffect(() => {
    if (map.current) {
      map.current.zoomTo(zoom);
    }
  }, [zoom]);

  const handleSearch = async () => {
    if (!fieldId) return;
    
    setIsLoading(true);
    try {
      // In a real implementation, fetch field coordinates from your database
      // For demo, we'll use a sample field in Egypt
      const fieldData = {
        coordinates: [31.2357, 30.0444], // Cairo coordinates
        name: 'حقل تجريبي',
        area: '25 فدان',
        cropType: 'قمح'
      };

      // Update map view
      if (map.current) {
        map.current.flyTo({
          center: fieldData.coordinates as [number, number],
          zoom: 16,
          essential: true
        });
      }

      // Simulate NDVI data fetch
      await new Promise<void>(resolve => setTimeout(resolve, 1500));
      setNdviValue(0.75); // Example NDVI value
      
      // In a real app, you would fetch actual NDVI data here
      // const response = await fetch(`/api/ndvi?lat=${fieldData.coordinates[1]}&lng=${fieldData.coordinates[0]}`);
      // const data = await response.json();
      // setNdviValue(data.value);
      
    } catch (error) {
      console.error("Error fetching field data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleZoomIn = (): void => {
    if (zoom < 20) {
      const newZoom = zoom + 1;
      setZoom(newZoom);
      if (map.current) {
        map.current.zoomTo(newZoom, { duration: 500 });
      }
    }
  };

  const handleZoomOut = (): void => {
    if (zoom > 10) {
      const newZoom = zoom - 1;
      setZoom(newZoom);
      if (map.current) {
        map.current.zoomTo(newZoom, { duration: 500 });
      }
    }
  };

  const toggleNDVI = () => {
    const newShowNDVI = !showNDVI;
    setShowNDVI(newShowNDVI);
    
    if (map.current) {
      if (newShowNDVI) {
        // Add NDVI layer (this is a simplified example)
        map.current.addSource('ndvi', {
          type: 'raster',
          url: 'mapbox://mapbox.satellite',
          tileSize: 256
        });
        
        map.current.addLayer({
          id: 'ndvi-layer',
          type: 'raster',
          source: 'ndvi',
          paint: {
            'raster-opacity': 0.7,
            'raster-fade-duration': 0
          }
        });
      } else {
        // Remove NDVI layer
        if (map.current.getLayer('ndvi-layer')) {
          map.current.removeLayer('ndvi-layer');
        }
        if (map.current.getSource('ndvi')) {
          (map.current.getSource('ndvi') as mapboxgl.RasterSource).clear();
        }
      }
    }
  };

  return (
    <Card className="glass-card border-primary/20 shadow-3d hover:shadow-3d-lg transition-all duration-300">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Satellite className="h-5 w-5" />
          المراقبة بالأقمار الصناعية
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <div className="flex-1 space-y-2">
              <Label htmlFor="fieldId">معرف الحقل أو الإحداثيات</Label>
              <div className="flex gap-2">
                <Input
                  id="fieldId"
                  placeholder="أدخل معرف الحقل أو الإحداثيات"
                  value={fieldId}
                  onChange={(e) => setFieldId(e.target.value)}
                  dir="ltr"
                  className="flex-1 text-left"
                />
                <Button 
                  onClick={handleSearch} 
                  disabled={!fieldId || isLoading}
                  className="whitespace-nowrap"
                >
                  {isLoading ? (
                    <RefreshCw className="h-4 w-4 animate-spin ml-2" />
                  ) : (
                    <MapPin className="h-4 w-4 ml-2" />
                  )}
                  بحث
                </Button>
              </div>
            </div>
            
            <div className="flex items-end gap-2">
              <Button 
                variant={showNDVI ? "default" : "outline"}
                size="sm"
                onClick={toggleNDVI}
                className="gap-1.5"
              >
                <Layers className="h-3.5 w-3.5" />
                {showNDVI ? 'إخفاء NDVI' : 'عرض NDVI'}
              </Button>
              
              <Button 
                variant="outline" 
                size="icon" 
                onClick={handleZoomIn}
                disabled={zoom >= 20}
                className="h-9 w-9"
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
              
              <Button 
                variant="outline" 
                size="icon" 
                onClick={handleZoomOut}
                disabled={zoom <= 10}
                className="h-9 w-9"
              >
                <ZoomOut className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="relative rounded-lg overflow-hidden border border-border/50 h-[500px] bg-muted/20">
            <div ref={mapContainer} className="w-full h-full" />
            
            {ndviValue !== null && (
              <div className="absolute top-4 right-4 bg-background/90 backdrop-blur-sm rounded-lg p-3 border border-border/50 shadow-lg">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium">مؤشر NDVI</span>
                  <div className="h-3 w-3 rounded-full" style={{
                    backgroundColor: ndviValue > 0.6 ? '#16a34a' : ndviValue > 0.4 ? '#f59e0b' : '#ef4444'
                  }} />
                </div>
                <div className="text-2xl font-bold">
                  {ndviValue.toFixed(2)}
                  <span className="text-xs text-muted-foreground mr-1">
                    {ndviValue > 0.6 ? 'صحي جداً' : ndviValue > 0.4 ? 'جيد' : 'يحتاج عناية'}
                  </span>
                </div>
                <div className="mt-2 h-2 bg-muted rounded-full overflow-hidden w-32">
                  <div 
                    className="h-full bg-gradient-to-r from-red-500 via-yellow-500 to-green-500" 
                    style={{ width: `${ndviValue * 100}%` }}
                  />
                </div>
              </div>
            )}
            
            <div className="absolute bottom-4 left-4 bg-background/90 backdrop-blur-sm rounded-lg p-2 border border-border/50 shadow-lg">
              <div className="text-xs text-muted-foreground flex items-center">
                <Ruler className="h-3 w-3 ml-1" />
                <span>مقياس: 1:{Math.round(100000 / Math.pow(2, zoom))}</span>
              </div>
            </div>
            
            <div className="absolute top-4 left-4 flex flex-col gap-2">
              <Button 
                variant="outline" 
                size="icon" 
                className="h-9 w-9 bg-background/90"
                onClick={() => setMapStyle('satellite')}
                data-active={mapStyle === 'satellite'}
              >
                <Satellite className="h-4 w-4" />
              </Button>
              <Button 
                variant="outline" 
                size="icon" 
                className="h-9 w-9 bg-background/90"
                onClick={() => setMapStyle('satellite-streets')}
                data-active={mapStyle === 'satellite-streets'}
              >
                <MapPin className="h-4 w-4" />
              </Button>
            </div>
          </div>
          
          <Tabs defaultValue="analysis" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="analysis">التحليل</TabsTrigger>
              <TabsTrigger value="history">السجل</TabsTrigger>
              <TabsTrigger value="settings">الإعدادات</TabsTrigger>
            </TabsList>
            <TabsContent value="analysis" className="p-4 border rounded-b-lg">
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium mb-2">حالة المحصول</h4>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-red-500 via-yellow-500 to-green-500" 
                      style={{ width: `${(ndviValue || 0) * 100}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground mt-1">
                    <span>سيء</span>
                    <span>جيد</span>
                    <span>ممتاز</span>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm font-medium mb-1">آخر تحديث</div>
                    <div className="text-sm text-muted-foreground">
                      {format(new Date(), 'dd MMM yyyy', { locale: ar })}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm font-medium mb-1">دقة الصورة</div>
                    <div className="text-sm text-muted-foreground">3m/pixel</div>
                  </div>
                </div>
              </div>
            </TabsContent>
            <TabsContent value="history" className="p-4 border rounded-b-lg">
              <p className="text-sm text-muted-foreground text-center py-4">
                سجل الصور متوفر مع الاشتراك المميز
              </p>
            </TabsContent>
            <TabsContent value="settings" className="p-4 border rounded-b-lg">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="dateRange">نطاق التاريخ</Label>
                  <div className="grid grid-cols-2 gap-2 mt-1">
                    <Input 
                      type="date" 
                      value={dateRange.start}
                      onChange={(e) => setDateRange(prev => ({...prev, start: e.target.value}))}
                    />
                    <Input 
                      type="date" 
                      value={dateRange.end}
                      onChange={(e) => setDateRange(prev => ({...prev, end: e.target.value}))}
                    />
                  </div>
                </div>
                <div>
                  <Label>نوع التحليل</Label>
                  <div className="mt-2 space-y-2">
                    <div className="flex items-center space-x-2 space-x-reverse">
                      <input type="radio" id="ndvi" name="analysisType" className="h-4 w-4" defaultChecked />
                      <Label htmlFor="ndvi" className="text-sm font-normal">مؤشر الغطاء النباتي (NDVI)</Label>
                    </div>
                    <div className="flex items-center space-x-2 space-x-reverse">
                      <input type="radio" id="ndwi" name="analysisType" className="h-4 w-4" disabled />
                      <Label htmlFor="ndwi" className="text-sm font-normal text-muted-foreground">مؤشر المياه (NDWI)</Label>
                    </div>
                    <div className="flex items-center space-x-2 space-x-reverse">
                      <input type="radio" id="ndre" name="analysisType" className="h-4 w-4" disabled />
                      <Label htmlFor="ndre" className="text-sm font-normal text-muted-foreground">مؤشر الكلوروفيل (NDRE)</Label>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </CardContent>
    </Card>
  )
}
