// Optical Imagery Comparison Component (Spec §3.7)
import React, { useState } from 'react';
import { Slider } from '@/components/ui/slider';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Download, Calendar, Cloud } from 'lucide-react';

interface OpticalImage {
  id: string;
  site_id: string;
  captured_at: string;
  source: 'sentinel-2' | 'landsat' | 'planet' | 'drone' | 'manual_photo';
  cloud_cover_pct: number;
  pond_area_ha?: number;
  image_url: string;
  notes?: string;
}

interface ImageryComparisonPanelProps {
  images: OpticalImage[];
  siteId: string;
  onCompare?: (beforeId: string, afterId: string) => void;
}

export function ImageryComparisonPanel({ images, siteId, onCompare }: ImageryComparisonPanelProps) {
  const [beforeImage, setBeforeImage] = useState<string>('');
  const [afterImage, setAfterImage] = useState<string>('');
  const [sliderPosition, setSliderPosition] = useState(50);
  const [selectedSource, setSelectedSource] = useState<string>('all');

  const sortedImages = [...images].sort((a, b) => 
    new Date(b.captured_at).getTime() - new Date(a.captured_at).getTime()
  );

  const filteredImages = selectedSource === 'all' 
    ? sortedImages 
    : sortedImages.filter(img => img.source === selectedSource);

  const beforeImgData = images.find(i => i.id === beforeImage);
  const afterImgData = images.find(i => i.id === afterImage);

  const handleDownload = () => {
    // In production, generate composite image
    console.log('Downloading comparison image...');
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Optical Imagery Comparison</span>
          <Button variant="outline" size="sm" onClick={handleDownload}>
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Image Source Filter */}
        <div className="flex items-center gap-4">
          <Select value={selectedSource} onValueChange={setSelectedSource}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Filter by source" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sources</SelectItem>
              <SelectItem value="sentinel-2">Sentinel-2</SelectItem>
              <SelectItem value="landsat">Landsat</SelectItem>
              <SelectItem value="planet">Planet</SelectItem>
              <SelectItem value="drone">Drone</SelectItem>
              <SelectItem value="manual_photo">Manual Photo</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Image Selection */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Before Image</label>
            <Select value={beforeImage} onValueChange={setBeforeImage}>
              <SelectTrigger>
                <SelectValue placeholder="Select before image" />
              </SelectTrigger>
              <SelectContent>
                {filteredImages.map(img => (
                  <SelectItem key={img.id} value={img.id}>
                    {new Date(img.captured_at).toLocaleDateString()} - {img.source}
                    {img.cloud_cover_pct > 0 && ` (${img.cloud_cover_pct}% clouds)`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {beforeImgData && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Calendar className="w-3 h-3" />
                {new Date(beforeImgData.captured_at).toLocaleString()}
                <Cloud className="w-3 h-3 ml-2" />
                {beforeImgData.cloud_cover_pct}% cloud cover
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">After Image</label>
            <Select value={afterImage} onValueChange={setAfterImage}>
              <SelectTrigger>
                <SelectValue placeholder="Select after image" />
              </SelectTrigger>
              <SelectContent>
                {filteredImages.map(img => (
                  <SelectItem key={img.id} value={img.id}>
                    {new Date(img.captured_at).toLocaleDateString()} - {img.source}
                    {img.cloud_cover_pct > 0 && ` (${img.cloud_cover_pct}% clouds)`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {afterImgData && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Calendar className="w-3 h-3" />
                {new Date(afterImgData.captured_at).toLocaleString()}
                <Cloud className="w-3 h-3 ml-2" />
                {afterImgData.cloud_cover_pct}% cloud cover
              </div>
            )}
          </div>
        </div>

        {/* Comparison Viewer */}
        {beforeImgData && afterImgData ? (
          <div className="relative aspect-video bg-muted rounded-lg overflow-hidden">
            {/* Before Image (left side) */}
            <div 
              className="absolute inset-y-0 left-0 overflow-hidden"
              style={{ width: `${sliderPosition}%` }}
            >
              <img 
                src={beforeImgData.image_url} 
                alt="Before"
                className="h-full w-auto max-w-none object-cover"
                style={{ width: '100%' }}
              />
              <Badge className="absolute top-2 left-2 bg-blue-600">
                Before: {new Date(beforeImgData.captured_at).toLocaleDateString()}
              </Badge>
            </div>

            {/* After Image (full width, shown on right) */}
            <img 
              src={afterImgData.image_url} 
              alt="After"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <Badge className="absolute top-2 right-2 bg-green-600">
              After: {new Date(afterImgData.captured_at).toLocaleDateString()}
            </Badge>

            {/* Slider Control */}
            <div className="absolute inset-x-0 bottom-4 px-8">
              <Slider
                value={[sliderPosition]}
                onValueChange={([val]) => setSliderPosition(val)}
                min={0}
                max={100}
                step={1}
                className="w-full"
              />
            </div>

            {/* Divider Line */}
            <div 
              className="absolute inset-y-0 w-1 bg-white cursor-ew-resize shadow-lg"
              style={{ left: `${sliderPosition}%` }}
            >
              <div className="absolute inset-y-0 w-8 -ml-4 flex items-center justify-center">
                <div className="w-4 h-4 rounded-full bg-white shadow-md flex items-center justify-center">
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path d="M15 18l-6-6 6-6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="aspect-video bg-muted rounded-lg flex items-center justify-center text-muted-foreground">
            Select two images to compare changes over time
          </div>
        )}

        {/* Pond Area Analysis */}
        {(beforeImgData?.pond_area_ha || afterImgData?.pond_area_ha) && (
          <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
            <div>
              <p className="text-sm text-muted-foreground">Before Pond Area</p>
              <p className="text-2xl font-bold">{beforeImgData?.pond_area_ha ?? 'N/A'} ha</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">After Pond Area</p>
              <p className="text-2xl font-bold">{afterImgData?.pond_area_ha ?? 'N/A'} ha</p>
              {beforeImgData?.pond_area_ha && afterImgData?.pond_area_ha && (
                <p className="text-xs text-muted-foreground mt-1">
                  Change: {((afterImgData.pond_area_ha - beforeImgData.pond_area_ha)).toFixed(2)} ha
                  ({(((afterImgData.pond_area_ha - beforeImgData.pond_area_ha) / beforeImgData.pond_area_ha) * 100).toFixed(1)}%)
                </p>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
