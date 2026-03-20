'use client';

import { useAppSelector } from '@/hooks/store';

export default function AppInitializer({ children }: { children: React.ReactNode }) {
    const { initialized } = useAppSelector((state) => state.auth);

    if (!initialized) {
        return (
            <div className="h-screen flex items-center justify-center">
                <p>Cargando app...</p>
            </div>
        );
    }

    return <>{children}</>;
}