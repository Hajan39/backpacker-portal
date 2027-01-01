import { Button } from "@ui/button";
import { Card, CardContent } from "@ui/card";
import { Input } from "@ui/input";
import { Label } from "@ui/label";
import { Textarea } from "@ui/textarea";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { DataNote } from "@/components/common/data-note";
import { PageHeader } from "@/components/common/page-header";
import { ContactPageSEO } from "@/components/seo/seo-wrapper";
import { ContactService } from "@/services/contact/contact-service";
import { CONTACT_CONFIG, getContactEmail } from "@/settings/contact-config";
import { countryName } from "@/utils/job-format";
import { showError, showSuccess } from "@/utils/toast";

const ContactPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setLoading(true);

    try {
      await ContactService.submitContactForm({
        name: formData.name,
        email: formData.email,
        subject: formData.subject || "Contact Form",
        message: formData.message,
      });

      showSuccess(
        t(
          "contact.form.successMessage",
          "Thank you for contacting us! We'll respond within 24-48 hours."
        )
      );

      setFormData({
        name: "",
        email: "",
        subject: "",
        message: "",
      });
    } catch (error) {
      console.error("Contact form error:", error);
      showError(
        t(
          "contact.form.errorMessage",
          "Failed to send the message. Please try again or write to us by e-mail."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const email = (title: string, address: string) => ({
    title,
    value: address,
    href: `mailto:${address}`,
  });
  const contacts: {
    title: string;
    value: string;
    href?: string;
    note?: string;
    id?: string;
  }[] = [
    email(t("contact.info.email.title"), getContactEmail("general")),
    email(t("contact.departments.support.title"), getContactEmail("support")),
    email(t("contact.departments.business.title"), getContactEmail("business")),
    email(t("contact.departments.feedback.title"), getContactEmail("feedback")),
    {
      title: t("contact.info.phone.title"),
      value: CONTACT_CONFIG.phone.main,
      href: `tel:${CONTACT_CONFIG.phone.main.replace(/\s/g, "")}`,
      note: t("contact.info.phone.description"),
    },
    {
      id: "operator",
      title: t("contact.info.address.title"),
      value: `${CONTACT_CONFIG.address.city}, ${countryName(CONTACT_CONFIG.address.countryCode, i18n.language)}`,
      note: t("contact.info.address.description", {
        name: CONTACT_CONFIG.company.legalName,
        id: CONTACT_CONFIG.company.registrationNumber,
        address: `${CONTACT_CONFIG.address.street}, ${CONTACT_CONFIG.address.postalCode} ${CONTACT_CONFIG.address.city}`,
      }),
    },
  ];

  return (
    <ContactPageSEO>
      <div className="bg-background">
        {/* Hero Section */}
        <PageHeader
          badge={t("contact.hero.badge", "Contact Us")}
          title={t("contact.hero.title", "Get in Touch")}
        />

        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {/* On a phone the list below is far away. */}
          <a
            className="mb-3 inline-flex min-h-11 items-center font-medium text-primary-text underline underline-offset-4 lg:hidden"
            href={`mailto:${getContactEmail("general")}`}
          >
            {getContactEmail("general")}
          </a>
          <div className="grid gap-6 *:min-w-0 sm:gap-12 lg:grid-cols-2">
            {/* Contact Form */}
            <div>
              <div className="rounded-xl border border-border bg-card p-4 shadow-xs sm:p-6">
                <h2 className="mb-3 font-semibold text-foreground text-xl sm:mb-6 sm:text-2xl">
                  {t("contact.form.title", "Send us a message")}
                </h2>
                <form className="space-y-4" onSubmit={handleSubmit}>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <Label
                        className="mb-2 leading-5"
                        help="contact.name"
                        htmlFor="contact-name"
                        required
                      >
                        {t("contact.form.name", "Name")}
                      </Label>
                      <Input
                        id="contact-name"
                        onChange={(e) =>
                          setFormData({ ...formData, name: e.target.value })
                        }
                        placeholder={t(
                          "contact.form.namePlaceholder",
                          "Your name"
                        )}
                        required
                        value={formData.name}
                      />
                    </div>
                    <div>
                      <Label
                        className="mb-2 leading-5"
                        help="contact.email"
                        htmlFor="contact-email"
                        required
                      >
                        {t("contact.form.email", "Email")}
                      </Label>
                      <Input
                        id="contact-email"
                        onChange={(e) =>
                          setFormData({ ...formData, email: e.target.value })
                        }
                        placeholder={t(
                          "contact.form.emailPlaceholder",
                          "your@email.com"
                        )}
                        required
                        type="email"
                        value={formData.email}
                      />
                    </div>
                  </div>
                  <div>
                    <Label
                      className="mb-2 leading-5"
                      help="contact.subject"
                      htmlFor="contact-subject"
                    >
                      {t("contact.form.subject", "Subject")}
                    </Label>
                    <Input
                      id="contact-subject"
                      onChange={(e) =>
                        setFormData({ ...formData, subject: e.target.value })
                      }
                      placeholder={t(
                        "contact.form.subjectPlaceholder",
                        "What is this about?"
                      )}
                      value={formData.subject}
                    />
                  </div>
                  <div>
                    <Label
                      className="mb-2 leading-5"
                      help="contact.message"
                      htmlFor="contact-message"
                      required
                    >
                      {t("contact.form.message", "Message")}
                    </Label>
                    <Textarea
                      id="contact-message"
                      onChange={(e) =>
                        setFormData({ ...formData, message: e.target.value })
                      }
                      placeholder={t(
                        "contact.form.messagePlaceholder",
                        "Your message..."
                      )}
                      required
                      rows={4}
                      value={formData.message}
                    />
                  </div>
                  <Button className="w-full" disabled={loading} type="submit">
                    {t("contact.form.send", "Send Message")}
                  </Button>
                  <DataNote>{t("contact.form.dataNote")}</DataNote>
                </form>
              </div>
              <Card className="mt-6 scroll-mt-24 sm:mt-8" id="advertising">
                <CardContent>
                  <h2 className="mb-2 font-semibold text-foreground text-xl">
                    {t("contact.advertising.title", "Advertising")}
                  </h2>
                  <p className="mb-4 text-muted-foreground">
                    {t("contact.advertising.text")}
                  </p>
                  <Button
                    onClick={() => {
                      setFormData((filled) => ({
                        ...filled,
                        subject: t("contact.advertising.title", "Advertising"),
                      }));
                      document.getElementById("contact-message")?.focus();
                    }}
                    type="button"
                    variant="outline"
                  >
                    {t("contact.advertising.button", "Write about advertising")}
                  </Button>
                </CardContent>
              </Card>
            </div>

            <div>
              <h2 className="mb-2 font-semibold text-foreground text-xl">
                {t("contact.info.title")}
              </h2>
              <dl className="divide-y divide-border">
                {contacts.map(({ id, title, value, href, note }) => (
                  <div
                    className="wrap-anywhere scroll-mt-24 py-3 text-sm"
                    id={id}
                    key={title}
                  >
                    <dt className="text-muted-foreground">{title}</dt>
                    <dd className="text-foreground">
                      {href ? (
                        <a
                          className="inline-flex min-h-11 items-center font-medium text-base text-primary-text hover:underline"
                          href={href}
                        >
                          {value}
                        </a>
                      ) : (
                        <span className="font-medium text-base">{value}</span>
                      )}
                      {note && <p className="text-muted-foreground">{note}</p>}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </div>
    </ContactPageSEO>
  );
};

export default ContactPage;
