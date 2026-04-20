import React from 'react';
import { Icons } from '../constants';

interface UnsafeViewProps {
    url: string;
    variant?: 'http' | 'risk';
    onGoBack: () => void;
    onProceed: () => void;
}

const UnsafeView: React.FC<UnsafeViewProps> = ({ url, variant = 'risk', onGoBack, onProceed }) => {
    const decodedUrl = decodeURIComponent(url);
    const isHttpWarning = variant === 'http';

    return (
        <div className={`w-full h-full flex flex-col items-center justify-center text-white p-8 relative overflow-hidden ${isHttpWarning ? 'bg-[#a16207]' : 'bg-[#d32f2f]'}`}>
            <div
                className="absolute inset-0 opacity-10"
                style={{
                    backgroundImage: isHttpWarning
                        ? 'repeating-linear-gradient(45deg, #854d0e 25px, #a16207 25px, #a16207 50px, #854d0e 50px, #854d0e 75px)'
                        : 'repeating-linear-gradient(45deg, #b71c1c 25px, #d32f2f 25px, #d32f2f 50px, #b71c1c 50px, #b71c1c 75px)'
                }}
            />

            <div className={`z-10 p-8 rounded-2xl shadow-2xl max-w-2xl text-center border border-white/10 animate-in zoom-in duration-300 ${isHttpWarning ? 'bg-[#7c4508]' : 'bg-[#b71c1c]'}`}>
                <div className="w-24 h-24 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-6 backdrop-blur-sm">
                    <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                </div>

                <h1 className="text-4xl font-bold mb-4">
                    {isHttpWarning ? '⚠️ Nezabezpečený web' : 'Pozor! Nebezpečná stránka'}
                </h1>

                {isHttpWarning ? (
                    <>
                        <p className="text-xl opacity-90 mb-4">
                            ⚠️ Vstupujete na web, ktorý nemá žiadnu ochranu. Prosím, nezadávajte naň osobné údaje.
                        </p>

                        <div className="bg-black/20 rounded-lg p-4 mb-8 text-left text-sm">
                            <p className="font-semibold text-amber-100 mb-2">Adresa webu</p>
                            <p className="font-mono break-all text-white/90">{decodedUrl}</p>
                        </div>
                    </>
                ) : (
                    <>
                        <p className="text-xl opacity-90 mb-8">
                            Baky Shield zablokoval prístup na stránku <strong>{decodedUrl}</strong>.<br />
                            Táto stránka môže obsahovať malvér alebo sa pokúša o phishing.
                        </p>

                        <div className="bg-black/20 rounded-lg p-4 mb-8 text-left text-sm font-mono">
                            <p className="flex items-center gap-2 mb-1 text-red-200">
                                <Icons.Shield /> Detekcia hrozby: <strong>Vysoké riziko</strong>
                            </p>
                            <p className="opacity-70">Dôvod: zhoda s bezpečnostným filtrom URL</p>
                        </div>
                    </>
                )}

                <div className="flex gap-4 justify-center">
                    <button
                        onClick={onGoBack}
                        className={`bg-white px-8 py-3 rounded-xl font-bold text-lg hover:bg-gray-100 transition-transform hover:scale-105 shadow-xl ${isHttpWarning ? 'text-[#7c4508]' : 'text-[#b71c1c]'}`}
                    >
                        Späť do bezpečia
                    </button>

                    <button
                        onClick={onProceed}
                        className={`px-6 py-3 rounded-xl font-medium transition-colors text-sm underline ${isHttpWarning ? 'text-white/80 hover:text-white hover:bg-white/10 decoration-white/40 hover:decoration-white' : 'text-white/60 hover:text-white hover:bg-white/5 decoration-white/30 hover:decoration-white'}`}
                    >
                        {isHttpWarning ? 'Pokračovať na web' : 'Chcem riskovať a pokračovať'}
                    </button>
                </div>
            </div>

            <div className="absolute bottom-4 text-white/40 text-xs text-center font-mono">
                Baky Shield • Ochrana je aktívna
            </div>
        </div>
    );
};

export default UnsafeView;
