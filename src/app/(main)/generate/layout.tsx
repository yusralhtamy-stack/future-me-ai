import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create Your Future — Future Me AI",
  description: "Transform your photo into your dream career with AI magic",
};

export default function GenerateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
