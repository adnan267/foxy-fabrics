// Minimal R2 typings (the full Workers types conflict with the DOM lib used by Next.js).
interface R2HTTPMetadata { contentType?: string; cacheControl?: string }
interface R2ObjectBody { body: ReadableStream; httpEtag: string; httpMetadata?: R2HTTPMetadata }
interface R2Bucket {
  get(key: string): Promise<R2ObjectBody | null>;
  put(key: string, value: ArrayBuffer | ArrayBufferView | string | ReadableStream, options?: { httpMetadata?: R2HTTPMetadata }): Promise<unknown>;
  delete(keys: string | string[]): Promise<void>;
}
