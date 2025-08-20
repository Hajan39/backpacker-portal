import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { 
	Shield, 
	Eye, 
	Lock, 
	Database, 
	UserCheck, 
	FileText,
	Calendar,
	Globe,
	Mail,
	Phone
} from "lucide-react";

const PrivacyPolicyPage: React.FC = () => {
	const { t } = useTranslation();

	const lastUpdated = "2024-01-15";

	const sections = [
		{
			icon: <Eye className="h-6 w-6 text-primary-600" />,
			title: t("privacy.sections.dataCollection.title", "What data we collect"),
			content: [
				t("privacy.sections.dataCollection.personal", "Personal data: name, email, phone, date of birth"),
				t("privacy.sections.dataCollection.profile", "Profile data: photos, resume, skills"),
				t("privacy.sections.dataCollection.usage", "Usage data: logins, activity, preferences"),
				t("privacy.sections.dataCollection.technical", "Technical data: IP address, browser type, cookies"),
			],
		},
		{
			icon: <Database className="h-6 w-6 text-primary-600" />,
			title: t("privacy.sections.dataUsage.title", "How we use your data"),
			content: [
				t("privacy.sections.dataUsage.service", "Providing our services and functions"),
				t("privacy.sections.dataUsage.communication", "Communicating with you and providing support"),
				t("privacy.sections.dataUsage.improvement", "Improving our services and developing new features"),
				t("privacy.sections.dataUsage.security", "Ensuring security and preventing abuse"),
				t("privacy.sections.dataUsage.legal", "Fulfilling legal obligations"),
			],
		},
		{
			icon: <Globe className="h-6 w-6 text-primary-600" />,
			title: t("privacy.sections.dataSharing.title", "Data sharing"),
			content: [
				t("privacy.sections.dataSharing.users", "With other platform users (according to your settings)"),
				t("privacy.sections.dataSharing.partners", "With our partners and service providers"),
				t("privacy.sections.dataSharing.legal", "When required by law or court order"),
				t("privacy.sections.dataSharing.consent", "With your explicit consent"),
			],
		},
		{
			icon: <Lock className="h-6 w-6 text-primary-600" />,
			title: t("privacy.sections.dataSecurity.title", "Data security"),
			content: [
				t("privacy.sections.dataSecurity.encryption", "Encryption of sensitive data"),
				t("privacy.sections.dataSecurity.access", "Limited access to data only for authorized persons"),
				t("privacy.sections.dataSecurity.monitoring", "Regular security audits and monitoring"),
				t("privacy.sections.dataSecurity.backup", "Data backup and recovery"),
			],
		},
		{
			icon: <UserCheck className="h-6 w-6 text-primary-600" />,
			title: t("privacy.sections.yourRights.title", "Your rights"),
			content: [
				t("privacy.sections.yourRights.access", "Right to access your data"),
				t("privacy.sections.yourRights.correction", "Right to correct inaccurate data"),
				t("privacy.sections.yourRights.deletion", "Right to delete data"),
				t("privacy.sections.yourRights.portability", "Right to data portability"),
				t("privacy.sections.yourRights.objection", "Right to object to processing"),
				t("privacy.sections.yourRights.withdrawal", "Right to withdraw consent"),
			],
		},
		{
			icon: <Calendar className="h-6 w-6 text-primary-600" />,
			title: t("privacy.sections.dataRetention.title", "Data retention"),
			content: [
				t("privacy.sections.dataRetention.active", "We retain data for the duration of active account use"),
				t("privacy.sections.dataRetention.deletion", "After account deletion, we remove data within 30 days"),
				t("privacy.sections.dataRetention.legal", "Some data may be retained longer for legal purposes"),
				t("privacy.sections.dataRetention.backup", "Backups may be retained for up to 90 days"),
			],
		},
	];

	const contactInfo = [
		{
			icon: <Mail className="h-5 w-5 text-primary-600" />,
			title: t("privacy.contact.email.title", "Email"),
			value: "privacy@backpackerportal.com",
		},
		{
			icon: <Phone className="h-5 w-5 text-primary-600" />,
			title: t("privacy.contact.phone.title", "Telefon"),
			value: "+420 123 456 789",
		},
	];

	return (
		<div className="min-h-screen bg-gray-50">
			{/* Hero Section */}
			<div className="bg-gradient-to-r from-primary-600 to-primary-800 text-white">
				<div className="container mx-auto px-4 py-16">
					<div className="text-center max-w-4xl mx-auto">
						<Badge variant="secondary" className="mb-4 text-primary-800 bg-white">
							{t("privacy.hero.badge", "Ochrana osobních údajů")}
						</Badge>
						<h1 className="text-4xl md:text-6xl font-bold mb-6">
							{t("privacy.hero.title", "Ochrana osobních údajů")}
						</h1>
						<p className="text-xl md:text-2xl text-primary-100">
							{t("privacy.hero.subtitle", "Informace o tom, jak chráníme a zpracováváme vaše údaje")}
						</p>
						<div className="mt-6 text-primary-200">
							{t("privacy.hero.lastUpdated", "Poslední aktualizace")}: {lastUpdated}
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
								<Shield className="h-8 w-8 text-primary-600 mt-1" />
								<div>
									<h2 className="text-2xl font-bold text-gray-900 mb-4">
										{t("privacy.introduction.title", "Úvod")}
									</h2>
									<p className="text-gray-600 mb-4">
										{t("privacy.introduction.description", "BackpackerPortal (dále jen 'my', 'nás', 'naše') se zavazuje chránit vaše soukromí a osobní údaje. Tato politika ochrany osobních údajů vysvětluje, jak shromažďujeme, používáme, chráníme a sdílíme vaše informace při používání naší platformy.")}
									</p>
									<p className="text-gray-600">
										{t("privacy.introduction.gdpr", "Tato politika je v souladu s Nařízením Evropského parlamentu a Rady (EU) 2016/679 (GDPR) a dalšími platnými právními předpisy o ochraně osobních údajů.")}
									</p>
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Main Sections */}
				<div className="max-w-6xl mx-auto space-y-8">
					{sections.map((section, index) => (
						<Card key={index}>
							<CardHeader>
								<CardTitle className="flex items-center gap-3">
									{section.icon}
									{section.title}
								</CardTitle>
							</CardHeader>
							<CardContent>
								<ul className="space-y-3">
									{section.content.map((item, itemIndex) => (
										<li key={itemIndex} className="flex items-start gap-3">
											<div className="w-2 h-2 bg-primary-600 rounded-full mt-2 flex-shrink-0"></div>
											<span className="text-gray-700">{item}</span>
										</li>
									))}
								</ul>
							</CardContent>
						</Card>
					))}
				</div>

				{/* Cookies Section */}
				<div className="max-w-4xl mx-auto mt-16">
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-3">
								<FileText className="h-6 w-6 text-primary-600" />
								{t("privacy.cookies.title", "Cookies a podobné technologie")}
							</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="space-y-4">
								<p className="text-gray-700">
									{t("privacy.cookies.description", "Používáme cookies a podobné technologie pro zlepšení vašeho uživatelského zážitku, analýzu používání našich služeb a personalizaci obsahu.")}
								</p>
								<div className="grid md:grid-cols-3 gap-4">
									<div className="bg-blue-50 p-4 rounded-lg">
										<h4 className="font-semibold text-blue-900 mb-2">
											{t("privacy.cookies.essential.title", "Nezbytné cookies")}
										</h4>
										<p className="text-blue-700 text-sm">
											{t("privacy.cookies.essential.description", "Potřebné pro základní funkce platformy")}
										</p>
									</div>
									<div className="bg-green-50 p-4 rounded-lg">
										<h4 className="font-semibold text-green-900 mb-2">
											{t("privacy.cookies.analytics.title", "Analytické cookies")}
										</h4>
										<p className="text-green-700 text-sm">
											{t("privacy.cookies.analytics.description", "Pomáhají nám pochopit, jak používáte platformu")}
										</p>
									</div>
									<div className="bg-purple-50 p-4 rounded-lg">
										<h4 className="font-semibold text-purple-900 mb-2">
											{t("privacy.cookies.marketing.title", "Marketingové cookies")}
										</h4>
										<p className="text-purple-700 text-sm">
											{t("privacy.cookies.marketing.description", "Používáme je pro personalizaci reklam")}
										</p>
									</div>
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Contact Information */}
				<div className="max-w-4xl mx-auto mt-16">
					<Card>
						<CardHeader>
							<CardTitle className="text-2xl">
								{t("privacy.contact.title", "Kontakt pro otázky ohledně ochrany osobních údajů")}
							</CardTitle>
						</CardHeader>
						<CardContent>
							<p className="text-gray-700 mb-6">
								{t("privacy.contact.description", "Máte-li jakékoliv otázky ohledně této politiky ochrany osobních údajů nebo chcete uplatnit svá práva, neváhejte nás kontaktovat:")}
							</p>
							<div className="grid md:grid-cols-2 gap-6">
								{contactInfo.map((info, index) => (
									<div key={index} className="flex items-center gap-3">
										{info.icon}
										<div>
											<h4 className="font-semibold text-gray-900">{info.title}</h4>
											<p className="text-primary-600">{info.value}</p>
										</div>
									</div>
								))}
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Updates Notice */}
				<div className="max-w-4xl mx-auto mt-16">
					<Card>
						<CardContent className="p-6">
							<div className="text-center">
								<h3 className="text-lg font-semibold text-gray-900 mb-3">
									{t("privacy.updates.title", "Aktualizace této politiky")}
								</h3>
								<p className="text-gray-600">
									{t("privacy.updates.description", "Tuto politiku můžeme čas od času aktualizovat. O významných změnách vás budeme informovat e-mailem nebo oznámením na platformě.")}
								</p>
							</div>
						</CardContent>
					</Card>
				</div>
			</div>
		</div>
	);
};

export default PrivacyPolicyPage; 