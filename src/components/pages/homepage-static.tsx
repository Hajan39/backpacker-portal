import { Button } from '@ui/button';
import { ArrowRight, Briefcase, Car, MapPin, Star, Users } from 'lucide-react';
import React from 'react';

const HomePageStatic: React.FC = () => {
    return (
        <div className="min-h-screen">
            <section className="bg-white">
                <div className="mx-auto max-w-5xl px-4 py-16 text-center">
                    <h1 className="mb-4 font-bold text-4xl text-gray-900">
                        Backpacker Portal - Travel Jobs, Vehicles & Community
                    </h1>
                    <p className="mx-auto mb-8 max-w-2xl text-gray-600">
                        Connect with fellow travelers worldwide. Find travel jobs, buy/sell vehicles, and join our global backpacker community.
                    </p>
                    <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
                        <a href="/marketplace/jobs">
                            <Button size="lg">Explore Jobs</Button>
                        </a>
                        <a href="/marketplace/vehicles">
                            <Button size="lg" variant="outline">
                                Explore vehicles
                            </Button>
                        </a>
                    </div>
                </div>
            </section>

            <section className="py-12">
                <div className="container mx-auto px-4">
                    <div className="mx-auto mb-8 max-w-2xl text-center">
                        <h2 className="mb-3 font-semibold text-2xl text-gray-900">
                            What you can do
                        </h2>
                        <p className="text-gray-600">Find jobs, vehicles and connect with community</p>
                    </div>
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {[{
                            icon: <Briefcase className="h-8 w-8 text-primary-600" />, title: 'Travel Jobs', description: 'Discover work opportunities worldwide.'
                        }, {
                            icon: <Car className="h-8 w-8 text-primary-600" />, title: 'Vehicles', description: 'Buy and sell travel vehicles.'
                        }, {
                            icon: <Users className="h-8 w-8 text-primary-600" />, title: 'Community', description: 'Join and share with fellow travelers.'
                        }].map((f) => (
                            <div className="rounded-lg border bg-white p-6 text-center shadow-sm" key={f.title}>
                                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gray-50">
                                    {f.icon}
                                </div>
                                <h3 className="mb-2 font-medium text-gray-900">{f.title}</h3>
                                <p className="text-gray-600 text-sm">{f.description}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="bg-gray-50 py-12">
                <div className="container mx-auto px-4">
                    <div className="mx-auto mb-8 max-w-2xl text-center">
                        <h2 className="mb-3 font-semibold text-2xl text-gray-900">Trusted by travelers</h2>
                        <p className="text-gray-600">Thousands of users and listings</p>
                    </div>
                    <div className="grid gap-6 sm:grid-cols-3">
                        {[{ number: '10k+', label: 'Users' }, { number: '5k+', label: 'Jobs' }, { number: '2k+', label: 'Vehicles' }].map((s) => (
                            <div className="text-center" key={s.label}>
                                <div className="mb-1 font-bold text-3xl text-primary-600">{s.number}</div>
                                <div className="text-gray-600">{s.label}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="py-12">
                <div className="container mx-auto px-4">
                    <div className="mx-auto mb-8 max-w-2xl text-center">
                        <h2 className="mb-3 font-semibold text-2xl text-gray-900">Why travelers love us</h2>
                        <p className="text-gray-600">Safe, global and community-driven</p>
                    </div>
                    <div className="grid gap-6 sm:grid-cols-2">
                        {[{
                            icon: <Star className="h-6 w-6 text-yellow-500" />, title: 'Trust', description: 'Verified users and transparent listings.'
                        }, {
                            icon: <MapPin className="h-6 w-6 text-blue-500" />, title: 'Global', description: 'Community across the world.'
                        }].map((v) => (
                            <div className="rounded-lg border bg-white p-6 text-center shadow-sm" key={v.title}>
                                <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-gray-50">
                                    {v.icon}
                                </div>
                                <h3 className="mb-2 font-medium text-gray-900">{v.title}</h3>
                                <p className="text-gray-600 text-sm">{v.description}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="py-12">
                <div className="mx-auto max-w-3xl px-4 text-center">
                    <h2 className="mb-3 font-semibold text-2xl text-gray-900">Start your journey today</h2>
                    <p className="mb-6 text-gray-600">Find jobs, vehicles and meet travelers</p>
                    <a href="/marketplace/jobs">
                        <Button size="lg">
                            Get started
                            <ArrowRight className="ml-2 h-5 w-5" />
                        </Button>
                    </a>
                </div>
            </section>
        </div>
    );
};

export default HomePageStatic;


