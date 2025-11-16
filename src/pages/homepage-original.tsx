import { useNavigate } from '@tanstack/react-router';
import { Button } from '@ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@ui/card';
import {
    ArrowRight,
    Briefcase,
    Car,
    MapPin,
    Star,
    Users,
    Compass,
    Globe,
    Plane,
    Mountain,
    Camera,
    Palmtree,
    Map,
} from 'lucide-react';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { generateId } from '@/utils/utils';
import { SEOWrapper } from '../components/seo/seo-wrapper';

const HomePage: React.FC = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const handleGetStarted = useCallback(() => {
        navigate({ to: '/' });
    }, [navigate]);

    const handleExploreJobs = useCallback(() => {
        navigate({ to: '/marketplace/jobs' });
    }, [navigate]);

    const handleExploreVehicles = useCallback(() => {
        navigate({
            to: '/marketplace/vehicles',
        });
    }, [navigate]);

    const handleJoinCommunity = useCallback(() => {
        navigate({ to: '/community' });
    }, [navigate]);

    const features = [
        {
            icon: <Briefcase className="h-8 w-8 text-primary-600" />,
            title: t('homepage.features.jobs.title'),
            description: t('homepage.features.jobs.description'),
        },
        {
            icon: <Car className="h-8 w-8 text-primary-600" />,
            title: t('homepage.features.vehicles.title'),
            description: t('homepage.features.vehicles.description'),
        },
        {
            icon: <Users className="h-8 w-8 text-primary-600" />,
            title: t('homepage.features.community.title'),
            description: t('homepage.features.community.description'),
        },
    ];

    const stats = [
        { number: '10k+', label: t('homepage.stats.users.label') },
        { number: '5k+', label: t('homepage.stats.jobs.label') },
        { number: '2k+', label: t('homepage.stats.vehicles.label') },
    ];

    const values = [
        {
            icon: <Star className="h-6 w-6 text-yellow-500" />,
            title: t('homepage.values.trust.title'),
            description: t('homepage.values.trust.description'),
        },
        {
            icon: <MapPin className="h-6 w-6 text-blue-500" />,
            title: t('homepage.values.global.title'),
            description: t('homepage.values.global.description'),
        },
    ];

    const testimonials = [
        {
            name: 'Sarah Johnson',
            location: t('homepage.testimonials.sarah.location'),
            text: t('homepage.testimonials.sarah.text'),
            rating: 5,
        },
        {
            name: 'Miguel Rodriguez',
            location: t('homepage.testimonials.miguel.location'),
            text: t('homepage.testimonials.miguel.text'),
            rating: 5,
        },
        {
            name: 'Emma Chen',
            location: t('homepage.testimonials.emma.location'),
            text: t('homepage.testimonials.emma.text'),
            rating: 5,
        },
    ];

    return (
        <SEOWrapper
            description="Connect with fellow travelers worldwide. Find travel jobs, buy/sell vehicles, and join our global backpacker community."
            keywords={[
                'backpacker portal',
                'travel jobs',
                'vehicle marketplace',
                'travel community',
                'digital nomad',
                'work abroad',
                'camper van',
                'backpacking',
            ]}
            ogImage="/images/backpacker.webp"
            ogType="website"
            title="Backpacker Portal - Travel Jobs, Vehicles & Community"
        >
            <div className="min-h-screen">
                {/* Hero Section with travel-themed gradient */}
                <section className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-teal-500 to-green-500">
                    {/* Animated background elements */}
                    <div className="absolute inset-0 opacity-10">
                        <div className="absolute top-10 left-10 animate-float">
                            <Plane className="h-16 w-16 text-white" />
                        </div>
                        <div className="absolute top-20 right-20 animate-float-delayed">
                            <Mountain className="h-20 w-20 text-white" />
                        </div>
                        <div className="absolute bottom-20 left-1/4 animate-float">
                            <Compass className="h-14 w-14 text-white" />
                        </div>
                        <div className="absolute bottom-10 right-1/4 animate-float-delayed">
                            <Globe className="h-18 w-18 text-white" />
                        </div>
                        <div className="absolute top-1/3 right-10 animate-float">
                            <Camera className="h-12 w-12 text-white" />
                        </div>
                    </div>

                    {/* Hero content */}
                    <div className="relative mx-auto max-w-6xl px-4 py-24 text-center lg:py-32">
                        {/* Badge */}
                        <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-white/20 px-4 py-2 text-white backdrop-blur-sm">
                            <Map className="h-4 w-4" />
                            <span className="font-medium text-sm">
                                {t('homepage.hero.badge')}
                            </span>
                        </div>

                        {/* Main heading */}
                        <h1 className="mb-6 font-bold text-5xl text-white drop-shadow-lg lg:text-6xl">
                            🎒 {t('homepage.hero.title')}
                        </h1>

                        {/* Subtitle */}
                        <p className="mx-auto mb-10 max-w-2xl text-white/90 text-xl drop-shadow-md">
                            {t('homepage.hero.subtitle')}
                        </p>

                        {/* CTA Buttons */}
                        <div className="flex flex-col gap-4 sm:flex-row sm:justify-center">
                            <Button
                                onClick={handleExploreJobs}
                                size="lg"
                                className="bg-white text-blue-600 hover:bg-gray-100 shadow-xl hover:shadow-2xl transition-all hover:scale-105"
                            >
                                <Briefcase className="mr-2 h-5 w-5" />
                                {t('homepage.hero.exploreJobs')}
                            </Button>
                            <Button
                                onClick={handleExploreVehicles}
                                size="lg"
                                variant="outline"
                                className="border-white bg-white/10 text-white backdrop-blur-sm hover:bg-white/20 shadow-xl hover:shadow-2xl transition-all hover:scale-105"
                            >
                                <Car className="mr-2 h-5 w-5" />
                                {t('homepage.hero.exploreVehicles', 'Explore vehicles')}
                            </Button>
                        </div>

                        {/* Decorative elements */}
                        <div className="mt-12 flex justify-center gap-8 text-white/80">
                            <div className="flex items-center gap-2">
                                <Users className="h-5 w-5" />
                                <span className="text-sm">10k+ Travelers</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Globe className="h-5 w-5" />
                                <span className="text-sm">150+ Countries</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Star className="h-5 w-5 fill-yellow-300 text-yellow-300" />
                                <span className="text-sm">4.9 Rating</span>
                            </div>
                        </div>
                    </div>

                    {/* Wave divider */}
                    <div className="absolute bottom-0 left-0 right-0">
                        <svg
                            className="w-full h-16 text-white"
                            viewBox="0 0 1440 74"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            preserveAspectRatio="none"
                        >
                            <path
                                d="M0 74V0C240 49.3333 480 74 720 74C960 74 1200 49.3333 1440 0V74H0Z"
                                fill="currentColor"
                            />
                        </svg>
                    </div>
                </section>

                {/* Features with travel icons */}
                <section className="py-20 bg-white">
                    <div className="container mx-auto px-4">
                        <div className="mx-auto mb-12 max-w-2xl text-center">
                            <h2 className="mb-4 font-bold text-3xl text-gray-900">
                                {t('homepage.features.title')}
                            </h2>
                            <p className="text-gray-600 text-lg">{t('homepage.features.subtitle')}</p>
                        </div>
                        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                            {features.map((feature, index) => (
                                <div
                                    className="group relative rounded-2xl border-2 border-gray-100 bg-gradient-to-br from-white to-gray-50 p-8 text-center shadow-lg transition-all hover:shadow-2xl hover:scale-105 hover:border-primary-200"
                                    key={`feature-${feature.title}`}
                                >
                                    {/* Background decoration */}
                                    <div className="absolute top-0 right-0 -mr-4 -mt-4 h-24 w-24 rounded-full bg-gradient-to-br from-blue-100 to-teal-100 opacity-20 blur-2xl" />

                                    <div className="relative">
                                        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-teal-500 shadow-lg group-hover:shadow-xl transition-shadow">
                                            <div className="text-white">
                                                {index === 0 && <Briefcase className="h-10 w-10" />}
                                                {index === 1 && <Car className="h-10 w-10" />}
                                                {index === 2 && <Users className="h-10 w-10" />}
                                            </div>
                                        </div>
                                        <h3 className="mb-3 font-bold text-gray-900 text-xl">
                                            {feature.title}
                                        </h3>
                                        <p className="text-gray-600">{feature.description}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Stats with gradient background */}
                <section className="relative overflow-hidden bg-gradient-to-r from-teal-500 via-blue-500 to-purple-600 py-20">
                    {/* Background pattern */}
                    <div className="absolute inset-0 opacity-10">
                        <div className="absolute top-5 left-10">
                            <Compass className="h-32 w-32 text-white" />
                        </div>
                        <div className="absolute bottom-10 right-20">
                            <Palmtree className="h-28 w-28 text-white" />
                        </div>
                    </div>

                    <div className="container relative mx-auto px-4">
                        <div className="mx-auto mb-12 max-w-2xl text-center">
                            <h2 className="mb-4 font-bold text-3xl text-white">
                                {t('homepage.stats.title')}
                            </h2>
                            <p className="text-white/90 text-lg">{t('homepage.stats.subtitle')}</p>
                        </div>
                        <div className="grid gap-8 sm:grid-cols-3">
                            {stats.map((stat, index) => (
                                <div
                                    className="text-center backdrop-blur-sm bg-white/10 rounded-2xl p-8 border-2 border-white/20 shadow-xl"
                                    key={`stat-${generateId()}`}
                                >
                                    <div className="mb-2 font-bold text-5xl text-white drop-shadow-lg">
                                        {stat.number}
                                    </div>
                                    <div className="text-white/90 text-lg font-medium">{stat.label}</div>
                                    {/* Icon decoration */}
                                    <div className="mt-4 flex justify-center opacity-50">
                                        {index === 0 && <Users className="h-8 w-8 text-white" />}
                                        {index === 1 && <Briefcase className="h-8 w-8 text-white" />}
                                        {index === 2 && <Car className="h-8 w-8 text-white" />}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Values with travel icons */}
                <section className="py-20 bg-white">
                    <div className="container mx-auto px-4">
                        <div className="mx-auto mb-12 max-w-2xl text-center">
                            <h2 className="mb-4 font-bold text-3xl text-gray-900">
                                {t('homepage.values.title')}
                            </h2>
                            <p className="text-gray-600 text-lg">{t('homepage.values.subtitle')}</p>
                        </div>
                        <div className="grid gap-8 sm:grid-cols-2 lg:max-w-4xl lg:mx-auto">
                            {values.map((value, index) => (
                                <div
                                    className="group relative rounded-2xl border-2 border-gray-100 bg-gradient-to-br from-white to-gray-50 p-10 text-center shadow-lg transition-all hover:shadow-2xl hover:scale-105"
                                    key={`value-${value.title}`}
                                >
                                    <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-blue-50 to-teal-50 opacity-0 group-hover:opacity-100 transition-opacity" />
                                    <div className="relative">
                                        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-yellow-400 to-orange-500 shadow-lg">
                                            {index === 0 && <Star className="h-8 w-8 text-white" />}
                                            {index === 1 && <Globe className="h-8 w-8 text-white" />}
                                        </div>
                                        <h3 className="mb-3 font-bold text-gray-900 text-xl">
                                            {value.title}
                                        </h3>
                                        <p className="text-gray-600">{value.description}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* CTA Cards with travel theme */}
                <section className="bg-gradient-to-b from-gray-50 to-white py-20">
                    <div className="container mx-auto px-4">
                        <div className="grid gap-8 md:grid-cols-3">
                            {/* Jobs Card */}
                            <Card className="group relative overflow-hidden border-2 border-blue-100 bg-white shadow-xl transition-all hover:shadow-2xl hover:scale-105 hover:border-blue-300">
                                <div className="absolute top-0 right-0 -mr-10 -mt-10 h-40 w-40 rounded-full bg-gradient-to-br from-blue-400 to-teal-400 opacity-10 blur-3xl" />
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-3 text-xl">
                                        <div className="rounded-lg bg-gradient-to-br from-blue-500 to-teal-500 p-3 shadow-lg">
                                            <Briefcase className="h-6 w-6 text-white" />
                                        </div>
                                        {t('homepage.cta.jobs.title')}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="mb-6 text-gray-600">
                                        {t('homepage.cta.jobs.description')}
                                    </p>
                                    <Button
                                        className="w-full bg-gradient-to-r from-blue-500 to-teal-500 hover:from-blue-600 hover:to-teal-600 shadow-lg"
                                        onClick={handleExploreJobs}
                                    >
                                        {t('homepage.cta.jobs.button')}
                                        <ArrowRight className="ml-2 h-4 w-4" />
                                    </Button>
                                </CardContent>
                            </Card>

                            {/* Vehicles Card */}
                            <Card className="group relative overflow-hidden border-2 border-green-100 bg-white shadow-xl transition-all hover:shadow-2xl hover:scale-105 hover:border-green-300">
                                <div className="absolute top-0 right-0 -mr-10 -mt-10 h-40 w-40 rounded-full bg-gradient-to-br from-green-400 to-emerald-400 opacity-10 blur-3xl" />
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-3 text-xl">
                                        <div className="rounded-lg bg-gradient-to-br from-green-500 to-emerald-500 p-3 shadow-lg">
                                            <Car className="h-6 w-6 text-white" />
                                        </div>
                                        {t('homepage.cta.vehicles.title')}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="mb-6 text-gray-600">
                                        {t('homepage.cta.vehicles.description')}
                                    </p>
                                    <Button
                                        className="w-full bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 shadow-lg"
                                        onClick={handleExploreVehicles}
                                    >
                                        {t('homepage.cta.vehicles.button')}
                                        <ArrowRight className="ml-2 h-4 w-4" />
                                    </Button>
                                </CardContent>
                            </Card>

                            {/* Community Card */}
                            <Card className="group relative overflow-hidden border-2 border-purple-100 bg-white shadow-xl transition-all hover:shadow-2xl hover:scale-105 hover:border-purple-300">
                                <div className="absolute top-0 right-0 -mr-10 -mt-10 h-40 w-40 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 opacity-10 blur-3xl" />
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-3 text-xl">
                                        <div className="rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 p-3 shadow-lg">
                                            <Users className="h-6 w-6 text-white" />
                                        </div>
                                        {t('homepage.cta.community.title')}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="mb-6 text-gray-600">
                                        {t('homepage.cta.community.description')}
                                    </p>
                                    <Button
                                        className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 shadow-lg"
                                        onClick={handleJoinCommunity}
                                    >
                                        {t('homepage.cta.community.button')}
                                        <ArrowRight className="ml-2 h-4 w-4" />
                                    </Button>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </section>

                {/* Testimonials with traveler theme */}
                <section className="py-20 bg-gray-50">
                    <div className="container mx-auto px-4">
                        <div className="mx-auto mb-12 max-w-2xl text-center">
                            <h2 className="mb-4 font-bold text-3xl text-gray-900">
                                {t('homepage.testimonials.title')}
                            </h2>
                            <p className="text-gray-600 text-lg">
                                {t('homepage.testimonials.subtitle')}
                            </p>
                        </div>
                        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                            {testimonials.map((testimonial) => (
                                <div
                                    className="group relative rounded-2xl border-2 border-gray-200 bg-white p-8 shadow-lg transition-all hover:shadow-2xl hover:scale-105 hover:border-blue-200"
                                    key={`testimonial-${testimonial.name}`}
                                >
                                    {/* Quote decoration */}
                                    <div className="absolute top-4 right-4 text-6xl text-gray-100 font-serif">"</div>

                                    <div className="relative">
                                        {/* Rating stars */}
                                        <div className="mb-4 flex justify-center">
                                            {new Array(testimonial.rating).fill(null).map((_, i) => (
                                                <Star
                                                    className="h-5 w-5 fill-yellow-400 text-yellow-400"
                                                    key={`star-${testimonial.name}-${i}`}
                                                />
                                            ))}
                                        </div>

                                        {/* Testimonial text */}
                                        <p className="mb-6 text-center text-gray-700 italic leading-relaxed">
                                            "{testimonial.text}"
                                        </p>

                                        {/* Author info */}
                                        <div className="flex flex-col items-center gap-3 pt-4 border-t border-gray-100">
                                            <div className="h-14 w-14 rounded-full bg-gradient-to-br from-blue-500 to-teal-500 flex items-center justify-center text-white font-bold text-xl shadow-lg">
                                                {testimonial.name.charAt(0)}
                                            </div>
                                            <div className="text-center">
                                                <div className="font-bold text-gray-900">
                                                    {testimonial.name}
                                                </div>
                                                <div className="flex items-center justify-center gap-1 text-gray-500 text-sm">
                                                    <MapPin className="h-4 w-4" />
                                                    {testimonial.location}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Final CTA with gradient */}
                <section className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-teal-500 to-green-500 py-24">
                    {/* Background decoration */}
                    <div className="absolute inset-0 opacity-10">
                        <div className="absolute top-10 right-10 animate-float">
                            <Compass className="h-24 w-24 text-white" />
                        </div>
                        <div className="absolute bottom-10 left-20 animate-float-delayed">
                            <Map className="h-20 w-20 text-white" />
                        </div>
                    </div>

                    <div className="relative mx-auto max-w-4xl px-4 text-center">
                        <h2 className="mb-6 font-bold text-4xl text-white lg:text-5xl">
                            {t('homepage.finalCta.title')}
                        </h2>
                        <p className="mb-10 text-white/90 text-xl">
                            {t('homepage.finalCta.subtitle')}
                        </p>
                        <Button
                            onClick={handleGetStarted}
                            size="lg"
                            className="bg-white text-blue-600 hover:bg-gray-100 shadow-2xl hover:shadow-2xl transition-all hover:scale-110 text-lg px-8 py-6"
                        >
                            {t('homepage.finalCta.button')}
                            <ArrowRight className="ml-2 h-6 w-6" />
                        </Button>
                    </div>
                </section>
            </div>
        </SEOWrapper>
    );
};

export default HomePage;

