import { useAuth } from '@contexts/auth/auth-context';
import { useMessages } from '@contexts/messages/messages-context';
import { Link, useLocation } from '@tanstack/react-router';
import {
    Briefcase,
    Store,
    Users,
    MessageCircle,
    Settings,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { canAccessMessenger } from '@/utils/auth-utils';

export const MobileBottomNav: React.FC = () => {
    const { t } = useTranslation();
    const { currentUser } = useAuth();
    const { unreadCount } = useMessages();
    const location = useLocation();

    const isActive = (path: string) => {
        return location.pathname.startsWith(path);
    };

    const navItems = [
        {
            to: '/marketplace/jobs',
            label: t('navigation.jobs', 'Jobs'),
            icon: Briefcase,
            exact: false,
            badge: undefined,
        },
        {
            to: '/marketplace/listings',
            label: t('navigation.listings', 'Listings'),
            icon: Store,
            exact: false,
            badge: undefined,
        },
        {
            to: '/community',
            label: t('navigation.community', 'Community'),
            icon: Users,
            exact: false,
            badge: undefined,
        },
    ];

    // Groups & Stories - připraveno pro budoucí fázi
    // Když budete chtít aktivovat, odkomentujte zde a přidejte imports:
    // import { UsersRound, BookOpen } from 'lucide-react'
    // A také přidejte do navItems array:
    // {
    //     to: '/groups',
    //     label: t('navigation.groups', 'Groups'),
    //     icon: UsersRound,
    //     exact: false,
    //     badge: undefined,
    // },
    // {
    //     to: '/travel-logs',
    //     label: t('navigation.travel_stories', 'Stories'),
    //     icon: BookOpen,
    //     exact: false,
    //     badge: undefined,
    // },

    const actionItems = [
        ...(currentUser && canAccessMessenger(currentUser)
            ? [
                {
                    to: '/me/messages',
                    label: t('navigation.messages', 'Messages'),
                    icon: MessageCircle,
                    exact: false,
                    badge: unreadCount > 0 ? unreadCount : undefined,
                },
            ]
            : []),
        {
            to: '/me/settings',
            label: t('navigation.settings', 'Settings'),
            icon: Settings,
            exact: false,
            badge: undefined,
        },
    ];

    // Combine all navigation items
    const allNavItems = [
        ...navItems,
        ...actionItems,
    ];

    return (
        <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 shadow-lg lg:hidden mobile-bottom-nav">
            <div className="flex items-center justify-around px-2 py-2">
                {/* All Navigation Items */}
                {allNavItems.map((item) => {
                    const Icon = item.icon;
                    const active = item.exact
                        ? location.pathname === item.to
                        : isActive(item.to);

                    return (
                        <Link
                            key={item.to}
                            to={item.to}
                            className={`flex flex-col items-center justify-center min-h-[56px] min-w-[56px] p-2 rounded-lg transition-colors touch-manipulation relative ${active
                                ? 'bg-primary-100 text-primary-700'
                                : 'text-gray-600 hover:text-primary-600 hover:bg-gray-50'
                                }`}
                        >
                            <div className="relative">
                                <Icon
                                    className={`h-6 w-6 mb-1 ${active ? 'stroke-[2.5px]' : 'stroke-[1.5px]'
                                        }`}
                                />
                                {item.badge && (
                                    <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 min-w-[20px] flex items-center justify-center px-1">
                                        {item.badge > 99 ? '99+' : item.badge}
                                    </span>
                                )}
                            </div>
                            <span className="text-xs font-medium">{item.label}</span>
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
};
