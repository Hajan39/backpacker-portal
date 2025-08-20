import { formatDistanceToNow } from "date-fns";
import { Briefcase, Building, Clock, DollarSign, MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "../../contexts/toast/toast-context";
import { JobsService } from "../../services/jobs/jobs-service";
import type { Job, JobFilters } from "../../types/jobs";
import { VirtualList } from "../layout";
import { SkeletonCard } from "../ui";

interface VirtualJobsListProps {
	filters?: JobFilters;
	onJobClick?: (job: Job) => void;
	className?: string;
}

const VirtualJobsList: React.FC<VirtualJobsListProps> = ({
	filters = {},
	onJobClick,
	className = "",
}) => {
	const { t } = useTranslation();
	const { showError } = useToast();
	const [jobs, setJobs] = useState<Job[]>([]);
	const [loading, setLoading] = useState(true);

	// Virtual scrolling configuration
	const ITEM_HEIGHT = 120; // Height of each job card
	const CONTAINER_HEIGHT = 600; // Height of the visible container

	useEffect(() => {
		loadJobs();
	}, [filters]);

	const loadJobs = async () => {
		setLoading(true);
		try {
			const result = await JobsService.getAllJobs(filters); // Load more for virtual scrolling
			setJobs(result);
		} catch (err: unknown) {
			showError(
				"Failed to load jobs",
				err instanceof Error ? err.message : "Please try again",
			);
		} finally {
			setLoading(false);
		}
	};

	const handleJobClick = (job: Job) => {
		onJobClick?.(job);
	};

	const renderJobItem = (job: Job) => (
		<div
			className="bg-white border border-primary-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer hover:border-primary-300"
			onClick={() => handleJobClick(job)}
		>
			<div className="flex items-start justify-between">
				<div className="flex-1">
					<div className="flex items-center gap-2 mb-2">
						<Briefcase className="h-4 w-4 text-primary-600" />
						<h3 className="text-lg font-semibold text-primary-800 line-clamp-1">
							{job.title}
						</h3>
						{job.accommodation && (
							<span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
								Accommodation
							</span>
						)}
					</div>

					<div className="flex items-center gap-4 text-sm text-primary-700 mb-2">
						<div className="flex items-center gap-1">
							<Building className="h-4 w-4" />
							<span>{job.company}</span>
						</div>
						{job.location && (
							<div className="flex items-center gap-1">
								<MapPin className="h-4 w-4" />
								<span>{job.location}</span>
							</div>
						)}
						{job.duration && (
							<div className="flex items-center gap-1">
								<Clock className="h-4 w-4" />
								<span>{job.duration}</span>
							</div>
						)}
					</div>

					{job.salary && (
						<div className="flex items-center gap-1 text-sm text-primary-700 mb-2">
							<DollarSign className="h-4 w-4" />
							<span>{job.salary}</span>
						</div>
					)}

					{job.description && (
						<p className="text-primary-700 text-sm line-clamp-2">
							{job.description}
						</p>
					)}

					{job.tags && job.tags.length > 0 && (
						<div className="flex flex-wrap gap-2 mt-3">
							{job.tags.slice(0, 3).map((tag) => (
								<span
									key={tag}
									className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
								>
									{tag}
								</span>
							))}
							{job.tags.length > 3 && (
								<span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
									+{job.tags.length - 3} more
								</span>
							)}
						</div>
					)}

					<div className="flex items-center justify-between mt-3 text-sm text-gray-500">
						<div className="flex items-center gap-2">
							<span>Posted by {job.authorId || "Anonymous"}</span>
						</div>
						<span>
							{formatDistanceToNow(job.createdAt.toDate(), {
								addSuffix: true,
							})}
						</span>
					</div>
				</div>
			</div>
		</div>
	);

	if (loading) {
		return (
			<div className="space-y-4">
				{Array.from({ length: 5 }).map((_, index) => (
					<SkeletonCard key={index} />
				))}
			</div>
		);
	}

	if (jobs.length === 0) {
		return (
			<div className="text-center py-12">
				<Briefcase className="mx-auto h-12 w-12 text-gray-400" />
				<h3 className="mt-2 text-sm font-medium text-gray-900">
					{t("jobs.noJobsFound", "No jobs found")}
				</h3>
				<p className="mt-1 text-sm text-gray-500">
					{t("jobs.noJobsDescription", "Try adjusting your search or filters")}
				</p>
			</div>
		);
	}

	return (
		<div className={className}>
			{/* Performance info */}
			<div className="mb-4 text-sm text-gray-500">
				Showing {jobs.length} jobs with virtual scrolling optimization
			</div>

			{/* Virtual List */}
			<VirtualList
				items={jobs}
				itemHeight={ITEM_HEIGHT}
				containerHeight={CONTAINER_HEIGHT}
				overscan={5}
				renderItem={renderJobItem}
				className="border border-gray-200 rounded-lg"
			/>
		</div>
	);
};

export default VirtualJobsList;
