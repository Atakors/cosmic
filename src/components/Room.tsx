import React, { useEffect, useState } from 'react';
import App from '../App';
import { useWhiteboard } from '../hooks/useWhiteboard';
import { UserProfile } from '../types';
import ProfileModal from './ProfileModal';

const PROFILE_KEY = 'cosmic-canvas-profile';

const getRoomIdFromUrl = () => {
    const hash = window.location.hash;
    if (hash.startsWith('#/room/')) {
        return hash.substring(7);
    }
    return null;
}

const generateRoomId = () => {
    return `room-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

const Room: React.FC = () => {
    const [roomId, setRoomId] = useState<string | null>(getRoomIdFromUrl());
    const [profile, setProfile] = useState<UserProfile | null>(() => {
        try {
            const savedProfile = localStorage.getItem(PROFILE_KEY);
            return savedProfile ? JSON.parse(savedProfile) : null;
        } catch (error) {
            console.error("Failed to parse profile from localStorage", error);
            return null;
        }
    });

    useEffect(() => {
        if (!roomId) {
            const newRoomId = generateRoomId();
            window.location.hash = `#/room/${newRoomId}`;
            setRoomId(newRoomId);
        }

        const handleHashChange = () => {
            setRoomId(getRoomIdFromUrl());
        };

        window.addEventListener('hashchange', handleHashChange);
        return () => {
            window.removeEventListener('hashchange', handleHashChange);
        };
    }, [roomId]);

    const handleSaveProfile = (name: string, color: string) => {
        const newProfile: UserProfile = {
            id: `user-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
            name,
            color,
        };
        localStorage.setItem(PROFILE_KEY, JSON.stringify(newProfile));
        setProfile(newProfile);
    };
    
    // Pass profile to the hook. The hook will only start its effects when profile is not null.
    const whiteboardState = useWhiteboard(roomId, profile);

    if (!roomId) {
        return (
            <div className="w-screen h-screen flex items-center justify-center bg-[#433E85] text-white font-sans">
                <p>Creating your space station...</p>
            </div>
        );
    }
    
    if (!profile) {
        return <ProfileModal onSave={handleSaveProfile} />;
    }

    return <App {...whiteboardState} />;
}

export default Room;