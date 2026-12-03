/** Profile photo rules shared by the uploader and the avatar route. */
export const AVATAR_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;
export type AvatarType = keyof typeof AVATAR_TYPES;
export const isAvatarType = (t: string): t is AvatarType => Object.prototype.hasOwnProperty.call(AVATAR_TYPES, t);
/** Content type for a stored avatar path, or null when its extension is not allowed. */
export function avatarTypeForPath(path: string): AvatarType | null {
  const ext = path.split(".").pop()?.toLowerCase();
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  return null;
}
export const AVATAR_MAX = 400;
