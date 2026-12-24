import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { rustfs, rustfsBucket, rustfsPublicUrl } from "@/lib/rustfs";

export function getManagedPostImageKey(imageUrl: string): string | null {
  try {
    const publicBase = new URL(rustfsPublicUrl);
    const image = new URL(imageUrl);
    const basePath = `${publicBase.pathname.replace(/\/$/, "")}/${rustfsBucket}/`;

    if (image.origin !== publicBase.origin || !image.pathname.startsWith(basePath)) {
      return null;
    }

    const key = image.pathname
      .slice(basePath.length)
      .split("/")
      .map(decodeURIComponent)
      .join("/");

    return /^posts\/[0-9a-f-]+\.(avif|gif|jpg|png|webp)$/i.test(key) ? key : null;
  } catch {
    return null;
  }
}

export async function deleteManagedPostImage(imageUrl: string): Promise<boolean> {
  const key = getManagedPostImageKey(imageUrl);
  if (!key) return false;

  await rustfs.send(new DeleteObjectCommand({ Bucket: rustfsBucket, Key: key }));
  return true;
}
