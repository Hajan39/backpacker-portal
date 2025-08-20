import {
	Activity,
	AlertTriangle,
	CheckCircle,
	Cpu,
	HardDrive,
	Monitor,
	Zap,
} from "lucide-react";
import { useState } from "react";
import { usePerformanceMonitor } from "../../hooks/use-performance-monitor";

interface PerformanceMonitorProps {
	className?: string;
	showDetails?: boolean;
	showSuggestions?: boolean;
}

const PerformanceMonitor: React.FC<PerformanceMonitorProps> = ({
	className = "",
	showDetails = true,
	showSuggestions = true,
}) => {
	const [isExpanded, setIsExpanded] = useState(false);
	const { metrics, status, suggestions } = usePerformanceMonitor({
		enabled: true,
		interval: 2000,
	});

	const getStatusIcon = (status: "good" | "warning" | "critical") => {
		switch (status) {
			case "good":
				return <CheckCircle className="h-4 w-4 text-green-500" />;
			case "warning":
				return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
			case "critical":
				return <AlertTriangle className="h-4 w-4 text-red-500" />;
		}
	};

	const getStatusColor = (status: "good" | "warning" | "critical") => {
		switch (status) {
			case "good":
				return "text-green-600 bg-green-100";
			case "warning":
				return "text-yellow-600 bg-yellow-100";
			case "critical":
				return "text-red-600 bg-red-100";
		}
	};

	const getStatusText = (status: "good" | "warning" | "critical") => {
		switch (status) {
			case "good":
				return "Good";
			case "warning":
				return "Warning";
			case "critical":
				return "Critical";
		}
	};

	return (
		<div
			className={`bg-white border border-gray-200 rounded-lg p-4 ${className}`}
		>
			{/* Header */}
			<div className="flex items-center justify-between mb-4">
				<div className="flex items-center gap-2">
					<Monitor className="h-5 w-5 text-gray-600" />
					<h3 className="text-sm font-medium text-gray-900">
						Performance Monitor
					</h3>
				</div>
				<button
					onClick={() => setIsExpanded(!isExpanded)}
					className="text-gray-400 hover:text-gray-600 transition-colors"
				>
					{isExpanded ? "−" : "+"}
				</button>
			</div>

			{/* Quick Stats */}
			<div className="grid grid-cols-3 gap-4 mb-4">
				{/* DOM Nodes */}
				<div className="text-center">
					<div className="flex items-center justify-center gap-1 mb-1">
						<Activity className="h-4 w-4 text-blue-500" />
						<span className="text-xs text-gray-500">DOM Nodes</span>
					</div>
					<div className="text-lg font-semibold text-gray-900">
						{metrics.domNodes.toLocaleString()}
					</div>
					<div
						className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(status.domNodes)}`}
					>
						{getStatusIcon(status.domNodes)}
						{getStatusText(status.domNodes)}
					</div>
				</div>

				{/* Memory Usage */}
				<div className="text-center">
					<div className="flex items-center justify-center gap-1 mb-1">
						<HardDrive className="h-4 w-4 text-purple-500" />
						<span className="text-xs text-gray-500">Memory</span>
					</div>
					<div className="text-lg font-semibold text-gray-900">
						{metrics.memoryUsage} MB
					</div>
					<div
						className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(status.memoryUsage)}`}
					>
						{getStatusIcon(status.memoryUsage)}
						{getStatusText(status.memoryUsage)}
					</div>
				</div>

				{/* FPS */}
				<div className="text-center">
					<div className="flex items-center justify-center gap-1 mb-1">
						<Zap className="h-4 w-4 text-green-500" />
						<span className="text-xs text-gray-500">FPS</span>
					</div>
					<div className="text-lg font-semibold text-gray-900">
						{metrics.fps}
					</div>
					<div
						className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(status.fps)}`}
					>
						{getStatusIcon(status.fps)}
						{getStatusText(status.fps)}
					</div>
				</div>
			</div>

			{/* Expanded Details */}
			{isExpanded && (
				<div className="space-y-4 border-t pt-4">
					{/* Render Time */}
					{showDetails && (
						<div className="flex items-center justify-between">
							<div className="flex items-center gap-2">
								<Cpu className="h-4 w-4 text-gray-500" />
								<span className="text-sm text-gray-600">Render Time</span>
							</div>
							<span className="text-sm font-medium text-gray-900">
								{metrics.renderTime.toFixed(2)}ms
							</span>
						</div>
					)}

					{/* Last Update */}
					<div className="flex items-center justify-between">
						<span className="text-sm text-gray-500">Last Update</span>
						<span className="text-sm text-gray-900">
							{new Date(metrics.timestamp).toLocaleTimeString()}
						</span>
					</div>

					{/* Optimization Suggestions */}
					{showSuggestions && suggestions.length > 0 && (
						<div>
							<h4 className="text-sm font-medium text-gray-900 mb-2">
								Optimization Suggestions
							</h4>
							<ul className="space-y-1">
								{suggestions.map((suggestion, index) => (
									<li
										key={index}
										className="text-xs text-gray-600 flex items-start gap-2"
									>
										<span className="text-blue-500 mt-1">•</span>
										<span>{suggestion}</span>
									</li>
								))}
							</ul>
						</div>
					)}
				</div>
			)}
		</div>
	);
};

export default PerformanceMonitor;
