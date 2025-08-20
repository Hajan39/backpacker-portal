import { useTranslation } from "react-i18next";
import { useSessionTimeout } from "../../hooks/use-session-timeout";
import { Button } from "../ui";

const SessionTimeoutBanner: React.FC = () => {
	const { t } = useTranslation();
	const { showWarning, formatTimeRemaining, extendSession, logoutNow } =
		useSessionTimeout({
			timeoutMinutes: 30 * 24 * 60, // 30 dní (měsíc)
			warningMinutes: 5, // 5 minut varování
			extendSession: true,
		});

	if (!showWarning) {
		return null;
	}

	return (
		<div className="fixed top-0 left-0 right-0 z-50 bg-warning-600 text-white px-4 py-3">
			<div className="max-w-7xl mx-auto flex items-center justify-between">
				<div>
					<p className="font-medium">
						{t("session.timeoutWarning", { time: formatTimeRemaining() })}
					</p>
					<p className="text-warning-200 text-sm">
						{t(
							"session.timeoutDescription",
							"Your session will expire soon. Click 'Extend Session' to stay logged in.",
						)}
					</p>
				</div>
				<div className="flex items-center gap-3">
					<Button
						onClick={extendSession}
						size="sm"
						variant="secondary"
						className="bg-warning-700 text-white hover:bg-warning-800"
					>
						{t("session.extendSession", "Extend Session")}
					</Button>
					<Button
						onClick={logoutNow}
						size="sm"
						variant="secondary"
						className="bg-warning-700 text-white hover:bg-warning-800"
					>
						{t("session.logoutNow", "Logout Now")}
					</Button>
				</div>
			</div>
		</div>
	);
};

export default SessionTimeoutBanner;
