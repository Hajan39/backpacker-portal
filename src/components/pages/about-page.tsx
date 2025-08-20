import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { 
	Globe, 
	Users, 
	Briefcase, 
	Car, 
	Heart, 
	Shield, 
	Zap,
	Target,
	Eye
} from "lucide-react";

const AboutPage: React.FC = () => {
	const { t } = useTranslation();

	const features = [
		{
			icon: <Briefcase className="h-8 w-8 text-primary-600" />,
			title: t("about.features.jobs.title", "Jobs Around the World"),
			description: t("about.features.jobs.description", "Find work abroad that allows you to travel and earn money."),
		},
		{
			icon: <Car className="h-8 w-8 text-primary-600" />,
			title: t("about.features.vehicles.title", "Vehicles for Travelers"),
			description: t("about.features.vehicles.description", "Rent or buy a vehicle for your adventure."),
		},
		{
			icon: <Users className="h-8 w-8 text-primary-600" />,
			title: t("about.features.community.title", "Traveler Community"),
			description: t("about.features.community.description", "Connect with other travelers and share experiences."),
		},
		{
			icon: <Shield className="h-8 w-8 text-primary-600" />,
			title: t("about.features.safety.title", "Safety and Trust"),
			description: t("about.features.safety.description", "Verified profiles and security measures for all users."),
		},
	];

	const stats = [
		{
			icon: <Globe className="h-6 w-6 text-primary-600" />,
			value: "50+",
			label: t("about.stats.countries", "Countries"),
		},
		{
			icon: <Users className="h-6 w-6 text-primary-600" />,
			value: "10,000+",
			label: t("about.stats.users", "Users"),
		},
		{
			icon: <Briefcase className="h-6 w-6 text-primary-600" />,
			value: "5,000+",
			label: t("about.stats.jobs", "Job Offers"),
		},
		{
			icon: <Car className="h-6 w-6 text-primary-600" />,
			value: "2,000+",
			label: t("about.stats.vehicles", "Vehicles"),
		},
	];

	const values = [
		{
			icon: <Heart className="h-6 w-6 text-primary-600" />,
			title: t("about.values.passion.title", "Passion for Travel"),
			description: t("about.values.passion.description", "We understand the desire for adventure and new experiences."),
		},
		{
			icon: <Target className="h-6 w-6 text-primary-600" />,
			title: t("about.values.quality.title", "Service Quality"),
			description: t("about.values.quality.description", "We provide only verified and quality offers."),
		},
		{
			icon: <Eye className="h-6 w-6 text-primary-600" />,
			title: t("about.values.transparency.title", "Transparency"),
			description: t("about.values.transparency.description", "All information is clear and understandable."),
		},
		{
			icon: <Zap className="h-6 w-6 text-primary-600" />,
			title: t("about.values.innovation.title", "Innovation"),
			description: t("about.values.innovation.description", "We continuously improve our platform based on user needs."),
		},
	];

	return (
		<div className="min-h-screen bg-gray-50">
			{/* Hero Section */}
			<div className="bg-gradient-to-r from-primary-600 to-primary-800 text-white">
				<div className="container mx-auto px-4 py-16">
					<div className="text-center max-w-4xl mx-auto">
						<Badge variant="secondary" className="mb-4 text-primary-800 bg-white">
							{t("about.hero.badge", "O nás")}
						</Badge>
						<h1 className="text-4xl md:text-6xl font-bold mb-6">
							{t("about.hero.title", "BackpackerPortal")}
						</h1>
						<p className="text-xl md:text-2xl text-primary-100 mb-8">
							{t("about.hero.subtitle", "Vaše brána k práci, vozidlům a komunitě cestovatelů po celém světě")}
						</p>
						<p className="text-lg text-primary-200">
							{t("about.hero.description", "Spojujeme cestovatele s příležitostmi, které mění životy a otevírají nové obzory.")}
						</p>
					</div>
				</div>
			</div>

			{/* Mission Section */}
			<div className="container mx-auto px-4 py-16">
				<div className="text-center max-w-3xl mx-auto mb-16">
					<h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">
						{t("about.mission.title", "Naše mise")}
					</h2>
					<p className="text-lg text-gray-600">
						{t("about.mission.description", "Chceme umožnit každému cestovateli najít práci, dopravu a komunitu kdekoli na světě. Věříme, že cestování by mělo být dostupné, bezpečné a obohacující pro všechny.")}
					</p>
				</div>

				{/* Features Grid */}
				<div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
					{features.map((feature, index) => (
						<Card key={index} className="text-center hover:shadow-lg transition-shadow">
							<CardHeader>
								<div className="mx-auto mb-4">{feature.icon}</div>
								<CardTitle className="text-lg">{feature.title}</CardTitle>
							</CardHeader>
							<CardContent>
								<p className="text-gray-600">{feature.description}</p>
							</CardContent>
						</Card>
					))}
				</div>

				{/* Stats Section */}
				<div className="bg-white rounded-2xl shadow-lg p-8 mb-16">
					<h3 className="text-2xl font-bold text-center text-gray-900 mb-8">
						{t("about.stats.title", "Naše čísla")}
					</h3>
					<div className="grid md:grid-cols-4 gap-8">
						{stats.map((stat, index) => (
							<div key={index} className="text-center">
								<div className="flex justify-center mb-3">{stat.icon}</div>
								<div className="text-3xl font-bold text-primary-600 mb-2">
									{stat.value}
								</div>
								<div className="text-gray-600">{stat.label}</div>
							</div>
						))}
					</div>
				</div>

				{/* Values Section */}
				<div className="text-center mb-16">
					<h3 className="text-3xl font-bold text-gray-900 mb-8">
						{t("about.values.title", "Naše hodnoty")}
					</h3>
					<div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
						{values.map((value, index) => (
							<Card key={index} className="text-center hover:shadow-lg transition-shadow">
								<CardHeader>
									<div className="mx-auto mb-4">{value.icon}</div>
									<CardTitle className="text-lg">{value.title}</CardTitle>
								</CardHeader>
								<CardContent>
									<p className="text-gray-600">{value.description}</p>
								</CardContent>
							</Card>
						))}
					</div>
				</div>

				{/* Story Section */}
				<div className="bg-white rounded-2xl shadow-lg p-8">
					<div className="max-w-4xl mx-auto text-center">
						<h3 className="text-3xl font-bold text-gray-900 mb-6">
							{t("about.story.title", "Náš příběh")}
						</h3>
						<p className="text-lg text-gray-600 mb-6">
							{t("about.story.description", "BackpackerPortal vznikl z touhy po tom, aby cestování bylo dostupnější a jednodušší. Jako bývalí cestovatelé jsme zažili problémy s hledáním práce, dopravy a spojení s místní komunitou.")}
						</p>
						<p className="text-lg text-gray-600">
							{t("about.story.vision", "Dnes budujeme platformu, která tyto problémy řeší a umožňuje každému cestovateli žít svůj sen o dobrodružství a objevování.")}
						</p>
					</div>
				</div>
			</div>
		</div>
	);
};

export default AboutPage; 