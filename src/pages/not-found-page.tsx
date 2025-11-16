import { Link } from "@tanstack/react-router";
import { Badge } from "@ui/badge";
import { Button } from "@ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@ui/card";
import { ArrowLeft, Home, MapPin, Search } from "lucide-react";
import { useTranslation } from "react-i18next";

const NotFoundPage: React.FC = () => {
  const { t } = useTranslation();

  const popularPages = [
    {
      title: t("nav.jobs", "Job Offers"),
      path: "/marketplace/jobs",
      icon: <Search className="h-5 w-5" />,
      description: t("nav.jobsDesc", "Find travel jobs worldwide"),
    },
    {
      title: t("nav.vehicles", "Vehicles"),
      path: "/marketplace/vehicles",
      icon: <MapPin className="h-5 w-5" />,
      description: t("nav.vehiclesDesc", "Buy and sell vehicles"),
    },
    {
      title: t("nav.community", "Community"),
      path: "/community",
      icon: <Home className="h-5 w-5" />,
      description: t("nav.communityDesc", "Connect with travelers"),
    },
  ];

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-gray-50 via-primary-50 to-teal-50 px-4">
      <div className="mx-auto max-w-2xl text-center">
        {/* 404 Illustration */}
        <div className="mb-8">
          <div className="mb-4 font-bold text-9xl text-primary-600">404</div>
          <div className="mb-4 text-6xl">🗺️</div>
          <Badge className="text-sm" variant="secondary">
            {t("error.pageNotFound", "Page Not Found")}
          </Badge>
        </div>

        {/* Error Message */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="text-2xl">
              {t(
                "error.404Title",
                "Oops! This page seems to have wandered off"
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-6 text-gray-600">
              {t(
                "error.404Message",
                "The page you're looking for doesn't exist or has been moved. Don't worry, let's get you back on track!"
              )}
            </p>

            {/* Action Buttons */}
            <div className="mb-8 flex flex-col justify-center gap-4 sm:flex-row">
              <Button asChild variant="default">
                <Link to="/">
                  <Home className="mr-2 h-4 w-4" />
                  {t("error.goHome", "Go Home")}
                </Link>
              </Button>

              <Button onClick={() => window.history.back()} variant="outline">
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t("error.goBack", "Go Back")}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Popular Pages */}
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">
              {t("error.popularPages", "Explore Popular Pages")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {popularPages.map((page) => (
                <Link
                  className="group block rounded-lg border border-gray-200 p-4 transition-colors hover:border-primary-300 hover:bg-primary-50"
                  key={page.path}
                  to={page.path}
                >
                  <div className="mb-2 flex items-center">
                    <div className="mr-3 text-primary-600 transition-transform group-hover:scale-110">
                      {page.icon}
                    </div>
                    <h3 className="font-semibold text-gray-900 group-hover:text-primary-700">
                      {page.title}
                    </h3>
                  </div>
                  <p className="text-gray-600 text-sm group-hover:text-gray-700">
                    {page.description}
                  </p>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Help Section */}
        <div className="mt-8 text-gray-500 text-sm">
          <p>
            {t("error.needHelp", "Need help?")}{" "}
            <Link className="text-primary-600 hover:underline" to="/contact">
              {t("error.contactSupport", "Contact Support")}
            </Link>{" "}
            |{" "}
            <Link className="text-primary-600 hover:underline" to="/faq">
              {t("nav.faq", "FAQ")}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;
