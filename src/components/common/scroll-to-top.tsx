import { useLocation } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

/**
 * Komponenta, která automaticky scrolluje nahoru při změně stránky
 */
const ScrollToTop: React.FC = () => {
	const location = useLocation();
	const prevPathRef = useRef<string>("");

	useEffect(() => {
		// Kontrola, zda se změnila cesta
		if (prevPathRef.current !== location.pathname) {
			// Scroll na začátek stránky při změně location
			window.scrollTo({
				top: 0,
				left: 0,
				behavior: "smooth", // Plynulý scroll
			});

			// Aktualizace předchozí cesty
			prevPathRef.current = location.pathname;
		}
	}, [location.pathname]);

	return null; // Tato komponenta nic nerenderuje
};

export default ScrollToTop;
