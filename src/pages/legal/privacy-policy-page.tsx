import { Database, Eye, Globe, Lock, Shield, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { DarkHeroSection } from "@/components/common/dark-hero-section";
import { useLegalLanguage } from "@/components/common/legal-language-note";
import { isCaptchaOn } from "@/services/auth/captcha";
import { getLocalizedContactInfo } from "@/utils/contact-helpers";
import { generateId } from "@/utils/utils";
import { PrivacyPolicyPageSEO } from "../../components/seo/seo-wrapper";

const PrivacyPolicyPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const legal = useLegalLanguage("privacy");
  const contactInfo = getLocalizedContactInfo(i18n.language);

  const privacyPrinciples = [
    {
      icon: <Shield className="h-8 w-8" />,
      title: t("privacy.principles.transparency.title"),
      description: t("privacy.principles.transparency.description"),
    },
    {
      icon: <Users className="h-8 w-8" />,
      title: t("privacy.principles.userControl.title"),
      description: t("privacy.principles.userControl.description"),
    },
    {
      icon: <Eye className="h-8 w-8" />,
      title: t("privacy.principles.minimalData.title"),
      description: t("privacy.principles.minimalData.description"),
    },
    {
      icon: <Lock className="h-8 w-8" />,
      title: t("privacy.principles.security.title"),
      description: t("privacy.principles.security.description"),
    },
    {
      icon: <Database className="h-8 w-8" />,
      title: t("privacy.principles.dataRetention.title"),
      description: t("privacy.principles.dataRetention.description"),
    },
    {
      icon: <Globe className="h-8 w-8" />,
      title: t("privacy.principles.globalCompliance.title"),
      description: t("privacy.principles.globalCompliance.description"),
    },
  ];

  const dataCategories = [
    {
      category: t("privacy.data.personal.title"),
      description: t("privacy.data.personal.description"),
      examples: [
        t("privacy.data.personal.examples.name"),
        t("privacy.data.personal.examples.email"),
        t("privacy.data.personal.examples.phone"),
        t("privacy.data.personal.examples.location"),
      ],
      purpose: t("privacy.data.personal.purpose"),
    },
    {
      category: t("privacy.data.profile.title"),
      description: t("privacy.data.profile.description"),
      examples: [
        t("privacy.data.profile.examples.bio"),
        t("privacy.data.profile.examples.skills"),
        t("privacy.data.profile.examples.preferences"),
        t("privacy.data.profile.examples.photo"),
      ],
      purpose: t("privacy.data.profile.purpose"),
    },
    {
      category: t("privacy.data.usage.title"),
      description: t("privacy.data.usage.description"),
      examples: [
        t("privacy.data.usage.examples.pages"),
        t("privacy.data.usage.examples.actions"),
        t("privacy.data.usage.examples.preferences"),
        t("privacy.data.usage.examples.device"),
      ],
      purpose: t("privacy.data.usage.purpose"),
    },
    {
      category: t("privacy.data.communication.title"),
      description: t("privacy.data.communication.description"),
      examples: [
        t("privacy.data.communication.examples.messages"),
        t("privacy.data.communication.examples.feedback"),
        t("privacy.data.communication.examples.reviews"),
      ],
      purpose: t("privacy.data.communication.purpose"),
    },
    {
      category: t("privacy.data.road.title"),
      description: t("privacy.data.road.description"),
      examples: [
        t("privacy.data.road.examples.stays"),
        t("privacy.data.road.examples.rides"),
        t("privacy.data.road.examples.loans"),
        t("privacy.data.road.examples.reviews"),
        t("privacy.data.road.examples.alerts"),
        t("privacy.data.road.examples.trust"),
        t("privacy.data.road.examples.reports"),
        t("privacy.data.road.examples.moderation"),
        t("privacy.data.road.examples.employerChecks"),
        t("privacy.data.road.examples.trips"),
        t("privacy.data.road.examples.questions"),
        t("privacy.data.road.examples.experience"),
      ],
      purpose: t("privacy.data.road.purpose"),
    },
  ];

  const dataSharing = [
    {
      partner: t("privacy.sharing.serviceProviders.title"),
      purpose: t("privacy.sharing.serviceProviders.purpose"),
      data: t("privacy.sharing.serviceProviders.data"),
      safeguards: t("privacy.sharing.serviceProviders.safeguards"),
    },
    {
      partner: t("privacy.sharing.backups.title"),
      purpose: t("privacy.sharing.backups.purpose"),
      data: t("privacy.sharing.backups.data"),
      safeguards: t("privacy.sharing.backups.safeguards"),
    },
    {
      partner: t("privacy.sharing.analytics.title"),
      purpose: t("privacy.sharing.analytics.purpose"),
      data: t("privacy.sharing.analytics.data"),
      safeguards: t("privacy.sharing.analytics.safeguards"),
    },
    // Only while it is in use.
    ...(isCaptchaOn
      ? [
          {
            partner: t("privacy.sharing.captcha.title"),
            purpose: t("privacy.sharing.captcha.purpose"),
            data: t("privacy.sharing.captcha.data"),
            safeguards: t("privacy.sharing.captcha.safeguards"),
          },
        ]
      : []),
    {
      partner: t("privacy.sharing.legal.title"),
      purpose: t("privacy.sharing.legal.purpose"),
      data: t("privacy.sharing.legal.data"),
      safeguards: t("privacy.sharing.legal.safeguards"),
    },
  ];

  const userRights = [
    {
      right: t("privacy.rights.access.title"),
      description: t("privacy.rights.access.description"),
    },
    {
      right: t("privacy.rights.correction.title"),
      description: t("privacy.rights.correction.description"),
    },
    {
      right: t("privacy.rights.deletion.title"),
      description: t("privacy.rights.deletion.description"),
    },
    {
      right: t("privacy.rights.portability.title"),
      description: t("privacy.rights.portability.description"),
    },
    {
      right: t("privacy.rights.restriction.title"),
      description: t("privacy.rights.restriction.description"),
    },
    {
      right: t("privacy.rights.objection.title"),
      description: t("privacy.rights.objection.description"),
    },
  ];

  return (
    <PrivacyPolicyPageSEO>
      <div className="min-h-screen bg-card" lang={legal.lang}>
        {/* Hero Section */}
        <DarkHeroSection
          animatedIcons={[
            { Icon: Shield, position: "top-10 left-10" },
            {
              Icon: Lock,
              position: "top-20 right-20",
              animationClass: "animate-float-delayed",
            },
          ]}
          badge={t("privacy.hero.badge")}
          description={t("privacy.hero.subtitle")}
          title={t("privacy.hero.title")}
        />

        <div className="container mx-auto px-4 py-16">
          {legal.note}
          {/* Introduction */}
          <div className="mx-auto mb-16 max-w-4xl">
            <h2 className="mb-6 font-semibold text-3xl text-foreground">
              {t("privacy.introduction.title")}
            </h2>
            <p className="mb-4 text-lg text-muted-foreground">
              {t("privacy.introduction.description")}
            </p>
            <p className="text-lg text-muted-foreground">
              {t("privacy.introduction.commitment")}
            </p>
          </div>

          {/* Privacy Principles */}
          <div className="mb-16">
            <h2 className="mb-8 text-center font-semibold text-3xl text-foreground">
              {t("privacy.principles.title")}
            </h2>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {privacyPrinciples.map((principle) => (
                <div
                  className="rounded-lg border border-border bg-card shadow-sm"
                  key={`principle-${generateId()}`}
                >
                  <div className="p-6">
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-accent-soft">
                      {principle.icon}
                    </div>
                    <h3 className="mb-3 font-semibold text-foreground text-lg">
                      {principle.title}
                    </h3>
                    <p className="text-muted-foreground text-sm">
                      {principle.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Data Collection */}
          <div className="mb-16">
            <h2 className="mb-8 text-center font-semibold text-3xl text-foreground">
              {t("privacy.data.title")}
            </h2>
            <div className="space-y-6">
              {dataCategories.map((category) => (
                <div
                  className="rounded-lg border border-border bg-card shadow-sm"
                  key={`category-${generateId()}`}
                >
                  <div className="border-border border-b p-6">
                    <h3 className="font-semibold text-foreground text-xl">
                      {category.category}
                    </h3>
                  </div>
                  <div className="p-6">
                    <p className="mb-4 text-muted-foreground">
                      {category.description}
                    </p>
                    <div className="mb-4">
                      <h4 className="mb-2 font-semibold text-foreground">
                        {t("privacy.data.examples")}:
                      </h4>
                      <ul className="list-inside list-disc space-y-1 text-muted-foreground">
                        {category.examples.map((example) => (
                          <li key={`example-${generateId()}`}>{example}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="mb-2 font-semibold text-foreground">
                        {t("privacy.data.purpose")}:
                      </h4>
                      <p className="text-muted-foreground">
                        {category.purpose}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Data Sharing */}
          <div className="mb-16">
            <h2 className="mb-8 text-center font-semibold text-3xl text-foreground">
              {t("privacy.sharing.title")}
            </h2>
            <section
              aria-label={t("privacy.sharing.title")}
              className="overflow-x-auto"
              // Wider than a phone: the keyboard must be able to scroll it.
              // biome-ignore lint/a11y/noNoninteractiveTabindex: scrollable
              tabIndex={0}
            >
              <table className="w-full border-collapse border border-border bg-card">
                <thead>
                  <tr className="bg-muted">
                    <th className="border border-border p-3 text-left font-semibold text-foreground">
                      {t("privacy.sharing.table.partner")}
                    </th>
                    <th className="border border-border p-3 text-left font-semibold text-foreground">
                      {t("privacy.sharing.table.purpose")}
                    </th>
                    <th className="border border-border p-3 text-left font-semibold text-foreground">
                      {t("privacy.sharing.table.data")}
                    </th>
                    <th className="border border-border p-3 text-left font-semibold text-foreground">
                      {t("privacy.sharing.table.safeguards")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {dataSharing.map((sharing) => (
                    <tr key={`sharing-${generateId()}`}>
                      <td className="border border-border p-3 font-medium text-foreground">
                        {sharing.partner}
                      </td>
                      <td className="border border-border p-3 text-muted-foreground">
                        {sharing.purpose}
                      </td>
                      <td className="border border-border p-3 text-muted-foreground">
                        {sharing.data}
                      </td>
                      <td className="border border-border p-3 text-muted-foreground">
                        {sharing.safeguards}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>

          {/* User Rights */}
          <div className="mb-16">
            <h2 className="mb-8 text-center font-semibold text-3xl text-foreground">
              {t("privacy.rights.title")}
            </h2>
            <div className="grid gap-6 md:grid-cols-2">
              {userRights.map((right) => (
                <div
                  className="rounded-lg border border-border bg-card shadow-sm"
                  key={`right-${generateId()}`}
                >
                  <div className="p-6">
                    <h3 className="mb-3 font-semibold text-accent text-lg">
                      {right.right}
                    </h3>
                    <p className="text-muted-foreground">{right.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Contact Information */}
          <div className="mx-auto max-w-2xl text-center">
            <div className="rounded-lg border border-border bg-accent-soft shadow-sm">
              <div className="p-6">
                <h3 className="mb-4 font-semibold text-2xl text-foreground">
                  {t("privacy.contact.title")}
                </h3>
                <p className="mb-6 text-muted-foreground">
                  {t("privacy.contact.description")}
                </p>
                <div className="space-y-2 text-muted-foreground">
                  <p>
                    <strong>{t("privacy.contact.email")}:</strong>{" "}
                    {contactInfo.email.privacy}
                  </p>
                  <p>
                    <strong>{t("privacy.contact.phone")}:</strong>{" "}
                    {contactInfo.phone.main}
                  </p>
                  <p>
                    <strong>{t("privacy.contact.address")}:</strong>{" "}
                    {contactInfo.address.cityCountry}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PrivacyPolicyPageSEO>
  );
};

export default PrivacyPolicyPage;
