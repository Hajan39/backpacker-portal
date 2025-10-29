import { ListingCategory, LISTING_CATEGORIES } from "@/types/listings";
import { Badge } from "../ui/badge";

interface ListingTypeBadgeProps {
    type: ListingCategory;
}

export function ListingTypeBadge({ type }: ListingTypeBadgeProps) {
    const typeConfig = {
        [LISTING_CATEGORIES.VEHICLE]: {
            label: "Vehicle",
            className: "bg-purple-100 text-purple-800",
            icon: "🚐",
        },
        [LISTING_CATEGORIES.CAMPING_GEAR]: {
            label: "Gear",
            className: "bg-blue-100 text-blue-800",
            icon: "🎒",
        },
        [LISTING_CATEGORIES.ELECTRONICS]: {
            label: "Electronics",
            className: "bg-yellow-100 text-yellow-800",
            icon: "📱",
        },
        [LISTING_CATEGORIES.TOOLS]: {
            label: "Tools",
            className: "bg-green-100 text-green-800",
            icon: "🛠",
        },
        [LISTING_CATEGORIES.CLOTHING]: {
            label: "Clothing",
            className: "bg-pink-100 text-pink-800",
            icon: "👕",
        },
        [LISTING_CATEGORIES.OTHER]: {
            label: "Other",
            className: "bg-gray-100 text-gray-800",
            icon: "📦",
        },
    };
    const config = typeConfig[type as keyof typeof typeConfig] || typeConfig[LISTING_CATEGORIES.OTHER];

    return (
        <Badge className={config.className}>
            {config.icon} {config.label}
        </Badge>
    );
}

