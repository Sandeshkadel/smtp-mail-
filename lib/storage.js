import { get, list, put } from "@vercel/blob";

const access = "private";

export async function readJson(pathname) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error("Private Blob storage is not connected. Create a private Blob store in Vercel.");
  }

  const result = await get(pathname, { access });
  if (!result || result.statusCode === 404) return null;
  if (result.statusCode !== 200 || !result.stream) return null;

  const raw = await new Response(result.stream).text();
  return JSON.parse(raw);
}

export async function writeJson(pathname, value) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error("Private Blob storage is not connected. Create a private Blob store in Vercel.");
  }

  return put(pathname, JSON.stringify(value), {
    access,
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 0
  });
}

export async function listJson(prefix, limit = 50) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error("Private Blob storage is not connected. Create a private Blob store in Vercel.");
  }

  const result = await list({ prefix, limit });
  const records = await Promise.all(
    (result.blobs || []).map(async (blob) => {
      try {
        return await readJson(blob.pathname);
      } catch {
        return null;
      }
    })
  );

  return records.filter(Boolean);
}
