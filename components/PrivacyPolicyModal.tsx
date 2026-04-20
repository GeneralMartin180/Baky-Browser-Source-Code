
import React from 'react';

interface PrivacyPolicyModalProps {
    onAccept: () => void;
}

const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({ onAccept }) => {
    return (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-300">
            <div className="bg-[#1c1c1e] border border-white/10 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden p-8 flex flex-col items-center text-center">
                <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mb-6">
                    <svg className="w-8 h-8 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                </div>

                <h2 className="text-2xl font-bold text-white mb-4">Privacy Policy – Baky Browser</h2>

                <div className="space-y-4 text-gray-300 text-sm leading-relaxed mb-8 max-h-[40vh] overflow-y-auto no-scrollbar pr-2">
                    <p>
                        Baky Browser nezbiera ani neukladá osobné údaje používateľov.
                    </p>
                    <p>
                        Aplikácia nesleduje aktivitu, nepredáva dáta tretím stranám a neobsahuje sledovacie mechanizmy.
                    </p>
                    <p>
                        Používanie aplikácie je na vlastné riziko. Autor nenesie zodpovednosť za škody, stratu dát ani obsah navštívených webových stránok.
                    </p>
                    <p>
                        Obsah a aplikácia nesmú byť kopírované, upravované ani šírené bez súhlasu autora.
                    </p>
                    <p className="font-semibold text-white pt-2 border-t border-white/5">
                        Používaním aplikácie súhlasíš s týmito podmienkami.
                    </p>
                </div>

                <button
                    onClick={onAccept}
                    className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-bold text-lg shadow-lg shadow-blue-600/20 transition-all active:scale-[0.98]"
                >
                    Súhlasím a nezobrazovať nadalej
                </button>
            </div>
        </div>
    );
};

export default PrivacyPolicyModal;
