import React from 'react';
import { UserPresence, Permissions } from '../types';

interface PermissionsModalProps {
    onClose: () => void;
    crew: UserPresence[];
    permissions: Permissions;
    onUpdatePermission: (userId: string, canEdit: boolean) => void;
}

const PermissionsModal: React.FC<PermissionsModalProps> = ({ onClose, crew, permissions, onUpdatePermission }) => {
    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50" onClick={onClose}>
            <div className="bg-blue-300/95 p-8 rounded-xl shadow-lg border-4 border-blue-400 w-full max-w-sm text-gray-800 font-sans" onClick={e => e.stopPropagation()}>
                <h2 className="text-2xl font-bold mb-6 text-center">Mission Crew Permissions</h2>
                <div className="space-y-4 max-h-80 overflow-y-auto pr-2">
                    {crew.map(user => (
                        <div key={user.id} className="flex items-center justify-between bg-white/50 p-3 rounded-lg">
                            <div className="flex items-center">
                                <div className="w-3 h-3 rounded-full mr-3" style={{ backgroundColor: user.color }}></div>
                                <span className="font-semibold">{user.name}</span>
                            </div>
                            <label htmlFor={`edit-toggle-${user.id}`} className="flex items-center cursor-pointer">
                                <span className="mr-3 text-sm font-medium">Can Edit</span>
                                <div className="relative">
                                    <input
                                        type="checkbox"
                                        id={`edit-toggle-${user.id}`}
                                        className="sr-only"
                                        checked={permissions[user.id]?.canEdit ?? false}
                                        onChange={(e) => onUpdatePermission(user.id, e.target.checked)}
                                    />
                                    <div className="block bg-gray-600 w-14 h-8 rounded-full"></div>
                                    <div className="dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform"></div>
                                </div>
                            </label>
                        </div>
                    ))}
                </div>
                 <button
                    onClick={onClose}
                    className="w-full mt-6 bg-yellow-400 text-gray-900 font-bold py-3 px-4 rounded-lg shadow-lg hover:bg-yellow-500 transition-colors transform hover:scale-105 active:scale-95"
                >
                    Close
                </button>
            </div>
            <style>{`
                input:checked ~ .dot {
                    transform: translateX(100%);
                    background-color: #4ADE80;
                }
                 input:checked ~ .block {
                    background-color: #3B82F6;
                }
            `}</style>
        </div>
    );
};

export default PermissionsModal;