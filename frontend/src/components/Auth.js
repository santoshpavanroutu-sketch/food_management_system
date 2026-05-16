import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import API from '../api';

import authIllustration from '../assets/auth-illustration.png';
import oilIllustration from '../assets/oil-illustration.png';
import logo from '../assets/logo.png';


// --- Modern Components ---
const ModernInput = ({ label, name, type = 'text', placeholder, value, onChange, required = true, autoComplete = 'off', ...rest }) => (
  <div className="form-group-modern">
    {label && <label className="label-modern">{label}</label>}
    <input
      type={type}
      name={name}
      className="input-modern"
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      required={required}
      autoComplete={autoComplete}
      {...rest}
    />
  </div>
);

const ModernPasswordInput = ({ label, name, value, onChange, autoComplete = 'new-password', ...rest }) => {
  const [visible, setVisible] = useState(false);
  return (
    <div className="form-group-modern">
      {label && <label className="label-modern">{label}</label>}
      <div style={{ position: 'relative' }}>
        <input
          type={visible ? 'text' : 'password'}
          name={name}
          className="input-modern"
          style={{ width: '100%', paddingRight: '45px' }}
          placeholder="••••••••"
          value={value}
          onChange={onChange}
          required
          autoComplete={autoComplete}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          style={{
            position: 'absolute',
            right: '12px',
            top: '50%',
            transform: 'translateY(-50%)',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontSize: '1.2rem',
            opacity: 0.6
          }}
        >
          {visible ? '🙈' : '👁️'}
        </button>
      </div>
    </div>
  );
};

const ModernSelect = ({ label, name, options, value, onChange }) => (
  <div className="form-group-modern">
    {label && <label className="label-modern">{label}</label>}
    <select name={name} className="input-modern" value={value} onChange={onChange} style={{ appearance: 'none', cursor: 'pointer' }}>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </div>
);


const Auth = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [currentPage, setCurrentPage] = useState('login');
  const [step, setStep] = useState(1);
  const [role, setRole] = useState('DONOR');
  const [isOilManagement, setIsOilManagement] = useState(false);
  const [isFoodManagement, setIsFoodManagement] = useState(false);
  const [oilRole, setOilRole] = useState('OIL_LISTING');
  const [formData, setFormData] = useState({

    username: '', email: '', password: '', confirmPassword: '',
    phone_number: '', address: '', otp: '',
    hotel_name: '', owner_name: '', city: '', pincode: '', gps_location: '',
    org_name: '', contact_person: '',
    oil_type: 'Vegetable', quantity: '', condition: 'Used', pickup_address: '',
    pickup_time: '', price_per_liter: '',
    full_name: '', employee_id: '', industry_name: '', department: 'Collection',
    job_role: 'Driver', work_location: ''
  });

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [addressSuggestions, setAddressSuggestions] = useState([]);
  const [activeAddressField, setActiveAddressField] = useState('address');
  const [otpDigits, setOtpDigits] = useState(Array(6).fill(''));
  const [otpFeedback, setOtpFeedback] = useState({ message: '', type: '' });
  const otpRefs = useRef([]);
  const [resendTimer, setResendTimer] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const clearForm = useCallback(() => {
    setFormData({
      username: '', email: '', password: '', confirmPassword: '',
      phone_number: '', address: '', otp: '',
      hotel_name: '', owner_name: '', city: '', pincode: '', gps_location: '',
      org_name: '', contact_person: '',
      oil_type: 'Vegetable', quantity: '', condition: 'Used', pickup_address: '',
      pickup_time: '', price_per_liter: '',
      full_name: '', employee_id: '', industry_name: '', department: 'Collection',
      job_role: 'Driver', work_location: ''
    });
    setOtpDigits(Array(6).fill(''));
    setResendTimer(30);
    setCanResend(false);
    setOtpFeedback({ message: '', type: '' });
    setError(''); setSuccess(''); setStep(1); setOtpVerified(false);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const mode = params.get('mode');
    const type = params.get('type');
    setIsOilManagement(type === 'oil');
    setIsFoodManagement(type === 'food');
    
    if (type === 'oil') {
      setCurrentPage(mode === 'register' ? 'register' : 'login');
      setOilRole('OIL_LISTING');
    } else if (type === 'food') {
      setCurrentPage('register');
      setRole('HOTEL');
    } else if (mode) {
      setCurrentPage(mode);
    }
  }, [location]);

  useEffect(() => {
    clearForm();
  }, [currentPage, clearForm]);

  useEffect(() => {
    const query = activeAddressField === 'pickup_address'
      ? formData.pickup_address?.trim()
      : formData.address?.trim();

    if (!query || query.length < 3) {
      setAddressSuggestions([]);
      return;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(async () => {
      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
          headers: {
            'Accept': 'application/json'
          }
        });
        if (!response.ok) return;
        const results = await response.json();
        setAddressSuggestions(results.map(item => ({
          id: item.place_id,
          label: item.display_name,
          subtitle: item.type
        })));
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Address autocomplete error:', error);
        }
      }
    }, 300);

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [formData.address, formData.pickup_address, activeAddressField]);

  const updateOtpValue = (digits) => {
    const value = digits.join('');
    setFormData(prev => ({ ...prev, otp: value }));
  };

  const renderOtpFeedback = () => {
    if (!otpFeedback.message) return null;
    return (
      <div style={{ textAlign: 'right', marginBottom: '12px', color: otpFeedback.type === 'success' ? '#22c55e' : '#f87171', fontWeight: 500 }}>
        {otpFeedback.message}
      </div>
    );
  };

  const handleOtpChange = (e, index) => {
    const rawValue = e.target.value.replace(/\D/g, '');
    const updated = [...otpDigits];

    if (!rawValue) {
      updated[index] = '';
      setOtpDigits(updated);
      updateOtpValue(updated);
      setOtpFeedback({ message: '', type: '' });
      return;
    }

    const digits = rawValue.slice(0, 6 - index).split('');
    digits.forEach((digit, offset) => {
      updated[index + offset] = digit;
    });
    setOtpDigits(updated);
    updateOtpValue(updated);
    setOtpFeedback({ message: '', type: '' });

    const nextIndex = index + digits.length;
    if (nextIndex < 6) {
      otpRefs.current[nextIndex]?.focus();
    }
  };

  const handleOtpKeyDown = (e, index) => {
    if (e.key === 'Backspace') {
      if (otpDigits[index] === '') {
        const prevIndex = index - 1;
        if (prevIndex >= 0) {
          const updated = [...otpDigits];
          updated[prevIndex] = '';
          setOtpDigits(updated);
          updateOtpValue(updated);
          otpRefs.current[prevIndex]?.focus();
          e.preventDefault();
        }
      } else {
        const updated = [...otpDigits];
        updated[index] = '';
        setOtpDigits(updated);
        updateOtpValue(updated);
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      otpRefs.current[index - 1]?.focus();
      e.preventDefault();
    } else if (e.key === 'ArrowRight' && index < 5) {
      otpRefs.current[index + 1]?.focus();
      e.preventDefault();
    }
  };

  const handleOtpPaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const updated = Array(6).fill('');
    pasted.split('').forEach((digit, idx) => {
      updated[idx] = digit;
    });
    setOtpDigits(updated);
    updateOtpValue(updated);
    setOtpFeedback({ message: '', type: '' });
    otpRefs.current[Math.min(pasted.length, 5)]?.focus();
    e.preventDefault();
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (name === 'address' || name === 'pickup_address') {
      setActiveAddressField(name);
    }
  };



  const handleRegistrationSubmit = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setLoading(true); setError(''); setSuccess('');
    try {
      const generatedUsername = formData.username || (formData.email ? formData.email.split('@')[0] + Math.floor(Math.random()*1000) : 'user' + Math.floor(Math.random()*10000));
      let computedRole = isFoodManagement ? role : (isOilManagement ? oilRole : role);
      if (computedRole === 'HOTEL') computedRole = 'hotel';
      if (computedRole === 'DONATION_BANK') computedRole = 'ngo';
      if (computedRole === 'OIL_INDUSTRY') computedRole = 'industry';
      
      // Build payload — strip confirmPassword (backend doesn't need it)
      const { confirmPassword, otp, ...payload } = formData;
      payload.username = generatedUsername;
      payload.role = computedRole;

      console.log('[REGISTER] Sending payload:', payload);
      const res = await API.post('register/', payload);
      console.log('[REGISTER] Response:', res.status, res.data);
      if (res.status === 201 || res.status === 200) {
        toast.success('Registration successful! Please login.');
        clearForm();
        setCurrentPage('login');
        setStep(1);
      } else {
        throw new Error('Unexpected response status');
      }
    } catch (err) {
      console.error('[REGISTER] Error:', err.response?.status, err.response?.data);
      const errorData = err.response?.data;
      let errorMsg = 'Registration failed. Server may be offline.';
      if (errorData) {
        if (typeof errorData === 'string') errorMsg = errorData;
        else if (errorData.error) errorMsg = errorData.error;
        else if (errorData.detail) errorMsg = errorData.detail;
        else {
          // Flatten ALL errors from dictionary for display
          const messages = [];
          for (const [key, val] of Object.entries(errorData)) {
            messages.push(`${key}: ${Array.isArray(val) ? val[0] : val}`);
          }
          errorMsg = messages.join(' | ');
        }
      } else if (err.message) {
        errorMsg = err.message.includes('Network Error') 
          ? 'Cannot connect to server. Make sure Django backend is running on port 8000.' 
          : err.message;
      }
      toast.error(errorMsg);
      setError(errorMsg);
    } finally { setLoading(false); }
  };

  const startOtpTimer = () => {
    setResendTimer(30);
    setCanResend(false);
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError(''); setOtpFeedback({ message: '', type: '' });
    try {
      const res = await API.post('login/', { username: formData.username, email: formData.email, password: formData.password });
      if (res.status === 200) {
        toast.info('Login credentials valid. Check email for OTP.');
        setFormData(prev => ({
          ...prev,
          username: res.data.username || prev.username,
          otp: ''
        }));
        setOtpDigits(Array(6).fill(''));
        setStep(2);
        startOtpTimer();
      } else {
        throw new Error('Login failed');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid credentials. Please try again.');
    } finally { setLoading(false); }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setLoading(true); setError(''); setOtpFeedback({ message: '', type: '' });
    try {
      const res = await API.post('verify-otp/', { username: formData.username || formData.email, otp: formData.otp });
      if (res.status === 200) {
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('role', res.data.role);
        setOtpFeedback({ message: 'OTP verified successfully.', type: 'success' });
        toast.success('Login successful!');
        setTimeout(() => navigate(isOilManagement ? '/dashboard/oil' : (isFoodManagement ? '/dashboard/food' : '/dashboard')), 1500);
      }
    } catch (err) {
      const message = err.response?.data?.error || 'Invalid OTP. Please enter the correct code in time.';
      setError(message);
      setOtpFeedback({ message, type: 'error' });
    } finally { setLoading(false); }
  };

  const handleResendOtp = async () => {
    if (!canResend || loading) return;
    setLoading(true); setError(''); setOtpFeedback({ message: '', type: '' });
    try {
      const res = await API.post('send-otp/', { username: formData.username, email: formData.email });
      if (res.status === 200) {
        if (res.data.email_sent === false) {
          const message = res.data.message || 'Unable to send OTP to your email.';
          setError(message);
          setOtpFeedback({ message, type: 'error' });
        } else {
          toast.info('Verification code resent. Check your email.');
          setOtpFeedback({ message: 'OTP resent. Please check your email.', type: 'success' });
          setFormData(prev => ({ ...prev, otp: '' }));
          setOtpDigits(Array(6).fill(''));
          startOtpTimer();
        }
      }
    } catch (err) {
      const message = err.response?.data?.error || 'Failed to resend OTP. Please try again.';
      setError(message);
      setOtpFeedback({ message, type: 'error' });
    } finally { setLoading(false); }
  };

  const handleForgotPasswordSendOtp = async (e) => {
    e.preventDefault();
    if (!formData.email) { toast.error('Please enter your email'); return; }
    setLoading(true); setError(''); setOtpFeedback({ message: '', type: '' });
    try {
      const res = await API.post('send-otp/', { email: formData.email, mode: 'login' });
      if (res.status === 200) {
        if (res.data.email_sent === false) {
          const message = res.data.message || 'Unable to send OTP to your email.';
          setError(message);
          setOtpFeedback({ message, type: 'error' });
        } else {
          toast.info('Verification code sent to your email.');
          setFormData(prev => ({ ...prev, otp: '' }));
          setOtpDigits(Array(6).fill(''));
          setStep(2);
          setOtpVerified(false);
          startOtpTimer();
        }
      }
    } catch (err) {
      const message = err.response?.data?.error || 'Failed to send OTP. Please check your email.';
      setError(message);
      setOtpFeedback({ message, type: 'error' });
    } finally { setLoading(false); }
  };

  useEffect(() => {
    if (step !== 2) return;
    if (resendTimer <= 0) {
      if (!canResend) {
        setCanResend(true);
      }
      return;
    }
    const timer = setTimeout(() => setResendTimer((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendTimer, step, canResend]);

  const renderOtpInputs = () => (
    <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginBottom: '12px' }}>
      {otpDigits.map((digit, index) => (
        <input
          key={index}
          type="tel"
          inputMode="numeric"
          maxLength="1"
          value={digit}
          ref={(el) => otpRefs.current[index] = el}
          onChange={(e) => handleOtpChange(e, index)}
          onKeyDown={(e) => handleOtpKeyDown(e, index)}
          onPaste={handleOtpPaste}
          autoComplete="one-time-code"
          style={{
            width: '42px',
            height: '70px',
            textAlign: 'center',
            fontSize: '1.5rem',
            borderRadius: '12px',
            border: '1px solid #ccc',
            outline: 'none',
            background: '#111827',
            color: '#fff'
          }}
        />
      ))}
    </div>
  );

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    if (!otpVerified) { toast.error('Please verify the OTP first'); return; }
    if (formData.password !== formData.confirmPassword) { toast.error('Passwords do not match'); return; }
    if (!formData.otp) { toast.error('Please enter the OTP'); return; }
    setLoading(true); setError(''); setOtpFeedback({ message: '', type: '' });
    try {
      const res = await API.post('reset-password/', { email: formData.email, otp: formData.otp, new_password: formData.password });
      if (res.status === 200) {
        toast.success('Password reset successful! Please login.');
        setCurrentPage('login');
        setStep(1);
        clearForm();
      }
    } catch (err) {
      const message = err.response?.data?.error || 'Password reset failed. Check OTP and try again.';
      setError(message);
      setOtpFeedback({ message, type: 'error' });
    } finally { setLoading(false); }
  };

  const handleVerifyResetOtp = async () => {
    if (!formData.otp) { toast.error('Please enter the OTP'); return; }
    setLoading(true); setError(''); setOtpFeedback({ message: '', type: '' });
    try {
      const res = await API.post('verify-otp/', { username: formData.email, otp: formData.otp, mode: 'reset' });
      if (res.status === 200) {
        setOtpVerified(true);
        setOtpFeedback({ message: 'OTP verified. Enter your new password below.', type: 'success' });
        toast.success('OTP verified. You can now reset your password.');
      }
    } catch (err) {
      const message = err.response?.data?.error || 'Invalid OTP. Please try again.';
      setError(message);
      setOtpFeedback({ message, type: 'error' });
      setOtpVerified(false);
    } finally { setLoading(false); }
  };

  return (
    <div className={`auth-page ${isOilManagement ? 'oil-theme' : 'food-theme'}`}>
      {/* Decorative Background Elements */}
      <div className="auth-decoration dec-1">{isOilManagement ? '🛢️' : '🥗'}</div>
      <div className="auth-decoration dec-2">{isOilManagement ? '⚙️' : '🍲'}</div>
      <div className="auth-decoration dec-3">{isOilManagement ? '🔋' : '🥑'}</div>

      <div className="auth-visual-side">
        <div className="visual-content">
          <div className="visual-badge">{isOilManagement ? 'Renewable Energy Network' : 'Smart Resource Network'}</div>
          <h2 className="visual-title">
            {isOilManagement ? (
              <>Converting <span className="highlight amber">Waste Oil</span> into <span className="highlight amber">Bio-Fuel</span></>
            ) : (
              <>Bridging the Gap Between <span className="highlight">Surplus</span> and <span className="highlight">Need</span></>
            )}
          </h2>
          <p className="visual-description">
            {isOilManagement 
              ? 'Join our industrial network dedicated to sustainable resource recovery. Transform every drop of used oil into high-value energy.'
              : 'Join our global ecosystem of hotels, industries, and NGOs working together to eliminate waste through intelligent logistics.'
            }
          </p>
          <img 
            src={isOilManagement ? oilIllustration : authIllustration} 
            alt="Sustainability Illustration" 
            className="visual-image animate-float" 
          />
        </div>
      </div>

      <div className="auth-card animate-slide-up">
        <div className="auth-header">
          <Link to="/" style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', textDecoration: 'none', color: 'inherit', marginBottom: '16px' }}>
            <img src={logo} alt="FoodBridge Logo" style={{ cursor: 'pointer', height: '180px', width: 'auto', objectFit: 'contain', display: 'block' }} />
          </Link>


          <p className="auth-subtitle">
            {step === 2 ? (formData.username ? `Verification for ${formData.username}` : 'Enter verification code') : (
              currentPage === 'login' ? 'Welcome back, please login' : 
              currentPage === 'register' ? 'Create your account to join' :
              'Reset your account password'
            )}
          </p>
        </div>

        {error && <div className="error-msg" style={{ marginBottom: '24px' }}>{error}</div>}
        {success && <div className="success-msg" style={{ marginBottom: '24px' }}>{success}</div>}

        {step === 1 && (
          <div className="auth-tabs">
            <div className={`auth-tab ${currentPage === 'register' ? 'active' : ''}`} onClick={() => { setCurrentPage('register'); clearForm(); }}>Register</div>
            <div className={`auth-tab ${currentPage === 'login' ? 'active' : ''}`} onClick={() => { setCurrentPage('login'); clearForm(); }}>Login</div>
            {currentPage === 'forgot_password' && <div className="auth-tab active">Reset</div>}
          </div>
        )}

        {currentPage === 'login' && (
          <form onSubmit={step === 1 ? handleLoginSubmit : handleVerifyOTP} className="form-grid" autoComplete="off">
            {step === 1 ? (
              <>
                <ModernInput label="Email" name="email" type="email" placeholder="john@example.com" value={formData.email} onChange={handleChange} />
                <ModernPasswordInput label="Password" name="password" value={formData.password} onChange={handleChange} />
                <button type="submit" className="btn btn-gradient" style={{ width: '100%', marginTop: '8px' }} disabled={loading}>
                  {loading ? 'Processing...' : 'Send Verification Code'}
                </button>
              </>
            ) : (
              <>
                {renderOtpInputs()}
                {renderOtpFeedback()}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  {!canResend && <span style={{ color: '#9ca3af', fontSize: '0.9rem' }}>Resend in {resendTimer}s</span>}
                  {canResend && (
                    <button
                      type="button"
                      className="btn btn-danger"
                      style={{
                        width: 'auto',
                        padding: '8px 16px',
                        backgroundColor: '#dc2626',
                        borderColor: '#b91c1c',
                        color: '#fff',
                        marginLeft: 'auto'
                      }}
                      disabled={loading}
                      onClick={handleResendOtp}
                    >
                      Resend Code
                    </button>
                  )}
                </div>
                <button type="submit" className="btn btn-gradient" style={{ width: '100%' }} disabled={loading}>
                  {loading ? 'Verifying...' : 'Verify & Enter'}
                </button>
                <button type="button" className="auth-link" onClick={() => setStep(1)} style={{ background: 'none', border: 'none', width: '100%', marginTop: '12px' }}>Go back</button>
              </>
            )}
          </form>
        )}

        {currentPage === 'register' && step === 1 && (
          <div className="role-toggle">
            {isFoodManagement ? (
              <>
                <div className={`role-toggle-item ${role === 'HOTEL' ? 'active' : ''}`} onClick={() => setRole('HOTEL')}>🏨 Hotel</div>
                <div className={`role-toggle-item ${role === 'DONATION_BANK' ? 'active' : ''}`} onClick={() => setRole('DONATION_BANK')}>🏢 Bank</div>
              </>
            ) : isOilManagement ? (
              <>
                <div className={`role-toggle-item amber ${oilRole === 'OIL_LISTING' ? 'active' : ''}`} onClick={() => setOilRole('OIL_LISTING')}>🛢️ Oil Listing</div>
                <div className={`role-toggle-item amber ${oilRole === 'OIL_INDUSTRY' ? 'active' : ''}`} onClick={() => setOilRole('OIL_INDUSTRY')}>🏭 Industry</div>
              </>
            ) : (
              <>
                <div className={`role-toggle-item ${role === 'DONOR' ? 'active' : ''}`} onClick={() => setRole('DONOR')}>🍲 Donor</div>
                <div className={`role-toggle-item ${role === 'BANK' ? 'active' : ''}`} onClick={() => setRole('BANK')}>🏢 Bank</div>
              </>
            )}
          </div>
        )}

        {currentPage === 'register' && (
          <form onSubmit={handleRegistrationSubmit} className="form-grid" autoComplete="off">
            {step === 1 ? (
              <>
                {/* ROLE SPECIFIC FIELDS */}
                
                {/* 1. HOTEL (FOOD) */}
                {isFoodManagement && role === 'HOTEL' && (
                  <>
                    <div className="column-grid">
                      <ModernInput label="Hotel Name" name="hotel_name" placeholder="Grand Royal" value={formData.hotel_name} onChange={handleChange} autoComplete="off" />
                      <ModernInput label="Owner Name" name="owner_name" placeholder="John Doe" value={formData.owner_name} onChange={handleChange} autoComplete="off" />
                    </div>
                    <div className="column-grid">
                      <ModernInput label="Email" name="email" type="email" placeholder="hotel@example.com" value={formData.email} onChange={handleChange} autoComplete="off" />
                      <ModernInput label="Phone Number" name="phone_number" placeholder="+1 234 567 890" value={formData.phone_number} onChange={handleChange} autoComplete="off" />
                    </div>
                  </>
                )}

                {/* 2. DONATION BANK (FOOD) */}
                {isFoodManagement && role === 'DONATION_BANK' && (
                  <>
                    <div className="column-grid">
                      <ModernInput label="Organization Name" name="org_name" placeholder="City Food Bank" value={formData.org_name} onChange={handleChange} autoComplete="off" />
                      <ModernInput label="Full Name" name="full_name" placeholder="John Doe" value={formData.full_name} onChange={handleChange} autoComplete="off" />
                    </div>
                    <div className="column-grid">
                      <ModernInput label="Email" name="email" type="email" placeholder="bank@example.com" value={formData.email} onChange={handleChange} autoComplete="off" />
                      <ModernInput label="Phone" name="phone_number" placeholder="+1 234 567 890" value={formData.phone_number} onChange={handleChange} autoComplete="off" />
                    </div>
                  </>
                )}

                {/* 3. OIL LISTING (OIL) */}
                {isOilManagement && oilRole === 'OIL_LISTING' && (
                  <>
                    <div className="column-grid">
                      <ModernInput label="Hotel Name" name="hotel_name" placeholder="Green Hotel" value={formData.hotel_name} onChange={handleChange} autoComplete="off" />
                      <ModernInput label="Email" name="email" type="email" placeholder="hotel@example.com" value={formData.email} onChange={handleChange} autoComplete="off" />
                    </div>
                    <div className="column-grid">
                      <ModernInput label="Contact" name="phone_number" placeholder="+1 234 567 890" value={formData.phone_number} onChange={handleChange} autoComplete="off" />
                      <ModernInput label="Owner Name" name="owner_name" placeholder="John Doe" value={formData.owner_name} onChange={handleChange} autoComplete="off" />
                    </div>

                    <div className="column-grid">
                      <div style={{ position: 'relative', width: '100%' }}>
                        <ModernInput label="Pickup Address" name="pickup_address" placeholder="123 Main St" value={formData.pickup_address} onChange={handleChange} autoComplete="off" />
                        {activeAddressField === 'pickup_address' && addressSuggestions.length > 0 && (
                          <div className="autocomplete-suggestions">
                            {addressSuggestions.map(suggestion => (
                              <div
                                key={suggestion.id}
                                className="autocomplete-suggestion"
                                onMouseDown={() => {
                                  setFormData(prev => ({ ...prev, pickup_address: suggestion.label }));
                                  setAddressSuggestions([]);
                                }}
                              >
                                <strong>{suggestion.label}</strong>
                                <small>{suggestion.subtitle}</small>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      <div />
                    </div>

                  </>
                )}

                {/* 4. OIL INDUSTRY (OIL) */}
                {isOilManagement && oilRole === 'OIL_INDUSTRY' && (
                  <>
                    <div className="column-grid">
                      <ModernInput label="Industry Name" name="industry_name" placeholder="Oil Corp" value={formData.industry_name} onChange={handleChange} autoComplete="off" />
                      <ModernInput label="Work Location" name="work_location" placeholder="Industrial Zone A" value={formData.work_location} onChange={handleChange} autoComplete="off" />
                    </div>
                    <div className="column-grid">
                      <ModernInput label="Full Name" name="full_name" placeholder="John Staff" value={formData.full_name} onChange={handleChange} autoComplete="off" />
                      <ModernInput label="Employee ID" name="employee_id" placeholder="EMP-001" value={formData.employee_id} onChange={handleChange} autoComplete="off" />
                    </div>
                    <div className="column-grid">
                      <ModernInput label="Email" name="email" type="email" placeholder="staff@oilcorp.com" value={formData.email} onChange={handleChange} autoComplete="off" />
                      <ModernInput label="Phone" name="phone_number" placeholder="+1 234 567 890" value={formData.phone_number} onChange={handleChange} autoComplete="off" />
                    </div>
                    <div className="column-grid">
                      <ModernSelect label="Department" name="department" options={[{value:'Collection',label:'Collection'},{value:'Processing',label:'Processing'},{value:'Admin',label:'Admin'}]} value={formData.department} onChange={handleChange} />
                      <ModernSelect label="Job Role" name="job_role" options={[{value:'Driver',label:'Driver'},{value:'Manager',label:'Manager'},{value:'Technician',label:'Technician'}]} value={formData.job_role} onChange={handleChange} />
                    </div>
                  </>
                )}

                {/* 5. MAIN REGISTRATION (DEFAULT) */}
                {!isFoodManagement && !isOilManagement && (
                  <>
                    <div className="column-grid">
                      <ModernInput 
                        label={role === 'DONOR' ? "Hotel Name" : "Organization Name"} 
                        name={role === 'DONOR' ? "hotel_name" : "org_name"} 
                        placeholder={role === 'DONOR' ? "Grand Royal" : "Social Care NGO"} 
                        value={role === 'DONOR' ? formData.hotel_name : formData.org_name} 
                        onChange={handleChange} 
                        autoComplete="off"
                      />
                      <ModernInput 
                        label={role === 'DONOR' ? "Owner Name" : "Contact Person"} 
                        name={role === 'DONOR' ? "owner_name" : "contact_person"} 
                        placeholder="John Doe" 
                        value={role === 'DONOR' ? formData.owner_name : formData.contact_person} 
                        onChange={handleChange} 
                        autoComplete="off"
                      />
                    </div>
                    <div className="column-grid">
                      <ModernInput label="Email" name="email" type="email" placeholder="john@example.com" value={formData.email} onChange={handleChange} autoComplete="off" />
                      <ModernInput label="Phone" name="phone_number" placeholder="+1 234 567 890" value={formData.phone_number} onChange={handleChange} autoComplete="off" />
                    </div>
                  </>
                )}

                {/* Common Password Fields */}
                <div className="column-grid">
                  <ModernPasswordInput label="Password" name="password" value={formData.password} onChange={handleChange} autoComplete="new-password" />
                  <ModernPasswordInput label="Confirm Password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} autoComplete="new-password" />
                </div>

                {(!isOilManagement || oilRole === 'OIL_INDUSTRY') && (
                  <div style={{ position: 'relative' }}>
                    <ModernInput label="Address" name="address" placeholder="123 Street, City, ZIP" value={formData.address} onChange={handleChange} autoComplete="off" />
                    {activeAddressField === 'address' && addressSuggestions.length > 0 && (
                      <div className="autocomplete-suggestions">
                        {addressSuggestions.map(suggestion => (
                          <div
                            key={suggestion.id}
                            className="autocomplete-suggestion"
                            onMouseDown={() => {
                              setFormData(prev => ({ ...prev, address: suggestion.label }));
                              setAddressSuggestions([]);
                            }}
                          >
                            <strong>{suggestion.label}</strong>
                            <small>{suggestion.subtitle}</small>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <button type="submit" className="btn btn-gradient" style={{ width: '100%', marginTop: '4px' }} disabled={loading}>
                  {loading ? 'Creating Account...' : 'Register Account'}
                </button>
              </>
            ) : (
              <>
                {renderOtpInputs()}
                {renderOtpFeedback()}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  {!canResend && <span style={{ color: '#9ca3af', fontSize: '0.9rem' }}>Resend in {resendTimer}s</span>}
                  {canResend && (
                    <button
                      type="button"
                      className="btn btn-danger"
                      style={{
                        width: 'auto',
                        padding: '8px 16px',
                        backgroundColor: '#dc2626',
                        borderColor: '#b91c1c',
                        color: '#fff',
                        marginLeft: 'auto'
                      }}
                      disabled={loading}
                      onClick={handleResendOtp}
                    >
                      Resend Code
                    </button>
                  )}
                </div>
                <button type="submit" className="btn btn-gradient" style={{ width: '100%' }} disabled={loading}>
                  {loading ? 'Verifying...' : 'Complete Registration'}
                </button>
              </>
            )}
          </form>
        )}

        {currentPage === 'forgot_password' && (
          <form onSubmit={step === 1 ? handleForgotPasswordSendOtp : handleResetPasswordSubmit} className="form-grid" autoComplete="off">
            {step === 1 ? (
              <>
                <ModernInput label="Email Address" name="email" type="email" placeholder="your@email.com" value={formData.email} onChange={handleChange} />
                <button type="submit" className="btn btn-gradient" style={{ width: '100%', marginTop: '8px' }} disabled={loading}>
                  {loading ? 'Sending...' : 'Send Reset Code'}
                </button>
              </>
            ) : (
              <>
                {renderOtpInputs()}
                {renderOtpFeedback()}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  {!canResend && <span style={{ color: '#9ca3af', fontSize: '0.9rem' }}>Resend in {resendTimer}s</span>}
                  {canResend && (
                    <button
                      type="button"
                      className="btn btn-danger"
                      style={{
                        width: 'auto',
                        padding: '8px 16px',
                        backgroundColor: '#dc2626',
                        borderColor: '#b91c1c',
                        color: '#fff',
                        marginLeft: 'auto'
                      }}
                      disabled={loading}
                      onClick={handleResendOtp}
                    >
                      Resend Code
                    </button>
                  )}
                </div>
                {!otpVerified ? (
                  <button type="button" className="btn btn-gradient" style={{ width: '100%' }} disabled={loading} onClick={handleVerifyResetOtp}>
                    {loading ? 'Verifying...' : 'Verify OTP'}
                  </button>
                ) : (
                  <>
                    <ModernPasswordInput label="New Password" name="password" value={formData.password} onChange={handleChange} />
                    <ModernPasswordInput label="Confirm New Password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} />
                    <button type="submit" className="btn btn-gradient" style={{ width: '100%', marginTop: '8px' }} disabled={loading}>
                      {loading ? 'Resetting...' : 'Reset Password'}
                    </button>
                  </>
                )}
                <button type="button" className="auth-link" onClick={() => { setStep(1); setOtpVerified(false); }} style={{ background: 'none', border: 'none', width: '100%', marginTop: '12px' }}>Go back</button>
              </>
            )}
          </form>
        )}

        {step === 1 && (
          <div className="auth-footer-text">
            {currentPage === 'login' ? (
              <>
                Don't have an account? <span className="auth-link" onClick={() => { setCurrentPage('register'); clearForm(); }}>Sign up free</span>
                <div style={{ marginTop: '8px' }}>
                  <span className="auth-link" style={{ fontWeight: 'normal', opacity: 0.8 }} onClick={() => { setCurrentPage('forgot_password'); clearForm(); }}>Forgot Password?</span>
                </div>
              </>
            ) : currentPage === 'register' ? (
              <>
                Already have an account? <span className="auth-link" onClick={() => { setCurrentPage('login'); clearForm(); }}>Login here</span>
                <div style={{ marginTop: '8px' }}>
                  <span className="auth-link" style={{ fontWeight: 'normal', opacity: 0.8 }} onClick={() => { setCurrentPage('forgot_password'); clearForm(); }}>Forgot Password?</span>
                </div>
              </>
            ) : (
              <span className="auth-link" onClick={() => { setCurrentPage('login'); clearForm(); }}>Back to Login</span>
            )}
          </div>
        )}
      </div>
      <ToastContainer theme="dark" />
    </div>
  );
};

export default Auth;

