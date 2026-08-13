import { createFileRoute } from '@tanstack/react-router';
import { ImageryComparisonPanel } from '@/components/imagery/comparison-panel';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Upload, Image } from 'lucide-react';

export const Route = createFileRoute('/imagery')({
  component: ImageryPage
});

function ImageryPage() {
  // Mock data - in production, fetch from API
  const mockImages = [
    {
      id: 'img-1',
      site_id: 'site-1',
      captured_at: '2024-01-15T10:30:00Z',
      source: 'sentinel-2' as const,
      cloud_cover_pct: 5,
      pond_area_ha: 12.5,
      image_url: 'https://via.placeholder.com/800x600?text=Before+Image',
      notes: 'Clear day, good visibility'
    },
    {
      id: 'img-2',
      site_id: 'site-1',
      captured_at: '2024-02-15T10:30:00Z',
      source: 'sentinel-2' as const,
      cloud_cover_pct: 15,
      pond_area_ha: 13.2,
      image_url: 'https://via.placeholder.com/800x600?text=After+Image',
      notes: 'Slight cloud cover'
    },
    {
      id: 'img-3',
      site_id: 'site-1',
      captured_at: '2024-03-15T10:30:00Z',
      source: 'drone' as const,
      cloud_cover_pct: 0,
      pond_area_ha: 14.1,
      image_url: 'https://via.placeholder.com/800x600?text=Drone+Photo',
      notes: 'High resolution drone survey'
    }
  ];

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Optical Imagery</h1>
          <p className="text-muted-foreground">Satellite and drone imagery analysis with change detection</p>
        </div>
        <Button>
          <Upload className="w-4 h-4 mr-2" />
          Upload Imagery
        </Button>
      </div>

      {/* Comparison Panel */}
      <ImageryComparisonPanel 
        images={mockImages}
        siteId="site-1"
      />

      {/* Image Gallery */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Image className="w-5 h-5" />
            All Imagery
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {mockImages.map(img => (
              <div key={img.id} className="border rounded-lg overflow-hidden hover:shadow-lg transition-shadow">
                <img 
                  src={img.image_url} 
                  alt={`Captured ${img.captured_at}`}
                  className="w-full h-48 object-cover"
                />
                <div className="p-4 space-y-2">
                  <div className="flex justify-between items-start">
                    <span className="font-medium capitalize">{img.source}</span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(img.captured_at).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    {img.cloud_cover_pct > 0 && (
                      <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                        {img.cloud_cover_pct}% clouds
                      </span>
                    )}
                    {img.pond_area_ha && (
                      <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                        {img.pond_area_ha} ha
                      </span>
                    )}
                  </div>
                  {img.notes && (
                    <p className="text-sm text-muted-foreground">{img.notes}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
