import { z } from "zod";
import sharp from "sharp";
import { CERTIFICATE_CATEGORIES } from "./types";

const date = z.iso.date();
const nullableText = (limit: number) => z.string().trim().max(limit).nullable();

const certificateFields = z
  .object({
    title: z.string().trim().min(1).max(160),
    issuer: z.string().trim().min(1).max(160),
    category: z.enum(CERTIFICATE_CATEGORIES),
    credentialId: nullableText(200).optional(),
    issuedAt: date,
    description: nullableText(4000).optional(),
    credentialUrl: z
      .url({ protocol: /^https?$/ })
      .max(2048)
      .nullable()
      .optional(),
    tags: z.array(z.string().trim().min(1).max(40)).max(12),
    sortOrder: z.number().int().min(-100000).max(100000),
    published: z.boolean(),
  })
  .strict();

export const certificateCreateSchema = certificateFields.extend({
  tags: certificateFields.shape.tags.default([]),
  sortOrder: certificateFields.shape.sortOrder.default(0),
  published: certificateFields.shape.published.default(false),
});

export const certificateUpdateSchema = certificateFields
  .partial()
  .strict()
  .refine(
    (value) => Object.keys(value).length > 0,
    "At least one field is required",
  );

export const loginSchema = z
  .object({
    email: z.email().max(320),
    password: z.string().min(1),
  })
  .strict();

export const MAX_FILE_BYTES = 4 * 1024 * 1024;
export type ValidFile = {
  bytes: Uint8Array;
  mime: "application/pdf" | "image/jpeg" | "image/png";
  extension: "pdf" | "jpg" | "png";
  name: string;
};

export function validateCertificateFile(file: File): Promise<ValidFile> {
  return (async () => {
    if (file.size < 8 || file.size > MAX_FILE_BYTES)
      throw new Error("File must be between 8 bytes and 4 MiB");
    const name = file.name.trim();
    if (name.length < 1 || name.length > 255 || /[\\/\x00-\x1f\x7f]/.test(name))
      throw new Error("Invalid filename");
    const extension = name.split(".").pop()?.toLowerCase();
    const expected =
      extension === "pdf"
        ? "application/pdf"
        : extension === "jpg" || extension === "jpeg"
          ? "image/jpeg"
          : extension === "png"
            ? "image/png"
            : null;
    if (!expected || file.type.toLowerCase() !== expected)
      throw new Error("Only PDF, JPEG and PNG files are accepted");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const signature =
      expected === "application/pdf"
        ? bytes[0] === 0x25 &&
          bytes[1] === 0x50 &&
          bytes[2] === 0x44 &&
          bytes[3] === 0x46 &&
          bytes[4] === 0x2d
        : expected === "image/jpeg"
          ? bytes[0] === 0xff &&
            bytes[1] === 0xd8 &&
            bytes[2] === 0xff &&
            bytes[bytes.length - 2] === 0xff &&
            bytes[bytes.length - 1] === 0xd9
          : [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every(
              (value, index) => bytes[index] === value,
            );
    if (!signature) throw new Error("File contents do not match its type");
    if (expected === "application/pdf") {
      const start = new TextDecoder("latin1").decode(
        bytes.subarray(0, Math.min(bytes.length, 16)),
      );
      const tail = new TextDecoder("latin1").decode(
        bytes.subarray(Math.max(0, bytes.length - 2048)),
      );
      if (!/^%PDF-1\.[0-7]/.test(start) && !/^%PDF-2\.0/.test(start))
        throw new Error("Invalid PDF version");
      if (!/startxref\s+\d+\s+%%EOF\s*$/.test(tail))
        throw new Error("Incomplete PDF file");
    } else {
      try {
        const decoder = sharp(bytes, {
          limitInputPixels: 20_000_000,
          failOn: "error",
        });
        const metadata = await decoder.metadata();
        if (metadata.format !== (expected === "image/png" ? "png" : "jpeg"))
          throw new Error("Image format mismatch");
        await decoder.raw().toBuffer();
      } catch {
        throw new Error("Invalid or incomplete image file");
      }
    }
    return {
      bytes,
      mime: expected,
      extension:
        expected === "image/jpeg" ? "jpg" : (extension as "pdf" | "png"),
      name,
    };
  })();
}
