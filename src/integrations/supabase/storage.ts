import { useQuery } from "@tanstack/react-query";

import { supabase } from "./client";

/** Buckets de Storage del proyecto (se crean en las migraciones). */
export const BUCKETS = {
  avatars: "avatars",
  nutriProfile: "nutri-profile",
  patientDocuments: "patient-documents",
  patientPhotos: "patient-photos",
  photoReference: "photo-reference",
  measurementReferences: "measurement-references",
  nutritionPlans: "nutrition-plans",
  programResources: "program-resources",
} as const;

export type Bucket = (typeof BUCKETS)[keyof typeof BUCKETS];

/** Una hora: lo que dura una URL firmada para mostrar archivos en pantalla. */
export const SIGNED_URL_TTL = 3600;

/** Nombre de archivo apto para una ruta de Storage. */
export function safeFileName(name: string): string {
  return name.replace(/[^\w.-]+/g, "_");
}

export async function uploadFile(
  bucket: Bucket,
  path: string,
  file: File | Blob,
  options: { contentType?: string; upsert?: boolean } = {},
): Promise<void> {
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: options.contentType,
    upsert: options.upsert ?? false,
  });
  if (error) throw error;
}

/**
 * Borra archivos sin lanzar error: se usa para limpiar después de un fallo o junto
 * con el borrado de la fila, donde un archivo huérfano no debe bloquear al usuario.
 */
export async function removeFiles(bucket: Bucket, paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  await supabase.storage.from(bucket).remove(paths);
}

/** URL firmada de un archivo, o `null` si Storage no la entrega. */
export async function createSignedUrl(
  bucket: Bucket,
  path: string,
  options: { expiresIn?: number; download?: string | boolean } = {},
): Promise<string | null> {
  const { data } = await supabase.storage
    .from(bucket)
    .createSignedUrl(
      path,
      options.expiresIn ?? SIGNED_URL_TTL,
      options.download === undefined ? undefined : { download: options.download },
    );
  return data?.signedUrl ?? null;
}

export const storageKeys = {
  signed: (bucket: Bucket, path: string) => ["storage", "signed", bucket, path] as const,
  signedMany: (bucket: Bucket, paths: string[]) =>
    ["storage", "signed", bucket, paths.join("|")] as const,
};

// Las URLs firmadas viven una hora; se dan por frescas 45 minutos para no servir una
// que esté a punto de caducar.
const SIGNED_STALE_TIME = 45 * 60 * 1000;

/** URL firmada de un archivo para mostrarlo en pantalla. */
export function useSignedUrl(bucket: Bucket, path: string | null | undefined) {
  return useQuery({
    queryKey: storageKeys.signed(bucket, path ?? ""),
    enabled: !!path,
    staleTime: SIGNED_STALE_TIME,
    queryFn: () => createSignedUrl(bucket, path!),
  });
}

/** URLs firmadas de varios archivos, indexadas por ruta. */
export function useSignedUrls(bucket: Bucket, paths: string[]) {
  return useQuery({
    queryKey: storageKeys.signedMany(bucket, paths),
    enabled: paths.length > 0,
    staleTime: SIGNED_STALE_TIME,
    queryFn: async () => {
      const map: Record<string, string> = {};
      await Promise.all(
        paths.map(async (p) => {
          const url = await createSignedUrl(bucket, p);
          if (url) map[p] = url;
        }),
      );
      return map;
    },
  });
}
