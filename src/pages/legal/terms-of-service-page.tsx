import {
  AlertTriangle,
  CheckCircle,
  FileText,
  Info,
  Mail,
  Megaphone,
  Phone,
  Shield,
  UserCheck,
  XCircle,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { ContentCard } from "@/components/common/content-card";
import { DarkHeroSection } from "@/components/common/dark-hero-section";
import { useLegalLanguage } from "@/components/common/legal-language-note";
import { TwoColumnInfoGrid } from "@/components/common/two-column-info-grid";
import { CONTACT_CONFIG } from "@/settings/contact-config";
import { getLocalizedContactInfo } from "@/utils/contact-helpers";
import { generateId } from "@/utils/utils";
import { TermsOfServicePageSEO } from "../../components/seo/seo-wrapper";

const TermsOfServicePage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const legal = useLegalLanguage("terms");
  const contact = getLocalizedContactInfo(i18n.language);

  const lastUpdated = "2026-12-26";

  const sections = [
    {
      icon: <Info className="h-6 w-6 text-primary" />,
      title: t("terms.sections.acceptance.title", "Acceptance of terms"),
      content: [
        t(
          "terms.sections.acceptance.usage",
          "By using BackpackerPortal you agree to these terms"
        ),
        t(
          "terms.sections.acceptance.age",
          "You must be over 18 years old or have parental consent"
        ),
        t(
          "terms.sections.acceptance.legal",
          "You must have the right to enter into legal obligations"
        ),
        t(
          "terms.sections.acceptance.changes",
          "You agree that terms may be changed"
        ),
      ],
    },
    {
      icon: <UserCheck className="h-6 w-6 text-primary" />,
      title: t("terms.sections.userObligations.title", "User obligations"),
      content: [
        t(
          "terms.sections.userObligations.truthful",
          "Provide truthful and accurate information"
        ),
        t(
          "terms.sections.userObligations.respectful",
          "Behave respectfully to other users"
        ),
        t(
          "terms.sections.userObligations.legal",
          "Do not violate laws or third-party rights"
        ),
        t(
          "terms.sections.userObligations.security",
          "Protect your login credentials"
        ),
        t(
          "terms.sections.userObligations.content",
          "Do not send inappropriate or illegal content"
        ),
      ],
    },
    {
      icon: <Shield className="h-6 w-6 text-primary" />,
      title: t("terms.sections.prohibited.title", "Prohibited activities"),
      content: [
        t(
          "terms.sections.prohibited.spam",
          "Spamming or harassing other users"
        ),
        t(
          "terms.sections.prohibited.fraud",
          "Fraudulent behavior or deception"
        ),
        t(
          "terms.sections.prohibited.illegal",
          "Offering illegal services or goods"
        ),
        t(
          "terms.sections.prohibited.hacking",
          "Attempts to gain unauthorized access to the system"
        ),
        t(
          "terms.sections.prohibited.violence",
          "Violence, hatred or discrimination"
        ),
      ],
    },
    {
      icon: <CheckCircle className="h-6 w-6 text-primary" />,
      title: t("terms.sections.allowed.title", "Allowed activities"),
      content: [
        t("terms.sections.allowed.jobs", "Finding and offering jobs"),
        t("terms.sections.allowed.vehicleSales", "Buying and selling vehicles"),
        t(
          "terms.sections.allowed.gearLending",
          "Lending and borrowing gear. The agreement is between the two members only; we are not a party to it, and no payment, deposit or insurance goes through us"
        ),
        t(
          "terms.sections.allowed.community",
          "Connecting with the traveler community"
        ),
        t(
          "terms.sections.allowed.communication",
          "Communication with other users"
        ),
        t("terms.sections.allowed.feedback", "Providing feedback"),
      ],
    },
    {
      icon: <AlertTriangle className="h-6 w-6 text-primary" />,
      title: t("terms.sections.disclaimer.title", "Disclaimer"),
      content: [
        t(
          "terms.sections.disclaimer.service",
          "We provide services 'as is' without warranty"
        ),
        t(
          "terms.sections.disclaimer.accuracy",
          "We do not guarantee the accuracy of information from users"
        ),
        t(
          "terms.sections.disclaimer.thirdParty",
          "We are not responsible for third-party actions"
        ),
        t(
          "terms.sections.disclaimer.damages",
          "We are not liable for indirect damages"
        ),
      ],
    },
    {
      icon: <XCircle className="h-6 w-6 text-primary" />,
      title: t("terms.sections.termination.title", "Account termination"),
      content: [
        t(
          "terms.sections.termination.violation",
          "We may terminate your account for violations of these terms"
        ),
        t(
          "terms.sections.termination.inactive",
          "Inactive accounts may be deactivated"
        ),
        t(
          "terms.sections.termination.requestByEmail",
          "You can request account deletion by email to {{email}}",
          { email: CONTACT_CONFIG.email.privacy }
        ),
        t(
          "terms.sections.termination.data",
          "Your data will be deleted within 30 days"
        ),
      ],
    },
    {
      icon: <Shield className="h-6 w-6 text-primary" />,
      title: t("terms.sections.ugc.title", "User-generated content & license"),
      content: [
        t(
          "terms.sections.ugc.ownership",
          "You retain ownership of content you post; by posting you grant us a non-exclusive, worldwide, royalty-free license to host, store, reproduce, and display it for the purpose of operating and improving the service"
        ),
        t(
          "terms.sections.ugc.rights",
          "You represent you have all rights to the content you submit and that it does not infringe third-party rights"
        ),
        t(
          "terms.sections.ugc.removal",
          "We may remove content that violates these Terms or applicable law"
        ),
      ],
    },
    {
      icon: <FileText className="h-6 w-6 text-primary" />,
      title: t("terms.sections.payments.title", "Payments & fees"),
      content: [
        t(
          "terms.sections.payments.platform",
          "Some features may be subject to fees; where applicable, prices and taxes are shown before purchase"
        ),
        t(
          "terms.sections.payments.refunds",
          "Refunds, if any, are handled according to the policy communicated at purchase time and applicable consumer law"
        ),
        t(
          "terms.sections.payments.thirdparty",
          "Payments may be processed by third‑party providers; we are not liable for their errors beyond what the law mandates"
        ),
        t(
          "terms.sections.payments.invites",
          "We give free promotion of adverts for inviting new members, under the rules on the invitation page. The reward cannot be exchanged for money or transferred, is valid for one year and can be withdrawn if it was gained with fake accounts"
        ),
      ],
    },
    {
      icon: <Megaphone className="h-6 w-6 text-primary" />,
      title: t(
        "terms.sections.advertising.title",
        "Advertising for other websites"
      ),
      content: [
        t(
          "terms.sections.advertising.offer",
          "Companies and individuals can arrange advertising with a link to their own website. The place, the time and the price are agreed in writing beforehand"
        ),
        t(
          "terms.sections.advertising.label",
          "Every such advertisement is marked with the word “Advertisement” and does not change the order of adverts, jobs or other results"
        ),
        t(
          "terms.sections.advertising.content",
          "The advertiser is responsible for the advertisement and for the page it leads to. The page has to be lawful and match what the advertisement promises"
        ),
        t(
          "terms.sections.advertising.refused",
          "In particular, we do not accept advertising for unlawful goods and services, gambling, loans, jobs that applicants have to pay for, or misleading offers"
        ),
        t(
          "terms.sections.advertising.removal",
          "We can refuse or take down an advertisement that breaks these terms or the law"
        ),
        t(
          "terms.sections.advertising.privacy",
          "We do not give advertisers personal data of members and do not put outside tracking codes into advertisements"
        ),
      ],
    },
    {
      icon: <Info className="h-6 w-6 text-primary" />,
      title: t(
        "terms.sections.governingLaw.title",
        "Governing law & jurisdiction"
      ),
      content: [
        t(
          "terms.sections.governingLaw.law",
          "These Terms are governed by the laws of the Czech Republic, without regard to conflict of law principles"
        ),
        t(
          "terms.sections.governingLaw.courts",
          "Any disputes will be resolved by the competent courts of the Czech Republic unless mandatory consumer laws grant you different rights"
        ),
      ],
    },
    {
      icon: <CheckCircle className="h-6 w-6 text-primary" />,
      title: t("terms.sections.misc.title", "Miscellaneous"),
      content: [
        t(
          "terms.sections.misc.severability",
          "If any provision is found invalid or unenforceable, the remaining provisions remain in full force and effect"
        ),
        t(
          "terms.sections.misc.assignment",
          "You may not assign these Terms without our consent; we may assign them in connection with a merger, acquisition, or sale of assets"
        ),
        t(
          "terms.sections.misc.changes",
          "We will notify you of material changes to these Terms in advance; continued use after the effective date constitutes acceptance"
        ),
      ],
    },
  ];

  const contactInfo = [
    {
      icon: <Mail className="h-5 w-5 text-primary" />,
      title: t("terms.contact.email.title", "Email"),
      value: contact.email.legal,
    },
    {
      icon: <Phone className="h-5 w-5 text-primary" />,
      title: t("terms.contact.phone.title", "Phone"),
      value: contact.phone.main,
    },
  ];

  return (
    <TermsOfServicePageSEO>
      <div className="min-h-screen bg-muted" lang={legal.lang}>
        {/* Hero Section */}
        <DarkHeroSection
          animatedIcons={[
            { Icon: FileText, position: "top-10 left-10" },
            {
              Icon: Shield,
              position: "top-20 right-20",
              animationClass: "animate-float-delayed",
            },
          ]}
          badge={t("terms.hero.badge", "Terms of use")}
          description={
            <>
              <p className="text-primary-foreground text-xl md:text-2xl">
                {t(
                  "terms.hero.subtitle",
                  "Read the rules and terms of use for BackpackerPortal"
                )}
              </p>
              <div className="mt-6 text-primary-foreground">
                {t("terms.hero.lastUpdated", "Last update")}: {lastUpdated}
              </div>
            </>
          }
          title={t("terms.hero.title", "Terms of use")}
        />

        <div className="container mx-auto px-4 py-16">
          {legal.note}
          {/* Introduction */}
          <ContentCard
            className="mb-16"
            icon={FileText}
            maxWidth="4xl"
            title={t("terms.introduction.title", "Introduction")}
          >
            <p className="mb-4 text-muted-foreground">
              {t(
                "terms.introduction.description",
                "These terms of use (hereinafter referred to as 'Terms') regulate your use of the BackpackerPortal platform and all related services. By using our services, you agree to these terms."
              )}
            </p>
            <p className="text-muted-foreground">
              {t(
                "terms.introduction.important",
                "Important: These Terms constitute a legally binding agreement between you and BackpackerPortal. Please read them carefully before using our services."
              )}
            </p>
          </ContentCard>

          {/* Main Sections */}
          <div className="mx-auto max-w-6xl space-y-8">
            {sections.map((section) => (
              <div key={`terms-section-${generateId()}`}>
                <div className="border-border border-b p-6">
                  <h3 className="font-semibold text-foreground text-xl">
                    {section.icon}
                    {section.title}
                  </h3>
                </div>
                <div className="p-6">
                  <ul className="space-y-3">
                    {section.content.map((item) => (
                      <li
                        className="flex items-start gap-3"
                        key={`terms-item-${generateId()}`}
                      >
                        <div className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary" />
                        <span className="text-foreground">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>

          {/* Intellectual Property */}
          <ContentCard
            className="mt-16"
            icon={FileText}
            maxWidth="4xl"
            separateHeader
            title={t(
              "terms.intellectualProperty.title",
              "Intellectual Property"
            )}
          >
            <div className="space-y-4">
              <p className="text-foreground">
                {t(
                  "terms.intellectualProperty.description",
                  "All texts, images, logos, design and software on BackpackerPortal are protected by copyright and other intellectual property rights."
                )}
              </p>
              <TwoColumnInfoGrid
                boxes={[
                  {
                    title: t(
                      "terms.intellectualProperty.youKeep.title",
                      "What you keep"
                    ),
                    content: (
                      <ul className="space-y-1">
                        <li>
                          •{" "}
                          {t(
                            "terms.intellectualProperty.youKeep.content",
                            "Content you create"
                          )}
                        </li>
                        <li>
                          •{" "}
                          {t(
                            "terms.intellectualProperty.youKeep.photos",
                            "Your photos and videos"
                          )}
                        </li>
                        <li>
                          •{" "}
                          {t(
                            "terms.intellectualProperty.youKeep.profile",
                            "Your profile and information"
                          )}
                        </li>
                      </ul>
                    ),
                    variant: "amber",
                  },
                  {
                    title: t(
                      "terms.intellectualProperty.weKeep.title",
                      "What we keep"
                    ),
                    content: (
                      <ul className="space-y-1">
                        <li>
                          •{" "}
                          {t(
                            "terms.intellectualProperty.weKeep.platform",
                            "The platform and software"
                          )}
                        </li>
                        <li>
                          •{" "}
                          {t(
                            "terms.intellectualProperty.weKeep.branding",
                            "The brand and design"
                          )}
                        </li>
                        <li>
                          •{" "}
                          {t(
                            "terms.intellectualProperty.weKeep.analytics",
                            "Analytical data"
                          )}
                        </li>
                      </ul>
                    ),
                    variant: "slate",
                  },
                ]}
              />
            </div>
          </ContentCard>

          {/* Limitation of Liability */}
          <ContentCard
            className="mt-16"
            icon={AlertTriangle}
            maxWidth="4xl"
            separateHeader
            title={t("terms.liability.title", "Limitation of Liability")}
          >
            <div className="space-y-4">
              <p className="text-foreground">
                {t(
                  "terms.liability.description",
                  "BackpackerPortal is not liable for damages resulting from the use of our services, including but not limited to:"
                )}
              </p>
              <ul className="space-y-2 text-foreground">
                <li>
                  •{" "}
                  {t(
                    "terms.liability.items.technical",
                    "Technical issues or service interruptions"
                  )}
                </li>
                <li>
                  •{" "}
                  {t(
                    "terms.liability.items.userContent",
                    "Content created by other users"
                  )}
                </li>
                <li>
                  •{" "}
                  {t(
                    "terms.liability.items.thirdParty",
                    "Actions of third parties or partners"
                  )}
                </li>
                <li>
                  •{" "}
                  {t(
                    "terms.liability.items.dataLoss",
                    "Loss or damage to data"
                  )}
                </li>
                <li>
                  •{" "}
                  {t(
                    "terms.liability.items.indirect",
                    "Indirect or consequential damages"
                  )}
                </li>
              </ul>
            </div>
          </ContentCard>

          {/* Contact Information */}
          <ContentCard
            className="mt-16"
            maxWidth="4xl"
            separateHeader
            title={t("terms.contact.title", "Contact for legal questions")}
          >
            <p className="mb-6 text-foreground">
              {t(
                "terms.contact.description",
                "If you have any questions regarding these terms of use or need legal advice, please do not hesitate to contact us:"
              )}
            </p>
            <div className="grid gap-6 md:grid-cols-2">
              {contactInfo.map((info) => (
                <div
                  className="flex items-center gap-3"
                  key={`contact-info-${generateId()}`}
                >
                  {info.icon}
                  <div>
                    <h4 className="font-semibold text-foreground">
                      {info.title}
                    </h4>
                    <p className="text-primary">{info.value}</p>
                  </div>
                </div>
              ))}
            </div>
          </ContentCard>

          {/* Updates Notice */}
          <ContentCard className="mt-16" maxWidth="4xl">
            <div className="text-center">
              <h3 className="mb-3 font-semibold text-foreground text-lg">
                {t("terms.updates.title", "Terms updates")}
              </h3>
              <p className="text-muted-foreground">
                {t(
                  "terms.updates.description",
                  "We may update these terms from time to time. We will inform you about significant changes by email or on the platform. By continuing to use the services, you agree to the updated terms."
                )}
              </p>
            </div>
          </ContentCard>
        </div>
      </div>
    </TermsOfServicePageSEO>
  );
};

export default TermsOfServicePage;
