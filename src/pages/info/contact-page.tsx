import { contactService } from "@services/contact/contact-service";
import { useNavigate } from "@tanstack/react-router";
import { Badge } from "@ui/badge";
import { Button } from "@ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@ui/card";
import {
  Building,
  Clock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  User,
} from "lucide-react";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { showError, showSuccess } from "@/utils/toast";
import { generateId } from "@/utils/utils";
import { useAppForm } from "../../components/forms/form-context";
import { ContactPageSEO } from "../../components/seo/seo-wrapper";

const ContactPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const form = useAppForm({
    defaultValues: formData,
    onSubmit: async (value) => {
      try {
        // Validate form data using contact service
        const validation = contactService.validateContactData(value.value);
        if (!validation.isValid) {
          showError(validation.errors.join("\n"));
          return;
        }

        // Submit contact form
        await contactService.submitContactForm(value.value);

        // Show success message
        showSuccess(
          t(
            "contact.form.successMessage",
            "Thank you for your message! We'll get back to you soon."
          )
        );

        // Reset form
        setFormData({
          name: "",
          email: "",
          subject: "",
          message: "",
        });
      } catch (error) {
        console.error("Contact form submission error:", error);
        showError(
          error instanceof Error
            ? error.message
            : t(
                "contact.form.errorMessage",
                "Failed to send message. Please try again."
              )
        );
      }
    },
  });

  const contactInfo = [
    {
      icon: <Mail className="h-6 w-6 text-primary-600" />,
      title: t("contact.info.email.title"),
      value: t("contact.info.email.value"),
      description: t("contact.info.email.description"),
    },
    {
      icon: <Phone className="h-6 w-6 text-primary-600" />,
      title: t("contact.info.phone.title"),
      value: t("contact.info.phone.value"),
      description: t("contact.info.phone.description"),
    },
    {
      icon: <MapPin className="h-6 w-6 text-primary-600" />,
      title: t("contact.info.address.title"),
      value: t("contact.info.address.value"),
      description: t("contact.info.address.description"),
    },
    {
      icon: <Clock className="h-6 w-6 text-primary-600" />,
      title: t("contact.info.hours.title"),
      value: t("contact.info.hours.value"),
      description: t("contact.info.hours.description"),
    },
  ];

  const departments = [
    {
      icon: <User className="h-5 w-5 text-primary-600" />,
      title: t("contact.departments.support.title"),
      email: t("contact.departments.support.email"),
      description: t("contact.departments.support.description"),
    },
    {
      icon: <Building className="h-5 w-5 text-primary-600" />,
      title: t("contact.departments.business.title"),
      email: t("contact.departments.business.email"),
      description: t("contact.departments.business.description"),
    },
    {
      icon: <MessageSquare className="h-5 w-5 text-primary-600" />,
      title: t("contact.departments.feedback.title"),
      email: t("contact.departments.feedback.email"),
      description: t("contact.departments.feedback.description"),
    },
  ];

  const handleShowFAQ = useCallback(() => {
    navigate({ to: "/faq" });
  }, [navigate]);

  return (
    <ContactPageSEO>
      <div className="min-h-screen bg-gray-50">
        {/* Hero Section */}
        <div className="bg-gradient-to-r from-primary-600 to-primary-800 text-white">
          <div className="container mx-auto px-4 py-16">
            <div className="mx-auto max-w-4xl text-center">
              <Badge
                className="mb-4 bg-white text-primary-800"
                variant="secondary"
              >
                {t("contact.hero.badge")}
              </Badge>
              <h1 className="mb-6 font-bold text-4xl md:text-6xl">
                {t("contact.hero.title")}
              </h1>
              <p className="text-primary-100 text-xl md:text-2xl">
                {t("contact.hero.subtitle")}
              </p>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 py-16">
          <div className="grid gap-12 lg:grid-cols-2">
            {/* Contact Form */}
            <div>
              <Card>
                <CardHeader>
                  <CardTitle className="text-2xl">
                    {t("contact.form.title")}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form
                    className="space-y-4"
                    onSubmit={(e) => {
                      e.preventDefault();
                      form.handleSubmit();
                    }}
                  >
                    <div className="grid gap-4 md:grid-cols-2">
                      <form.AppField name="name">
                        {(field) => (
                          <field.TextField
                            label={`${t("contact.form.name")} *`}
                            name="name"
                            placeholder={t("contact.form.namePlaceholder")}
                            required
                          />
                        )}
                      </form.AppField>
                      <form.AppField name="email">
                        {(field) => (
                          <field.TextField
                            label={`${t("contact.form.email")} *`}
                            name="email"
                            placeholder={t("contact.form.emailPlaceholder")}
                            required
                            type="email"
                          />
                        )}
                      </form.AppField>
                    </div>
                    <form.AppField name="subject">
                      {(field) => (
                        <field.TextField
                          label={`${t("contact.form.subject")} *`}
                          name="subject"
                          placeholder={t("contact.form.subjectPlaceholder")}
                          required
                        />
                      )}
                    </form.AppField>
                    <form.AppField name="message">
                      {(field) => (
                        <field.Textarea
                          label={`${t("contact.form.message")} *`}
                          name="message"
                          placeholder={t("contact.form.messagePlaceholder")}
                          required
                          rows={6}
                        />
                      )}
                    </form.AppField>
                    <form.SubmitButton className="w-full">
                      <Send className="mr-2 h-4 w-4" />
                      {t("contact.form.send")}
                    </form.SubmitButton>
                  </form>
                </CardContent>
              </Card>
            </div>

            {/* Contact Information */}
            <div className="space-y-8">
              {/* General Contact Info */}
              <div>
                <h3 className="mb-6 font-bold text-2xl text-gray-900">
                  {t("contact.info.title")}
                </h3>
                <div className="space-y-4">
                  {contactInfo.map((info) => (
                    <Card key={`contact-${generateId()}`}>
                      <CardContent className="p-4">
                        <div className="flex items-start space-x-4">
                          <div className="mt-1 flex-shrink-0">{info.icon}</div>
                          <div>
                            <h4 className="font-semibold text-gray-900">
                              {info.title}
                            </h4>
                            <p className="font-medium text-primary-600">
                              {info.value}
                            </p>
                            <p className="text-gray-600 text-sm">
                              {info.description}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              {/* Departments */}
              <div>
                <h3 className="mb-6 font-bold text-2xl text-gray-900">
                  {t("contact.departments.title")}
                </h3>
                <div className="space-y-4">
                  {departments.map((dept) => (
                    <Card key={`dept-${generateId()}`}>
                      <CardContent className="p-4">
                        <div className="flex items-start space-x-4">
                          <div className="mt-1 flex-shrink-0">{dept.icon}</div>
                          <div>
                            <h4 className="font-semibold text-gray-900">
                              {dept.title}
                            </h4>
                            <p className="font-medium text-primary-600">
                              {dept.email}
                            </p>
                            <p className="text-gray-600 text-sm">
                              {dept.description}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              {/* FAQ Link */}
              <Card>
                <CardContent className="p-6 text-center">
                  <h4 className="mb-2 font-semibold text-gray-900 text-lg">
                    {t("contact.faq.title")}
                  </h4>
                  <p className="mb-4 text-gray-600">
                    {t("contact.faq.description")}
                  </p>
                  <Button
                    className="w-full"
                    onClick={handleShowFAQ}
                    variant="outline"
                  >
                    {t("contact.faq.button")}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </ContactPageSEO>
  );
};

export default ContactPage;
