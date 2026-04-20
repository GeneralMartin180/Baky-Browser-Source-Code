
import React, { useState } from 'react';
import { User } from '../types';
import { Icons } from '../constants';

interface AuthModalProps {
  onClose: () => void;
  onLogin: (user: User) => void;
  onNavigate: (url: string) => void;
}

const AuthModal: React.FC<AuthModalProps> = ({ onClose, onLogin, onNavigate }) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username || !password || (isRegistering && !email)) {
      setError('Prosím vyplňte všetky polia.');
      return;
    }

    const allUsers = JSON.parse(localStorage.getItem('baky_users') || '{}');

    if (isRegistering) {
      if (allUsers[username]) {
        setError('Tento používateľ už existuje.');
        return;
      }
      const newUser: User = {
        id: username,
        username,
        email,
        preferences: {
          theme: { backgroundColor: '#202124', backgroundImage: '', headerColor: '#171717', tabActiveColor: '#202124' },
          history: []
        }
      };
      allUsers[username] = { ...newUser, password };
      localStorage.setItem('baky_users', JSON.stringify(allUsers));
      onLogin(newUser);
      onClose();
    } else {
      const user = allUsers[username];
      if (user && user.password === password) {
        onLogin(user);
        onClose();
      } else {
        setError('Nesprávne meno alebo heslo.');
      }
    }
  };

  const handleGoogleLogin = () => {
    onNavigate('https://accounts.google.com/signin');
    onClose();
  };

  const handleMicrosoftLogin = () => {
    onNavigate('https://login.live.com');
    onClose();
  };

  return (
    <div onClick={onClose} className="absolute inset-0 z-[1200] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-300">

      {/* Zavretie modalu */}
      <button onClick={onClose} className="absolute top-8 right-8 p-3 text-white bg-black/50 hover:bg-red-600 rounded-full transition-all shadow-xl">
        <Icons.Close />
      </button>

      <form className="form animate-in zoom-in duration-300" onClick={(e) => e.stopPropagation()} onSubmit={handleAuth}>
        <div className="title">
          Vitajte v Baky Browser,<br />
          <span>{isRegistering ? 'Zaregistrujte si účet' : 'Prihláste sa pre pokračovanie'}</span>
        </div>

        <input
          className="input"
          name="username"
          placeholder="Používateľské meno"
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />

        {isRegistering && (
          <input
            className="input"
            name="email"
            placeholder="Váš Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        )}

        <input
          className="input"
          name="password"
          placeholder="Heslo"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && <p style={{ color: 'red', fontWeight: 'bold', fontSize: '13px', margin: 0 }}>{error}</p>}

        <div className="login-with">
          {/* Google */}
          <div className="button-log" title="Prihlásiť cez Google" onClick={handleGoogleLogin}>
            <svg className="icon" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
          </div>
          {/* Microsoft */}
          <div className="button-log" title="Prihlásiť cez Microsoft" onClick={handleMicrosoftLogin}>
            <svg className="icon" viewBox="0 0 21 21">
              <path d="M0 0h10v10H0z" fill="#f25022" />
              <path d="M11 0h10v10H11z" fill="#7fba00" />
              <path d="M0 11h10v10H0z" fill="#00a4ef" />
              <path d="M11 11h10v10H11z" fill="#ffb900" />
            </svg>
          </div>
        </div>

        <button type="submit" className="button-confirm">
          {isRegistering ? 'Vytvoriť ➔' : "Let's go ➔"}
        </button>

        <p style={{ marginTop: '15px', color: 'var(--font-color)', fontSize: '13px', cursor: 'pointer', alignSelf: 'center', fontWeight: 'bold' }} onClick={() => setIsRegistering(!isRegistering)}>
          {isRegistering ? 'Už máte účet? Prihláste sa' : 'Nemáte účet? Vytvorte si ho tu'}
        </p>
      </form>
    </div>
  );
};

export default AuthModal;
