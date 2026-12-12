import type { CertificateCategory } from "./certificate-types";

// Add new entries here when a certificate arrives. Keep the file in public/certificates/.
export type Certificate = {
  id: string;
  title: string;
  issuer: string;
  category: CertificateCategory;
  issuedAt: string;
  credentialId?: string;
  description?: string;
  verificationUrl?: string;
  file: string;
  tags?: string[];
};

export const certificates: Certificate[] = [];
