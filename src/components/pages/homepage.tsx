import { Link } from "@tanstack/react-router";
import {
	BookOpen,
	Briefcase,
	MapPin,
	MessageSquare,
	Search,
	Settings,
	Upload,
	Users,
	Zap,
} from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../contexts/auth/auth-context";
import { canAccessCommunity, canSubmitFeedback } from "../../utils/auth-utils";
import { Button, Image } from "../ui";

interface HomepageProps {
	onShowAuthModal?: (mode: "login" | "register") => void;
}

const Homepage: React.FC<HomepageProps> = ({ onShowAuthModal }) => {
	const { t } = useTranslation();
	const { currentUser } = useAuth();

	const handleShowAuthModal = (mode: "login" | "register") => {
		if (onShowAuthModal) {
			onShowAuthModal(mode);
		} else {
			// Fallback: try to find auth button and click it
			const authButton = document.querySelector(`[data-auth="${mode}"]`);
			if (authButton instanceof HTMLElement) {
				authButton.click();
			}
		}
	};

	return (
		<div className="min-h-screen bg-gradient-to-br from-teal-50 via-primary-50 to-teal-100/30">
			{/* Hero Section */}
			<section className="relative px-4 py-20 sm:px-6 lg:px-8">
				<div className="mx-auto max-w-7xl">
					<div className="text-center">
						<h1 className="mb-6 font-bold text-4xl text-primary-900 md:text-6xl">
							{t("homepage.hero.title", "Backpacker Portal")}
						</h1>
						<p className="mx-auto mb-8 max-w-3xl text-primary-700 text-xl md:text-2xl">
							{t(
								"homepage.hero.subtitle",
								"Platform for travelers - jobs, vehicle buying and selling, community",
							)}
						</p>

						<div className="flex flex-col justify-center gap-4 sm:flex-row">
							<Button
								asChild
								className="px-8 py-3 bg-primary-600 hover:bg-primary-700 shadow-lg"
							>
								<Link to="/jobs">
									{t("homepage.hero.getStarted", "Find Jobs")}
								</Link>
							</Button>
							<Button
								asChild
								variant="outline"
								className="px-8 py-3 border-primary-600 text-primary-600 hover:bg-primary-50"
							>
								<Link to="/vehicles">
									{t("homepage.hero.learnMore", "Buy Vehicles")}
								</Link>
							</Button>
						</div>

						{!currentUser && (
							<div className="mt-8 p-4 bg-white/80 backdrop-blur-sm rounded-lg shadow-lg">
								<p className="text-primary-700 mb-3">
									{t("homepage.hero.guestPrompt", "Want more options?")}
								</p>
								<Button
									onClick={() => handleShowAuthModal("register")}
									className="bg-primary-600 hover:bg-primary-700"
								>
									{t("homepage.hero.guestSignUp", "Sign up for free")}
								</Button>
							</div>
						)}
					</div>
				</div>
			</section>

			{/* Core Features Section */}
			<section className="bg-white/70 py-16 backdrop-blur-sm">
				<div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
					<div className="mb-12 text-center">
						<h2 className="mb-4 font-bold text-3xl text-primary-900 md:text-4xl">
							{t("homepage.features.title", "Co umíme")}
						</h2>
						<p className="mx-auto max-w-2xl text-primary-700 text-xl">
							{t("homepage.features.subtitle", "Hlavní funkce platformy")}
						</p>
					</div>

					<div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
						{/* Jobs - Available for everyone */}
						<div className="rounded-lg border border-primary-200 bg-white p-6 text-center shadow-soft hover:shadow-medium transition-all duration-300 hover:border-primary-300">
							<div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-primary-100 to-primary-200">
								<Briefcase className="h-8 w-8 text-primary-700" />
							</div>
							<h3 className="mb-3 font-semibold text-primary-900 text-lg">
								{t("homepage.features.jobs.title", "Práce")}
							</h3>
							<p className="mb-4 text-primary-700 text-sm">
								{t(
									"homepage.features.jobs.description",
									"Hledejte práci při cestování po celém světě",
								)}
							</p>
							<Link to="/jobs">
								<Button
									size="sm"
									className="w-full bg-primary-600 hover:bg-primary-700"
								>
									{t("homepage.features.jobs.cta", "Procházet nabídky")}
								</Button>
							</Link>
						</div>

						{/* Vehicles - Available for everyone */}
						<div className="rounded-lg border border-primary-200 bg-white p-6 text-center shadow-soft hover:shadow-medium transition-all duration-300 hover:border-primary-300">
							<div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-primary-100 to-primary-200">
								<BookOpen className="h-8 w-8 text-primary-700" />
							</div>
							<h3 className="mb-3 font-semibold text-primary-900 text-lg">
								{t("homepage.features.vehicles.title", "Vozidla")}
							</h3>
							<p className="mb-4 text-primary-700 text-sm">
								{t(
									"homepage.features.vehicles.description",
									"Nakupujte a prodávejte vozidla pro cestování",
								)}
							</p>
							<Link to="/vehicles">
								<Button
									size="sm"
									className="w-full bg-primary-600 hover:bg-primary-700"
								>
									{t("homepage.features.vehicles.cta", "Procházet vozidla")}
								</Button>
							</Link>
						</div>

						{/* Travel Planning - Available for everyone */}
						<div className="rounded-lg border border-primary-200 bg-white p-6 text-center shadow-soft hover:shadow-medium transition-all duration-300 hover:border-primary-300">
							<div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-primary-100 to-primary-200">
								<MapPin className="h-8 w-8 text-primary-700" />
							</div>
							<h3 className="mb-3 font-semibold text-primary-900 text-lg">
								{t("homepage.features.travel.title", "Plánování cest")}
							</h3>
							<p className="mb-4 text-primary-700 text-sm">
								{t(
									"homepage.features.travel.description",
									"Plánujte své cesty a sdílejte je s ostatními",
								)}
							</p>
							<Link to="/travel">
								<Button
									size="sm"
									className="w-full bg-primary-600 hover:bg-primary-700"
								>
									{t("homepage.features.travel.cta", "Plánovat")}
								</Button>
							</Link>
						</div>

						{/* Community - Only for authenticated users */}
						{canAccessCommunity(currentUser) && (
							<div className="rounded-lg border border-primary-200 bg-white p-6 text-center shadow-soft hover:shadow-medium transition-all duration-300 hover:border-primary-300">
								<div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-primary-100 to-primary-200">
									<Users className="h-8 w-8 text-primary-700" />
								</div>
								<h3 className="mb-3 font-semibold text-primary-900 text-lg">
									{t("homepage.features.community.title", "Komunita")}
								</h3>
								<p className="mb-4 text-primary-700 text-sm">
									{t(
										"homepage.features.community.description",
										"Spojte se s ostatními cestovateli",
									)}
								</p>
								<Link to="/community">
									<Button
										size="sm"
										className="w-full bg-primary-600 hover:bg-primary-700"
									>
										{t("homepage.features.community.cta", "Připojit se")}
									</Button>
								</Link>
							</div>
						)}

						{/* Feedback - Only for authenticated users */}
						{canSubmitFeedback(currentUser) && (
							<div className="rounded-lg border border-primary-200 bg-white p-6 text-center shadow-soft hover:shadow-medium transition-all duration-300 hover:border-primary-300">
								<div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-primary-100 to-primary-200">
									<MessageSquare className="h-8 w-8 text-primary-700" />
								</div>
								<h3 className="mb-3 font-semibold text-primary-900 text-lg">
									{t("homepage.features.feedback.title", "Feedback")}
								</h3>
								<p className="mb-4 text-primary-700 text-sm">
									{t(
										"homepage.features.feedback.description",
										"Podělte se o své zkušenosti",
									)}
								</p>
								<Link to="/feedback">
									<Button
										size="sm"
										className="w-full bg-primary-600 hover:bg-primary-700"
									>
										{t("homepage.features.feedback.cta", "Přidat")}
									</Button>
								</Link>
							</div>
						)}

						{/* Guest Features - Show what they can unlock */}
						{!currentUser && (
							<div className="rounded-lg border border-primary-100 bg-gradient-to-br from-primary-50 to-primary-100 p-6 text-center shadow-soft">
								<div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-200">
									<Zap className="h-8 w-8 text-primary-600" />
								</div>
								<h3 className="mb-3 font-semibold text-primary-800 text-lg">
									{t("homepage.features.guest.title", "Více možností")}
								</h3>
								<p className="mb-4 text-primary-700 text-sm">
									{t(
										"homepage.features.guest.description",
										"Registrací získáte přístup ke komunitě, feedbacku a dalším funkcím",
									)}
								</p>
								<Button
									onClick={() => handleShowAuthModal("register")}
									size="sm"
									variant="outline"
									className="w-full border-primary-300 text-primary-700 hover:bg-primary-50 hover:border-primary-400"
								>
									{t("homepage.features.guest.cta", "Registrovat se")}
								</Button>
							</div>
						)}
					</div>
				</div>
			</section>

			{/* Vehicle Marketplace Section */}
			<section className="bg-gradient-to-r from-primary-50 to-teal-50 py-16">
				<div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
					<div className="mb-12 text-center">
						<h2 className="mb-4 font-bold text-3xl text-primary-900 md:text-4xl">
							{t("homepage.marketplace.title", "Trh s vozidly")}
						</h2>
						<p className="mx-auto max-w-2xl text-primary-700 text-xl">
							{t(
								"homepage.marketplace.subtitle",
								"Nakupujte a prodávejte vozidla pro cestování",
							)}
						</p>
					</div>

					<div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
						{/* Buy Vehicles */}
						<div className="rounded-lg border border-primary-200 bg-white p-6 text-center shadow-soft hover:shadow-medium transition-all duration-300 hover:border-primary-300">
							<div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-100">
								<Search className="h-8 w-8 text-primary-600" />
							</div>
							<h3 className="mb-3 font-semibold text-primary-900 text-lg">
								{t("homepage.marketplace.buy.title", "Nakupujte")}
							</h3>
							<p className="mb-4 text-primary-700 text-sm">
								{t(
									"homepage.marketplace.buy.description",
									"Procházejte nabídky vozidel od ostatních cestovatelů",
								)}
							</p>
							<Link to="/vehicles">
								<Button
									size="sm"
									className="w-full bg-primary-600 hover:bg-primary-700"
								>
									{t("homepage.marketplace.buy.cta", "Procházet nabídky")}
								</Button>
							</Link>
						</div>

						{/* Sell Vehicles - Only for authenticated users */}
						{currentUser ? (
							<div className="rounded-lg border border-primary-200 bg-white p-6 text-center shadow-soft hover:shadow-medium transition-all duration-300 hover:border-primary-300">
								<div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-100">
									<Upload className="h-8 w-8 text-primary-600" />
								</div>
								<h3 className="mb-3 font-semibold text-primary-900 text-lg">
									{t("homepage.marketplace.sell.title", "Prodávejte")}
								</h3>
								<p className="mb-4 text-primary-700 text-sm">
									{t(
										"homepage.marketplace.sell.description",
										"Vystavte své vozidlo na prodej",
									)}
								</p>
								<Link to="/vehicles/create">
									<Button
										size="sm"
										className="w-full bg-primary-600 hover:bg-primary-700"
									>
										{t("homepage.marketplace.sell.cta", "Vystavit vozidlo")}
									</Button>
								</Link>
							</div>
						) : (
							<div className="rounded-lg border border-primary-100 bg-gradient-to-br from-primary-50 to-primary-100 p-6 text-center shadow-soft">
								<div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-200">
									<Upload className="h-8 w-8 text-primary-600" />
								</div>
								<h3 className="mb-3 font-semibold text-primary-800 text-lg">
									{t("homepage.marketplace.sell.title", "Prodávejte")}
								</h3>
								<p className="mb-4 text-primary-700 text-sm">
									{t(
										"homepage.marketplace.sell.description",
										"Vystavte své vozidlo na prodej",
									)}
								</p>
								<Button
									onClick={() => handleShowAuthModal("register")}
									size="sm"
									variant="outline"
									className="w-full border-primary-300 text-primary-700 hover:bg-primary-50 hover:border-primary-400"
								>
									{t("homepage.marketplace.sell.cta", "Registrovat se")}
								</Button>
							</div>
						)}

						{/* My Vehicles - Only for authenticated users */}
						{currentUser ? (
							<div className="rounded-lg border border-primary-200 bg-white p-6 text-center shadow-soft hover:shadow-medium transition-all duration-300 hover:border-primary-300">
								<div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-100">
									<Settings className="h-8 w-8 text-primary-600" />
								</div>
								<h3 className="mb-3 font-semibold text-primary-900 text-lg">
									{t("homepage.marketplace.manage.title", "Spravujte")}
								</h3>
								<p className="mb-4 text-primary-700 text-sm">
									{t(
										"homepage.marketplace.manage.description",
										"Spravujte svá vozidla a inzeráty",
									)}
								</p>
								<Link to="/vehicles/my">
									<Button
										size="sm"
										className="w-full bg-primary-600 hover:bg-primary-700"
									>
										{t("homepage.marketplace.manage.cta", "Moje vozidla")}
									</Button>
								</Link>
							</div>
						) : (
							<div className="rounded-lg border border-primary-100 bg-gradient-to-br from-primary-50 to-primary-100 p-6 text-center shadow-soft">
								<div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-200">
									<Settings className="h-8 w-8 text-primary-600" />
								</div>
								<h3 className="mb-3 font-semibold text-primary-800 text-lg">
									{t("homepage.marketplace.manage.title", "Spravujte")}
								</h3>
								<p className="mb-4 text-primary-700 text-sm">
									{t(
										"homepage.marketplace.manage.description",
										"Spravujte svá vozidla a inzeráty",
									)}
								</p>
								<Button
									onClick={() => handleShowAuthModal("register")}
									size="sm"
									variant="outline"
									className="w-full border-primary-300 text-primary-700 hover:bg-primary-50 hover:border-primary-400"
								>
									{t("homepage.marketplace.manage.cta", "Registrovat se")}
								</Button>
							</div>
						)}
					</div>
				</div>
			</section>

			{/* Demo Section */}
			<section className="bg-white/80 py-16 backdrop-blur-sm">
				<div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
					<div className="mb-12 text-center">
						<h2 className="mb-4 font-bold text-3xl text-primary-900">
							{t("homepage.demo.title", "Ukázka funkcí")}
						</h2>
						<p className="mx-auto max-w-2xl text-primary-700 text-xl">
							{t("homepage.demo.subtitle", "Vyzkoušejte si, co umíme")}
						</p>
					</div>

					<div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
						{/* Jobs Demo */}
						<div className="group overflow-hidden rounded-lg shadow-lg transition-transform hover:scale-105">
							<Image
								src="/assets/images/jobs.webp"
								webpSrc="/assets/images/jobs.webp"
								alt="Jobs demo"
								className="h-48 w-full object-cover"
								lazy={true}
								fallbackSrc="/assets/images/jobs.webp"
							/>
							<div className="p-4">
								<h3 className="font-semibold text-primary-900">
									{t("homepage.demo.jobs.title", "Práce při cestování")}
								</h3>
								<p className="text-primary-700 text-sm">
									{t(
										"homepage.demo.jobs.description",
										"Najděte práci po celém světě",
									)}
								</p>
								<Link to="/jobs" className="mt-2 inline-block">
									<Button
										size="sm"
										variant="outline"
										className="border-primary-300 text-primary-700 hover:bg-primary-50 hover:border-primary-400"
									>
										{t("homepage.demo.jobs.cta", "Procházet")}
									</Button>
								</Link>
							</div>
						</div>

						{/* Vehicles Demo */}
						<div className="group overflow-hidden rounded-lg shadow-lg transition-transform hover:scale-105">
							<Image
								src="/assets/images/camper.webp"
								webpSrc="/assets/images/camper.webp"
								alt="Vehicles demo"
								className="h-48 w-full object-cover"
								lazy={true}
								fallbackSrc="/assets/images/camper.webp"
							/>
							<div className="p-4">
								<h3 className="font-semibold text-primary-900">
									{t("homepage.demo.vehicles.title", "Trh s vozidly")}
								</h3>
								<p className="text-primary-700 text-sm">
									{t(
										"homepage.demo.vehicles.description",
										"Nakupujte a prodávejte vozidla",
									)}
								</p>
								<Link to="/vehicles" className="mt-2 inline-block">
									<Button
										size="sm"
										variant="outline"
										className="border-primary-300 text-primary-700 hover:bg-primary-50 hover:border-primary-400"
									>
										{t("homepage.demo.vehicles.cta", "Procházet")}
									</Button>
								</Link>
							</div>
						</div>

						{/* Community Demo - Only for authenticated users */}
						{currentUser ? (
							<div className="group overflow-hidden rounded-lg shadow-lg transition-transform hover:scale-105">
								<Image
									src="/assets/images/backpacker.webp"
									webpSrc="/assets/images/backpacker.webp"
									alt="Community demo"
									className="h-48 w-full object-cover"
									lazy={true}
									fallbackSrc="/assets/images/backpacker.webp"
								/>
								<div className="p-4">
									<h3 className="font-semibold text-primary-900">
										{t("homepage.demo.community.title", "Komunita cestovatelů")}
									</h3>
									<p className="text-primary-700 text-sm">
										{t(
											"homepage.demo.community.description",
											"Spojte se s ostatními",
										)}
									</p>
									<Link to="/community" className="mt-2 inline-block">
										<Button
											size="sm"
											variant="outline"
											className="border-primary-300 text-primary-700 hover:bg-primary-50 hover:border-primary-400"
										>
											{t("homepage.demo.community.cta", "Připojit se")}
										</Button>
									</Link>
								</div>
							</div>
						) : (
							<div className="group overflow-hidden rounded-lg shadow-lg transition-transform hover:scale-105">
								<Image
									src="/assets/images/backpacker.webp"
									webpSrc="/assets/images/backpacker.webp"
									alt="Community demo"
									className="h-48 w-full object-cover"
									lazy={true}
									fallbackSrc="/assets/images/backpacker.webp"
								/>
								<div className="p-4">
									<h3 className="font-semibold text-primary-900">
										{t("homepage.demo.community.title", "Komunita cestovatelů")}
									</h3>
									<p className="text-primary-700 text-sm">
										{t(
											"homepage.demo.community.description",
											"Spojte se s ostatními",
										)}
									</p>
									<Button
										onClick={() => handleShowAuthModal("register")}
										size="sm"
										variant="outline"
										className="mt-2 border-primary-300 text-primary-700 hover:bg-primary-50 hover:border-primary-400"
									>
										{t("homepage.demo.community.cta", "Registrovat se")}
									</Button>
								</div>
							</div>
						)}
					</div>
				</div>
			</section>

			{/* CTA Section */}
			<section className="border-primary-100 border-t bg-gradient-to-r from-primary-50 to-teal-50 py-16">
				<div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
					<h2 className="mb-4 font-bold text-3xl text-primary-900 md:text-4xl">
						{t("homepage.cta.title", "Začněte hned")}
					</h2>
					<p className="mb-8 text-primary-700 text-xl">
						{t(
							"homepage.cta.subtitle",
							"Práce, nákup vozidel nebo připojení ke komunitě",
						)}
					</p>
					<div className="flex flex-wrap justify-center gap-3">
						<Link to="/jobs">
							<Button size="lg" className="bg-primary-600 hover:bg-primary-700">
								{t("navigation.jobs", "Práce")}
							</Button>
						</Link>
						<Link to="/vehicles">
							<Button
								size="lg"
								variant="outline"
								className="border-primary-300 text-primary-700 hover:bg-primary-50 hover:border-primary-400"
							>
								{t("navigation.vehicles", "Vozidla")}
							</Button>
						</Link>
						<Link to="/travel">
							<Button
								size="lg"
								variant="outline"
								className="border-primary-300 text-primary-700 hover:bg-primary-50 hover:border-primary-400"
							>
								{t("navigation.travel", "Cesty")}
							</Button>
						</Link>
						{canAccessCommunity(currentUser) && (
							<Link to="/community">
								<Button
									size="lg"
									variant="outline"
									className="border-primary-300 text-primary-700 hover:bg-primary-50 hover:border-primary-400"
								>
									{t("navigation.community", "Komunita")}
								</Button>
							</Link>
						)}
						{canSubmitFeedback(currentUser) && (
							<Link to="/feedback">
								<Button
									size="lg"
									variant="outline"
									className="border-primary-300 text-primary-700 hover:bg-primary-50 hover:border-primary-400"
								>
									{t("navigation.feedback", "Feedback")}
								</Button>
							</Link>
						)}
					</div>

					{/* Guest CTA */}
					{!currentUser && (
						<div className="mt-8 pt-8 border-t border-primary-200">
							<p className="mb-4 text-primary-600 text-lg">
								{t("homepage.cta.guestPrompt", "Chcete více možností?")}
							</p>
							<Button
								onClick={() => handleShowAuthModal("register")}
								size="lg"
								className="bg-primary-600 hover:bg-primary-700"
							>
								{t("homepage.cta.guestSignUp", "Registrovat se zdarma")}
							</Button>
						</div>
					)}
				</div>
			</section>
		</div>
	);
};

export default Homepage;
