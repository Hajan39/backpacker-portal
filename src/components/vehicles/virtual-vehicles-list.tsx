import { formatDistanceToNow } from "date-fns";
import { Calendar, Car, MapPin, User } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "../../contexts/toast/toast-context";
import { VehiclesService } from "../../services/vehicles/vehicles-service";
import type { Vehicle } from "../../types/vehicles";
import { VirtualGrid } from "../layout";
import { SkeletonCard } from "../ui";

interface VirtualVehiclesListProps {
	onVehicleClick?: (vehicle: Vehicle) => void;
	className?: string;
}

const VirtualVehiclesList: React.FC<VirtualVehiclesListProps> = ({
	onVehicleClick,
	className = "",
}) => {
	const { t } = useTranslation();
	const { showError } = useToast();
	const [vehicles, setVehicles] = useState<Vehicle[]>([]);
	const [loading, setLoading] = useState(true);

	// Virtual grid configuration
	const ITEM_WIDTH = 300; // Width of each vehicle card
	const ITEM_HEIGHT = 280; // Height of each vehicle card
	const CONTAINER_WIDTH = 1200; // Width of the visible container
	const CONTAINER_HEIGHT = 600; // Height of the visible container

	useEffect(() => {
		loadVehicles();
	}, []);

	const loadVehicles = async () => {
		setLoading(true);
		try {
			const result = await VehiclesService.getPublicVehicles(); // Load more for virtual scrolling
			setVehicles(result);
		} catch (err: unknown) {
			showError(
				"Failed to load vehicles",
				err instanceof Error ? err.message : "Please try again",
			);
		} finally {
			setLoading(false);
		}
	};

	const handleVehicleClick = (vehicle: Vehicle) => {
		onVehicleClick?.(vehicle);
	};

	const renderVehicleItem = (vehicle: Vehicle) => (
		<div
			className="bg-white border border-primary-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer h-full hover:border-primary-300"
			onClick={() => handleVehicleClick(vehicle)}
		>
			<div className="flex flex-col h-full">
				{/* Vehicle Image Placeholder */}
				<div className="w-full h-32 bg-primary-100 rounded-lg mb-3 flex items-center justify-center">
					<Car className="h-8 w-8 text-primary-400" />
				</div>

				{/* Vehicle Info */}
				<div className="flex-1">
					<div className="flex items-center gap-2 mb-2">
						<h3 className="text-lg font-semibold text-primary-800 line-clamp-1">
							{vehicle.make} {vehicle.model}
						</h3>
						{vehicle.visibility === "PUBLIC" && (
							<span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
								Public
							</span>
						)}
					</div>

					<div className="space-y-2 text-sm text-primary-700 mb-3">
						<div className="flex items-center gap-1">
							<MapPin className="h-4 w-4" />
							<span>{vehicle.location}</span>
						</div>
						{vehicle.year && (
							<div className="flex items-center gap-1">
								<Calendar className="h-4 w-4" />
								<span>{vehicle.year}</span>
							</div>
						)}
						{vehicle.mileageKm && (
							<div className="flex items-center gap-1">
								<span>{vehicle.mileageKm.toLocaleString()} km</span>
							</div>
						)}
					</div>

					{vehicle.description && (
						<p className="text-primary-700 text-sm line-clamp-2 mb-3">
							{vehicle.description}
						</p>
					)}

					{vehicle.equipment && vehicle.equipment.length > 0 && (
						<div className="flex flex-wrap gap-2 mb-3">
							{vehicle.equipment.slice(0, 3).map((item) => (
								<span
									key={item}
									className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
								>
									{item}
								</span>
							))}
							{vehicle.equipment.length > 3 && (
								<span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
									+{vehicle.equipment.length - 3} more
								</span>
							)}
						</div>
					)}
				</div>

				{/* Footer */}
				<div className="mt-auto pt-3 border-t border-gray-100">
					<div className="flex items-center justify-between text-sm text-gray-500">
						<div className="flex items-center gap-2">
							<User className="h-4 w-4" />
							<span>{vehicle.ownerId || "Anonymous"}</span>
						</div>
						<span>
							{formatDistanceToNow(vehicle.createdAt.toDate(), {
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
			<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
				{Array.from({ length: 8 }).map((_, index) => (
					<SkeletonCard key={index} />
				))}
			</div>
		);
	}

	if (vehicles.length === 0) {
		return (
			<div className="text-center py-12">
				<Car className="mx-auto h-12 w-12 text-gray-400" />
				<h3 className="mt-2 text-sm font-medium text-gray-900">
					{t("vehicles.noVehiclesFound", "No vehicles found")}
				</h3>
				<p className="mt-1 text-sm text-gray-500">
					{t(
						"vehicles.noVehiclesDescription",
						"Try adjusting your search or filters",
					)}
				</p>
			</div>
		);
	}

	return (
		<div className={className}>
			{/* Performance info */}
			<div className="mb-4 text-sm text-gray-500">
				Showing {vehicles.length} vehicles with virtual grid optimization
			</div>

			{/* Virtual Grid */}
			<VirtualGrid
				items={vehicles}
				itemWidth={ITEM_WIDTH}
				itemHeight={ITEM_HEIGHT}
				containerWidth={CONTAINER_WIDTH}
				containerHeight={CONTAINER_HEIGHT}
				overscan={3}
				renderItem={renderVehicleItem}
				className="border border-gray-200 rounded-lg"
			/>
		</div>
	);
};

export default VirtualVehiclesList;
