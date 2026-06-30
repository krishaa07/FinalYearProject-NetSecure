import React, { useState, useEffect } from 'react';
import '../styles/Register.css';

const RegisterPage = () => {
  // I replace the current history entry so the browser back button cannot
  // return to the dashboard after logout — the user must log in again.
  useEffect(() => {
    // Clear any stale auth so a forward/back navigation can't bypass login
    const token = localStorage.getItem('token');
    if (token) {
      // User is already logged in — redirect to dashboard immediately
      window.location.replace('/dashboard');
    } else {
      // Replace history so back-button from /dashboard lands here, not loops
      window.history.replaceState(null, '', '/');
    }
  }, []);

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  const [isSignUpMode, setIsSignUpMode] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    // I only allow letters, spaces, hyphens and apostrophes in the name field
    if (name === 'fullName') {
      if (value !== '' && !/^[a-zA-Z\s\-']+$/.test(value)) return;
    }
    setFormData(prevData => ({ ...prevData, [name]: value }));
setError('');
    setSuccess('');
  };

  const handleToggleMode = () => {
    setIsSignUpMode(!isSignUpMode);
    setFormData({ fullName: '', email: formData.email, password: '', confirmPassword: '' });
    setError('');
    setSuccess('');
  };

  // I validate that the email looks like a real address before hitting the server
  const isValidEmail = (email) => {
    // RFC-5322 simplified — requires local@domain.tld with no spaces
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    return re.test(email.trim());
  };

  const handleFormSubmit = async (event) => {
    event.preventDefault();

    // Client-side email check — catches typos instantly, no round-trip needed
    if (!isValidEmail(formData.email)) {
      setError('Please enter a valid email address (e.g. name@domain.com)');
      return;
    }

    // Minimum password length check
    if (isSignUpMode && formData.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      if (isSignUpMode) {
        // ── REGISTRATION ──────────────────────────────────────────────────
        const response = await fetch('http://localhost:5000/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData)
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Registration failed');

        setSuccess('Registration successful! Please login with your credentials.');
        setTimeout(() => {
          setIsSignUpMode(false);
          setFormData({ fullName: '', email: formData.email, password: '', confirmPassword: '' });
          setSuccess('');
        }, 2000);

      } else {
        // ── LOGIN ─────────────────────────────────────────────────────────
        const response = await fetch('http://localhost:5000/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: formData.email, password: formData.password })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Login failed');

        // ── Store auth data ───────────────────────────────────────────────
        // I save the token and full user object.
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));

        const userEmail = data.user?.email || formData.email;
        localStorage.setItem('netsecure_current_email', userEmail);

        // App.js boot guard requires this flag — without it the dashboard
        // redirects straight back to login on every page load.
        sessionStorage.setItem('netsecure_session_active', '1');

        console.log('Logged in as:', userEmail);

        setSuccess('✅ Login successful! Redirecting...');

        // I use a full page reload (not React Router navigate) so that
        // App.js completely remounts and reads the new user's data fresh.
        setTimeout(() => {
          window.location.href = '/dashboard';
        }, 1000);
      }

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="registration-container">
      <div className="transparent-box">

        {/* LEFT SIDE */}
        <div className="left-side">
          <div className="left-content">
            <div className="image-container">
              <img src="Logo 1.png" alt="NetSecure Logo" className="logo-image" />
            </div>
            <div className="left-text-content">
              <h1>Welcome to</h1>
              <h2>NETSECURE</h2>
              <h3>From Design to Defense.</h3>
              <p>
                Create your account to start building secure networks with ease.
                Monitor devices, check vulnerabilities, and get actionable recommendations.
              </p>
            </div>
          </div>
        </div>

        {/* RIGHT SIDE */}
        <div className="right-side">
          <div className="right-content">

            <div className="mode-toggle-container">
              <button className={`toggle-option ${isSignUpMode ? 'active' : ''}`} onClick={handleToggleMode} type="button">
                Sign Up
              </button>
              <button className={`toggle-option ${!isSignUpMode ? 'active' : ''}`} onClick={handleToggleMode} type="button">
                Login
              </button>
            </div>

            <h2 className="form-title">
              {isSignUpMode ? 'Register for NetSecure' : 'Login to NetSecure'}
            </h2>

            {success && <div className="success-message">{success}</div>}
            {error   && <div className="error-message">❌ {error}</div>}

            <div className="divider"></div>

            <form className="auth-form" onSubmit={handleFormSubmit}>
              {isSignUpMode && (
                <div className="form-group">
                  <input type="text" id="fullName" name="fullName" value={formData.fullName}
                    onChange={handleInputChange} placeholder="Enter your full name"
                    required={isSignUpMode} disabled={loading} />
                </div>
              )}
              <div className="form-group">
                <input type="email" id="email" name="email" value={formData.email}
                  onChange={handleInputChange} placeholder="Enter your email address"
                  required disabled={loading} />
              </div>
              <div className="form-group" style={{ position: 'relative' }}>
                <input
                  type={isSignUpMode && showPassword ? 'text' : 'password'}
                  id="password" name="password" value={formData.password}
                  onChange={handleInputChange}
                  placeholder={isSignUpMode ? 'Create a password' : 'Enter your password'}
                  required disabled={loading}
                  style={{ paddingRight: '44px' }}
                />
                {isSignUpMode && (
                  <button
                    type="button"
                    onClick={() => setShowPassword(v => !v)}
                    style={{
                      position: 'absolute', right: '12px', top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none', border: 'none', cursor: 'pointer',
                      color: '#94a3b8', fontSize: '13px', fontWeight: '600',
                      padding: '0', lineHeight: 1,
                    }}
                    tabIndex={-1}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                )}
              </div>

              {isSignUpMode && (
                <div className="form-group">
                  <input type="password" id="confirmPassword" name="confirmPassword"
                    value={formData.confirmPassword} onChange={handleInputChange}
                    placeholder="Re-enter your password" required={isSignUpMode} disabled={loading} />
                </div>
              )}
              {isSignUpMode && <div className="divider"></div>}
              <button type="submit" className="submit-button" disabled={loading}>
                {loading ? 'PROCESSING...' : (isSignUpMode ? 'SIGN UP' : 'LOGIN')}
              </button>
            </form>

            <div className="switch-mode-link">
              <p>
                {isSignUpMode ? 'Already have an account? ' : "Don't have an account? "}
                <button type="button" onClick={handleToggleMode} className="mode-switch-button">
                  {isSignUpMode ? 'Login' : 'Sign Up'}
                </button>
              </p>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};

export default RegisterPage;