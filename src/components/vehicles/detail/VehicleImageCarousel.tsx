import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';
import type { Vehicle } from '@/types/vehicles';

type VehicleImageCarouselProps = {
  vehicle: Vehicle;
};

export const VehicleImageCarousel: React.FC<VehicleImageCarouselProps> = ({
  vehicle,
}) => {
  const { t } = useTranslation();
  const [api, setApi] = useState<CarouselApi>();

  // Fallback image if no images available
  const images =
    vehicle.photos && vehicle.photos.length > 0
      ? vehicle.photos
      : ['/images/car-placeholder.jpg'];

  return (
    <div className="space-y-4">
      <Carousel
        className="w-full"
        opts={{
          align: 'start',
          loop: true,
        }}
        setApi={setApi}
      >
        <CarouselContent>
          {images.map((image, index) => (
            <CarouselItem key={index}>
              <div className="aspect-video w-full overflow-hidden rounded-lg bg-gray-100">
                <img
                  alt={`${vehicle.make} ${vehicle.model} - ${t('vehicles.imageAlt', 'Image')} ${index + 1}`}
                  className="h-full w-full object-cover"
                  loading={index === 0 ? 'eager' : 'lazy'}
                  src={image}
                />
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        {images.length > 1 && (
          <>
            <CarouselPrevious />
            <CarouselNext />
          </>
        )}
      </Carousel>

      {images.length > 1 && (
        <div className="flex justify-center">
          <div className="flex space-x-2">
            {images.map((_, index) => (
              <button
                aria-label={`${t('vehicles.imageIndicator', 'Go to image')} ${index + 1}`}
                className="h-2 w-2 rounded-full bg-gray-300 transition-colors hover:bg-primary-600"
                key={index}
                onClick={() => api?.scrollTo(index)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
