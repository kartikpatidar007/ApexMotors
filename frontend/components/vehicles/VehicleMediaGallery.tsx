'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Maximize2, Play, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { formatEnumLabel } from '@/lib/formatters';
import type { VehicleStatus, VehicleVideo } from '@/types/dealership';

interface VehicleMediaGalleryProps {
  title: string;
  status: VehicleStatus;
  primaryImageUrl?: string;
  galleryUrls?: string[];
  exteriorImages?: string[];
  interiorImages?: string[];
  videos?: VehicleVideo[];
}

type MediaTab = 'exterior' | 'interior' | 'video';

function getEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}?autoplay=1`;
    }
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace('/', '');
      if (id) return `https://www.youtube.com/embed/${id}?autoplay=1`;
    }
    if (parsed.hostname.includes('vimeo.com')) {
      const id = parsed.pathname.split('/').filter(Boolean).pop();
      if (id) return `https://player.vimeo.com/video/${id}?autoplay=1`;
    }
  } catch {
    return null;
  }
  return null;
}

export function VehicleMediaGallery({
  title,
  status,
  primaryImageUrl,
  galleryUrls,
  exteriorImages,
  interiorImages,
  videos,
}: VehicleMediaGalleryProps) {
  const fallbackImg =
    'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1400&q=85';

  const extList = useMemo(() => {
    const explicit = Array.isArray(exteriorImages) ? exteriorImages.filter(Boolean) : [];
    if (explicit.length > 0) return explicit;
    const legacy = Array.from(
      new Set([primaryImageUrl, ...(Array.isArray(galleryUrls) ? galleryUrls : [])].filter(Boolean))
    ) as string[];
    return legacy.length > 0 ? legacy : [fallbackImg];
  }, [exteriorImages, primaryImageUrl, galleryUrls]);

  const intList = useMemo(
    () => (Array.isArray(interiorImages) ? interiorImages.filter(Boolean) : []),
    [interiorImages]
  );

  const videoList = useMemo(
    () => (Array.isArray(videos) ? videos.filter((v) => v?.url && v?.title) : []),
    [videos]
  );

  const [activeTab, setActiveTab] = useState<MediaTab>('exterior');
  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [activeVideo, setActiveVideo] = useState<VehicleVideo | null>(null);

  const activePhotos = activeTab === 'interior' && intList.length > 0 ? intList : extList;
  const safeIdx = Math.min(activeIdx, Math.max(0, activePhotos.length - 1));
  const currentPhoto = activePhotos[safeIdx] || fallbackImg;

  const switchTab = (tab: MediaTab) => {
    setActiveTab(tab);
    setActiveIdx(0);
  };

  const goPrev = () =>
    setActiveIdx((i) => (i <= 0 ? activePhotos.length - 1 : i - 1));
  const goNext = () =>
    setActiveIdx((i) => (i >= activePhotos.length - 1 ? 0 : i + 1));

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lightboxOpen, activePhotos.length]);

  return (
    <div className="space-y-4">
      {activeTab === 'video' ? (
        /* VIDEO 2x2 GRID (Image 2 style) */
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
          {videoList.map((vid, idx) => (
            <button
              key={`${vid.title}-${idx}`}
              type="button"
              onClick={() => setActiveVideo(vid)}
              className="group relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-slate-900 text-left cursor-pointer"
            >
              <Image
                src={vid.thumbnailUrl || extList[0] || fallbackImg}
                alt={vid.title}
                fill
                sizes="(max-width: 768px) 100vw, 420px"
                className="object-cover transition-transform duration-500 group-hover:scale-105 opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-slate-900 shadow-lg transition-transform group-hover:scale-110">
                  <Play className="h-5 w-5 fill-current ml-0.5" />
                </span>
              </div>
              <span className="absolute bottom-3 left-3.5 text-sm font-bold text-white drop-shadow">
                {vid.title}
              </span>
            </button>
          ))}
        </div>
      ) : (
        /* EXTERIOR / INTERIOR MAIN VIEWER (Image 3 style) */
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="relative aspect-[16/10] bg-slate-100">
            <Image
              src={currentPhoto}
              alt={`${title} — ${activeTab} ${safeIdx + 1}`}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 58vw"
              onClick={() => setLightboxOpen(true)}
              className="object-cover cursor-zoom-in"
            />

            <div className="absolute left-4 top-4 flex gap-2 pointer-events-none">
              {status === 'available' && (
                <Badge variant="success" className="text-xs px-3 py-1">
                  Available for Immediate Inspection
                </Badge>
              )}
              {status === 'reserved' && (
                <Badge variant="warning" className="text-xs px-3 py-1">
                  Currently Reserved
                </Badge>
              )}
              {(status === 'sold' || status === 'delivered') && (
                <Badge variant="destructive" className="text-xs px-3 py-1">
                  {formatEnumLabel(status)}
                </Badge>
              )}
            </div>

            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label="Open fullscreen gallery"
              className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-slate-900/75 text-white hover:bg-slate-900 transition-colors cursor-pointer"
            >
              <Maximize2 className="h-4 w-4" />
            </button>

            {activePhotos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous photo"
                  className="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-slate-900/65 text-white hover:bg-slate-900 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next photo"
                  className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-slate-900/65 text-white hover:bg-slate-900 transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}

            <div className="absolute bottom-3 right-3 rounded-md bg-slate-950/75 px-2.5 py-1 text-xs font-semibold text-white">
              {safeIdx + 1} / {activePhotos.length}
            </div>
          </div>

          {activePhotos.length > 1 && (
            <div className="flex gap-2.5 p-3 overflow-x-auto bg-slate-50 border-t border-slate-200">
              {activePhotos.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  onClick={() => setActiveIdx(i)}
                  className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition-all cursor-pointer ${
                    safeIdx === i
                      ? 'border-emerald-600 ring-2 ring-emerald-600/20'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <Image
                    src={img}
                    alt={`${title} thumbnail ${i + 1}`}
                    fill
                    sizes="96px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MEDIA CATEGORY PILLS: Exterior | Interior | Video (N) */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => switchTab('exterior')}
          className={`rounded-lg px-4 py-2 text-xs font-bold border transition-colors cursor-pointer ${
            activeTab === 'exterior'
              ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          Exterior ({extList.length})
        </button>

        {intList.length > 0 && (
          <button
            type="button"
            onClick={() => switchTab('interior')}
            className={`rounded-lg px-4 py-2 text-xs font-bold border transition-colors cursor-pointer ${
              activeTab === 'interior'
                ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            Interior ({intList.length})
          </button>
        )}

        {videoList.length > 0 && (
          <button
            type="button"
            onClick={() => switchTab('video')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold border transition-colors cursor-pointer ${
              activeTab === 'video'
                ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Play className="h-3 w-3 fill-current" />
            Video ({videoList.length})
          </button>
        )}
      </div>

      {/* FULL-SCREEN LIGHTBOX MODAL (Image 4 style) */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 text-white backdrop-blur-md"
        >
          <div className="flex items-center justify-center gap-6 px-6 py-4 text-sm font-medium">
            <span>
              {safeIdx + 1} / {activePhotos.length}
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-slate-200 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              Close <X className="h-4 w-4" />
            </button>
          </div>

          <div className="relative flex-1 flex items-center justify-center px-12 pb-4">
            {activePhotos.length > 1 && (
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous lightbox photo"
                className="absolute left-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}

            <div className="relative h-full max-h-[72vh] w-full max-w-5xl overflow-hidden rounded-2xl">
              <Image
                src={currentPhoto}
                alt={`${title} fullscreen ${safeIdx + 1}`}
                fill
                sizes="90vw"
                className="object-contain"
              />
            </div>

            {activePhotos.length > 1 && (
              <button
                type="button"
                onClick={goNext}
                aria-label="Next lightbox photo"
                className="absolute right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            )}
          </div>

          {activePhotos.length > 1 && (
            <div className="flex justify-center gap-2 px-4 pb-6 overflow-x-auto">
              {activePhotos.map((img, i) => (
                <button
                  key={`${img}-lb-${i}`}
                  type="button"
                  onClick={() => setActiveIdx(i)}
                  className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 cursor-pointer ${
                    safeIdx === i ? 'border-emerald-500' : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <Image src={img} alt="" fill sizes="80px" className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* VIDEO PLAYER MODAL */}
      {activeVideo && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-sm"
        >
          <div className="relative w-full max-w-3xl rounded-2xl bg-slate-900 border border-slate-800 p-4 text-white shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">{activeVideo.title}</h3>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                aria-label="Close video player"
                className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {getEmbedUrl(activeVideo.url) ? (
              <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
                <iframe
                  src={getEmbedUrl(activeVideo.url)!}
                  title={activeVideo.title}
                  allow="autoplay; fullscreen; picture-in-picture"
                  className="h-full w-full border-0"
                />
              </div>
            ) : (
              <video
                src={activeVideo.url}
                poster={activeVideo.thumbnailUrl}
                controls
                autoPlay
                playsInline
                className="w-full max-h-[70vh] rounded-xl bg-black"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
