import React, { useState } from 'react'
import {
  Lock, UserRound, Eye, EyeOff, RefreshCw,
  ArrowRight, AlertTriangle, ShoppingCart,
  Package, BarChart3, Users, Settings
} from 'lucide-react'
import { useAppStore } from '../../store/appStore'
import { authApi } from '../../api/authApi'
import loginBgImage from '../../assets/nexzt-login-bg.jpg'
import nexztBrandWhite from '../../assets/nexzt-brand-white.png'
import nexztStackedLogo from '../../assets/nexzt-logo-stacked.png'

import { Shop } from '../../types/shop'


export const KATUGASTOTA_SHOP: Shop = {
  id: 'b0000000-0000-0000-0000-000000000001',
  tenant_id: 'a0000000-0000-0000-0000-000000000001',
  name: 'Wasana Cake - Katugastota',
  branch_code: 'B1',
  address: 'Horana Wasana Bakers Galagedara Road Katugastota',
  phone: '071-1172201',
  email: 'wasana@cakes.lk',
  currency: 'LKR',
  is_active: true
}

export const POOJAPITIYA_SHOP: Shop = {
  id: 'b0000000-0000-0000-0000-000000000002',
  tenant_id: 'a0000000-0000-0000-0000-000000000001',
  name: 'Wasana Cake - Poojapitiya',
  branch_code: 'B2',
  address: 'Wasana Cake, Poojapitiya Road, Poojapitiya',
  phone: '071-1172201',
  email: 'poojapitiya@wasanacake.com',
  currency: 'LKR',
  is_active: true
}

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({})
  const [isLoading, setIsLoading] = useState(false)
  const [emailFocused, setEmailFocused] = useState(false)
  const [passFocused, setPassFocused] = useState(false)

  const currentTerminalId = useAppStore((state) => state.currentTerminalId)
  const setUser = useAppStore((state) => state.setUser)
  const setShop = useAppStore((state) => state.setShop)

  const completeLogin = (result: any) => {
    if (!result?.success || !result.user) throw new Error(result?.message || 'Login failed.')
    const user = result.user
    const shopId = user.shop_id || user.shopId
    if (result.shop) setShop(result.shop)
    else if (shopId === POOJAPITIYA_SHOP.id) setShop(POOJAPITIYA_SHOP)
    else if (shopId === KATUGASTOTA_SHOP.id) setShop(KATUGASTOTA_SHOP)
    setUser({ ...user, shop_id: shopId, shopId })
  }

  // Password login handler
  const handleCredentialsLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setError(null)
    const cleanEmail = email.trim().toLowerCase()
    const cleanPassword = password

    if (!cleanEmail) {
      setFieldErrors({ email: 'Username is required' })
      return
    }
    if (!cleanPassword) {
      setFieldErrors({ password: 'Password is required' })
      return
    }

    setIsLoading(true)
    try {
      const result = window.electronAPI
        ? await window.electronAPI.loginEmail({ email: cleanEmail, password: cleanPassword })
        : await authApi.login({ username: cleanEmail, password: cleanPassword })
      completeLogin(result)
    } catch (err: any) {
      setError(err.message || 'System authentication error')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20%, 60% { transform: translateX(-6px); }
          40%, 80% { transform: translateX(6px); }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes softGlow {
          0%, 100% { opacity: 0.45; transform: scale(1); }
          50% { opacity: 0.75; transform: scale(1.06); }
        }

        /* Fullscreen 16:9 Screen-Fit Container */
        .nx-login-viewport {
          height: 100vh;
          width: 100vw;
          overflow: hidden;
          margin: 0;
          padding: 0;
          display: flex;
          position: relative;
          background-color: #080e14;
          background-image: 
            linear-gradient(to right, rgba(8, 14, 20, 0.90) 0%, rgba(8, 14, 20, 0.72) 42%, rgba(8, 14, 20, 0.45) 60%, rgba(8, 14, 20, 0.88) 100%),
            url(${loginBgImage});
          background-position: center center;
          background-size: cover;
          background-repeat: no-repeat;
          font-family: 'Poppins', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          box-sizing: border-box;
        }

        /* Left Side: Native Crisp Typography & Brand Content */
        .nx-left-content {
          flex: 1;
          height: 100vh;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 38px 48px 32px 54px;
          box-sizing: border-box;
          z-index: 5;
          position: relative;
          overflow: hidden;
        }

        .nx-hero-top {
          display: flex;
          flex-direction: column;
        }

        .nx-hero-brand-logo {
          height: 38px;
          width: auto;
          max-width: 180px;
          object-fit: contain;
          margin-bottom: 22px;
          display: block;
        }

        .nx-system-tag {
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.22em;
          color: rgba(255, 255, 255, 0.75);
          text-transform: uppercase;
          display: inline-block;
          margin-bottom: 8px;
          position: relative;
          width: fit-content;
        }

        .nx-system-tag::after {
          content: '';
          position: absolute;
          left: 0;
          bottom: -4px;
          width: 32px;
          height: 2px;
          background: #22c55e;
          border-radius: 2px;
        }

        .nx-hero-headline {
          font-size: clamp(32px, 3.8vw, 50px);
          font-weight: 800;
          line-height: 1.12;
          color: #ffffff;
          margin: 12px 0 10px 0;
          letter-spacing: -0.025em;
        }

        .nx-green-text {
          color: #22c55e;
        }

        .nx-hero-subtext {
          font-size: 13.5px;
          line-height: 1.5;
          color: rgba(255, 255, 255, 0.70);
          max-width: 440px;
          margin: 0 0 24px 0;
        }

        /* Feature Bullet List */
        .nx-features-list {
          display: flex;
          flex-direction: column;
          gap: 13px;
        }

        .nx-feature-item {
          display: flex;
          align-items: center;
          gap: 14px;
          font-size: 13.5px;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.92);
        }

        .nx-feature-icon-badge {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          background: rgba(22, 163, 74, 0.24);
          border: 1px solid rgba(34, 197, 94, 0.45);
          display: flex;
          align-items: center;
          justify-content: center;
          color: #22c55e;
          flex-shrink: 0;
          box-shadow: 0 2px 8px rgba(34, 197, 94, 0.2);
        }

        /* Bottom Left Tagline */
        .nx-hero-bottom-tag {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 12px;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.65);
          letter-spacing: 0.05em;
        }

        .nx-hero-bottom-tag::before {
          content: '';
          width: 22px;
          height: 2.5px;
          background: #22c55e;
          border-radius: 2px;
        }

        /* Right Side: Container for White Card */
        .nx-right-content {
          width: 460px;
          flex-shrink: 0;
          height: 100vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 20px 38px 30px;
          box-sizing: border-box;
          position: relative;
          z-index: 10;
        }

        .nx-version-indicator {
          position: absolute;
          top: 18px;
          right: 28px;
          font-size: 11.5px;
          font-weight: 500;
          color: rgba(255, 255, 255, 0.45);
          letter-spacing: 0.04em;
        }

        /* Ambient Corner Glow */
        .nx-ambient-glow-corner {
          position: absolute;
          bottom: -60px;
          right: -60px;
          width: 340px;
          height: 340px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(22, 163, 74, 0.38) 0%, rgba(34, 197, 94, 0.12) 50%, transparent 70%);
          filter: blur(55px);
          pointer-events: none;
          z-index: 1;
          animation: softGlow 10s ease-in-out infinite;
        }

        /* White Floating Login Card (Mockup Match) */
        .nx-login-card {
          width: 100%;
          max-width: 380px;
          background: #ffffff;
          border-radius: 26px;
          box-shadow: 
            0 25px 60px -12px rgba(0, 0, 0, 0.55),
            0 0 0 1px rgba(255, 255, 255, 0.12);
          padding: 24px 26px 20px;
          box-sizing: border-box;
          position: relative;
          z-index: 10;
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        /* Stacked Logo on Card */
        .nx-card-logo-box {
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 8px;
        }

        .nx-card-logo-img {
          height: 64px;
          width: auto;
          object-fit: contain;
          display: block;
        }

        .nx-card-title {
          font-size: 24px;
          font-weight: 800;
          color: #0f172a;
          margin: 0 0 3px 0;
          letter-spacing: -0.02em;
          text-align: center;
        }

        .nx-card-subtitle {
          font-size: 12px;
          color: #64748b;
          margin: 0 0 16px 0;
          text-align: center;
        }

        /* Error Notice */
        .nx-error-box {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 12px;
          border-radius: 10px;
          background: #fef2f2;
          border: 1px solid #fecaca;
          color: #dc2626;
          font-size: 11.5px;
          font-weight: 500;
          margin-bottom: 14px;
          animation: shake 0.4s ease;
          box-sizing: border-box;
        }

        /* Inputs */
        .nx-input-container {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 11px;
          margin-bottom: 12px;
        }

        .nx-mockup-input-pill {
          display: flex;
          align-items: center;
          width: 100%;
          height: 46px;
          background: #f8fafc;
          border: 1.5px solid #e2e8f0;
          border-radius: 12px;
          padding: 0 15px;
          box-sizing: border-box;
          transition: all 0.2s ease;
        }

        .nx-mockup-input-pill.focused {
          background: #ffffff;
          border-color: #0d7a46;
          box-shadow: 0 0 0 3px rgba(13, 122, 70, 0.15);
        }

        .nx-mockup-input-pill.error {
          border-color: #ef4444;
          background: #fff5f5;
        }

        .nx-input-native {
          flex: 1;
          height: 100%;
          border: none;
          background: transparent;
          outline: none;
          font-size: 13.5px;
          font-family: inherit;
          color: #0f172a;
        }

        .nx-input-native::placeholder {
          color: #94a3b8;
          font-weight: 400;
        }

        .nx-icon-btn {
          background: none;
          border: none;
          padding: 4px;
          cursor: pointer;
          color: #64748b;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .nx-icon-btn:hover {
          color: #0d7a46;
        }

        /* Options Row */
        .nx-options-row {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 12px;
          color: #475569;
          margin-bottom: 15px;
        }

        .nx-remember-label {
          display: flex;
          align-items: center;
          gap: 7px;
          cursor: pointer;
          user-select: none;
        }

        .nx-checkbox {
          width: 16px;
          height: 16px;
          accent-color: #0d7a46;
          cursor: pointer;
        }

        .nx-forgot-link {
          color: #0d7a46;
          font-weight: 600;
          text-decoration: none;
          cursor: pointer;
          transition: color 0.15s ease;
        }

        .nx-forgot-link:hover {
          color: #05502c;
          text-decoration: underline;
        }

        /* Primary Green Button */
        .nx-main-btn {
          width: 100%;
          height: 46px;
          background: #0d7a46;
          border: none;
          outline: none;
          border-radius: 12px;
          color: #ffffff;
          font-size: 14px;
          font-weight: 600;
          font-family: inherit;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          transition: all 0.2s ease;
          box-shadow: 0 4px 14px rgba(13, 122, 70, 0.35);
        }

        .nx-main-btn:hover:not(:disabled) {
          background: #096036;
          transform: translateY(-1px);
          box-shadow: 0 6px 18px rgba(13, 122, 70, 0.45);
        }

        .nx-main-btn:active:not(:disabled) {
          transform: translateY(0);
        }

        .nx-main-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        /* Divider */
        .nx-or-divider {
          width: 100%;
          display: flex;
          align-items: center;
          margin: 12px 0;
          color: #94a3b8;
          font-size: 11.5px;
        }

        .nx-or-divider::before,
        .nx-or-divider::after {
          content: '';
          flex: 1;
          height: 1px;
          background: #e2e8f0;
        }

        .nx-or-divider span {
          padding: 0 10px;
        }

        /* Card Footer */
        .nx-card-footer-text {
          margin-top: 16px;
          font-size: 11.5px;
          color: #64748b;
          text-align: center;
        }

        .nx-admin-contact {
          color: #0d7a46;
          font-weight: 600;
          cursor: pointer;
        }

        .nx-admin-contact:hover {
          text-decoration: underline;
        }

        /* Bottom Industry Tags in Right Panel */
        .nx-bottom-industries {
          position: absolute;
          bottom: 16px;
          font-size: 10px;
          letter-spacing: 0.14em;
          color: rgba(255, 255, 255, 0.45);
          font-weight: 600;
          text-align: center;
          text-transform: uppercase;
        }

        /* Responsive Layout */
        @media (max-width: 960px) {
          .nx-login-viewport {
            flex-direction: column;
            overflow-y: auto;
            height: auto;
            min-height: 100vh;
          }
          .nx-left-content {
            height: auto;
            padding: 32px 24px;
          }
          .nx-right-content {
            width: 100%;
            height: auto;
            padding: 32px 20px;
          }
          .nx-bottom-industries {
            position: relative;
            bottom: auto;
            margin-top: 20px;
          }
        }
      `}</style>

      <div className="nx-login-viewport">
        {/* Left Side: Native Crisp Typography & Brand Features */}
        <div className="nx-left-content">
          <div className="nx-hero-top">
            {/* Top-Left Horizontal Logo (Image 3) */}
            <img
              src={nexztBrandWhite}
              alt="NEXZT - Think Next. Grow Now"
              className="nx-hero-brand-logo"
            />

            <span className="nx-system-tag">POS SYSTEM</span>

            <h1 className="nx-hero-headline">
              Smart POS<br />
              for a Bigger <span className="nx-green-text">Tomorrow</span>
            </h1>

            <p className="nx-hero-subtext">
              Manage sales, inventory, customers and more — all in one simple system.
            </p>

            {/* Feature List */}
            <div className="nx-features-list">
              <div className="nx-feature-item">
                <span className="nx-feature-icon-badge"><ShoppingCart size={17} /></span>
                <span>Fast Billing</span>
              </div>
              <div className="nx-feature-item">
                <span className="nx-feature-icon-badge"><Package size={17} /></span>
                <span>Inventory Management</span>
              </div>
              <div className="nx-feature-item">
                <span className="nx-feature-icon-badge"><BarChart3 size={17} /></span>
                <span>Sales Reports</span>
              </div>
              <div className="nx-feature-item">
                <span className="nx-feature-icon-badge"><Users size={17} /></span>
                <span>User Management</span>
              </div>
              <div className="nx-feature-item">
                <span className="nx-feature-icon-badge"><Settings size={17} /></span>
                <span>Flexible Settings</span>
              </div>
            </div>
          </div>

          {/* Bottom Left Slogan */}
          <div className="nx-hero-bottom-tag">
            Think Next. Grow Now
          </div>
        </div>

        {/* Right Side: Clean White Login Card */}
        <div className="nx-right-content">
          <div className="nx-version-indicator">v1.0.0</div>

          {/* Ambient Glow */}
          <div className="nx-ambient-glow-corner" />

          {/* Login Card */}
          <div className="nx-login-card">
            {/* Vertical Stacked Logo (Image 2) */}
            <div className="nx-card-logo-box">
              <img
                src={nexztStackedLogo}
                alt="NEXZT"
                className="nx-card-logo-img"
              />
            </div>

            {/* Title & Subtitle */}
            <h2 className="nx-card-title">Welcome Back!</h2>
            <p className="nx-card-subtitle">
              Log in to your NEXZT POS account • Terminal #{currentTerminalId || '01'}
            </p>

            {/* Error Message */}
            {error && (
              <div className="nx-error-box">
                <AlertTriangle size={14} style={{ flexShrink: 0 }} />
                <span>{error}</span>
              </div>
            )}

            {/* Password Login Mode */}
            <form onSubmit={handleCredentialsLogin} style={{ width: '100%' }}>
                <div className="nx-input-container">
                  {/* Email or Username */}
                  <div className={`nx-mockup-input-pill ${emailFocused ? 'focused' : ''} ${fieldErrors.email ? 'error' : ''}`}>
                    <UserRound size={16} color={emailFocused ? '#0d7a46' : '#94a3b8'} style={{ marginRight: 12, flexShrink: 0 }} />
                    <input
                      type="text"
                      className="nx-input-native"
                      placeholder="Username"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }))
                      }}
                      onFocus={() => setEmailFocused(true)}
                      onBlur={() => setEmailFocused(false)}
                      autoComplete="username"
                      disabled={isLoading}
                    />
                  </div>

                  {/* Password */}
                  <div className={`nx-mockup-input-pill ${passFocused ? 'focused' : ''} ${fieldErrors.password ? 'error' : ''}`}>
                    <Lock size={16} color={password.length > 0 || passFocused ? '#0d7a46' : '#94a3b8'} style={{ marginRight: 12, flexShrink: 0 }} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="nx-input-native"
                      placeholder="Password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value)
                        if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }))
                      }}
                      onFocus={() => setPassFocused(true)}
                      onBlur={() => setPassFocused(false)}
                      autoComplete="current-password"
                      disabled={isLoading}
                    />
                    <button
                      type="button"
                      className="nx-icon-btn"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {/* Remember Me & Forgot Password Row */}
                <div className="nx-options-row">
                  <label className="nx-remember-label">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="nx-checkbox"
                    />
                    <span>Remember me</span>
                  </label>
                </div>

                {/* Primary Log In Button */}
                <button type="submit" className="nx-main-btn" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <RefreshCw size={15} style={{ animation: 'spin 0.8s linear infinite' }} />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <span>Log In</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>

              </form>

            {/* Card Footer */}
            <div className="nx-card-footer-text">
              New to NEXZT?{' '}
              <span
                className="nx-admin-contact"
                onClick={() => setError('Please contact Store Administrator to register your operator account.')}
              >
                Contact Administrator
              </span>
            </div>
          </div>

          {/* Industry Tags */}
          <div className="nx-bottom-industries">
            RETAIL &nbsp;|&nbsp; RESTAURANT &nbsp;|&nbsp; GROCERY &nbsp;|&nbsp; AND MORE
          </div>
        </div>
      </div>
    </>
  )
}

export default LoginPage
