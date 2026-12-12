export const certificateCategories = [
  "Cybersecurity", "Programming", "Development", "Hackathons",
  "Competitions", "Courses", "Other achievements",
] as const;
export type CertificateCategory = (typeof certificateCategories)[number];
