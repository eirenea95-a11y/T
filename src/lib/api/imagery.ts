// TailSentry API v1 - Optical Imagery Management (Spec §3.7, §12.16)
import { createServerFn } from '@tanstack/start';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';

const uploadImagerySchema = z.object({
  site_id: z.string().uuid(),
  captured_at: z.string().datetime(),
  source: z.enum(['sentinel-2', 'landsat', 'planet', 'drone', 'manual_photo']).default('sentinel-2'),
  cloud_cover_pct: z.number().min(0).max(100).optional().default(0),
  pond_area_ha: z.number().optional(),
  image_url: z.string().url(),
  notes: z.string().optional()
});

export const uploadOpticalImage = createServerFn({ method: 'POST' })
  .validator((data: unknown) => uploadImagerySchema.parse(data))
  .handler(async ({ data }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!
    );

    const { data: image, error } = await supabase
      .from('optical_images')
      .insert({
        site_id: data.site_id,
        captured_at: data.captured_at,
        source: data.source,
        cloud_cover_pct: data.cloud_cover_pct,
        pond_area_ha: data.pond_area_ha,
        image_url: data.image_url,
        notes: data.notes
      })
      .select()
      .single();

    if (error) throw error;

    return { success: true, image };
  });

const getImageryComparisonSchema = z.object({
  site_id: z.string().uuid(),
  before_id: z.string().uuid(),
  after_id: z.string().uuid()
});

export const getImageryForComparison = createServerFn({ method: 'GET' })
  .validator((data: unknown) => getImageryComparisonSchema.parse(data))
  .handler(async ({ data }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_ANON_KEY!
    );

    const { data: images } = await supabase
      .from('optical_images')
      .select('*')
      .in('id', [data.before_id, data.after_id])
      .eq('site_id', data.site_id);

    if (!images || images.length !== 2) {
      throw new Error('Could not find both images for comparison');
    }

    return {
      before: images.find(i => i.id === data.before_id),
      after: images.find(i => i.id === data.after_id)
    };
  });

const listSiteImagerySchema = z.object({
  site_id: z.string().uuid(),
  limit: z.number().default(20),
  offset: z.number().default(0),
  source: z.enum(['sentinel-2', 'landsat', 'planet', 'drone', 'manual_photo']).optional()
});

export const listSiteImagery = createServerFn({ method: 'GET' })
  .validator((data: unknown) => listSiteImagerySchema.parse(data))
  .handler(async ({ data }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_ANON_KEY!
    );

    let query = supabase
      .from('optical_images')
      .select('*', { count: 'exact' })
      .eq('site_id', data.site_id)
      .order('captured_at', { ascending: false })
      .range(data.offset, data.offset + data.limit - 1);

    if (data.source) {
      query = query.eq('source', data.source);
    }

    const { data: images, count } = await query;

    return {
      images: images || [],
      total: count ?? 0,
      limit: data.limit,
      offset: data.offset
    };
  });
