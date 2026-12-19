import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { formatLocalDate } from '@/lib/utils';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const formData = await request.formData();
  const file = formData.get('file') as File | null;
  const photoDate = (formData.get('photo_date') as string) || formatLocalDate();
  const pose = (formData.get('pose') as string) || 'front';
  const weightKgRaw = formData.get('weight_kg') as string | null;
  const notes = (formData.get('notes') as string) || '';

  if (!file) return NextResponse.json({ error: 'Image file is required' }, { status: 400 });
  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json({ error: 'Only JPEG, PNG, and WEBP images are supported' }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'Max photo size is 5 MB' }, { status: 400 });
  }

  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const storagePath = `${user.id}/${Date.now()}-${pose}.${ext}`;

  const arrayBuffer = await file.arrayBuffer();
  const { error: uploadErr } = await supabase.storage
    .from('progress-photos')
    .upload(storagePath, arrayBuffer, { contentType: file.type, upsert: false });

  if (uploadErr) return NextResponse.json({ error: uploadErr.message }, { status: 500 });

  const { data: record, error: dbErr } = await supabase
    .from('progress_photos')
    .insert({
      user_id: user.id,
      storage_path: storagePath,
      photo_date: photoDate,
      pose: ['front', 'side', 'back', 'other'].includes(pose) ? pose : 'front',
      weight_kg: weightKgRaw ? Number(weightKgRaw) : null,
      notes,
    })
    .select()
    .single();

  if (dbErr) {
    await supabase.storage.from('progress-photos').remove([storagePath]);
    return NextResponse.json({ error: dbErr.message }, { status: 500 });
  }

  const { data: signed } = await supabase.storage
    .from('progress-photos')
    .createSignedUrl(storagePath, 3600);

  return NextResponse.json({ photo: { ...record, signed_url: signed?.signedUrl ?? null } }, { status: 201 });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing photo id' }, { status: 400 });

  const { data: photo } = await supabase
    .from('progress_photos')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single();

  if (!photo) return NextResponse.json({ error: 'Photo not found' }, { status: 404 });

  await supabase.storage.from('progress-photos').remove([photo.storage_path]);
  await supabase.from('progress_photos').delete().eq('id', id).eq('user_id', user.id);

  return NextResponse.json({ success: true });
}
