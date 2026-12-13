export interface ParsedID3Metadata {
  title: string;
  artist: string;
  album: string;
  coverUrl?: string;
}

function cleanFallbackName(fileName: string): { title: string; artist: string } {
  const base = fileName.replace(/\.[^/.]+$/, '').trim();
  const parts = base.split(' - ');
  if (parts.length >= 2) {
    return {
      artist: parts[0].trim() || 'Unknown Artist',
      title: parts.slice(1).join(' - ').trim() || base,
    };
  }
  return {
    title: base || 'Untitled Track',
    artist: 'Local File',
  };
}

function decodeTextFrame(bytes: Uint8Array): string {
  if (bytes.length === 0) return '';
  const encoding = bytes[0];
  const payload = bytes.subarray(1);

  try {
    if (encoding === 0) {
      return new TextDecoder('iso-8859-1').decode(payload).replace(/\0/g, '').trim();
    }
    if (encoding === 1) {
      // UTF-16 with BOM
      if (payload.length >= 2 && payload[0] === 0xfe && payload[1] === 0xff) {
        return new TextDecoder('utf-16be').decode(payload.subarray(2)).replace(/\0/g, '').trim();
      }
      if (payload.length >= 2 && payload[0] === 0xff && payload[1] === 0xfe) {
        return new TextDecoder('utf-16le').decode(payload.subarray(2)).replace(/\0/g, '').trim();
      }
      return new TextDecoder('utf-16le').decode(payload).replace(/\0/g, '').trim();
    }
    if (encoding === 2) {
      return new TextDecoder('utf-16be').decode(payload).replace(/\0/g, '').trim();
    }
    return new TextDecoder('utf-8').decode(payload).replace(/\0/g, '').trim();
  } catch {
    return '';
  }
}

function readSynchsafeInt(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] & 0x7f) << 21) |
    ((bytes[offset + 1] & 0x7f) << 14) |
    ((bytes[offset + 2] & 0x7f) << 7) |
    (bytes[offset + 3] & 0x7f)
  );
}

function readUint32(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) >>> 0) |
    (bytes[offset + 1] << 16) |
    (bytes[offset + 2] << 8) |
    bytes[offset + 3]
  );
}

function parseApicFrame(bytes: Uint8Array): string | undefined {
  if (bytes.length < 16) return undefined;
  const encoding = bytes[0];
  let idx = 1;

  // Read MIME type null-terminated string
  let mime = '';
  while (idx < bytes.length && bytes[idx] !== 0) {
    mime += String.fromCharCode(bytes[idx]);
    idx++;
  }
  idx++; // skip null terminator

  if (idx >= bytes.length) return undefined;
  idx++; // skip picture type byte

  // Skip description string (null or double-null terminated for UTF-16)
  if (encoding === 1 || encoding === 2) {
    while (idx + 1 < bytes.length && !(bytes[idx] === 0 && bytes[idx + 1] === 0)) {
      idx += 2;
    }
    idx += 2;
  } else {
    while (idx < bytes.length && bytes[idx] !== 0) {
      idx++;
    }
    idx++;
  }

  if (idx >= bytes.length) return undefined;
  const imgBytes = bytes.subarray(idx);
  if (imgBytes.length < 32) return undefined;

  const validMime = mime.startsWith('image/') ? mime : 'image/jpeg';
  const blob = new Blob([new Uint8Array(imgBytes)], { type: validMime });
  return URL.createObjectURL(blob);
}

export async function parseID3Metadata(file: File): Promise<ParsedID3Metadata> {
  const fallback = cleanFallbackName(file.name);
  const result: ParsedID3Metadata = {
    title: fallback.title,
    artist: fallback.artist,
    album: 'Local Library',
  };

  try {
    // Read up to 512 KB header slice to cover embedded cover art without reading entire MP3
    const sliceSize = Math.min(file.size, 512 * 1024);
    const buffer = await file.slice(0, sliceSize).arrayBuffer();
    const bytes = new Uint8Array(buffer);

    if (bytes.length < 10 || bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) {
      return result;
    }

    const versionMajor = bytes[3];
    if (versionMajor < 3 || versionMajor > 4) {
      return result;
    }

    const flags = bytes[5];
    const hasExtendedHeader = (flags & 0x40) !== 0;
    const tagSize = readSynchsafeInt(bytes, 6);
    const endOffset = Math.min(bytes.length, 10 + tagSize);

    let offset = 10;
    if (hasExtendedHeader && offset + 4 <= endOffset) {
      const extSize = versionMajor === 4 ? readSynchsafeInt(bytes, offset) : readUint32(bytes, offset);
      offset += versionMajor === 4 ? extSize : extSize + 4;
    }

    while (offset + 10 <= endOffset) {
      const frameId = String.fromCharCode(
        bytes[offset],
        bytes[offset + 1],
        bytes[offset + 2],
        bytes[offset + 3]
      );

      if (frameId === '\0\0\0\0' || !/^[A-Z0-9]{4}$/.test(frameId)) {
        break;
      }

      const frameSize =
        versionMajor === 4
          ? readSynchsafeInt(bytes, offset + 4)
          : readUint32(bytes, offset + 4);

      if (frameSize <= 0 || offset + 10 + frameSize > bytes.length) {
        break;
      }

      const frameData = bytes.subarray(offset + 10, offset + 10 + frameSize);

      if (frameId === 'TIT2') {
        const val = decodeTextFrame(frameData);
        if (val) result.title = val;
      } else if (frameId === 'TPE1') {
        const val = decodeTextFrame(frameData);
        if (val) result.artist = val;
      } else if (frameId === 'TALB') {
        const val = decodeTextFrame(frameData);
        if (val) result.album = val;
      } else if (frameId === 'APIC' && !result.coverUrl) {
        result.coverUrl = parseApicFrame(frameData);
      }

      offset += 10 + frameSize;
    }
  } catch {
    return result;
  }

  return result;
}

export function probeAudioDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const audio = new Audio();
    const url = URL.createObjectURL(file);
    let settled = false;

    const cleanup = () => {
      if (settled) return;
      settled = true;
      audio.removeAttribute('src');
      audio.load();
      URL.revokeObjectURL(url);
    };

    const timer = window.setTimeout(() => {
      cleanup();
      resolve(0);
    }, 3000);

    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
      cleanup();
      resolve(duration);
    };
    audio.onerror = () => {
      window.clearTimeout(timer);
      cleanup();
      resolve(0);
    };
    audio.src = url;
  });
}
