import api from "./api";

export interface UploadedFile {
  url: string;
  originalName: string;
  mimeType: string;
  size: number;
}

// Upload a single file to the backend /files/upload endpoint
export async function uploadFile(file: File): Promise<UploadedFile> {
  const form = new FormData();
  form.append("file", file);
  const { data } = await api.post<{
    success: boolean;
    data: UploadedFile;
  }>("/files/upload", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data.data;
}

export async function uploadFiles(
  files: FileList | File[]
): Promise<UploadedFile[]> {
  const arr = Array.from(files as FileList);
  const results: UploadedFile[] = [];
  for (const f of arr) {
    // Basic client-side size guard (e.g. 20MB)
    if (f.size > 20 * 1024 * 1024) continue;
    try {
      const up = await uploadFile(f);
      if (up) {
        results.push(up);
      }
    } catch (e) {
      // swallow individual errors; continue others
      // Could add toast/notification later
    }
  }
  return results;
}
