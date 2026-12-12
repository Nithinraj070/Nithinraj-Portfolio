export interface CertificateRecord {
  id: string;
  title: string;
  issuer: string;
  category: CertificateCategory;
  credentialId: string | null;
  issuedAt: string;
  description: string | null;
  credentialUrl: string | null;
  tags: string[];
  sortOrder: number;
  published: boolean;
  fileName: string | null;
  fileMime: string | null;
  fileSize: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicCertificate extends CertificateRecord {
  fileUrl: string | null;
}

export interface CreateCertificateInput {
  title: string;
  issuer: string;
  category: CertificateCategory;
  credentialId?: string | null;
  issuedAt: string;
  description?: string | null;
  credentialUrl?: string | null;
  tags?: string[];
  sortOrder?: number;
  published?: boolean;
}

export type UpdateCertificateInput = Partial<CreateCertificateInput>;

export const CERTIFICATE_CATEGORIES = [
  "Cybersecurity",
  "Programming",
  "Development",
  "Hackathons",
  "Competitions",
  "Courses",
  "Other achievements",
] as const;
export type CertificateCategory = (typeof CERTIFICATE_CATEGORIES)[number];
