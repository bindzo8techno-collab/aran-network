import {
  CreateBucketCommand,
  HeadBucketCommand,
  PutBucketPolicyCommand,
  S3Client,
} from "@aws-sdk/client-s3"

const endpoint = process.env.RUSTFS_ENDPOINT ?? "http://127.0.0.1:9000"
export const rustfsBucket = process.env.RUSTFS_BUCKET ?? "aran-blog-assets"
export const rustfsPublicUrl = (process.env.RUSTFS_PUBLIC_URL ?? endpoint).replace(/\/$/, "")

export const rustfs = new S3Client({
  endpoint,
  region: process.env.RUSTFS_REGION ?? "us-east-1",
  forcePathStyle: true,
  credentials: {
    accessKeyId: process.env.RUSTFS_ACCESS_KEY ?? "aran-network-local",
    secretAccessKey: process.env.RUSTFS_SECRET_KEY ?? "aran-network-local-secret",
  },
})

let bucketReady: Promise<void> | undefined

export async function ensureRustfsBucket() {
  if (!bucketReady) {
    bucketReady = (async () => {
      try {
        await rustfs.send(new HeadBucketCommand({ Bucket: rustfsBucket }))
      } catch {
        await rustfs.send(new CreateBucketCommand({ Bucket: rustfsBucket }))
      }

      const publicReadPolicy = {
        Version: "2012-10-17",
        Statement: [
          {
            Sid: "PublicReadPostImages",
            Effect: "Allow",
            Principal: "*",
            Action: ["s3:GetObject"],
            Resource: [`arn:aws:s3:::${rustfsBucket}/*`],
          },
        ],
      }
      await rustfs.send(new PutBucketPolicyCommand({ Bucket: rustfsBucket, Policy: JSON.stringify(publicReadPolicy) }))
    })().catch((error) => {
      bucketReady = undefined
      throw error
    })
  }
  return bucketReady
}
