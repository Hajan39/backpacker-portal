import { Button } from "@ui/button";
import { Card, CardContent } from "@ui/card";
import { Input } from "@ui/input";
import { Label } from "@ui/label";
import { Textarea } from "@ui/textarea";
import {
  Building,
  Clock,
  Mail,
  MapPin,
  Megaphone,
  MessageSquare,
  Phone,
  User,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { DataNote } from "@/components/common/data-note";
import { PageHeader } from "@/components/common/page-header";
import { ContactPageSEO } from "@/components/seo/seo-wrapper";
import { cn } from "@/lib/utils";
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

  const contactInfo = [
    {
      id: "email",
      // The link at the top of the page.
      phoneClass: "max-lg:hidden",
      icon: <Mail className="h-6 w-6" />,
      title: t("contact.info.email.title", "Email"),
      value: getContactEmail("general"),
      description: t(
        "contact.info.email.description",
        "We'll respond within 24-48 hours"
      ),
    },
    {
      id: "phone",
      icon: <Phone className="h-6 w-6" />,
      title: t("contact.info.phone.title", "Phone"),
      value: CONTACT_CONFIG.phone.main,
      description: t(
        "contact.info.phone.description",
        "Mon-Fri, 9:00-17:00 CET"
      ),
    },
    {
      id: "address",
      icon: <MapPin className="h-6 w-6" />,
      title: t("contact.info.address.title", "Address"),
      value: `${CONTACT_CONFIG.address.city}, ${countryName(CONTACT_CONFIG.address.countryCode, i18n.language)}`,
      description: t(
        "contact.info.address.description",
        "Operated by {{name}}, company ID {{id}}, {{address}}.",
        {
          name: CONTACT_CONFIG.company.legalName,
          id: CONTACT_CONFIG.company.registrationNumber,
          address: `${CONTACT_CONFIG.address.street}, ${CONTACT_CONFIG.address.postalCode} ${CONTACT_CONFIG.address.city}`,
        }
      ),
    },
    {
      id: "hours",
      // The phone says the same.
      phoneClass: "max-sm:hidden",
      icon: <Clock className="h-6 w-6" />,
      title: t("contact.info.hours.title", "Business Hours"),
      value: t("contact.info.phone.description", "Mon-Fri 9:00-17:00"),
      description: t(
        "contact.info.hours.description",
        `Weekend: ${CONTACT_CONFIG.businessHours.weekend}`
      ),
    },
  ];

  const departments = [
    {
      id: "support",
      icon: <User className="h-5 w-5" />,
      title: t("contact.departments.support.title", "Support"),
      email: getContactEmail("support"),
      description: t(
        "contact.departments.support.description",
        "Technical help and account issues"
      ),
    },
    {
      id: "business",
      icon: <Building className="h-5 w-5" />,
      title: t("contact.departments.business.title", "Business"),
      email: getContactEmail("business"),
      description: t(
        "contact.departments.business.description",
        "Partnerships and advertising"
      ),
    },
    {
      id: "feedback",
      icon: <MessageSquare className="h-5 w-5" />,
      title: t("contact.departments.feedback.title", "Feedback"),
      email: getContactEmail("feedback"),
      description: t(
        "contact.departments.feedback.description",
        "Suggestions and ideas"
      ),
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
          {/* On a phone the cards below are far away. */}
          <a
            className="mb-3 inline-flex min-h-11 items-center gap-2 font-medium text-primary-text underline underline-offset-4 lg:hidden"
            href={`mailto:${getContactEmail("general")}`}
          >
            <Mail aria-hidden="true" className="size-5" />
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
                        className="mb-1 leading-5"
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
                        className="mb-1 leading-5"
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
                      className="mb-1 leading-5"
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
                      className="mb-1 leading-5"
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
                  <h2 className="mb-2 flex items-center gap-2 font-semibold text-foreground text-xl sm:mb-3 sm:text-2xl">
                    <Megaphone
                      aria-hidden="true"
                      className="size-6 shrink-0 text-primary"
                    />
                    {t("contact.advertising.title", "Advertising")}
                  </h2>
                  <p className="mb-4 text-muted-foreground">
                    {t(
                      "contact.advertising.text",
                      "Do you run a website or a business that travellers can use? We can place a link to your page here. Tell us what you want to promote and we will agree on the place, the time and the price."
                    )}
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

            {/* Contact Information */}
            <div className="space-y-6 sm:space-y-8">
              {/* General Contact Info */}
              <div>
                <h3 className="mb-3 font-semibold text-foreground text-xl sm:mb-6 sm:text-2xl">
                  {t("contact.info.title", "Contact Information")}
                </h3>
                <div className="space-y-2 sm:space-y-4">
                  {contactInfo.map((info) => (
                    <div
                      className={cn(
                        "group relative flex scroll-mt-24 items-start gap-3 rounded-xl border border-border bg-card p-3 shadow-xs transition-all hover:border-primary-line sm:gap-4 sm:p-4",
                        info.phoneClass
                      )}
                      id={info.id === "address" ? "operator" : undefined}
                      key={info.id}
                    >
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-text transition-all sm:size-12">
                        <div className="size-5 sm:size-6 [&>svg]:h-full [&>svg]:w-full">
                          {info.icon}
                        </div>
                      </div>
                      <div className="wrap-anywhere min-w-0">
                        <h4 className="font-semibold text-foreground">
                          {info.title}
                        </h4>
                        <p className="font-medium text-primary-text">
                          {info.value}
                        </p>
                        <p className="text-muted-foreground text-sm">
                          {info.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Departments */}
              <div>
                <h3 className="mb-3 font-semibold text-foreground text-xl sm:mb-6 sm:text-2xl">
                  {t("contact.departments.title", "Departments")}
                </h3>
                <div className="space-y-2 sm:space-y-4">
                  {departments.map((dept) => (
                    <div
                      className="group relative flex items-start gap-3 rounded-xl border border-border bg-card p-3 shadow-xs transition-all hover:border-primary-line sm:gap-4 sm:p-4"
                      key={dept.id}
                    >
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-text transition-all">
                        <div className="h-5 w-5 [&>svg]:h-full [&>svg]:w-full">
                          {dept.icon}
                        </div>
                      </div>
                      <div className="wrap-anywhere min-w-0">
                        <h4 className="font-semibold text-foreground">
                          {dept.title}
                        </h4>
                        <a
                          className="font-medium text-primary-text hover:underline"
                          href={`mailto:${dept.email}`}
                        >
                          {dept.email}
                        </a>
                        <p className="text-muted-foreground text-sm">
                          {dept.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ContactPageSEO>
  );
};

export default ContactPage;
