const EXTENSION = /\.([a-z0-9]{1,5})$/i;

/**
 * Where a member's file is stored. Storage refuses names with accents or
 * other special characters ("obývák.jpg"), so only the extension is kept.
 */
export function storagePath(userId: string, fileName: string): string {
  const extension = fileName.match(EXTENSION)?.[1]?.toLowerCase();
  const name = crypto.randomUUID();
  return `${userId}/${extension ? `${name}.${extension}` : name}`;
}
