'use client';

import React, { useState } from 'react';
import { StyleSheetManager } from 'styled-components';

export default function StyledComponentsRegistry({
    children,
}: {
    children: React.ReactNode;
}) {
    const [sheet] = useState(() => {
        if (typeof window === 'undefined') {
            // Server-side
            const { ServerStyleSheet } = require('styled-components');
            return new ServerStyleSheet();
        }
        return null;
    });

    if (sheet) {
        return (
            <StyleSheetManager sheet={sheet.instance}>
                {children}
            </StyleSheetManager>
        );
    }

    return <>{children}</>;
}