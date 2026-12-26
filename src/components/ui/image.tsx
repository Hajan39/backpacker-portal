import { ImageOff } from "lucide-react";
import { type ImgHTMLAttributes, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

interface ImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> {
  src: string;
  webpSrc?: string;
  alt: string;
  fallbackSrc?: string;
  lazy?: boolean;
  placeholder?: string;
  className?: string;
}

const Image: React.FC<ImageProps> = ({
  src,
  webpSrc,
  alt,
  fallbackSrc,
  lazy = true,
  placeholder = "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjNmNGY2Ii8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzkjY2E5Y2EiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5JbWFnZTwvdGV4dD48L3N2Zz4=",
  className = "",
  ...props
}) => {
  const { t } = useTranslation();
  const [isInView, setIsInView] = useState(!lazy);
  const imgRef = useRef<HTMLImageElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    if (!lazy) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      {
        rootMargin: "50px", // Start loading 50px before image comes into view
        threshold: 0.01,
      }
    );

    if (imgRef.current) {
      observer.observe(imgRef.current);
    }

    observerRef.current = observer;

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [lazy]);

  const getImageSrc = () => (isInView ? src : placeholder);

  const getWebpSrc = () => {
    if (!isInView) {
      return;
    }
    return webpSrc;
  };

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* WebP Image (if supported) */}
      {getWebpSrc() && (
        <picture>
          <source srcSet={getWebpSrc()} type="image/webp" />
          <img
            alt={alt}
            className="h-full w-full object-cover transition-opacity duration-300"
            height={100}
            loading={lazy ? "lazy" : "eager"}
            ref={imgRef}
            src={getImageSrc()}
            width={100}
            {...props}
          />
        </picture>
      )}

      {/* Fallback Image (if no WebP or WebP not supported) */}
      {!getWebpSrc() && (
        <img
          alt={alt}
          className="h-full w-full object-cover transition-opacity duration-300"
          height={100}
          loading={lazy ? "lazy" : "eager"}
          ref={imgRef}
          src={getImageSrc()}
          width={100}
          {...props}
        />
      )}

      {/* Loading Placeholder */}
      {!isInView && (
        <div className="absolute inset-0 flex animate-pulse items-center justify-center bg-muted-strong">
          <div className="text-muted-foreground text-sm">
            {t("common.loading", "Loading...")}
          </div>
        </div>
      )}

      {/* Error State */}
      {fallbackSrc && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted">
          <div className="text-center text-muted-foreground text-sm">
            <ImageOff aria-hidden="true" className="mx-auto mb-1 size-8" />
            <div>{t("ui.image.loadError", "Image failed to load")}</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Image;
