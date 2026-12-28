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
import { useLegalLanguage } from "@/components/common/legal-language-note";
import { PageHeader } from "@/components/common/page-header";
import { TwoColumnInfoGrid } from "@/components/common/two-column-info-grid";
import { TermsOfServicePageSEO } from "@/components/seo/seo-wrapper";
import { CONTACT_CONFIG } from "@/settings/contact-config";
import { getLocalizedContactInfo } from "@/utils/contact-helpers";
import { generateId } from "@/utils/utils";

const TermsOfServicePage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const legal = useLegalLanguage("terms");
  const contact = getLocalizedContactInfo(i18n.language);

  const lastUpdated = "2026-12-28";

  const sections = [
    {
      icon: <Info className="h-6 w-6 text-primary" />,
      title: t("terms.sections.operator.title"),
      content: [
        t("terms.sections.operator.who", {
          name: CONTACT_CONFIG.company.legalName,
          id: CONTACT_CONFIG.company.registrationNumber,
          address: contact.address.full,
        }),
        t("terms.sections.operator.contact", { email: contact.email.legal }),
        t("terms.sections.operator.role"),
        t("terms.sections.operator.sellers"),
        t("terms.sections.operator.order"),
      ],
    },
    {
      icon: <Info className="h-6 w-6 text-primary" />,
      title: t("terms.sections.acceptance.title"),
      content: [
        t("terms.sections.acceptance.usage"),
        t("terms.sections.acceptance.age"),
        t("terms.sections.acceptance.legal"),
        t("terms.sections.acceptance.changes"),
      ],
    },
    {
      icon: <UserCheck className="h-6 w-6 text-primary" />,
      title: t("terms.sections.userObligations.title"),
      content: [
        t("terms.sections.userObligations.truthful"),
        t("terms.sections.userObligations.respectful"),
        t("terms.sections.userObligations.legal"),
        t("terms.sections.userObligations.security"),
        t("terms.sections.userObligations.content"),
      ],
    },
    {
      icon: <Shield className="h-6 w-6 text-primary" />,
      title: t("terms.sections.prohibited.title"),
      content: [
        t("terms.sections.prohibited.spam"),
        t("terms.sections.prohibited.fraud"),
        t("terms.sections.prohibited.illegal"),
        t("terms.sections.prohibited.hacking"),
        t("terms.sections.prohibited.violence"),
      ],
    },
    {
      icon: <CheckCircle className="h-6 w-6 text-primary" />,
      title: t("terms.sections.allowed.title"),
      content: [
        t("terms.sections.allowed.jobs"),
        t("terms.sections.allowed.vehicleSales"),
        t("terms.sections.allowed.gearLending"),
        t("terms.sections.allowed.community"),
        t("terms.sections.allowed.communication"),
        t("terms.sections.allowed.feedback"),
      ],
    },
    {
      icon: <AlertTriangle className="h-6 w-6 text-primary" />,
      title: t("terms.sections.disclaimer.title"),
      content: [
        t("terms.sections.disclaimer.service"),
        t("terms.sections.disclaimer.accuracy"),
        t("terms.sections.disclaimer.thirdParty"),
        t("terms.sections.disclaimer.limits"),
      ],
    },
    {
      icon: <XCircle className="h-6 w-6 text-primary" />,
      title: t("terms.sections.termination.title"),
      content: [
        t("terms.sections.termination.yourself"),
        t("terms.sections.termination.violation"),
        t(
          "terms.sections.termination.requestByEmail",
          "You can request account deletion by email to {{email}}",
          { email: CONTACT_CONFIG.email.privacy }
        ),
        t("terms.sections.termination.data"),
      ],
    },
    {
      icon: <Shield className="h-6 w-6 text-primary" />,
      title: t("terms.sections.ugc.title"),
      content: [
        t("terms.sections.ugc.ownership"),
        t("terms.sections.ugc.rights"),
        t("terms.sections.ugc.removal"),
      ],
    },
    {
      icon: <Shield className="h-6 w-6 text-primary" />,
      title: t("terms.sections.moderation.title"),
      content: (
        [
          "approval",
          "report",
          "decision",
          "reason",
          "appeal",
          "danger",
        ] as const
      ).map((name) => t(`terms.sections.moderation.${name}`)),
    },
    {
      icon: <FileText className="h-6 w-6 text-primary" />,
      title: t("terms.sections.payments.title"),
      content: [
        t("terms.sections.payments.platform"),
        t("terms.sections.payments.refunds"),
        t("terms.sections.payments.thirdparty"),
        t("terms.sections.payments.invites"),
      ],
    },
    {
      icon: <FileText className="h-6 w-6 text-primary" />,
      title: t("terms.sections.consumers.title"),
      content: [
        t("terms.sections.consumers.price"),
        t("terms.sections.consumers.withdrawal"),
        t("terms.sections.consumers.complaints", {
          email: contact.email.support,
        }),
        t("terms.sections.consumers.adr"),
      ],
    },
    {
      icon: <Megaphone className="h-6 w-6 text-primary" />,
      title: t("terms.sections.advertising.title"),
      content: [
        t("terms.sections.advertising.offer"),
        t("terms.sections.advertising.label"),
        t("terms.sections.advertising.content"),
        t("terms.sections.advertising.refused"),
        t("terms.sections.advertising.removal"),
        t("terms.sections.advertising.privacy"),
      ],
    },
    {
      icon: <Info className="h-6 w-6 text-primary" />,
      title: t("terms.sections.governingLaw.title"),
      content: [
        t("terms.sections.governingLaw.law"),
        t("terms.sections.governingLaw.courts"),
      ],
    },
    {
      icon: <CheckCircle className="h-6 w-6 text-primary" />,
      title: t("terms.sections.misc.title"),
      content: [
        t("terms.sections.misc.severability"),
        t("terms.sections.misc.assignment"),
        t("terms.sections.misc.changes"),
      ],
    },
  ];

  const contactInfo = [
    {
      icon: <Mail className="h-5 w-5 text-primary" />,
      title: t("terms.contact.email.title"),
      value: contact.email.legal,
    },
    {
      icon: <Phone className="h-5 w-5 text-primary" />,
      title: t("terms.contact.phone.title"),
      value: contact.phone.main,
    },
  ];

  return (
    <TermsOfServicePageSEO>
      <div className="bg-background" lang={legal.lang}>
        {/* Hero Section */}
        <PageHeader
          badge={t("terms.hero.badge")}
          description={t("terms.hero.subtitle")}
          title={t("terms.hero.title")}
        >
          <p className="mt-2 text-muted-foreground text-sm">
            {t("terms.hero.lastUpdated")}: {lastUpdated}
          </p>
        </PageHeader>

        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {legal.note}
          {/* Introduction */}
          <ContentCard
            className="mb-10"
            icon={FileText}
            maxWidth="4xl"
            title={t("terms.introduction.title")}
          >
            <p className="mb-4 text-muted-foreground">
              {t("terms.introduction.description")}
            </p>
            <p className="text-muted-foreground">
              {t("terms.introduction.important")}
            </p>
          </ContentCard>

          {/* Main Sections */}
          <div className="max-w-5xl space-y-6">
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
            title={t("terms.intellectualProperty.title")}
          >
            <div className="space-y-4">
              <p className="text-foreground">
                {t("terms.intellectualProperty.description")}
              </p>
              <TwoColumnInfoGrid
                boxes={[
                  {
                    title: t("terms.intellectualProperty.youKeep.title"),
                    content: (
                      <ul className="space-y-1">
                        <li>
                          • {t("terms.intellectualProperty.youKeep.content")}
                        </li>
                        <li>
                          • {t("terms.intellectualProperty.youKeep.photos")}
                        </li>
                        <li>
                          • {t("terms.intellectualProperty.youKeep.profile")}
                        </li>
                      </ul>
                    ),
                  },
                  {
                    title: t("terms.intellectualProperty.weKeep.title"),
                    content: (
                      <ul className="space-y-1">
                        <li>
                          • {t("terms.intellectualProperty.weKeep.platform")}
                        </li>
                        <li>
                          • {t("terms.intellectualProperty.weKeep.branding")}
                        </li>
                        <li>
                          • {t("terms.intellectualProperty.weKeep.analytics")}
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
            title={t("terms.liability.title")}
          >
            <div className="space-y-4">
              <p className="text-foreground">
                {t("terms.liability.description")}
              </p>
              <ul className="space-y-2 text-foreground">
                <li>• {t("terms.liability.items.technical")}</li>
                <li>• {t("terms.liability.items.userContent")}</li>
                <li>• {t("terms.liability.items.thirdParty")}</li>
                <li>• {t("terms.liability.items.dataLoss")}</li>
                <li>• {t("terms.liability.items.indirect")}</li>
              </ul>
            </div>
          </ContentCard>

          {/* Contact Information */}
          <ContentCard
            className="mt-16"
            maxWidth="4xl"
            separateHeader
            title={t("terms.contact.title")}
          >
            <p className="mb-6 text-foreground">
              {t("terms.contact.description")}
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
                {t("terms.updates.title")}
              </h3>
              <p className="text-muted-foreground">
                {t("terms.updates.description")}
              </p>
            </div>
          </ContentCard>
        </div>
      </div>
    </TermsOfServicePageSEO>
  );
};

export default TermsOfServicePage;
