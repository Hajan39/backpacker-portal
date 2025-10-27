import { useEffect, useRef } from 'react';

interface SwipeConfig {
    onSwipeLeft?: () => void;
    onSwipeRight?: () => void;
    onSwipeUp?: () => void;
    onSwipeDown?: () => void;
    minDistance?: number;
    maxTime?: number;
}

export const useSwipeGesture = (config: SwipeConfig) => {
    const elementRef = useRef<HTMLElement>(null);
    const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);

    const {
        onSwipeLeft,
        onSwipeRight,
        onSwipeUp,
        onSwipeDown,
        minDistance = 50,
        maxTime = 300,
    } = config;

    useEffect(() => {
        const element = elementRef.current;
        if (!element) return;

        const handleTouchStart = (e: TouchEvent) => {
            const touch = e.touches[0];
            touchStartRef.current = {
                x: touch.clientX,
                y: touch.clientY,
                time: Date.now(),
            };
        };

        const handleTouchEnd = (e: TouchEvent) => {
            if (!touchStartRef.current) return;

            const touch = e.changedTouches[0];
            const touchEnd = {
                x: touch.clientX,
                y: touch.clientY,
                time: Date.now(),
            };

            const deltaX = touchEnd.x - touchStartRef.current.x;
            const deltaY = touchEnd.y - touchStartRef.current.y;
            const deltaTime = touchEnd.time - touchStartRef.current.time;

            // Check if swipe is within time limit
            if (deltaTime > maxTime) return;

            const absDeltaX = Math.abs(deltaX);
            const absDeltaY = Math.abs(deltaY);

            // Determine if it's a horizontal or vertical swipe
            if (absDeltaX > absDeltaY) {
                // Horizontal swipe
                if (absDeltaX > minDistance) {
                    if (deltaX > 0) {
                        onSwipeRight?.();
                    } else {
                        onSwipeLeft?.();
                    }
                }
            } else {
                // Vertical swipe
                if (absDeltaY > minDistance) {
                    if (deltaY > 0) {
                        onSwipeDown?.();
                    } else {
                        onSwipeUp?.();
                    }
                }
            }

            touchStartRef.current = null;
        };

        element.addEventListener('touchstart', handleTouchStart, { passive: true });
        element.addEventListener('touchend', handleTouchEnd, { passive: true });

        return () => {
            element.removeEventListener('touchstart', handleTouchStart);
            element.removeEventListener('touchend', handleTouchEnd);
        };
    }, [onSwipeLeft, onSwipeRight, onSwipeUp, onSwipeDown, minDistance, maxTime]);

    return elementRef;
};

// Hook for common swipe patterns
export const useSwipeNavigation = () => {
    const swipeLeft = () => {
        // Navigate to next item/page
        console.log('Swipe left - next');
    };

    const swipeRight = () => {
        // Navigate to previous item/page
        console.log('Swipe right - previous');
    };

    const swipeUp = () => {
        // Close modal or go back
        console.log('Swipe up - close/back');
    };

    const swipeDown = () => {
        // Refresh or pull to refresh
        console.log('Swipe down - refresh');
    };

    const elementRef = useSwipeGesture({
        onSwipeLeft: swipeLeft,
        onSwipeRight: swipeRight,
        onSwipeUp: swipeUp,
        onSwipeDown: swipeDown,
        minDistance: 75,
        maxTime: 500,
    });

    return {
        elementRef,
        swipeLeft,
        swipeRight,
        swipeUp,
        swipeDown,
    };
};

// Hook for image gallery swipe
export const useImageGallerySwipe = (
    onNext: () => void,
    onPrevious: () => void
) => {
    return useSwipeGesture({
        onSwipeLeft: onNext,
        onSwipeRight: onPrevious,
        minDistance: 100,
        maxTime: 300,
    });
};

// Hook for modal swipe to dismiss
export const useModalSwipeToDismiss = (onDismiss: () => void) => {
    return useSwipeGesture({
        onSwipeDown: onDismiss,
        minDistance: 150,
        maxTime: 300,
    });
};
