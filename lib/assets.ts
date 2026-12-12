export const BASE_PATH = "/Nithinraj-Portfolio";

export function assetPath(path: string): string {
  if (!path) return path;
  if (/^https?:\/\//i.test(path)) return path;
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (clean.startsWith(`${BASE_PATH}/`)) return clean;
  return `${BASE_PATH}${clean}`;
}
