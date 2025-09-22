import AWS from "aws-sdk";
const s3 = new AWS.S3({ region: process.env.S3_REGION });
export async function getPresignedUrl(key: string, type="image/jpeg") {
  return s3.getSignedUrlPromise("putObject", {
    Bucket: process.env.S3_BUCKET!, Key: key, Expires: 300, ContentType: type
  });
}
