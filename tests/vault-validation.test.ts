import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import {
  certificateCreateSchema,
  certificateUpdateSchema,
  validateCertificateFile,
} from "../lib/vault/validation";

const validMetadata = {
  title: "Security Course",
  issuer: "Example Institute",
  category: "Cybersecurity",
  issuedAt: "2026-12-01",
};

test("certificate metadata requires a listed category and valid date", () => {
  assert.equal(certificateCreateSchema.safeParse(validMetadata).success, true);
  assert.equal(
    certificateCreateSchema.safeParse({ ...validMetadata, category: "Misc" })
      .success,
    false,
  );
  assert.equal(
    certificateCreateSchema.safeParse({
      ...validMetadata,
      issuedAt: "2026-02-30",
    }).success,
    false,
  );
});

test("partial metadata update changes only supplied fields", () => {
  const update = certificateUpdateSchema.parse({ title: "Updated" });
  assert.deepEqual(update, { title: "Updated" });
  assert.equal(certificateUpdateSchema.safeParse({}).success, false);
  assert.equal(
    certificateUpdateSchema.safeParse({ file_path: "other" }).success,
    false,
  );
});

const pdf = Uint8Array.from(
  Buffer.from(
    "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\nstartxref\n9\n%%EOF\n",
  ),
);

test("upload accepts matching PDF, JPEG and PNG contents", async () => {
  const pixels = {
    create: { width: 1, height: 1, channels: 3 as const, background: "white" },
  };
  const jpeg = Uint8Array.from(await sharp(pixels).jpeg().toBuffer());
  const png = Uint8Array.from(await sharp(pixels).png().toBuffer());
  const cases: Array<[string, string, Uint8Array]> = [
    ["proof.pdf", "application/pdf", pdf],
    ["proof.jpeg", "image/jpeg", jpeg],
    ["proof.png", "image/png", png],
  ];
  for (const [name, mime, bytes] of cases) {
    const result = await validateCertificateFile(
      new File([new Uint8Array(bytes)], name, { type: mime }),
    );
    assert.equal(result.mime, mime);
  }
});

test("upload rejects spoofed extension, MIME and signature", async () => {
  await assert.rejects(
    validateCertificateFile(
      new File([pdf], "proof.png", { type: "image/png" }),
    ),
  );
  await assert.rejects(
    validateCertificateFile(
      new File([pdf], "proof.pdf", { type: "image/png" }),
    ),
  );
  await assert.rejects(
    validateCertificateFile(
      new File([pdf], "../proof.pdf", {
        type: "application/pdf",
      }),
    ),
  );
});

test("upload rejects truncated image and PDF containers", async () => {
  const pngHeader = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10, 1]);
  await assert.rejects(
    validateCertificateFile(
      new File([pngHeader], "proof.png", { type: "image/png" }),
    ),
  );
  await assert.rejects(
    validateCertificateFile(
      new File([pdf.subarray(0, 12)], "proof.pdf", { type: "application/pdf" }),
    ),
  );
});
