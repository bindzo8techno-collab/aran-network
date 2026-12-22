import { randomUUID } from "node:crypto"
import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3"
import { NextResponse } from "next/server"
import { ensureRustfsBucket, rustfs, rustfsBucket, rustfsPublicUrl } from "@/lib/rustfs"
import { getAdminSession } from "@/lib/auth-guard"

export const runtime = "nodejs"

const MAX_IMAGE_SIZE = 10 * 1024 * 1024
const imageExtensions: Record<string, string> = {
  "image/avif": "avif",
  "image/gif": "gif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
}

export async function POST(request: Request) {
  if (!await getAdminSession()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  let data: FormData
  try {
    data = await request.formData()
  } catch {
    return NextResponse.json({ error: "Upload a valid image file." }, { status: 400 })
  }

  const file = data.get("file")
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image to upload." }, { status: 400 })
  const extension = imageExtensions[file.type]
  if (!extension) return NextResponse.json({ error: "Use a PNG, JPEG, WebP, AVIF, or GIF image." }, { status: 415 })
  if (file.size <= 0 || file.size > MAX_IMAGE_SIZE) {
    return NextResponse.json({ error: "Images must be smaller than 10 MB." }, { status: 413 })
  }

  const key = `posts/${randomUUID()}.${extension}`
  try {
    await ensureRustfsBucket()
    await rustfs.send(new PutObjectCommand({
      Bucket: rustfsBucket,
      Key: key,
      Body: Buffer.from(await file.arrayBuffer()),
      ContentLength: file.size,
      ContentType: file.type,
      CacheControl: "public, max-age=31536000, immutable",
    }))
    const publicUrl = `${rustfsPublicUrl}/${rustfsBucket}/${key.split("/").map(encodeURIComponent).join("/")}`
    return NextResponse.json({ url: publicUrl, key })
  } catch (error) {
    console.error("RustFS upload failed", error)
    return NextResponse.json({ error: "Image storage is unavailable. Check the RustFS service and credentials." }, { status: 503 })
  }
}

export async function DELETE(request: Request) {
  if (!await getAdminSession()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  let imageUrl: unknown
  try {
    imageUrl = (await request.json() as { url?: unknown }).url
  } catch {
    return NextResponse.json({ error: "Choose an uploaded image to remove." }, { status: 400 })
  }
  if (typeof imageUrl !== "string") return NextResponse.json({ error: "Choose an uploaded image to remove." }, { status: 400 })

  const objectPrefix = `${rustfsPublicUrl}/${rustfsBucket}/`
  if (!imageUrl.startsWith(objectPrefix)) return NextResponse.json({ deleted: false })

  let key: string
  try {
    key = imageUrl.slice(objectPrefix.length).split("?")[0].split("#")[0].split("/").map(decodeURIComponent).join("/")
  } catch {
    return NextResponse.json({ error: "Invalid image URL." }, { status: 400 })
  }
  if (!/^posts\/[0-9a-f-]+\.(avif|gif|jpg|png|webp)$/i.test(key)) {
    return NextResponse.json({ error: "This image is not a managed post upload." }, { status: 400 })
  }

  try {
    await rustfs.send(new DeleteObjectCommand({ Bucket: rustfsBucket, Key: key }))
    return NextResponse.json({ deleted: true })
  } catch (error) {
    console.error("RustFS image deletion failed", error)
    return NextResponse.json({ error: "Could not delete the image from RustFS." }, { status: 503 })
  }
}
