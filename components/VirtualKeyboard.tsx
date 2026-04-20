import React from 'react';

interface VirtualKeyboardProps {
    onInput: (char: string) => void;
    onBackspace: () => void;
    onClose: () => void;
}

const KEYS = [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
    ['z', 'x', 'c', 'v', 'b', 'n', 'm']
];

const VirtualKeyboard: React.FC<VirtualKeyboardProps> = ({ onInput, onBackspace, onClose }) => {
    return (
        <div className="absolute top-full left-1/2 -translate-x-1/2 mt-4 bg-[#202124] border border-[#3c4043] rounded-lg shadow-2xl p-2 z-[60] select-none w-full max-w-[600px] animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="flex justify-between items-center mb-2 px-2 border-b border-[#3c4043] pb-1">
                <span className="text-[10px] uppercase text-gray-500 font-bold tracking-widest">Klávesnica</span>
                <button onClick={onClose} className="text-gray-400 hover:text-white">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
            </div>

            <div className="flex flex-col gap-1 items-center">
                {KEYS.map((row, i) => (
                    <div key={i} className="flex gap-1">
                        {row.map(char => (
                            <button
                                key={char}
                                onClick={(e) => { e.preventDefault(); onInput(char); }}
                                className="w-10 h-10 flex items-center justify-center bg-[#303134] hover:bg-[#3c4043] active:bg-[#5f6368] text-white rounded text-lg font-medium transition-colors border border-transparent hover:border-white/10"
                            >
                                {char}
                            </button>
                        ))}
                    </div>
                ))}

                <div className="flex gap-1 w-full max-w-[95%] justify-center mt-1">
                    <button
                        onClick={(e) => { e.preventDefault(); onInput(' '); }}
                        className="flex-1 h-10 bg-[#303134] hover:bg-[#3c4043] active:bg-[#5f6368] text-white rounded text-xs font-bold uppercase tracking-wider transition-colors border border-transparent hover:border-white/10"
                    >
                        Medzera
                    </button>
                    <button
                        onClick={(e) => { e.preventDefault(); onBackspace(); }}
                        className="w-20 h-10 flex items-center justify-center bg-[#303134] hover:bg-red-900/30 active:bg-red-900/50 text-white rounded transition-colors border border-transparent hover:border-red-500/30"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default VirtualKeyboard;
