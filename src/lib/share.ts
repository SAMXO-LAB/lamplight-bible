import { IN_APP } from "@/lib/app/env";

/** The phone's own share menu, in the browser or in the app. Closing it without choosing is not an error. */

export const canShare = () => IN_APP || (typeof navigator !== "undefined" && Boolean(navigator.share));

export async function share(data: { text?: string; url?: string; title?: string }) {
  try {
    if (IN_APP) await (await import("@capacitor/share")).Share.share(data);
    else await navigator.share(data);
  } catch {
    /* cancelled */
  }
}

/** Share a picture. False when this browser cannot share files. */
export async function sharePicture(picture: Blob, filename: string, text: string): Promise<boolean> {
  if (IN_APP) {
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([import("@capacitor/filesystem"), import("@capacitor/share")]);
    const data = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(",")[1]);
      r.onerror = () => reject(r.error);
      r.readAsDataURL(picture);
    });
    // always the same folder, which the phone empties when it needs the room
    const { uri } = await Filesystem.writeFile({ path: `cards/${filename}`, data, directory: Directory.Cache, recursive: true });
    try {
      await Share.share({ files: [uri], text });
    } catch {
      /* cancelled */
    }
    return true;
  }
  const file = new File([picture], filename, { type: picture.type });
  if (!navigator.canShare?.({ files: [file] })) return false;
  try {
    await navigator.share({ files: [file], text });
  } catch {
    /* cancelled */
  }
  return true;
}
