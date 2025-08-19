import { useTranslation } from "react-i18next";
import { useSessionTimeout } from "../../hooks/use-session-timeout";
import { Button } from "../ui";

interface SessionTimeoutBannerProps {
	className?: string;
}

const SessionTimeoutBanner: React.FC<SessionTimeoutBannerProps> = ({
	className = "",
}) => {
	const { t } = useTranslation();
	const {
		showWarning,
		timeRemaining,
		formatTimeRemaining,
		extendSession,
		logoutNow,
	} = useSessionTimeout({
		timeoutMinutes: 30 * 24 * 60, // 30 dní (měsíc)
		warningMinutes: 5, // 5 minut varování
		extendSession: true,
	});

	if (!showWarning) {
		return null;
	}

	return (
		<div
			className={`fixed top-0 left-0 right-0 z-50 bg-warning-600 text-white p-3 ${className}`}
		>
			<div className="max-w-7xl mx-auto flex items-center justify-between">
				<div className="flex items-center space-x-3">
					<svg
						className="h-5 w-5 text-warning-200"
						fill="none"
						stroke="currentColor"
						viewBox="0 0 24 24"
					>
						<title>Warning Icon</title>
						<path
							strokeLinecap="round"
							strokeLinejoin="round"
							strokeWidth={2}
							d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
						/>
					</svg>

					<div>
						<p className="font-medium">
							{t("session.timeoutWarning", { time: formatTimeRemaining() })}
						</p>
						<p className="text-warning-200 text-sm">
							{t("session.timeoutDescription")}
						</p>
					</div>
				</div>

				<div className="flex items-center space-x-2">
					<Button
						size="sm"
						variant="secondary"
						onClick={extendSession}
						className="bg-white text-warning-600 hover:bg-warning-50"
					>
						{t("session.extendSession")}
					</Button>

					<Button
						size="sm"
						variant="secondary"
						onClick={logoutNow}
						className="bg-warning-700 text-white hover:bg-warning-800"
					>
						{t("session.logoutNow")}
					</Button>
				</div>
			</div>
		</div>
	);
};

export default SessionTimeoutBanner;
