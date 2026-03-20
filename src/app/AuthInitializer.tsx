'use client';

import { useEffect } from 'react';
import { useAppDispatch } from '@/hooks/store';
import { setAuth } from '@/features/auth/authSlice';

export default function AuthInitializer() {
    const dispatch = useAppDispatch();

    useEffect(() => {
        const token = localStorage.getItem('authToken');
        const email = localStorage.getItem('userEmail');

        if (token && email) {
            console.log({ token, email })
            dispatch(setAuth({ email }));
        } else {
            dispatch(setAuth(null));
        }
    }, [dispatch]);

    return null;
}