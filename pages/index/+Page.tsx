import React from 'react';
import HomePageStatic from '@/components/pages/homepage-static';
import StaticAppShell from '@/components/layout/static-app-shell';

export default function Page() {
    return (
        <StaticAppShell>
            <HomePageStatic />
        </StaticAppShell>
    );
}


