import { useNavigate } from "@tanstack/react-router";
import {
	BarChart3,
	CheckCircle,
	Clock,
	Cookie,
	Globe,
	Info,
	Settings,
	Target,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";

const CookiesPage: React.FC = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();

	const lastUpdated = "2024-01-15";

	const cookieTypes = [
		{
			icon: <CheckCircle className="h-6 w-6 text-green-600" />,
			title: t("cookies.types.essential.title", "Essential cookies"),
			description: t(
				"cookies.types.essential.description",
				"These cookies are necessary for basic website functionality and cannot be turned off.",
			),
			examples: [
				t(
					"cookies.types.essential.examples.session",
					"Session cookies for login",
				),
				t("cookies.types.essential.examples.security", "Security cookies"),
				t(
					"cookies.types.essential.examples.preferences",
					"Basic preferences",
				),
			],
			duration: t("cookies.types.essential.duration", "Until browser closes"),
			color: "bg-green-50 border-green-200",
			required: true,
		},
		{
			icon: <BarChart3 className="h-6 w-6 text-blue-600" />,
			title: t("cookies.types.analytics.title", "Analytics cookies"),
			description: t(
				"cookies.types.analytics.description",
				"Help us understand how visitors use the website so we can improve it.",
			),
			examples: [
				t("cookies.types.analytics.examples.visits", "Number of visits"),
				t(
					"cookies.types.analytics.examples.pages",
					"Most visited pages",
				),
				t(
					"cookies.types.analytics.examples.behavior",
					"User behavior",
				),
			],
			duration: t("cookies.types.analytics.duration", "2 years"),
			color: "bg-blue-50 border-blue-200",
			required: false,
		},
		{
			icon: <Target className="h-6 w-6 text-purple-600" />,
			title: t("cookies.types.marketing.title", "Marketing cookies"),
			description: t(
				"cookies.types.marketing.description",
				"We use them for ad personalization and measuring their effectiveness.",
			),
			examples: [
				t("cookies.types.marketing.examples.ads", "Personalized ads"),
				t("cookies.types.marketing.examples.social", "Social networks"),
				t(
					"cookies.types.marketing.examples.tracking",
					"Conversion tracking",
				),
			],
			duration: t("cookies.types.marketing.duration", "1 year"),
			color: "bg-purple-50 border-purple-200",
			required: false,
		},
	];

	const cookieDetails = [
		{
			name: "session_id",
			purpose: t(
				"cookies.details.session_id.purpose",
				"Identifikace uživatelské session",
			),
			provider: "BackpackerPortal",
			duration: t(
				"cookies.details.session_id.duration",
				"Do zavření prohlížeče",
			),
			type: "essential",
		},
		{
			name: "user_preferences",
			purpose: t(
				"cookies.details.user_preferences.purpose",
				"Uložení uživatelských preferencí",
			),
			provider: "BackpackerPortal",
			duration: t("cookies.details.user_preferences.duration", "1 rok"),
			type: "essential",
		},
		{
			name: "_ga",
			purpose: t(
				"cookies.details._ga.purpose",
				"Google Analytics - sledování návštěv",
			),
			provider: "Google",
			duration: t("cookies.details._ga.duration", "2 roky"),
			type: "analytics",
		},
		{
			name: "_fbp",
			purpose: t(
				"cookies.details._fbp.purpose",
				"Facebook Pixel - sledování reklam",
			),
			provider: "Facebook",
			duration: t("cookies.details._fbp.duration", "3 měsíce"),
			type: "marketing",
		},
	];

	const manageCookies = () => {
		// Otevřeme cookie banner pro správu cookies
		const cookieBanner = document.querySelector("[data-cookie-banner]");
		if (cookieBanner) {
			// Scroll na cookie banner
			cookieBanner.scrollIntoView({ behavior: "smooth" });
		} else {
			// Fallback: zobrazíme toast nebo navigujeme na settings
			console.log("Opening cookie management");
			// Můžeme také otevřít modal nebo navigovat na settings
			navigate({ to: "/settings" });
		}
	};

	const handleContactSupport = () => {
		navigate({ to: "/info/contact" });
	};

	return (
		<div className="min-h-screen bg-gray-50">
			{/* Hero Section */}
			<div className="bg-gradient-to-r from-primary-600 to-primary-800 text-white">
				<div className="container mx-auto px-4 py-16">
					<div className="text-center max-w-4xl mx-auto">
						<Badge
							variant="secondary"
							className="mb-4 text-primary-800 bg-white"
						>
							{t("cookies.hero.badge", "Cookies")}
						</Badge>
						<h1 className="text-4xl md:text-6xl font-bold mb-6">
							{t("cookies.hero.title", "Používáme cookies")}
						</h1>
						<p className="text-xl md:text-2xl text-primary-100">
							{t(
								"cookies.hero.subtitle",
								"Informace o tom, jak a proč používáme cookies na BackpackerPortal",
							)}
						</p>
						<div className="mt-6 text-primary-200">
							{t("cookies.hero.lastUpdated", "Poslední aktualizace")}:{" "}
							{lastUpdated}
						</div>
					</div>
				</div>
			</div>

			<div className="container mx-auto px-4 py-16">
				{/* Introduction */}
				<div className="max-w-4xl mx-auto mb-16">
					<Card>
						<CardContent className="p-8">
							<div className="flex items-start gap-4 mb-6">
								<Cookie className="h-8 w-8 text-primary-600 mt-1" />
								<div>
									<h2 className="text-2xl font-bold text-gray-900 mb-4">
										{t("cookies.introduction.title", "Co jsou cookies?")}
									</h2>
									<p className="text-gray-600 mb-4">
										{t(
											"cookies.introduction.description",
											"Cookies jsou malé textové soubory, které se ukládají do vašeho prohlížeče při návštěvě webových stránek. Pomáhají nám poskytovat lepší uživatelský zážitek a vylepšovat naše služby.",
										)}
									</p>
									<p className="text-gray-600">
										{t(
											"cookies.introduction.importance",
											"Cookies jsou důležité pro správné fungování BackpackerPortal a pomáhají nám personalizovat obsah podle vašich potřeb.",
										)}
									</p>
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Cookie Types */}
				<div className="max-w-6xl mx-auto mb-16">
					<h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">
						{t("cookies.types.title", "Typy cookies, které používáme")}
					</h2>
					<div className="grid md:grid-cols-3 gap-6">
						{cookieTypes.map((type, index) => (
							<Card key={index} className={`border-2 ${type.color}`}>
								<CardHeader>
									<div className="flex items-center justify-between mb-4">
										{type.icon}
										{type.required && (
											<Badge variant="secondary" className="text-xs">
												{t("cookies.types.required", "Povinné")}
											</Badge>
										)}
									</div>
									<CardTitle className="text-lg">{type.title}</CardTitle>
								</CardHeader>
								<CardContent>
									<p className="text-gray-600 mb-4 text-sm">
										{type.description}
									</p>
									<div className="mb-4">
										<h4 className="font-semibold text-gray-900 mb-2 text-sm">
											{t("cookies.types.examples", "Příklady:")}
										</h4>
										<ul className="text-sm text-gray-600 space-y-1">
											{type.examples.map((example, exampleIndex) => (
												<li
													key={exampleIndex}
													className="flex items-start gap-2"
												>
													<div className="w-1.5 h-1.5 bg-gray-400 rounded-full mt-2 flex-shrink-0"></div>
													{example}
												</li>
											))}
										</ul>
									</div>
									<div className="flex items-center gap-2 text-sm text-gray-500">
										<Clock className="h-4 w-4" />
										{t("cookies.types.duration", "Doba uchování")}:{" "}
										{type.duration}
									</div>
								</CardContent>
							</Card>
						))}
					</div>
				</div>

				{/* Cookie Management */}
				<div className="max-w-4xl mx-auto mb-16">
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-3">
								<Settings className="h-6 w-6 text-primary-600" />
								{t("cookies.management.title", "Správa cookies")}
							</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="space-y-4">
								<p className="text-gray-700">
									{t(
										"cookies.management.description",
										"Máte plnou kontrolu nad cookies, které používáme. Můžete je kdykoliv spravovat nebo vypnout.",
									)}
								</p>
								<div className="grid md:grid-cols-2 gap-4">
									<div className="bg-blue-50 p-4 rounded-lg">
										<h4 className="font-semibold text-blue-900 mb-2">
											{t(
												"cookies.management.browser.title",
												"Nastavení prohlížeče",
											)}
										</h4>
										<p className="text-blue-700 text-sm">
											{t(
												"cookies.management.browser.description",
												"Vypněte cookies v nastavení vašeho prohlížeče",
											)}
										</p>
									</div>
									<div className="bg-green-50 p-4 rounded-lg">
										<h4 className="font-semibold text-green-900 mb-2">
											{t(
												"cookies.management.platform.title",
												"Nastavení platformy",
											)}
										</h4>
										<p className="text-green-700 text-sm">
											{t(
												"cookies.management.platform.description",
												"Spravujte cookies přímo na BackpackerPortal",
											)}
										</p>
									</div>
								</div>
								<div className="text-center pt-4">
									<Button onClick={manageCookies} size="lg">
										{t("cookies.management.button", "Spravovat cookies")}
									</Button>
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Detailed Cookie List */}
				<div className="max-w-6xl mx-auto mb-16">
					<h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">
						{t("cookies.details.title", "Detailní seznam cookies")}
					</h2>
					<Card>
						<CardContent className="p-6">
							<div className="overflow-x-auto">
								<table className="w-full">
									<thead>
										<tr className="border-b border-gray-200">
											<th className="text-left py-3 px-4 font-semibold text-gray-900">
												{t("cookies.details.table.name", "Název")}
											</th>
											<th className="text-left py-3 px-4 font-semibold text-gray-900">
												{t("cookies.details.table.purpose", "Účel")}
											</th>
											<th className="text-left py-3 px-4 font-semibold text-gray-900">
												{t("cookies.details.table.provider", "Poskytovatel")}
											</th>
											<th className="text-left py-3 px-4 font-semibold text-gray-900">
												{t("cookies.details.table.duration", "Doba uchování")}
											</th>
											<th className="text-left py-3 px-4 font-semibold text-gray-900">
												{t("cookies.details.table.type", "Typ")}
											</th>
										</tr>
									</thead>
									<tbody>
										{cookieDetails.map((cookie, index) => (
											<tr key={index} className="border-b border-gray-100">
												<td className="py-3 px-4 font-mono text-sm text-gray-900">
													{cookie.name}
												</td>
												<td className="py-3 px-4 text-sm text-gray-700">
													{cookie.purpose}
												</td>
												<td className="py-3 px-4 text-sm text-gray-700">
													{cookie.provider}
												</td>
												<td className="py-3 px-4 text-sm text-gray-700">
													{cookie.duration}
												</td>
												<td className="py-3 px-4">
													<Badge
														variant={
															cookie.type === "essential"
																? "default"
																: "secondary"
														}
														className="text-xs"
													>
														{t(
															`cookies.types.${cookie.type}.title`,
															cookie.type,
														)}
													</Badge>
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Third-Party Cookies */}
				<div className="max-w-4xl mx-auto mb-16">
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-3">
								<Globe className="h-6 w-6 text-primary-600" />
								{t("cookies.thirdParty.title", "Cookies třetích stran")}
							</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="space-y-4">
								<p className="text-gray-700">
									{t(
										"cookies.thirdParty.description",
										"Některé cookies na našem webu jsou nastaveny třetími stranami, jako jsou Google Analytics, Facebook Pixel a další služby.",
									)}
								</p>
								<div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
									<div className="flex items-start gap-3">
										<Info className="h-5 w-5 text-yellow-600 mt-0.5" />
										<div>
											<h4 className="font-semibold text-yellow-900 mb-1">
												{t(
													"cookies.thirdParty.important",
													"Důležité upozornění",
												)}
											</h4>
											<p className="text-yellow-700 text-sm">
												{t(
													"cookies.thirdParty.warning",
													"Tyto služby mají vlastní zásady ochrany osobních údajů a cookies. Doporučujeme si je přečíst.",
												)}
											</p>
										</div>
									</div>
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Contact Information */}
				<div className="max-w-4xl mx-auto">
					<Card>
						<CardHeader>
							<CardTitle className="text-2xl">
								{t("cookies.contact.title", "Máte otázky ohledně cookies?")}
							</CardTitle>
						</CardHeader>
						<CardContent>
							<p className="text-gray-700 mb-6">
								{t(
									"cookies.contact.description",
									"Pokud máte jakékoliv otázky ohledně našich cookies nebo chcete změnit svá nastavení, neváhejte nás kontaktovat.",
								)}
							</p>
							<div className="text-center">
								<Button
									variant="outline"
									size="lg"
									onClick={handleContactSupport}
								>
									{t("cookies.contact.button", "Kontaktovat podporu")}
								</Button>
							</div>
						</CardContent>
					</Card>
				</div>
			</div>
		</div>
	);
};

export default CookiesPage;
