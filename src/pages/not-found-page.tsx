import { Link } from "@tanstack/react-router";
import { Badge } from "@ui/badge";
import { Button } from "@ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@ui/card";
import {
  ArrowLeft,
  Backpack,
  Briefcase,
  Compass,
  Home,
  MessageCircle,
  Truck,
  Users,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { SEOWrapper } from "@/components/seo/seo-wrapper";

const NotFoundPage: React.FC = () => {
  const { t } = useTranslation();

  const popularPages = [
    {
      title: t("nav.jobs", "Job Offers"),
      path: "/marketplace/jobs",
      icon: <Briefcase className="h-5 w-5" />,
      description: t("nav.jobsDesc", "Find travel jobs worldwide"),
    },
    {
      title: t("nav.vehicles", "Vehicles"),
      path: "/marketplace/listings",
      icon: <Truck className="h-5 w-5" />,
      description: t("nav.vehiclesDesc", "Buy and sell vehicles"),
    },
    {
      title: t("nav.community", "Community"),
      path: "/community",
      icon: <Users className="h-5 w-5" />,
      description: t("nav.communityDesc", "Connect with travelers"),
    },
  ];

  return (
    <SEOWrapper
      description="The page you are looking for does not exist."
      noIndex={true}
      title="Page Not Found"
    >
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-primary-soft to-primary-soft px-4 py-12">
        <div className="mx-auto max-w-3xl text-center">
          {/* 404 Illustration with Animation */}
          <div className="fade-in zoom-in mb-8 animate-in duration-500">
            <div className="relative mb-6 inline-block">
              {/* Backpacker Icon with Float Animation */}
              <div className="relative mb-4">
                <Backpack className="mx-auto h-24 w-24 animate-pulse text-primary" />
                <Compass className="-right-2 -top-2 absolute h-12 w-12 animate-spin text-primary [animation-duration:8s]" />
              </div>
              {/* 404 Number */}
              <div className="mb-2 bg-gradient-to-r from-primary to-primary-hover bg-clip-text font-bold text-8xl text-transparent md:text-9xl">
                404
              </div>
            </div>
            <Badge className="text-sm" variant="secondary">
              <Compass className="mr-1 inline h-3 w-3" />
              {t("error.pageNotFound", "Page Not Found")}
            </Badge>
          </div>

          {/* Error Message */}
          <Card className="slide-in-from-bottom-4 mb-8 animate-in border-2 duration-700 [animation-delay:200ms]">
            <CardHeader>
              <h1 className="font-semibold text-2xl leading-tight md:text-3xl">
                {t(
                  "error.404Title",
                  "Oops! You've wandered off the beaten path"
                )}
              </h1>
            </CardHeader>
            <CardContent>
              <p className="mb-6 text-base text-muted-foreground md:text-lg">
                {t(
                  "error.404Message",
                  "Looks like this trail doesn't exist. Don't worry - every great adventure has a few detours! Let's get you back on track."
                )}
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col justify-center gap-4 sm:flex-row">
                <Button
                  asChild
                  className="group shadow-md transition-all hover:shadow-lg"
                  size="lg"
                  variant="default"
                >
                  <Link to="/">
                    <Home className="mr-2 h-4 w-4 transition-transform group-hover:scale-110" />
                    {t("error.goHome", "Go Home")}
                  </Link>
                </Button>

                <Button
                  className="group shadow-md transition-all hover:shadow-lg"
                  onClick={() => window.history.back()}
                  size="lg"
                  variant="outline"
                >
                  <ArrowLeft className="group-hover:-translate-x-1 mr-2 h-4 w-4 transition-transform" />
                  {t("error.goBack", "Go Back")}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Popular Pages */}
          <Card className="slide-in-from-bottom-4 animate-in border-2 duration-700 [animation-delay:400ms]">
            <CardHeader>
              <CardTitle className="flex items-center justify-center gap-2 text-xl">
                <Compass className="h-5 w-5 text-primary" />
                {t("error.popularPages", "Continue Your Journey")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {popularPages.map((page, index) => (
                  <Link
                    className="group relative block overflow-hidden rounded-lg border-2 border-border bg-card p-6 shadow-sm transition-all duration-300 hover:border-primary hover:bg-gradient-to-br hover:from-primary-soft hover:to-primary-soft hover:shadow-md"
                    key={page.path}
                    style={{
                      animationDelay: `${(index + 1) * 100}ms`,
                    }}
                    to={page.path}
                  >
                    {/* Icon Circle */}
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary transition-all duration-300 group-hover:scale-110 group-hover:bg-primary-hover group-hover:text-white">
                      {page.icon}
                    </div>
                    {/* Title */}
                    <h3 className="mb-2 font-bold text-foreground text-lg group-hover:text-primary">
                      {page.title}
                    </h3>
                    {/* Description */}
                    <p className="text-muted-foreground text-sm leading-relaxed group-hover:text-foreground">
                      {page.description}
                    </p>
                    {/* Arrow indicator */}
                    <div className="absolute right-4 bottom-4 translate-x-2 text-primary opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100">
                      →
                    </div>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Help Section */}
          <div className="fade-in mt-8 animate-in duration-1000 [animation-delay:600ms]">
            <div className="flex items-center justify-center gap-2 text-muted-foreground text-sm">
              <MessageCircle className="h-4 w-4" />
              <p>
                {t("error.needHelp", "Need help?")}{" "}
                <Link
                  className="font-medium text-primary transition-colors hover:text-primary hover:underline"
                  to="/info/contact"
                >
                  {t("error.contactSupport", "Contact Support")}
                </Link>{" "}
                <span className="text-muted-foreground">|</span>{" "}
                <Link
                  className="font-medium text-primary transition-colors hover:text-primary hover:underline"
                  to="/faq"
                >
                  {t("nav.faq", "FAQ")}
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </SEOWrapper>
  );
};

export default NotFoundPage;
