import type { Metadata } from "next";
import { certificateRequirements, outline } from "@/content";
import { CertificateView } from "@/components/certificate-view";

export const metadata: Metadata = {
  title: "Certificate",
  description: "Track your certificate requirements and print your QueryPath certificate of completion.",
};

export default function CertificatePage() {
  return <CertificateView outline={outline} requirements={certificateRequirements} />;
}
