import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ContactForm } from "@/components/forms/contact-form";
import { getCurrentDbUser } from "@/lib/guards";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Contact Us",
  description: "Reach the Kryzora Institute of Learning Skills team.",
};

export default async function ContactPage() {
  const user = await getCurrentDbUser();

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <PublicHeader user={user ? { name: user.name, role: user.role } : null} />
      <main className="flex-1 mx-auto max-w-2xl w-full px-4 sm:px-6 py-12">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal">Support &amp; Inquiries</p>
          <h1 className="font-serif text-3xl font-bold text-navy mt-1">Contact Us</h1>
          <p className="text-sm text-muted mt-2">
            Submit student support questions, HR/recruiter inquiries, partnership requests, or bug
            reports directly to our administrative inbox.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Send a Message</CardTitle>
            <CardDescription>
              All messages are reviewed by the KILS administration team.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ContactForm />
          </CardContent>
        </Card>
      </main>
      <PublicFooter />
    </div>
  );
}
