import React, { useState, useEffect } from 'react';
import { useAuthStore } from './store';
import { auth, db } from './firebase';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  RecaptchaVerifier, 
  signInWithPhoneNumber,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword
} from 'firebase/auth';
import { doc, getDoc, setDoc, query, collection, where, getDocs } from 'firebase/firestore';
import type { ConfirmationResult } from 'firebase/auth';
import { Leaf, Check, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import loginBg from './assets/login-bg.png';

export const AuthPage = () => {
  const navigate = useNavigate();
  const { user, setGuestMode } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [inputValue, setInputValue] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);

  const [step, setStep] = useState<'login' | 'username' | 'payment'>('login');
  const [username, setUsername] = useState('');
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);
  
  const isEmail = inputValue.includes('@');

  useEffect(() => {
    // Redirect if already logged in and profile is complete
    if (user && step === 'login') {
      navigate('/');
    }
  }, [user, navigate, step]);

  useEffect(() => {
    if (!(window as any).recaptchaVerifier) {
      (window as any).recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'invisible',
      });
    }
  }, []);

  const handleSkip = () => {
    setGuestMode(true);
    navigate('/');
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError('');
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      
      // Check if user document exists
      const userDoc = await getDoc(doc(db, 'users', result.user.uid));
      if (!userDoc.exists()) {
        await setDoc(doc(db, 'users', result.user.uid), {
          email: result.user.email,
          createdAt: new Date(),
        });
        setStep('payment'); // New user -> ask for payment details
      } else {
        navigate('/');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to sign in with Google');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputValue) return;
    setLoading(true);
    setError('');
    try {
      const appVerifier = (window as any).recaptchaVerifier;
      const formattedPhone = inputValue.startsWith('+') ? inputValue : `+91${inputValue}`;
      const result = await signInWithPhoneNumber(auth, formattedPhone, appVerifier);
      setConfirmationResult(result);
      setOtpSent(true);
    } catch (err: any) {
      setError(err.message || 'Failed to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp || !confirmationResult) return;
    setLoading(true);
    setError('');
    try {
      const result = await confirmationResult.confirm(otp);
      // Check if user exists
      const userDoc = await getDoc(doc(db, 'users', result.user.uid));
      if (!userDoc.exists()) {
        setStep('username'); // Need username for phone signup
      } else {
        navigate('/');
      }
    } catch (err: any) {
      setError(err.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue || !password) return;
    setLoading(true);
    setError('');
    try {
      // Try sign in first
      try {
        await signInWithEmailAndPassword(auth, inputValue, password);
        navigate('/');
      } catch (signInErr: any) {
        // If not found, create account
        if (signInErr.code === 'auth/user-not-found' || signInErr.code === 'auth/invalid-credential') {
          try {
            const result = await createUserWithEmailAndPassword(auth, inputValue, password);
            await setDoc(doc(db, 'users', result.user.uid), {
              email: result.user.email,
              createdAt: new Date(),
            });
            setStep('payment');
          } catch (createErr: any) {
             setError(createErr.message || 'Failed to authenticate');
          }
        } else {
           setError(signInErr.message || 'Failed to sign in');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const checkUsername = async (val: string) => {
    setUsername(val);
    if (val.length < 3) {
      setUsernameAvailable(null);
      return;
    }
    const q = query(collection(db, 'users'), where('username', '==', val.toLowerCase()));
    const snapshot = await getDocs(q);
    setUsernameAvailable(snapshot.empty);
  };

  const handleSaveUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameAvailable || !user) return;
    setLoading(true);
    try {
      await setDoc(doc(db, 'users', user.uid), {
        phoneNumber: user.phoneNumber,
        username: username.toLowerCase(),
        createdAt: new Date(),
      });
      setStep('payment');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-white">
      {/* Left side - Image */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-earth-900">
        <img src={loginBg} alt="Vatica Background" className="absolute inset-0 w-full h-full object-cover" />
      </div>

      {/* Right side - Form */}
      <div className="w-full lg:w-1/2 flex flex-col p-8 md:p-12 xl:p-24 overflow-y-auto">
        <div className="flex justify-end mb-12">
          <button onClick={handleSkip} className="text-earth-500 hover:text-earth-900 font-medium transition-colors cursor-pointer">
            Login Later
          </button>
        </div>

        <div className="max-w-md w-full mx-auto flex-1 flex flex-col justify-center">
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <Leaf className="h-8 w-8 text-primary-600" />
            <span className="text-2xl font-bold text-earth-900">Vatica</span>
          </div>

          <h1 className="text-3xl md:text-4xl font-bold text-earth-900 mb-2">
            {step === 'login' ? 'Sign in' : step === 'username' ? 'Choose Username' : 'Setup Payment'}
          </h1>
          <p className="text-earth-500 mb-8">
            {step === 'login' ? 'New to Vatica? Create an account to shop securely.' : 
             step === 'username' ? 'Pick a unique username for your profile.' :
             'Add your payment details for faster checkout.'}
          </p>

          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm mb-6 border border-red-100">
              {error}
            </div>
          )}

          <div id="recaptcha-container"></div>

          {step === 'login' && (
            <>
              <button 
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full py-3.5 px-4 mb-6 border-2 border-earth-100 hover:border-earth-300 rounded-xl flex items-center justify-center gap-3 transition-colors cursor-pointer"
              >
                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
                <span className="font-semibold text-earth-700">Continue with Google</span>
              </button>

              <div className="relative flex items-center mb-6">
                <div className="flex-grow border-t border-earth-100"></div>
                <span className="flex-shrink-0 mx-4 text-earth-400 text-sm">or</span>
                <div className="flex-grow border-t border-earth-100"></div>
              </div>

              {!otpSent ? (
                <form onSubmit={isEmail ? handleEmailAuth : handleSendOtp} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-earth-700 mb-1">Email or phone</label>
                    <input 
                      type="text" 
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-earth-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                      placeholder="john@example.com or 9876543210"
                      required
                    />
                  </div>

                  {isEmail && (
                    <div className="animate-in fade-in slide-in-from-top-2">
                      <label className="block text-sm font-medium text-earth-700 mb-1">Password</label>
                      <input 
                        type="password" 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-earth-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                        placeholder="••••••••"
                        required
                      />
                    </div>
                  )}

                  <button 
                    type="submit"
                    disabled={loading || !inputValue}
                    className="w-full py-4 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition-colors cursor-pointer disabled:opacity-50 mt-4"
                  >
                    {loading ? <Loader2 className="w-5 h-5 mx-auto animate-spin" /> : (isEmail ? 'Sign In / Sign Up' : 'Continue with Phone')}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4 animate-in fade-in zoom-in duration-300">
                  <div>
                    <label className="block text-sm font-medium text-earth-700 mb-1">Enter 6-digit OTP sent to {inputValue}</label>
                    <input 
                      type="text" 
                      required
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-earth-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none text-center tracking-widest text-2xl font-bold" 
                      placeholder="••••••" 
                      maxLength={6}
                    />
                  </div>
                  <button 
                    disabled={loading}
                    type="submit" 
                    className="w-full py-4 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {loading ? <Loader2 className="w-5 h-5 mx-auto animate-spin" /> : 'Verify & Sign In'}
                  </button>
                  <button 
                    type="button"
                    onClick={() => { setOtpSent(false); setOtp(''); setConfirmationResult(null); }}
                    className="w-full text-center text-sm font-medium text-primary-600 hover:text-primary-700 cursor-pointer"
                  >
                    Change Phone Number
                  </button>
                </form>
              )}
            </>
          )}

          {step === 'username' && (
            <form onSubmit={handleSaveUsername} className="space-y-4 animate-in fade-in slide-in-from-right-4">
              <div>
                <label className="block text-sm font-medium text-earth-700 mb-1">Username</label>
                <div className="relative">
                  <input 
                    type="text" 
                    value={username}
                    onChange={(e) => checkUsername(e.target.value)}
                    className={`w-full px-4 py-3 rounded-xl border outline-none transition-colors ${
                      usernameAvailable === true ? 'border-green-500 focus:ring-green-500' : 
                      usernameAvailable === false ? 'border-red-500 focus:ring-red-500' : 
                      'border-earth-200 focus:ring-primary-500'
                    }`}
                    placeholder="e.g. green_thumb"
                    required
                  />
                  {usernameAvailable === true && (
                    <Check className="w-5 h-5 text-green-500 absolute right-3 top-3.5" />
                  )}
                </div>
                {usernameAvailable === false && (
                  <p className="text-sm text-red-500 mt-1">Username is already taken.</p>
                )}
                {usernameAvailable === true && (
                  <p className="text-sm text-green-500 mt-1">Username is available!</p>
                )}
              </div>
              <button 
                type="submit"
                disabled={loading || !usernameAvailable}
                className="w-full py-4 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition-colors cursor-pointer disabled:opacity-50 mt-4"
              >
                {loading ? <Loader2 className="w-5 h-5 mx-auto animate-spin" /> : 'Save & Continue'}
              </button>
            </form>
          )}

          {step === 'payment' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
              <div className="bg-earth-50 p-6 rounded-2xl border border-earth-100">
                <h3 className="font-semibold text-earth-900 mb-4">Add Payment Method</h3>
                <div className="space-y-3">
                  <input type="text" placeholder="Card Number" className="w-full px-4 py-3 rounded-xl border border-earth-200 outline-none" />
                  <div className="flex gap-3">
                    <input type="text" placeholder="MM/YY" className="w-1/2 px-4 py-3 rounded-xl border border-earth-200 outline-none" />
                    <input type="text" placeholder="CVC" className="w-1/2 px-4 py-3 rounded-xl border border-earth-200 outline-none" />
                  </div>
                  <div className="relative flex items-center py-2">
                    <div className="flex-grow border-t border-earth-200"></div>
                    <span className="flex-shrink-0 mx-4 text-earth-500 text-sm">or</span>
                    <div className="flex-grow border-t border-earth-200"></div>
                  </div>
                  <input type="text" placeholder="UPI ID (e.g. name@bank)" className="w-full px-4 py-3 rounded-xl border border-earth-200 outline-none" />
                </div>
              </div>
              <div className="flex flex-col gap-3">
                <button 
                  onClick={() => navigate('/')}
                  className="w-full py-4 bg-earth-900 text-white rounded-xl font-bold hover:bg-black transition-colors cursor-pointer"
                >
                  Save Payment Details
                </button>
                <button 
                  onClick={() => navigate('/')}
                  className="w-full py-4 bg-white text-earth-700 rounded-xl font-bold border border-earth-200 hover:bg-earth-50 transition-colors cursor-pointer"
                >
                  Skip for now
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
