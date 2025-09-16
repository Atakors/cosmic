import React, { useState } from 'react';

interface ProfileModalProps {
    onSave: (name: string, color: string) => void;
}

const COLORS = ['#F87171', '#60A5FA', '#4ADE80', '#FB923C', '#C4B5FD', '#FBBF24', '#A3E635'];

const ProfileModal: React.FC<ProfileModalProps> = ({ onSave }) => {
    const [name, setName] = useState('');
    const [selectedColor, setSelectedColor] = useState(COLORS[0]);
    const [error, setError] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (name.trim()) {
            onSave(name.trim(), selectedColor);
        } else {
            setError('Please enter a name for your astronaut!');
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
            <div className="bg-blue-300/95 p-8 rounded-xl shadow-lg border-4 border-blue-400 w-full max-w-md text-gray-800 font-sans">
                <h2 className="text-2xl font-bold mb-4 text-center">Welcome to the Cosmic Canvas!</h2>
                <p className="text-center mb-6">Create your astronaut profile to join the mission.</p>
                <form onSubmit={handleSubmit}>
                    <div className="mb-4">
                        <label htmlFor="name" className="block font-semibold mb-2">Astronaut Name:</label>
                        <input
                            id="name"
                            type="text"
                            value={name}
                            onChange={(e) => {
                                setName(e.target.value);
                                if (error) setError('');
                            }}
                            placeholder="e.g., Captain Astro"
                            className="w-full px-4 py-2 rounded-lg bg-white/80 border-2 border-blue-400 focus:outline-none focus:ring-2 focus:ring-yellow-400"
                        />
                         {error && <p className="text-red-600 text-sm mt-1">{error}</p>}
                    </div>
                    <div className="mb-6">
                        <label className="block font-semibold mb-2">Choose your suit color:</label>
                        <div className="flex justify-center gap-3">
                            {COLORS.map(color => (
                                <button
                                    key={color}
                                    type="button"
                                    onClick={() => setSelectedColor(color)}
                                    className={`w-10 h-10 rounded-full transition-transform transform border-2 border-white shadow-md hover:scale-110 active:scale-95 ${selectedColor === color ? 'ring-4 ring-yellow-400 ring-offset-2 ring-offset-blue-300 scale-110' : ''}`}
                                    style={{ backgroundColor: color }}
                                />
                            ))}
                        </div>
                    </div>
                    <button
                        type="submit"
                        className="w-full bg-yellow-400 text-gray-900 font-bold py-3 px-4 rounded-lg shadow-lg hover:bg-yellow-500 transition-colors transform hover:scale-105 active:scale-95"
                    >
                        Join Mission!
                    </button>
                </form>
            </div>
        </div>
    );
};

export default ProfileModal;