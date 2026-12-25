import { PageShell } from "@/components/page-transition";

export default function Template({ children }: { children: React.ReactNode }) {
  return <PageShell>{children}</PageShell>;
}
