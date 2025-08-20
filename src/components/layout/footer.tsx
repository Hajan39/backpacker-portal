import { Link } from "@tanstack/react-router";
import {
	BookOpen,
	Briefcase,
	Facebook,
	Instagram,
	Linkedin,
	MessageSquare,
	Users,
} from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../contexts/auth/auth-context";
import { canAccessCommunity, canSubmitFeedback } from "../../utils/auth-utils";

const Footer: React.FC = () => {
	const { t } = useTranslation();
	const { currentUser } = useAuth();

	return (
		<footer className="bg-gray-900 text-white">
			<div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
				<div className="grid gap-8 md:grid-cols-4">
					{/* Company Info */}
					<div className="space-y-4">
						<h3 className="text-lg font-semibold text-white">
							{t("footer.company.title", "BackpackerPortal")}
						</h3>
						<p className="text-gray-300 text-sm">
							{t(
								"footer.company.description",
								"Your gateway to jobs, vehicles, and community of travelers around the world.",
							)}
						</p>
						<div className="flex space-x-4">
							<a
								className="text-gray-400 hover:text-white transition-colors"
								href="https://instagram.com/backpackerportal"
								rel="noopener noreferrer"
								target="_blank"
							>
								<Instagram className="h-5 w-5" />
							</a>
							<a
								className="text-gray-400 hover:text-white transition-colors"
								href="https://facebook.com/backpackerportal"
								rel="noopener noreferrer"
								target="_blank"
							>
								<Facebook className="h-5 w-5" />
							</a>
							<a
								className="text-gray-400 hover:text-white transition-colors"
								href="https://linkedin.com/company/backpackerportal"
								rel="noopener noreferrer"
								target="_blank"
							>
								<Linkedin className="h-5 w-5" />
							</a>
						</div>
					</div>

					{/* Quick Links */}
					<div className="space-y-4">
						<h3 className="text-lg font-semibold text-white">
							{t("footer.quickLinks.title", "Rychlé odkazy")}
						</h3>
						<ul className="space-y-2 text-sm">
							<li>
								<Link
									to="/jobs"
									className="hover:text-white transition-colors flex items-center gap-2"
								>
									<Briefcase className="h-4 w-4" />
									{t("navigation.jobs", "Práce")}
								</Link>
							</li>
							<li>
								<Link
									to="/vehicles"
									className="hover:text-white transition-colors flex items-center gap-2"
								>
									<BookOpen className="h-4 w-4" />
									{t("navigation.vehicles", "Vozidla")}
								</Link>
							</li>
							{canAccessCommunity(currentUser) && (
								<li>
									<Link
										to="/community"
										className="hover:text-white transition-colors flex items-center gap-2"
									>
										<Users className="h-4 w-4" />
										{t("navigation.community", "Komunita")}
									</Link>
								</li>
							)}
							{canSubmitFeedback(currentUser) && (
								<li>
									<Link
										to="/feedback"
										className="hover:text-white transition-colors flex items-center gap-2"
									>
										<MessageSquare className="h-4 w-4" />
										{t("navigation.feedback", "Feedback")}
									</Link>
								</li>
							)}
						</ul>
					</div>

					{/* About & Legal */}
					<div className="space-y-4">
						<h3 className="text-lg font-semibold text-white">
							{t("footer.about.title", "O nás")}
						</h3>
						<ul className="space-y-2 text-sm">
							<li>
								<Link
									to="/info/about"
									className="text-gray-300 hover:text-white transition-colors"
								>
									{t("footer.about.aboutUs", "O nás")}
								</Link>
							</li>
							<li>
								<Link
									to="/info/contact"
									className="text-gray-300 hover:text-white transition-colors"
								>
									{t("footer.about.contact", "Kontakt")}
								</Link>
							</li>
							<li>
								<Link
									to="/info/help"
									className="text-gray-300 hover:text-white transition-colors"
								>
									{t("footer.about.help", "Nápověda")}
								</Link>
							</li>
						</ul>
					</div>

					{/* Legal */}
					<div className="space-y-4">
						<h3 className="text-lg font-semibold text-white">
							{t("footer.legal.title", "Právní informace")}
						</h3>
						<ul className="space-y-2 text-sm">
							<li>
								<Link
									to="/legal/privacy-policy"
									className="text-gray-300 hover:text-white transition-colors"
								>
									{t("footer.legal.privacy", "Ochrana osobních údajů")}
								</Link>
							</li>
							<li>
								<Link
									to="/legal/terms-of-service"
									className="text-gray-300 hover:text-white transition-colors"
								>
									{t("footer.legal.terms", "Podmínky použití")}
								</Link>
							</li>
							<li>
								<Link
									to="/legal/cookies"
									className="text-gray-300 hover:text-white transition-colors"
								>
									{t("footer.legal.cookies", "Cookies")}
								</Link>
							</li>
						</ul>
					</div>
				</div>

				{/* Bottom Bar */}
				<div className="mt-12 border-t border-gray-800 pt-8">
					<div className="flex flex-col items-center justify-between gap-4 text-center text-sm text-gray-400 md:flex-row">
						<p>
							© {new Date().getFullYear()} BackpackerPortal.{" "}
							{t("footer.copyright", "Všechna práva vyhrazena.")}
						</p>
						<p>
							{t("footer.madeWith", "Vytvořeno s")} ❤️{" "}
							{t("footer.forTravelers", "pro cestovatele")}
						</p>
					</div>
				</div>
			</div>
		</footer>
	);
};

export default Footer;
