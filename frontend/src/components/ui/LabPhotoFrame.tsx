import { useRef, type ChangeEvent } from 'react';
import { Camera, ImagePlus, Trash2, Building2 } from 'lucide-react';
import { useNetraStore } from '@/stores/useNetraStore';
import { getBundledLabPhotoUrl } from '@/utils/labPhoto';
import { Badge } from './Badge';
import { Button } from './Button';

interface LabPhotoFrameProps {
  compact?: boolean;
}

export function LabPhotoFrame({ compact = false }: LabPhotoFrameProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const sessionLabPhoto = useNetraStore((s) => s.sessionLabPhoto);
  const setLabPhotoPreview = useNetraStore((s) => s.setLabPhotoPreview);
  const addToast = useNetraStore((s) => s.addToast);
  const labName = useNetraStore((s) => s.settings.labName);

  const bundledUrl = getBundledLabPhotoUrl();
  const activeUrl = bundledUrl ?? sessionLabPhoto;

  const handleUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      addToast({ title: 'Invalid file type', description: 'Select a JPG, PNG, or WebP photograph.', tone: 'warning' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLabPhotoPreview(reader.result);
        addToast({
          title: 'Laboratory photo loaded for browser preview',
          description: 'For permanent bundling, save the file as frontend/src/assets/images/laboratory.jpg.',
          tone: 'success',
        });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      style={{
        position: 'relative',
        borderRadius: 'var(--radius-md)',
        overflow: 'hidden',
        border: '1px solid var(--border-default)',
        background: 'var(--bg-surface)',
        minHeight: compact ? 220 : 300,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        style={{ display: 'none' }}
        onChange={handleUpload}
      />

      {activeUrl ? (
        <>
          <img
            src={activeUrl}
            alt={`${labName} physical workstation environment`}
            style={{
              width: '100%',
              height: compact ? 240 : 340,
              objectFit: 'cover',
              display: 'block',
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 'auto 0 0 0',
              padding: '24px 16px 14px',
              background: 'linear-gradient(to top, rgba(8,9,13,0.92), rgba(8,9,13,0.45), transparent)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Badge tone="gold" dot>
                  {bundledUrl ? 'ACTUAL LAB PHOTOGRAPH' : 'SESSION LAB PHOTOGRAPH'}
                </Badge>
                <span style={{ fontSize: '0.76rem', color: '#D2D6E0' }}>{labName}</span>
              </div>
              <p style={{ fontSize: '0.74rem', color: '#A3AAB8', marginTop: 4 }}>
                Workstation rows, glass partitions, central aisle & physical perimeter reference
              </p>
            </div>
            {!bundledUrl && (
              <div style={{ display: 'flex', gap: 6 }}>
                <Button size="sm" variant="secondary" onClick={() => inputRef.current?.click()}>
                  <ImagePlus size={14} /> Replace
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setLabPhotoPreview(null)}>
                  <Trash2 size={14} /> Clear
                </Button>
              </div>
            )}
          </div>
        </>
      ) : (
        <div
          style={{
            padding: compact ? '22px 18px' : '32px 24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            flex: 1,
            background:
              'radial-gradient(circle at top right, rgba(54, 197, 240, 0.08), transparent 55%), radial-gradient(circle at bottom left, rgba(214, 183, 122, 0.08), transparent 55%)',
          }}
        >
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: '14px',
              background: 'var(--accent-gold-soft)',
              border: '1px solid var(--accent-gold-border)',
              display: 'grid',
              placeItems: 'center',
              color: 'var(--accent-gold)',
              marginBottom: 12,
            }}
          >
            <Camera size={24} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <Building2 size={15} color="var(--accent-cyan)" />
            <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>{labName} — Physical Photograph Slot</span>
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', maxWidth: 460 }}>
            No bundled image was found in the workspace yet. To embed your real computer laboratory photograph
            permanently without using stock imagery, save it at{' '}
            <code className="mono" style={{ color: 'var(--accent-gold)' }}>
              frontend/src/assets/images/laboratory.jpg
            </code>{' '}
            or load it temporarily below.
          </p>
          <div style={{ marginTop: 14, display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Button size="sm" variant="primary" onClick={() => inputRef.current?.click()}>
              <ImagePlus size={14} /> Load Real Lab Photo (Session Preview)
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
