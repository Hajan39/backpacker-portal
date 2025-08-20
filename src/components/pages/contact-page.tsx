import { useNavigate } from "@tanstack/react-router";
import {
	Building,
	Clock,
	Mail,
	MapPin,
	MessageSquare,
	Phone,
	Send,
	User,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";

const ContactPage: React.FC = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const [formData, setFormData] = useState({
		name: "",
		email: "",
		subject: "",
		message: "",
	});

	const contactInfo = [
		{
			icon: <Mail className="h-6 w-6 text-primary-600" />,
			title: t("contact.info.email.title", "Email"),
			value: "info@backpackerportal.com",
			description: t("contact.info.email.description", "Write to us anytime"),
		},
		{
			icon: <Phone className="h-6 w-6 text-primary-600" />,
			title: t("contact.info.phone.title", "Phone"),
			value: "+420 123 456 789",
			description: t("contact.info.phone.description", "Mon-Fri 9:00-17:00"),
		},
		{
			icon: <MapPin className="h-6 w-6 text-primary-600" />,
			title: t("contact.info.address.title", "Address"),
			value: "Prague, Czech Republic",
			description: t("contact.info.address.description", "Main office"),
		},
		{
			icon: <Clock className="h-6 w-6 text-primary-600" />,
			title: t("contact.info.hours.title", "Opening Hours"),
			value: "Mon-Fri 9:00-17:00",
			description: t("contact.info.hours.description", "CET/CEST"),
		},
	];

	const departments = [
		{
			icon: <User className="h-5 w-5 text-primary-600" />,
			title: t("contact.departments.support.title", "User Support"),
			email: "support@backpackerportal.com",
			description: t("contact.departments.support.description", "Help with using the platform"),
		},
		{
			icon: <Building className="h-5 w-5 text-primary-600" />,
			title: t("contact.departments.business.title", "Business Cooperation"),
			email: "business@backpackerportal.com",
			description: t("contact.departments.business.description", "Partner programs and collaboration"),
		},
		{
			icon: <MessageSquare className="h-5 w-5 text-primary-600" />,
			title: t("contact.departments.feedback.title", "Feedback and Suggestions"),
			email: "feedback@backpackerportal.com",
			description: t("contact.departments.feedback.description", "Your opinions and suggestions for improvement"),
		},
	];

	const handleInputChange = (
		e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
	) => {
		const { name, value } = e.target;
		setFormData((prev) => ({
			...prev,
			[name]: value,
		}));
	};

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		// TODO: Implement form submission
		console.log("Form submitted:", formData);
		// Reset form
		setFormData({
			name: "",
			email: "",
			subject: "",
			message: "",
		});
	};

	const handleShowFAQ = () => {
		navigate({ to: "/faq" });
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
							{t("contact.hero.badge", "Kontakt")}
						</Badge>
						<h1 className="text-4xl md:text-6xl font-bold mb-6">
							{t("contact.hero.title", "Spojte se s námi")}
						</h1>
						<p className="text-xl md:text-2xl text-primary-100">
							{t("contact.hero.subtitle", "Máte otázky? Rádi vám pomůžeme!")}
						</p>
					</div>
				</div>
			</div>

			<div className="container mx-auto px-4 py-16">
				<div className="grid lg:grid-cols-2 gap-12">
					{/* Contact Form */}
					<div>
						<Card>
							<CardHeader>
								<CardTitle className="text-2xl">
									{t("contact.form.title", "Napište nám")}
								</CardTitle>
							</CardHeader>
							<CardContent>
								<form onSubmit={handleSubmit} className="space-y-4">
									<div className="grid md:grid-cols-2 gap-4">
										<div>
											<label
												htmlFor="name"
												className="block text-sm font-medium text-gray-700 mb-2"
											>
												{t("contact.form.name", "Jméno")} *
											</label>
											<Input
												id="name"
												name="name"
												type="text"
												required
												value={formData.name}
												onChange={handleInputChange}
												placeholder={t(
													"contact.form.namePlaceholder",
													"Vaše jméno",
												)}
											/>
										</div>
										<div>
											<label
												htmlFor="email"
												className="block text-sm font-medium text-gray-700 mb-2"
											>
												{t("contact.form.email", "Email")} *
											</label>
											<Input
												id="email"
												name="email"
												type="email"
												required
												value={formData.email}
												onChange={handleInputChange}
												placeholder={t(
													"contact.form.emailPlaceholder",
													"vas@email.com",
												)}
											/>
										</div>
									</div>
									<div>
										<label
											htmlFor="subject"
											className="block text-sm font-medium text-gray-700 mb-2"
										>
											{t("contact.form.subject", "Předmět")} *
										</label>
										<Input
											id="subject"
											name="subject"
											type="text"
											required
											value={formData.subject}
											onChange={handleInputChange}
											placeholder={t(
												"contact.form.subjectPlaceholder",
												"O čem se chcete bavit?",
											)}
										/>
									</div>
									<div>
										<label
											htmlFor="message"
											className="block text-sm font-medium text-gray-700 mb-2"
										>
											{t("contact.form.message", "Zpráva")} *
										</label>
										<Textarea
											id="message"
											name="message"
											required
											rows={6}
											value={formData.message}
											onChange={handleInputChange}
											placeholder={t(
												"contact.form.messagePlaceholder",
												"Napište nám vaši zprávu...",
											)}
										/>
									</div>
									<Button type="submit" className="w-full" size="lg">
										<Send className="h-4 w-4 mr-2" />
										{t("contact.form.send", "Odeslat zprávu")}
									</Button>
								</form>
							</CardContent>
						</Card>
					</div>

					{/* Contact Information */}
					<div className="space-y-8">
						{/* General Contact Info */}
						<div>
							<h3 className="text-2xl font-bold text-gray-900 mb-6">
								{t("contact.info.title", "Kontaktní informace")}
							</h3>
							<div className="space-y-4">
								{contactInfo.map((info, index) => (
									<Card key={index}>
										<CardContent className="p-4">
											<div className="flex items-start space-x-4">
												<div className="flex-shrink-0 mt-1">{info.icon}</div>
												<div>
													<h4 className="font-semibold text-gray-900">
														{info.title}
													</h4>
													<p className="text-primary-600 font-medium">
														{info.value}
													</p>
													<p className="text-sm text-gray-600">
														{info.description}
													</p>
												</div>
											</div>
										</CardContent>
									</Card>
								))}
							</div>
						</div>

						{/* Departments */}
						<div>
							<h3 className="text-2xl font-bold text-gray-900 mb-6">
								{t("contact.departments.title", "Oddělení")}
							</h3>
							<div className="space-y-4">
								{departments.map((dept, index) => (
									<Card key={index}>
										<CardContent className="p-4">
											<div className="flex items-start space-x-4">
												<div className="flex-shrink-0 mt-1">{dept.icon}</div>
												<div>
													<h4 className="font-semibold text-gray-900">
														{dept.title}
													</h4>
													<p className="text-primary-600 font-medium">
														{dept.email}
													</p>
													<p className="text-sm text-gray-600">
														{dept.description}
													</p>
												</div>
											</div>
										</CardContent>
									</Card>
								))}
							</div>
						</div>

						{/* FAQ Link */}
						<Card>
							<CardContent className="p-6 text-center">
								<h4 className="text-lg font-semibold text-gray-900 mb-2">
									{t("contact.faq.title", "Často kladené otázky")}
								</h4>
								<p className="text-gray-600 mb-4">
									{t(
										"contact.faq.description",
										"Možná najdete odpověď na vaši otázku v našem FAQ",
									)}
								</p>
								<Button
									variant="outline"
									className="w-full"
									onClick={handleShowFAQ}
								>
									{t("contact.faq.button", "Zobrazit FAQ")}
								</Button>
							</CardContent>
						</Card>
					</div>
				</div>
			</div>
		</div>
	);
};

export default ContactPage;
