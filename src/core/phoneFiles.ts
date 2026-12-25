/**
 * Handing a file to the player: a copy of their walk, or a postcard.
 *
 * A browser downloads it. A phone app's web view ignores download links, so
 * its shell (`MainActivity.java`, `BardViewController.swift`) offers `BardFiles` instead: `keep` asks the
 * phone's own save screen where the file should go, and `send` opens the share
 * sheet. Neither needs a permission, and nothing leaves the phone unless the
 * player chooses where to. The shell reports back only for `keep`, through
 * `bard.kept` in main.ts, because only then is there a yes or no to report.
 */

export interface PhoneFiles {
  /**
   * The phone's file screen knows a saved walk by its name (iOS). Without a type
   * to look for, an iPhone offers the camera and the photo library as well.
   */
  picksByType?: boolean;
  keep(name: string, base64: string): void;
  send(name: string, type: string, base64: string): void;
}

export function phoneFiles(): PhoneFiles | null {
  return (globalThis as { BardFiles?: PhoneFiles }).BardFiles ?? null;
}

/**
 * `phone`: the phone is asking the player now, so say nothing yet.
 * `downloaded`: a browser took it.
 */
export type HandedOver = 'phone' | 'downloaded';

export async function handOver(
  how: 'keep' | 'send',
  name: string,
  blob: Blob,
  phone = phoneFiles(),
): Promise<HandedOver> {
  if (phone) {
    const data = toBase64(new Uint8Array(await blob.arrayBuffer()));
    if (how === 'keep') phone.keep(name, data);
    else phone.send(name, blob.type, data);
    return 'phone';
  }
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  // Revoke on a delay, not immediately: Safari resolves the download
  // lazily, and a URL revoked in the same tick can hand it nothing.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return 'downloaded';
}

/** In pieces: spreading a whole postcard into one call overflows the stack. */
export function toBase64(bytes: Uint8Array): string {
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(text);
}

/**
 * Open a file picker now if the page may, or else as the finger lifts.
 *
 * Rows answer the finger landing, but a browser only counts a touch as a
 * gesture once it lifts. A picker opened on landing worked for a few seconds
 * after the last tap and silently did nothing for anybody who read the page
 * first (run 449).
 */
export function whenFingerLifts(open: () => void): void {
  const gesture = (navigator as { userActivation?: { isActive: boolean } }).userActivation;
  if (!gesture || gesture.isActive) open();
  else window.addEventListener('pointerup', open, { once: true, capture: true });
}
