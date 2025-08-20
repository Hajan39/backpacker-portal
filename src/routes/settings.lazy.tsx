import { createLazyFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageLayout } from "../components/common";
import { Button } from "../components/ui";

const SettingsPage: React.FC = () => {
	const [notifications, setNotifications] = useState({
		email: true,
		push: false,
		marketing: false,
	});

	const [privacy, setPrivacy] = useState({
		profileVisibility: "public",
		showEmail: false,
		showLocation: true,
	});

	const handleNotificationChange = (key: keyof typeof notifications) => {
		setNotifications((prev) => ({
			...prev,
			[key]: !prev[key],
		}));
	};

	const handlePrivacyChange = (
		key: keyof typeof privacy,
		value: string | boolean,
	) => {
		setPrivacy((prev) => ({
			...prev,
			[key]: value,
		}));
	};

	const handleSaveSettings = () => {
		// TODO: Implement actual settings save
		console.log("Saving settings:", { notifications, privacy });
	};

	return (
		<PageLayout description="Manage your preferences" title="Settings">
			<div className="max-w-4xl mx-auto py-8">
				<div className="space-y-8">
					{/* Notifications Section */}
					<div className="bg-white rounded-lg border border-gray-200 p-6">
						<h2 className="text-xl font-semibold text-gray-900 mb-4">
							Notifications
						</h2>
						<div className="space-y-4">
							<div className="flex items-center justify-between">
								<div>
									<h3 className="font-medium text-gray-900">
										Email Notifications
									</h3>
									<p className="text-sm text-gray-500">
										Receive updates via email
									</p>
								</div>
								<label className="relative inline-flex items-center cursor-pointer">
									<input
										type="checkbox"
										checked={notifications.email}
										onChange={() => handleNotificationChange("email")}
										className="sr-only peer"
									/>
									<div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
								</label>
							</div>

							<div className="flex items-center justify-between">
								<div>
									<h3 className="font-medium text-gray-900">
										Push Notifications
									</h3>
									<p className="text-sm text-gray-500">
										Receive push notifications in browser
									</p>
								</div>
								<label className="relative inline-flex items-center cursor-pointer">
									<input
										type="checkbox"
										checked={notifications.push}
										onChange={() => handleNotificationChange("push")}
										className="sr-only peer"
									/>
									<div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
								</label>
							</div>

							<div className="flex items-center justify-between">
								<div>
									<h3 className="font-medium text-gray-900">
										Marketing Communications
									</h3>
									<p className="text-sm text-gray-500">
										Receive promotional emails and updates
									</p>
								</div>
								<label className="relative inline-flex items-center cursor-pointer">
									<input
										type="checkbox"
										checked={notifications.marketing}
										onChange={() => handleNotificationChange("marketing")}
										className="sr-only peer"
									/>
									<div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
								</label>
							</div>
						</div>
					</div>

					{/* Privacy Section */}
					<div className="bg-white rounded-lg border border-gray-200 p-6">
						<h2 className="text-xl font-semibold text-gray-900 mb-4">
							Privacy
						</h2>
						<div className="space-y-4">
							<div>
								<label className="block text-sm font-medium text-gray-700 mb-2">
									Profile Visibility
								</label>
								<select
									value={privacy.profileVisibility}
									onChange={(e) =>
										handlePrivacyChange("profileVisibility", e.target.value)
									}
									className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
								>
									<option value="public">Public</option>
									<option value="friends">Friends Only</option>
									<option value="private">Private</option>
								</select>
							</div>

							<div className="flex items-center justify-between">
								<div>
									<h3 className="font-medium text-gray-900">
										Show Email Address
									</h3>
									<p className="text-sm text-gray-500">
										Allow others to see your email
									</p>
								</div>
								<label className="relative inline-flex items-center cursor-pointer">
									<input
										type="checkbox"
										checked={privacy.showEmail}
										onChange={() =>
											handlePrivacyChange("showEmail", !privacy.showEmail)
										}
										className="sr-only peer"
									/>
									<div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
								</label>
							</div>

							<div className="flex items-center justify-between">
								<div>
									<h3 className="font-medium text-gray-900">Show Location</h3>
									<p className="text-sm text-gray-500">
										Allow others to see your location
									</p>
								</div>
								<label className="relative inline-flex items-center cursor-pointer">
									<input
										type="checkbox"
										checked={privacy.showLocation}
										onChange={() =>
											handlePrivacyChange("showLocation", !privacy.showLocation)
										}
										className="sr-only peer"
									/>
									<div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
								</label>
							</div>
						</div>
					</div>

					{/* Save Button */}
					<div className="flex justify-end">
						<Button onClick={handleSaveSettings} size="lg">
							Save Settings
						</Button>
					</div>
				</div>
			</div>
		</PageLayout>
	);
};

export const Route = createLazyFileRoute("/settings")({
	component: SettingsPage,
});
