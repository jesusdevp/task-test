'use client';

import { useState, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/hooks/store';
import { loginAsync } from '@/store/slices/authSlice';
import { useRouter } from 'next/navigation';
import styled, { keyframes, css } from 'styled-components';
import { randomDelay } from '@/services/authService';

type Mode = 'login' | 'register';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { isAuthenticated, initialized } = useAppSelector((state) => state.auth);

  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<'google' | 'facebook' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);

  useEffect(() => {
    if (!initialized) return;
    if (isAuthenticated) router.replace('/tasks');
  }, [isAuthenticated, initialized, router]);

  if (!initialized) return null;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setError(null);
    setSuccessMsg(null);
    setShowPassword(false);
    setShowConfirm(false);
    setEmailTouched(false);
    setPasswordTouched(false);
  };

  const switchMode = (newMode: Mode) => {
    setMode(newMode);
    resetForm();
  };

  const emailError = emailTouched && email && !EMAIL_REGEX.test(email)
    ? 'Ingresa un correo electrónico válido'
    : null;

  const passwordError = passwordTouched && mode === 'register' && password && password.length < 6
    ? 'La contraseña debe tener al menos 6 caracteres'
    : null;

  const isFormValid = mode === 'login'
    ? EMAIL_REGEX.test(email) && password.length > 0
    : EMAIL_REGEX.test(email) && password.length >= 6 && confirmPassword === password;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailTouched(true);
    setPasswordTouched(true);
    if (!isFormValid) return;
    setLoading(true);
    setError(null);
    try {
      await dispatch(loginAsync({ email, password })).unwrap();
      router.replace('/tasks');
    } catch (err: any) {
      setError(err.message || 'Credenciales incorrectas. Verifica tu email y contraseña.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailTouched(true);
    setPasswordTouched(true);
    if (!isFormValid) {
      if (password !== confirmPassword) setError('Las contraseñas no coinciden.');
      return;
    }
    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const response = await fetch('https://reqres.in/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (response.ok && data.token) {
        setSuccessMsg('¡Cuenta creada! Ahora puedes iniciar sesión.');
        setTimeout(() => switchMode('login'), 2000);
      } else {
        setError(
          data.error?.includes('defined users')
            ? 'Email no disponible para registro demo. Usa: eve.holt@reqres.in'
            : data.error || 'No se pudo crear la cuenta.'
        );
      }
    } catch {
      setError('Error de conexión. Verifica tu internet.');
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = async (provider: 'google' | 'facebook') => {
    setSocialLoading(provider);
    setError(null);
    showToast(`Conectando con ${provider === 'google' ? 'Google' : 'Facebook'}...`);
    await randomDelay(800, 2500);
    try {
      await dispatch(loginAsync({ email: 'eve.holt@reqres.in', password: 'cityslicka' })).unwrap();
      router.replace('/tasks');
    } catch {
      setError('Error al conectar. Usa email y contraseña.');
      setSocialLoading(null);
    }
  };

  const isLogin = mode === 'login';

  return (
    <PageWrapper>
      {toast && <Toast>{toast}</Toast>}

      <TopLogo>Taskly</TopLogo>

      <CenterArea>
        <MainGrid>
          <FormPanel>
            <FormHeader>
              <WelcomeText>Bienvenido</WelcomeText>
              <FormTitle>{isLogin ? 'Inicia sesión' : 'Crea tu cuenta'}</FormTitle>
            </FormHeader>

            {isLogin && (
              <>
                <SocialButtons>
                  <SocialBtn type="button" onClick={() => handleSocialLogin('google')} disabled={loading || !!socialLoading}>
                    {socialLoading === 'google' ? <Spinner /> : <GoogleIcon />}
                    Continuar con Google
                  </SocialBtn>
                  <SocialBtn type="button" onClick={() => handleSocialLogin('facebook')} disabled={loading || !!socialLoading}>
                    {socialLoading === 'facebook' ? <Spinner /> : <FacebookIcon />}
                    Continuar con Facebook
                  </SocialBtn>
                </SocialButtons>
                <Divider>
                  <DividerLine />
                  <DividerLabel>o continúa con email</DividerLabel>
                  <DividerLine />
                </Divider>
              </>
            )}

            <form onSubmit={isLogin ? handleLogin : handleRegister} noValidate>
              <FieldGroup>
                <Field>
                  <FloatingField $hasError={!!emailError}>
                    <FloatingInput
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => { setEmail(e.target.value); setError(null); }}
                      onBlur={() => setEmailTouched(true)}
                      placeholder=" "
                      required
                      disabled={loading || !!socialLoading}
                      autoComplete="email"
                      $hasError={!!emailError}
                    />
                    <FloatingLabel htmlFor="email">Correo electrónico</FloatingLabel>
                    {email && EMAIL_REGEX.test(email) && (
                      <InputIcon $color="#16a34a">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </InputIcon>
                    )}
                  </FloatingField>
                  {emailError && <FieldError>{emailError}</FieldError>}
                </Field>

                <Field>
                  <FloatingField $hasError={!!passwordError}>
                    <FloatingInput
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => { setPassword(e.target.value); setError(null); }}
                      onBlur={() => setPasswordTouched(true)}
                      placeholder=" "
                      required
                      disabled={loading || !!socialLoading}
                      autoComplete={isLogin ? 'current-password' : 'new-password'}
                      $hasError={!!passwordError}
                    />
                    <FloatingLabel htmlFor="password">Contraseña</FloatingLabel>
                    <ToggleBtn type="button" onClick={() => setShowPassword(!showPassword)} tabIndex={-1}>
                      {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                    </ToggleBtn>
                  </FloatingField>
                  {passwordError && <FieldError>{passwordError}</FieldError>}
                  {!isLogin && password && (
                    <PasswordStrength value={password} />
                  )}
                </Field>

                {!isLogin && (
                  <Field>
                    <FloatingField $hasError={confirmPassword.length > 0 && confirmPassword !== password}>
                      <FloatingInput
                        id="confirmPassword"
                        type={showConfirm ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => { setConfirmPassword(e.target.value); setError(null); }}
                        placeholder=" "
                        required
                        disabled={loading}
                        autoComplete="new-password"
                        $hasError={confirmPassword.length > 0 && confirmPassword !== password}
                      />
                      <FloatingLabel htmlFor="confirmPassword">Confirmar contraseña</FloatingLabel>
                      <ToggleBtn type="button" onClick={() => setShowConfirm(!showConfirm)} tabIndex={-1}>
                        {showConfirm ? <EyeOffIcon /> : <EyeIcon />}
                      </ToggleBtn>
                    </FloatingField>
                    {confirmPassword.length > 0 && confirmPassword !== password && (
                      <FieldError>Las contraseñas no coinciden</FieldError>
                    )}
                  </Field>
                )}
              </FieldGroup>

              {error && (
                <FeedbackMsg $type="error">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0, marginTop: 1 }}>
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  {error}
                </FeedbackMsg>
              )}
              {successMsg && (
                <FeedbackMsg $type="success">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ flexShrink: 0 }}>
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  {successMsg}
                </FeedbackMsg>
              )}

              {isLogin && (
                <DemoCredentials>
                  <DemoTitle>Usuarios de prueba:</DemoTitle>
                  <DemoItem onClick={() => { setEmail('eve.holt@reqres.in'); setPassword('cityslicka'); }}>
                    eve.holt@reqres.in / cityslicka
                  </DemoItem>
                  <DemoItem onClick={() => { setEmail('charles.morris@reqres.in'); setPassword('pistol'); }}>
                    charles.morris@reqres.in / pistol
                  </DemoItem>
                </DemoCredentials>
              )}

              <SubmitBtn type="submit" disabled={loading || !!socialLoading}>
                {loading ? <Spinner $light /> : isLogin ? 'Iniciar sesión' : 'Crear cuenta'}
              </SubmitBtn>
            </form>

            {!isLogin && (
              <RegisterNote>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0, marginTop: 1 }}>
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                Solo emails registrados en ReqRes funcionan.
                Demo: <strong>eve.holt@reqres.in</strong>
              </RegisterNote>
            )}

            <ModeFooter>
              <FooterText>{isLogin ? 'No tengo una cuenta' : '¿Ya tienes cuenta?'}</FooterText>
              <ModeBtn type="button" onClick={() => switchMode(isLogin ? 'register' : 'login')}>
                {isLogin ? 'Crear una cuenta' : 'Inicia sesión'}
              </ModeBtn>
            </ModeFooter>
          </FormPanel>

          <IllustrationPanel>
            <ModernIllustration />
          </IllustrationPanel>
        </MainGrid>
      </CenterArea>

      <PageFooter>
        <FooterCopy>© 2026 Copyright, Todos los derechos reservados</FooterCopy>
        <SocialLinks>
          <SocialLink href="#" aria-label="X">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.747l7.73-8.835L1.254 2.25H8.08l4.259 5.63 5.905-5.63zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
          </SocialLink>
          <SocialLink href="#" aria-label="Facebook">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>
          </SocialLink>
          <SocialLink href="#" aria-label="Instagram">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" /></svg>
          </SocialLink>
          <SocialLink href="#" aria-label="LinkedIn">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" /></svg>
          </SocialLink>
        </SocialLinks>
      </PageFooter>
    </PageWrapper>
  );
}

function PasswordStrength({ value }: { value: string }) {
  const score = [
    value.length >= 8,
    /[A-Z]/.test(value),
    /[0-9]/.test(value),
    /[^a-zA-Z0-9]/.test(value),
  ].filter(Boolean).length;

  const labels = ['', 'Débil', 'Regular', 'Buena', 'Fuerte'];
  const colors = ['', '#ef4444', '#f97316', '#eab308', '#16a34a'];

  return (
    <StrengthWrapper>
      <StrengthBars>
        {[1, 2, 3, 4].map((i) => (
          <StrengthBar key={i} $active={score >= i} $color={colors[score]} />
        ))}
      </StrengthBars>
      {score > 0 && <StrengthLabel $color={colors[score]}>{labels[score]}</StrengthLabel>}
    </StrengthWrapper>
  );
}

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
);

const FacebookIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="#1877F2" style={{ flexShrink: 0 }}>
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
  </svg>
);

const EyeIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeOffIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
    <line x1="1" y1="1" x2="23" y2="23" />
  </svg>
);

const float1 = keyframes`
  0%, 100% { transform: translateY(0px) rotate(0deg); }
  50% { transform: translateY(-12px) rotate(1deg); }
`;

const float2 = keyframes`
  0%, 100% { transform: translateY(0px) rotate(0deg); }
  50% { transform: translateY(-8px) rotate(-1.5deg); }
`;

const float3 = keyframes`
  0%, 100% { transform: translateX(-50%) translateY(0px); }
  50% { transform: translateX(-50%) translateY(-6px); }
`;

const pulse = keyframes`
  0%, 100% { opacity: 0.6; }
  50% { opacity: 1; }
`;

const ModernIllustration = () => (
  <IllustrationWrapper>
    <FloatCard1>
      <CardInner>
        <CardDot $color="#22c55e" />
        <CardLines>
          <CardLine $w="70%" />
          <CardLine $w="50%" />
        </CardLines>
        <CardCheck>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="3">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </CardCheck>
      </CardInner>
    </FloatCard1>

    <FloatCard2>
      <CardInner>
        <CardDot $color="#3b82f6" />
        <CardLines>
          <CardLine $w="60%" />
          <CardLine $w="80%" />
        </CardLines>
        <ProgressBar>
          <ProgressFill $pct="65%" />
        </ProgressBar>
      </CardInner>
    </FloatCard2>

    <FloatCard3>
      <CardInner>
        <CardDot $color="#f97316" />
        <CardLines>
          <CardLine $w="75%" />
          <CardLine $w="45%" />
        </CardLines>
        <AvatarRow>
          <MiniAvatar $bg="#dbeafe" />
          <MiniAvatar $bg="#fce7f3" />
          <MiniAvatar $bg="#dcfce7" />
        </AvatarRow>
      </CardInner>
    </FloatCard3>

    <CenterOrb />
    <OrbitRing />

    <FloatDot1 />
    <FloatDot2 />
    <FloatDot3 />

    <ConnectLine1 />
    <ConnectLine2 />

    <BottomBadge>
      <BadgeDot />
      <span>3 tareas completadas hoy</span>
    </BottomBadge>
  </IllustrationWrapper>
);

const spin = keyframes`to { transform: rotate(360deg); }`;
const toastIn = keyframes`
  from { opacity: 0; transform: translateX(-50%) translateY(-8px); }
  to { opacity: 1; transform: translateX(-50%) translateY(0); }
`;

const PageWrapper = styled.div`
  min-height: 100vh;
  background: #e4ecf4;
  display: flex;
  flex-direction: column;

  @media (min-width: 768px) {
    height: 100vh;
    overflow: hidden;
  }
`;


const Toast = styled.div`
  position: fixed;
  top: 1.25rem;
  left: 50%;
  transform: translateX(-50%);
  background: #1e293b;
  color: white;
  padding: 10px 20px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  z-index: 200;
  animation: ${toastIn} 0.2s ease;
  white-space: nowrap;
  box-shadow: 0 4px 16px rgba(0,0,0,0.15);
`;

const TopLogo = styled.div`
  font-size: 2rem;
  font-weight: 900;
  color: #2563eb;
  letter-spacing: -1px;
  font-style: italic;
  text-align: center;
  padding: 1.25rem 1rem 0.75rem;
  flex-shrink: 0;

  @media (min-width: 768px) {
    padding: 1.5rem 1rem 0.75rem;
    font-size: 2.25rem;
  }
`;

const CenterArea = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 0;
  padding: 0 1rem 1.5rem;

  @media (min-width: 768px) {
    padding: 0 1.5rem 2rem;
    justify-content: center;
  }
`;

const MainGrid = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;

  @media (min-width: 768px) {
    flex-direction: row;
    max-width: 1000px;
    border-radius: 20px;
    overflow: hidden;
    box-shadow: 0 8px 48px rgba(0,0,0,0.09);
    isolation: isolate;
    flex: 1;
    min-height: 0;
  }
`;

const FormPanel = styled.div`
  background: #ffffff;
  padding: 2rem 1.5rem;
  width: 100%;
  overflow-y: auto;
  margin-bottom: 1rem;

  @media (min-width: 768px) {
    width: 420px;
    flex-shrink: 0;
    padding: 2.25rem 2.5rem;
    margin-bottom: 0;
    border-radius: 20px 0 0 20px;
    box-shadow: none;
  }
`;

const IllustrationPanel = styled.div`
  display: none;
  background: linear-gradient(145deg, #dce8f5 0%, #c8d8ec 100%);
  flex: 1;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  border-radius: 0 20px 20px 0;
  position: relative;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background:
      radial-gradient(ellipse at 30% 50%, rgba(37,99,235,0.07) 0%, transparent 70%),
      radial-gradient(ellipse at 80% 20%, rgba(99,102,241,0.05) 0%, transparent 60%);
    pointer-events: none;
  }

  @media (min-width: 768px) {
    display: flex;
  }
`;

const FormHeader = styled.div`
  margin-bottom: 1.5rem;
`;

const WelcomeText = styled.p`
  font-size: 13px;
  color: #94a3b8;
  margin: 0 0 4px;
`;

const FormTitle = styled.h1`
  font-size: 1.6rem;
  font-weight: 800;
  color: #0f172a;
  margin: 0;
  letter-spacing: -0.5px;
`;

const SocialButtons = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 1.25rem;
`;

const SocialBtn = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  height: 44px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  color: #334155;
  cursor: pointer;
  transition: all 0.15s ease;
  &:hover:not(:disabled) {
    background: #f8fafc;
    border-color: #cbd5e1;
    box-shadow: 0 2px 8px rgba(0,0,0,0.06);
    transform: translateY(-1px);
  }
  &:active:not(:disabled) { transform: translateY(0); }
  &:disabled { opacity: 0.6; cursor: not-allowed; }
`;

const Divider = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 1.25rem;
`;

const DividerLine = styled.div`
  flex: 1;
  height: 1px;
  background: #e9ecef;
`;

const DividerLabel = styled.span`
  font-size: 12px;
  color: #94a3b8;
  white-space: nowrap;
`;

const FieldGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 1rem;
`;

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 10px;
`;

const FloatingField = styled.div<{ $hasError?: boolean }>`
  position: relative;
  border-radius: 10px;
  transition: box-shadow 0.15s;
  ${({ $hasError }) => $hasError && css`
    & input { border-color: #ef4444 !important; }
  `}
`;

const FloatingInput = styled.input<{ $hasError?: boolean }>`
  width: 100%;
  height: 52px;
  padding: 18px 42px 6px 14px;
  border: 1.5px solid ${({ $hasError }) => $hasError ? '#ef4444' : '#e2e8f0'};
  border-radius: 10px;
  font-size: 14px;
  color: #0f172a;
  background: ${({ $hasError }) => $hasError ? '#fff5f5' : '#f8fafc'};
  outline: none;
  box-sizing: border-box;
  transition: border-color 0.15s, background 0.15s, box-shadow 0.15s;

  &::placeholder { color: transparent; }

  &:focus {
    border-color: ${({ $hasError }) => $hasError ? '#ef4444' : '#2563eb'};
    background: #ffffff;
    box-shadow: 0 0 0 3px ${({ $hasError }) => $hasError ? 'rgba(239,68,68,0.08)' : 'rgba(37,99,235,0.08)'};
  }

  &:focus ~ label,
  &:not(:placeholder-shown) ~ label {
    transform: translateY(-10px) scale(0.8);
    color: #64748b;
  }
  &:focus ~ label {
    color: ${({ $hasError }) => $hasError ? '#ef4444' : '#2563eb'};
  }
  &:disabled { opacity: 0.55; cursor: not-allowed; }
`;

const FloatingLabel = styled.label`
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 14px;
  color: #94a3b8;
  pointer-events: none;
  transform-origin: left top;
  transition: transform 0.15s ease, color 0.15s ease;
`;

const InputIcon = styled.div<{ $color: string }>`
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: ${({ $color }) => $color};
  display: flex;
  align-items: center;
`;

const ToggleBtn = styled.button`
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  color: #94a3b8;
  cursor: pointer;
  padding: 4px;
  display: flex;
  align-items: center;
  border-radius: 4px;
  transition: color 0.1s;
  &:hover { color: #64748b; }
`;

const FieldError = styled.p`
  font-size: 12px;
  color: #ef4444;
  margin: 0;
  padding-left: 2px;
  font-weight: 500;
`;

const StrengthWrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 2px 0;
`;

const StrengthBars = styled.div`
  display: flex;
  gap: 4px;
  flex: 1;
`;

const StrengthBar = styled.div<{ $active: boolean; $color: string }>`
  height: 3px;
  flex: 1;
  border-radius: 2px;
  background: ${({ $active, $color }) => $active ? $color : '#e2e8f0'};
  transition: background 0.2s ease;
`;

const StrengthLabel = styled.span<{ $color: string }>`
  font-size: 11px;
  color: ${({ $color }) => $color};
  font-weight: 600;
  white-space: nowrap;
`;

const FeedbackMsg = styled.div<{ $type: 'error' | 'success' }>`
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 13px;
  color: ${({ $type }) => $type === 'error' ? '#dc2626' : '#16a34a'};
  background: ${({ $type }) => $type === 'error' ? '#fef2f2' : '#f0fdf4'};
  border: 1px solid ${({ $type }) => $type === 'error' ? '#fecaca' : '#bbf7d0'};
  border-radius: 8px;
  padding: 10px 12px;
  margin-bottom: 1rem;
  font-weight: 500;
  line-height: 1.5;
`;

const SubmitBtn = styled.button`
  width: 100%;
  height: 48px;
  background: #2563eb;
  color: white;
  border: none;
  border-radius: 10px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s, transform 0.1s, box-shadow 0.15s;
  letter-spacing: 0.1px;
  &:hover:not(:disabled) {
    background: #1d4ed8;
    box-shadow: 0 4px 16px rgba(37,99,235,0.3);
    transform: translateY(-1px);
  }
  &:active:not(:disabled) { transform: scale(0.98); }
  &:disabled { opacity: 0.65; cursor: not-allowed; }
`;

const Spinner = styled.div<{ $light?: boolean }>`
  width: 18px;
  height: 18px;
  border: 2px solid ${({ $light }) => $light ? 'rgba(255,255,255,0.3)' : 'rgba(37,99,235,0.2)'};
  border-top-color: ${({ $light }) => $light ? 'white' : '#2563eb'};
  border-radius: 50%;
  animation: ${spin} 0.7s linear infinite;
  flex-shrink: 0;
`;

const RegisterNote = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: 0.75rem;
  padding: 10px 12px;
  background: #fefce8;
  border: 1px solid #fef08a;
  border-radius: 8px;
  font-size: 12px;
  color: #854d0e;
  line-height: 1.5;
`;

const ModeFooter = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-top: 1.5rem;
  padding-top: 1.25rem;
  border-top: 1px solid #f1f5f9;
`;

const FooterText = styled.span`
  font-size: 13px;
  color: #94a3b8;
`;

const ModeBtn = styled.button`
  font-size: 13px;
  color: #2563eb;
  font-weight: 600;
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;
  &:hover { text-decoration: underline; }
`;

const PageFooter = styled.footer`
  width: 100%;
  background: white;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.1rem 2.5rem;
  flex-shrink: 0;
  border-top: 1px solid rgba(37,99,235,0.08);

  @media (max-width: 767px) {
    padding: 1rem 1.25rem;
  }
`;

const FooterCopy = styled.p`
  font-size: 13px;
  color: #64748b;
  margin: 0;
  font-weight: 400;
`;

const SocialLinks = styled.div`
  display: flex;
  align-items: center;
  gap: 18px;
`;

const SocialLink = styled.a`
  color: #64748b;
  display: flex;
  align-items: center;
  transition: color 0.15s;
  &:hover { color: #1e40af; }
`;

const IllustrationWrapper = styled.div`
  position: relative;
  width: 320px;
  height: 320px;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const CenterOrb = styled.div`
  width: 100px;
  height: 100px;
  border-radius: 50%;
  background: linear-gradient(135deg, #3b82f6 0%, #6366f1 100%);
  box-shadow: 0 8px 32px rgba(59,130,246,0.35);
  position: absolute;
  z-index: 2;
`;

const OrbitRing = styled.div`
  width: 170px;
  height: 170px;
  border-radius: 50%;
  border: 1.5px dashed rgba(99,102,241,0.25);
  position: absolute;
  z-index: 1;
  animation: ${spin} 20s linear infinite;
`;

const cardBase = css`
  position: absolute;
  background: white;
  border-radius: 12px;
  padding: 12px 14px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.08);
  min-width: 140px;
  z-index: 3;
`;

const FloatCard1 = styled.div`
  ${cardBase}
  top: 20px;
  left: -10px;
  animation: ${float1} 4s ease-in-out infinite;
`;

const FloatCard2 = styled.div`
  ${cardBase}
  bottom: 50px;
  left: -20px;
  animation: ${float2} 5s ease-in-out infinite 0.5s;
`;

const FloatCard3 = styled.div`
  ${cardBase}
  top: 30px;
  right: -10px;
  animation: ${float1} 4.5s ease-in-out infinite 1s;
`;

const CardInner = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const CardDot = styled.div<{ $color: string }>`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${({ $color }) => $color};
  flex-shrink: 0;
`;

const CardLines = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const CardLine = styled.div<{ $w: string }>`
  height: 6px;
  width: ${({ $w }) => $w};
  background: #e2e8f0;
  border-radius: 3px;
`;

const CardCheck = styled.div`
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #dcfce7;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`;

const ProgressBar = styled.div`
  width: 60px;
  height: 5px;
  background: #e2e8f0;
  border-radius: 3px;
  overflow: hidden;
  flex-shrink: 0;
`;

const ProgressFill = styled.div<{ $pct: string }>`
  width: ${({ $pct }) => $pct};
  height: 100%;
  background: #3b82f6;
  border-radius: 3px;
`;

const AvatarRow = styled.div`
  display: flex;
`;

const MiniAvatar = styled.div<{ $bg: string }>`
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: ${({ $bg }) => $bg};
  border: 1.5px solid white;
  margin-left: -4px;
  &:first-child { margin-left: 0; }
`;

const dotBase = css`
  position: absolute;
  border-radius: 50%;
  animation: ${pulse} 2s ease-in-out infinite;
`;

const FloatDot1 = styled.div`
  ${dotBase}
  width: 10px; height: 10px;
  background: #3b82f6;
  bottom: 80px; right: 30px;
  animation-delay: 0s;
`;

const FloatDot2 = styled.div`
  ${dotBase}
  width: 7px; height: 7px;
  background: #6366f1;
  top: 100px; right: 10px;
  animation-delay: 0.6s;
`;

const FloatDot3 = styled.div`
  ${dotBase}
  width: 8px; height: 8px;
  background: #22c55e;
  bottom: 100px; left: 20px;
  animation-delay: 1.2s;
`;

const lineBase = css`
  position: absolute;
  height: 1.5px;
  background: linear-gradient(90deg, transparent, rgba(99,102,241,0.3), transparent);
  border-radius: 1px;
`;

const ConnectLine1 = styled.div`
  ${lineBase}
  width: 60px;
  top: 150px;
  left: 110px;
  transform: rotate(-30deg);
`;

const ConnectLine2 = styled.div`
  ${lineBase}
  width: 60px;
  top: 150px;
  right: 110px;
  transform: rotate(30deg);
`;

const BottomBadge = styled.div`
  position: absolute;
  bottom: 10px;
  left: 50%;
  transform: translateX(-50%);
  background: white;
  border-radius: 20px;
  padding: 6px 14px;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: #475569;
  font-weight: 500;
  box-shadow: 0 2px 12px rgba(0,0,0,0.08);
  white-space: nowrap;
  animation: ${float3} 3s ease-in-out infinite;
`;

const BadgeDot = styled.div`
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #22c55e;
  animation: ${pulse} 1.5s ease-in-out infinite;
`;

const DemoCredentials = styled.div`
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 10px 12px;
  margin-bottom: 0.75rem;
`;

const DemoTitle = styled.p`
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
  margin: 0 0 6px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const DemoItem = styled.button`
  display: block;
  width: 100%;
  text-align: left;
  background: none;
  border: none;
  font-size: 12px;
  color: #6366f1;
  cursor: pointer;
  padding: 3px 0;
  font-family: monospace;
  transition: color 0.15s;
  &:hover { color: #4f46e5; text-decoration: underline; }
`;
