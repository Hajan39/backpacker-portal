import { Lock, LogIn, UserPlus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "../ui";

interface GuestInteractionBannerProps {
	title: string;
	message: string;
	actionType?: "login" | "register" | "both";
	onLoginClick?: () => void;
	onRegisterClick?: () => void;
	className?: string;
}

const GuestInteractionBanner: React.FC<GuestInteractionBannerProps> = ({
	title,
	message,
	actionType = "both",
	onLoginClick,
	onRegisterClick,
	className = "",
}) => {
	const { t } = useTranslation();

	return (
		<div
			className={`rounded-lg border border-blue-200 bg-blue-50 p-4 ${className}`}
		>
			<div className="flex items-start gap-3">
				<Lock className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />

				<div className="flex-1">
					<h4 className="font-medium text-blue-800 text-sm mb-1">{title}</h4>

					<p className="text-blue-700 text-sm mb-3">{message}</p>

					<div className="flex flex-wrap gap-2">
						{actionType === "login" || actionType === "both" ? (
							<Button
								onClick={onLoginClick}
								variant="primary"
								size="sm"
								className="flex items-center gap-1 text-xs"
							>
								<LogIn className="h-3 w-3" />
								{t("auth.signIn", "Sign In")}
							</Button>
						) : null}

						{actionType === "register" || actionType === "both" ? (
							<Button
								onClick={() => (window.location.href = "/auth/register")}
								variant="outline"
								size="sm"
								className="flex items-center gap-1 text-xs"
							>
								<UserPlus className="h-3 w-3" />
								{t("auth.signUp", "Sign Up")}
							</Button>
						) : null}
					</div>
				</div>
			</div>
		</div>
	);
};

export default GuestInteractionBanner;
