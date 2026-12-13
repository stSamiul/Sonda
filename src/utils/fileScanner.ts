import type { Track } from '../types/audio';
import { parseID3Metadata, probeAudioDuration } from './id3Parser';

const AUDIO_EXTENSIONS = ['.mp3', '.m4a', '.wav', '.ogg', '.flac', '.aac'];

export function isSupportedAudioFile(file: File): boolean {
  const lower = file.name.toLowerCase();
  if (AUDIO_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
    return true;
  }
  return file.type.startsWith('audio/');
}

interface ScannedEntry {
  file: File;
  relativePath: string;
}

export async function scanDirectoryHandle(
  dirHandle: FileSystemDirectoryHandle,
  prefix = ''
): Promise<ScannedEntry[]> {
  const entries: ScannedEntry[] = [];
  const iterator = (
    dirHandle as unknown as {
      values: () => AsyncIterable<FileSystemHandle>;
    }
  ).values();

  for await (const handle of iterator) {
    const currentPath = prefix ? `${prefix}/${handle.name}` : handle.name;
    if (handle.kind === 'file') {
      const file = await (handle as FileSystemFileHandle).getFile();
      if (isSupportedAudioFile(file)) {
        entries.push({ file, relativePath: currentPath });
      }
    } else if (handle.kind === 'directory') {
      const nested = await scanDirectoryHandle(
        handle as FileSystemDirectoryHandle,
        currentPath
      );
      entries.push(...nested);
    }
  }
  return entries;
}

async function readEntryRecursively(
  entry: FileSystemEntry,
  prefix = ''
): Promise<ScannedEntry[]> {
  if (entry.isFile) {
    return new Promise((resolve) => {
      (entry as FileSystemFileEntry).file(
        (file) => {
          if (isSupportedAudioFile(file)) {
            resolve([
              {
                file,
                relativePath: prefix ? `${prefix}/${file.name}` : file.name,
              },
            ]);
          } else {
            resolve([]);
          }
        },
        () => resolve([])
      );
    });
  }

  if (entry.isDirectory) {
    const dirReader = (entry as FileSystemDirectoryEntry).createReader();
    const readAllEntries = async (): Promise<FileSystemEntry[]> => {
      const collected: FileSystemEntry[] = [];
      while (true) {
        const batch = await new Promise<FileSystemEntry[]>((resolve) =>
          dirReader.readEntries(resolve, () => resolve([]))
        );
        if (batch.length === 0) break;
        collected.push(...batch);
      }
      return collected;
    };

    const children = await readAllEntries();
    const nextPrefix = prefix ? `${prefix}/${entry.name}` : entry.name;
    const nested = await Promise.all(
      children.map((child) => readEntryRecursively(child, nextPrefix))
    );
    return nested.flat();
  }

  return [];
}

export async function extractDroppedAudioEntries(
  dataTransfer: DataTransfer
): Promise<ScannedEntry[]> {
  const items = Array.from(dataTransfer.items || []);
  const webkitEntries = items
    .map((item) => item.webkitGetAsEntry?.())
    .filter((entry): entry is FileSystemEntry => Boolean(entry));

  if (webkitEntries.length > 0) {
    const results = await Promise.all(
      webkitEntries.map((entry) => readEntryRecursively(entry))
    );
    return results.flat();
  }

  return Array.from(dataTransfer.files || [])
    .filter(isSupportedAudioFile)
    .map((file) => ({
      file,
      relativePath: file.webkitRelativePath || file.name,
    }));
}

export function extractFileListEntries(fileList: FileList | File[]): ScannedEntry[] {
  return Array.from(fileList)
    .filter(isSupportedAudioFile)
    .map((file) => ({
      file,
      relativePath: file.webkitRelativePath || file.name,
    }));
}

export async function buildTracksFromEntries(
  entries: ScannedEntry[],
  onProgress?: (loaded: number, total: number) => void
): Promise<Track[]> {
  // Prioritize .mp3 ordering while preserving alphabetical path sort
  const sorted = [...entries].sort((a, b) =>
    a.relativePath.localeCompare(b.relativePath, undefined, { numeric: true })
  );

  const tracks: Track[] = [];
  const batchSize = 6;

  for (let i = 0; i < sorted.length; i += batchSize) {
    const slice = sorted.slice(i, i + batchSize);
    const parsedBatch = await Promise.all(
      slice.map(async ({ file, relativePath }) => {
        const [meta, duration] = await Promise.all([
          parseID3Metadata(file),
          probeAudioDuration(file),
        ]);
        const id = `${relativePath}-${file.size}-${file.lastModified}`;
        return {
          id,
          fileName: file.name,
          title: meta.title,
          artist: meta.artist,
          album: meta.album,
          duration,
          coverUrl: meta.coverUrl,
          relativePath,
          sizeBytes: file.size,
          file,
        } satisfies Track;
      })
    );
    tracks.push(...parsedBatch);
    onProgress?.(Math.min(i + batchSize, sorted.length), sorted.length);
  }

  return tracks;
}
