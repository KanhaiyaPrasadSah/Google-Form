import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useState, useEffect } from 'react';
import './App.css';

// Your updated Version 3 URL from Google Apps Script
const PROXY_URL = 'https://script.google.com/macros/s/AKfycby-Td6_YLEAQCygPK349wSodzYn7KOhaQc0aa5fJTyxfOguYj4QV9b5UE9Urihw4gC7/exec';

const schema = yup.object({
  name: yup.string().trim().required('Name is required').min(2, 'Name must be at least 2 characters'),
  phone: yup.string().required('Phone is required').matches(/^[6-9]\d{9}$/, 'Phone must be 10 digits starting with 6-9'),
  address: yup.string().trim().required('Address is required').min(10, 'Address must be at least 10 characters'),
  gmail: yup.string().email('Valid email required').required('Email is required').trim(),
  guideName: yup.string().trim().required('Guide name is required').min(2, 'Guide name must be at least 2 characters')
});

function App() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [emailExists, setEmailExists] = useState(false);

  const { register, handleSubmit, reset, formState: { errors }, watch } = useForm({
    resolver: yupResolver(schema)
  });

  const watchedEmail = watch('gmail');

  // Real-time acknowledgment for email duplicate checking
  useEffect(() => {
    if (watchedEmail && yup.string().email().isValidSync(watchedEmail)) {
      const checkEmail = async () => {
        setCheckingEmail(true);
        try {
          // This calls the action='check' logic in your Apps Script
          const response = await fetch(`${PROXY_URL}?action=check&email=${encodeURIComponent(watchedEmail)}`);
          const result = await response.json();
          
          if (result.status === 'exists') {
            setEmailExists(true);
            setMessage({ text: '❌ Email already registered! Please use another.', type: 'error' });
          } else {
            setEmailExists(false);
            setMessage({ text: '', type: '' });
          }
        } catch (error) {
          console.error('Email check failed:', error);
        } finally {
          setCheckingEmail(false);
        }
      };
      
      const timeout = setTimeout(checkEmail, 800);
      return () => clearTimeout(timeout);
    }
  }, [watchedEmail]);

  const onSubmit = async (data) => {
    if (emailExists) return;

    setLoading(true);
    setMessage({ text: '⏳ Submitting registration...', type: 'info' });

    try {
      const params = new URLSearchParams();
      params.append('name', data.name.trim());
      params.append('phone', data.phone);
      params.append('address', data.address.trim());
      params.append('gmail', data.gmail.trim());
      params.append('guideName', data.guideName.trim());

      // This triggers the doPost(e) function in your script
      const response = await fetch(PROXY_URL, {
        method: 'POST',
        mode: 'cors', 
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: params.toString(),
      });

      const result = await response.json();
      
      if (result.status === 'success') {
        setMessage({ text: '🎉 Successfully Registered!', type: 'success' });
        reset();
        setEmailExists(false);
      } else {
        setMessage({ text: `❌ Registration Failed: ${result.message}`, type: 'error' });
      }
    } catch (error) {
      setMessage({ text: '❌ Network Error. Please ensure the Script is deployed for "Anyone".', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-wrapper">
      <div className="form-container">
        <h1 className="form-title">Registration</h1>
        <p className="form-subtitle">Fill all details to complete registration</p>
        
        {/* Acknowledgment Alert Box */}
        {message.text && (
          <div className={`acknowledgment-alert ${message.type}`}>
            {message.text}
          </div>
        )}
        
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="input-group">
            <label>Full Name</label>
            <input {...register('name')} placeholder="Enter full name" />
            {errors.name && <span className="error-text">{errors.name.message}</span>}
          </div>

          <div className="input-group">
            <label>Phone Number</label>
            <input {...register('phone')} type="tel" placeholder="10-digit mobile number" />
            {errors.phone && <span className="error-text">{errors.phone.message}</span>}
          </div>

          <div className="input-group">
            <label>Complete Address</label>
            <textarea {...register('address')} placeholder="Enter full address" rows="3" />
            {errors.address && <span className="error-text">{errors.address.message}</span>}
          </div>

          <div className="input-group">
            <label>Gmail Address</label>
            <input {...register('gmail')} type="email" placeholder="example@gmail.com" />
            {errors.gmail && <span className="error-text">{errors.gmail.message}</span>}
            {checkingEmail && <span className="status-text">🔍 Checking availability...</span>}
          </div>

          <div className="input-group">
            <label>Guide Name</label>
            <input {...register('guideName')} placeholder="Who is your guide?" />
            {errors.guideName && <span className="error-text">{errors.guideName.message}</span>}
          </div>

          {/* High-visibility Button */}
          <button 
            type="submit" 
            disabled={loading || checkingEmail || emailExists}
            className="submit-btn"
          >
            {loading ? 'Processing...' : 'Complete Registration'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default App;