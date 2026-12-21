import ContactScene from "@/components/contact/ContactScene";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Contact",
  description:
    "Questions, feedback or launch updates: send the Glisten AI team a message.",
  path: "/contact",
});

export default function ContactPage() {
  return <ContactScene />;
}
