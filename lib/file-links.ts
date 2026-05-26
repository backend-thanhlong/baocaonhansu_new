export function getSecureFileUrl(objectName: string, name?: string) {
  const params = new URLSearchParams({ objectName });
  if (name) params.set("name", name);
  return `/api/files?${params.toString()}`;
}
