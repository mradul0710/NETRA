// Discovers user-supplied laboratory photograph placed at
// frontend/src/assets/images/laboratory.{jpg,jpeg,png,webp} without failing builds if absent.
const bundledLabImages = import.meta.glob<string>(
  '../assets/images/laboratory.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}',
  { eager: true, import: 'default' },
);

export function getBundledLabPhotoUrl(): string | null {
  const values = Object.values(bundledLabImages);
  return values.length > 0 && values[0] ? values[0] : null;
}

const SESSION_PHOTO_KEY = 'netra_session_lab_photo_v1';

export function getSessionLabPhoto(): string | null {
  try {
    return localStorage.getItem(SESSION_PHOTO_KEY);
  } catch {
    return null;
  }
}

export function setSessionLabPhoto(dataUrl: string | null): void {
  try {
    if (!dataUrl) {
      localStorage.removeItem(SESSION_PHOTO_KEY);
    } else {
      localStorage.setItem(SESSION_PHOTO_KEY, dataUrl);
    }
  } catch {
    // Ignore storage quota errors
  }
}
