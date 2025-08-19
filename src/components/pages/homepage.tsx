import { Link } from "@tanstack/react-router";
import { BookOpen, Briefcase, CheckCircle, Users } from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "../../contexts/toast/toast-context";
import { Button, Image } from "../ui";

const Homepage: React.FC = () => {
	const { t } = useTranslation();
	const { showSuccess, showError, showWarning, showInfo } = useToast();
	// const { currentUser } = useAuth();

	const handleDemoToast = () => {
		showSuccess("Demo Toast", "This is a success message!");
		setTimeout(
			() => showError("Demo Error", "This is an error message!"),
			1000,
		);
		setTimeout(
			() => showWarning("Demo Warning", "This is a warning message!"),
			2000,
		);
		setTimeout(() => showInfo("Demo Info", "This is an info message!"), 3000);
	};

	return (
		<div className="min-h-screen bg-primary-50">
			{/* Hero Section */}
			<section className="relative px-4 py-20 sm:px-6 lg:px-8">
				<div className="mx-auto max-w-7xl">
					<div className="text-center">
						<h1 className="mb-6 font-bold text-4xl text-gray-900 md:text-6xl">
							{t("homepage.hero.title")}
						</h1>
						<p className="mx-auto mb-8 max-w-3xl text-gray-600 text-xl md:text-2xl">
							{t("homepage.hero.subtitle")}
						</p>

						<div className="flex flex-col justify-center gap-4 sm:flex-row">
							<Link to="/jobs">
								<Button className="px-8 py-3" size="lg">
									{t("homepage.hero.getStarted")}
								</Button>
							</Link>
							<Link to="/vehicles">
								<Button className="px-8 py-3" size="lg" variant="outline">
									{t("homepage.hero.learnMore")}
								</Button>
							</Link>
							<Button
								className="px-8 py-3"
								size="lg"
								variant="secondary"
								onClick={handleDemoToast}
							>
								Demo Toast
							</Button>
						</div>
					</div>
				</div>
			</section>

			{/* Features Section */}
			<section className="bg-white/70 py-16 backdrop-blur-sm">
				<div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
					<div className="mb-12 text-center">
						<h2 className="mb-4 font-bold text-3xl text-gray-900 md:text-4xl">
							{t("homepage.features.title")}
						</h2>
						<p className="mx-auto max-w-2xl text-gray-600 text-xl">
							{t("homepage.features.subtitle")}
						</p>
					</div>

					<div className="grid gap-8 md:grid-cols-3">
						{/* Job Opportunities */}
						<div className="rounded-lg border border-primary-50 bg-white p-8 text-center">
							<div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-primary-100">
								<Briefcase className="h-8 w-8 text-primary-700" />
							</div>
							<h3 className="mb-4 font-semibold text-gray-900 text-xl">
								{t("homepage.features.jobs.title")}
							</h3>
							<p className="mb-6 text-gray-600">
								{t("homepage.features.jobs.description")}
							</p>
							<Link to="/jobs">
								<Button size="sm" variant="outline">
									{t("homepage.features.jobs.cta")}
								</Button>
							</Link>
						</div>

						{/* Travel Community */}
						<div className="rounded-lg border border-primary-50 bg-white p-8 text-center">
							<div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-primary-100">
								<Users className="h-8 w-8 text-primary-700" />
							</div>
							<h3 className="mb-4 font-semibold text-gray-900 text-xl">
								{t("homepage.features.community.title")}
							</h3>
							<p className="mb-6 text-gray-600">
								{t("homepage.features.community.description")}
							</p>
							<Link to="/community">
								<Button size="sm" variant="outline">
									{t("homepage.features.community.cta")}
								</Button>
							</Link>
						</div>

						{/* Resources */}
						<div className="rounded-lg border border-primary-50 bg-white p-8 text-center">
							<div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-primary-100">
								<BookOpen className="h-8 w-8 text-primary-700" />
							</div>
							<h3 className="mb-4 font-semibold text-gray-900 text-xl">
								{t("homepage.features.resources.title")}
							</h3>
							<p className="mb-6 text-gray-600">
								{t("homepage.features.resources.description")}
							</p>
							<Link to="/travel">
								<Button size="sm" variant="outline">
									{t("homepage.features.resources.cta")}
								</Button>
							</Link>
						</div>
					</div>
				</div>
			</section>

			{/* Image Gallery Section - Demonstrating Image Optimization */}
			<section className="bg-white/80 py-16 backdrop-blur-sm">
				<div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
					<div className="mb-12 text-center">
						<h2 className="mb-4 font-bold text-3xl text-gray-900 md:text-4xl">
							{t("homepage.gallery.title", "Travel Gallery")}
						</h2>
						<p className="mx-auto max-w-2xl text-gray-600 text-xl">
							{t(
								"homepage.gallery.subtitle",
								"Explore amazing destinations and experiences",
							)}
						</p>
					</div>

					<div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
						{/* Backpacker Image */}
						<div className="group overflow-hidden rounded-lg shadow-lg transition-transform hover:scale-105">
							<Image
								src="/assets/images/backpacker.webp"
								webpSrc="/assets/images/backpacker.webp"
								alt="Backpacker exploring the world"
								className="h-64 w-full"
								lazy={true}
								fallbackSrc="/assets/images/backpacker.webp"
							/>
							<div className="p-4">
								<h3 className="font-semibold text-gray-900">Backpacker Life</h3>
								<p className="text-gray-600 text-sm">Freedom and adventure</p>
							</div>
						</div>

						{/* Camper Image */}
						<div className="group overflow-hidden rounded-lg shadow-lg transition-transform hover:scale-105">
							<Image
								src="/assets/images/camper.webp"
								webpSrc="/assets/images/camper.webp"
								alt="Camper van lifestyle"
								className="h-64 w-full"
								lazy={true}
								fallbackSrc="/assets/images/camper.webp"
							/>
							<div className="p-4">
								<h3 className="font-semibold text-gray-900">Camper Van</h3>
								<p className="text-gray-600 text-sm">Home on wheels</p>
							</div>
						</div>

						{/* Jobs Image */}
						<div className="group overflow-hidden rounded-lg shadow-lg transition-transform hover:scale-105">
							<Image
								src="/assets/images/jobs.webp"
								webpSrc="/assets/images/jobs.webp"
								alt="Work and travel opportunities"
								className="h-64 w-full"
								lazy={true}
								fallbackSrc="/assets/images/jobs.webp"
							/>
							<div className="p-4">
								<h3 className="font-semibold text-gray-900">Work & Travel</h3>
								<p className="text-gray-600 text-sm">Earn while exploring</p>
							</div>
						</div>
					</div>
				</div>
			</section>

			{/* Stats Section */}
			<section className="bg-white/60 py-16 backdrop-blur-sm">
				<div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
					<div className="mb-12 text-center">
						<h2 className="mb-4 font-bold text-3xl text-gray-900">
							{t("homepage.stats.title")}
						</h2>
					</div>

					<div className="grid gap-8 text-center md:grid-cols-4">
						<div>
							<div className="mb-2 font-bold text-4xl text-primary-700">
								50+
							</div>
							<div className="text-gray-600">
								{t("homepage.stats.countries")}
							</div>
						</div>
						<div>
							<div className="mb-2 font-bold text-4xl text-primary-700">
								1000+
							</div>
							<div className="text-gray-600">{t("homepage.stats.jobs")}</div>
						</div>
						<div>
							<div className="mb-2 font-bold text-4xl text-primary-700">
								5000+
							</div>
							<div className="text-gray-600">
								{t("homepage.stats.travelers")}
							</div>
						</div>
						<div>
							<div className="mb-2 font-bold text-4xl text-primary-700">
								24/7
							</div>
							<div className="text-gray-600">{t("homepage.stats.support")}</div>
						</div>
					</div>
				</div>
			</section>

			{/* CTA Section */}
			{
				<section className="border-primary-100 border-t bg-primary-50 py-16">
					<div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
						<h2 className="mb-4 font-bold text-3xl text-gray-900 md:text-4xl">
							{t("homepage.cta.title")}
						</h2>
						<p className="mb-8 text-gray-600 text-xl">
							{t("homepage.cta.subtitle")}
						</p>
						<div className="flex flex-wrap justify-center gap-3">
							<Link to="/jobs">
								<Button size="lg" variant="outline">
									{t("navigation.jobs")}
								</Button>
							</Link>
							<Link to="/vehicles">
								<Button size="lg" variant="outline">
									{t("navigation.vehicles", "Vozidla")}
								</Button>
							</Link>
							<Link to="/travel">
								<Button size="lg" variant="outline">
									{t("navigation.travel")}
								</Button>
							</Link>
							<Link to="/community">
								<Button size="lg" variant="outline">
									{t("navigation.community")}
								</Button>
							</Link>
							<Link to="/feedback">
								<Button size="lg" variant="outline">
									{t("navigation.feedback", "Feedback")}
								</Button>
							</Link>
						</div>
					</div>
				</section>
			}
		</div>
	);
};

export default Homepage;
