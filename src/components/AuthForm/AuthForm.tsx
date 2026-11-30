import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthError, type AuthField, type UserRole } from '../../api/types';
import { useAuth } from '../../hooks/useAuth';
import { authLink, paths } from '../../routes';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { RadioGroup, RadioGroupItem } from '../ui/RadioGroup';

type FieldErrors = Partial<Record<AuthField, string>>;

const validationMessages: Record<AuthField, string> = {
  name: 'Введите имя длиной до 255 символов.',
  email: 'Введите корректный email.',
  password: 'Введите пароль длиной от 8 до 128 символов.',
  role: 'Выберите роль.',
};

const roles: { value: UserRole; title: string; description: string }[] = [
  { value: 'renter', title: 'Арендатор', description: 'Арендую оборудование' },
  { value: 'owner', title: 'Владелец', description: 'Сдаю оборудование' },
];

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const { login, register } = useAuth();
  const [params] = useSearchParams();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('renter');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const registering = mode === 'register';
  const next = params.get('next');
  const loginUrl = authLink(paths.login, next);
  const title = registering ? 'Регистрация' : 'Вход';
  const loginHint = next?.startsWith('/equipment/') || next?.startsWith('/bookings/')
    ? 'Войдите, чтобы продолжить бронирование.'
    : 'Войдите в аккаунт AERO.';

  function clearError(field: AuthField) {
    setErrors((current) => current[field] ? { ...current, [field]: undefined } : current);
    setFormError('');
  }

  function reportFields(fields: FieldErrors, form: HTMLFormElement) {
    setErrors(fields);
    const firstField = Object.keys(fields)[0];
    if (firstField === 'role') {
      form.querySelector<HTMLElement>('[role="radio"]')?.focus();
    } else if (firstField) {
      const input = form.elements.namedItem(firstField);
      if (input instanceof HTMLInputElement) input.focus();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const form = event.currentTarget;
    const normalizedName = name.trim();
    const normalizedEmail = email.trim();
    const passwordLength = [...password].length;
    const fields: FieldErrors = {};
    setFormError('');
    if (registering && (!normalizedName || [...normalizedName].length > 255)) {
      fields.name = validationMessages.name;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      fields.email = validationMessages.email;
    }
    if (registering && (passwordLength < 8 || passwordLength > 128)) {
      fields.password = validationMessages.password;
    } else if (!password) {
      fields.password = 'Введите пароль.';
    }
    reportFields(fields, form);
    if (Object.keys(fields).length > 0) return;

    setBusy(true);
    try {
      const credentials = { email: normalizedEmail, password };
      if (registering) {
        await register({ ...credentials, name: normalizedName, role });
      } else {
        await login(credentials);
      }
    } catch (error) {
      const code = error instanceof AuthError ? error.code : 'unavailable';
      switch (code) {
        case 'invalid_credentials': {
          setPassword('');
          setFormError('Неверный email или пароль.');
          const passwordInput = form.elements.namedItem('password');
          if (passwordInput instanceof HTMLInputElement) passwordInput.focus();
          break;
        }
        case 'email_taken':
          reportFields({ email: 'Пользователь с таким email уже существует.' }, form);
          break;
        case 'validation': {
          const rejectedFields: FieldErrors = {};
          if (error instanceof AuthError) {
            for (const field of error.fields) {
              rejectedFields[field] = registering || field !== 'password'
                ? validationMessages[field]
                : 'Проверьте пароль.';
            }
          }
          if (Object.keys(rejectedFields).length > 0) {
            reportFields(rejectedFields, form);
          } else {
            setFormError('Проверьте данные формы и попробуйте ещё раз.');
          }
          break;
        }
        case 'registered_sign_in_failed':
          setPassword('');
          setFormError('Аккаунт создан. Войдите по email и паролю.');
          break;
        default:
          setFormError('Сервис авторизации недоступен. Попробуйте ещё раз позже.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-card" aria-labelledby="auth-title">
      <div className="auth-card__header">
        <h1 id="auth-title">{title}</h1>
        <p>{registering ? 'Выберите роль и создайте аккаунт.' : loginHint}</p>
      </div>
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {formError && <p className="form-error auth-form__error" role="alert">{formError}</p>}
        {registering && (
          <div className="auth-field">
            <label htmlFor="auth-name">Имя</label>
            <Input
              id="auth-name" name="name" autoComplete="name" placeholder="Как к вам обращаться"
              value={name} onChange={(event) => { setName(event.target.value); clearError('name'); }}
              readOnly={busy} required aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'auth-name-error' : undefined}
            />
            {errors.name && <p id="auth-name-error" className="form-error" role="alert">{errors.name}</p>}
          </div>
        )}
        <div className="auth-field">
          <label htmlFor="auth-email">Email</label>
          <Input
            id="auth-email" name="email" type="email" autoComplete="email" placeholder="name@example.com"
            spellCheck={false} autoCapitalize="none"
            value={email} onChange={(event) => { setEmail(event.target.value); clearError('email'); }}
            readOnly={busy} required aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'auth-email-error' : undefined}
          />
          {errors.email && <p id="auth-email-error" className="form-error" role="alert">{errors.email}</p>}
        </div>
        <div className="auth-field">
          <label htmlFor="auth-password">Пароль</label>
          <Input
            id="auth-password" name="password" type="password"
            autoComplete={registering ? 'new-password' : 'current-password'}
            placeholder={registering ? 'Придумайте пароль' : 'Введите пароль'}
            value={password} onChange={(event) => { setPassword(event.target.value); clearError('password'); }}
            readOnly={busy} required aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'auth-password-error' : registering ? 'auth-password-hint' : undefined}
          />
          {errors.password ? (
            <p id="auth-password-error" className="form-error" role="alert">{errors.password}</p>
          ) : registering && <p id="auth-password-hint" className="field-hint">Минимум 8 символов</p>}
        </div>
        {registering && (
          <div className="auth-field">
            <span id="auth-role-label" className="auth-field__label">Роль в AERO</span>
            <RadioGroup
              className="role-group" value={role} name="role" required disabled={busy}
              aria-labelledby="auth-role-label" aria-invalid={Boolean(errors.role)}
              aria-describedby={errors.role ? 'auth-role-error' : undefined}
              onValueChange={(value) => {
                if (value === 'renter' || value === 'owner') {
                  setRole(value);
                  clearError('role');
                }
              }}
            >
              {roles.map((option) => (
                <div className="role-option" data-selected={role === option.value} key={option.value}>
                  <RadioGroupItem
                    value={option.value} id={`auth-role-${option.value}`}
                    aria-labelledby={`auth-role-${option.value}-title`}
                    aria-describedby={`auth-role-${option.value}-description`}
                  />
                  <label htmlFor={`auth-role-${option.value}`}>
                    <span id={`auth-role-${option.value}-title`}>{option.title}</span>
                    <span id={`auth-role-${option.value}-description`} className="field-hint">{option.description}</span>
                  </label>
                </div>
              ))}
            </RadioGroup>
            {errors.role && <p id="auth-role-error" className="form-error" role="alert">{errors.role}</p>}
          </div>
        )}
        <Button type="submit" className="auth-primary" disabled={busy}>
          {registering ? (busy ? 'Создаём аккаунт…' : 'Создать аккаунт') : (busy ? 'Входим…' : 'Войти')}
        </Button>
      </form>
      <p className="auth-card__footer">
        {registering ? (
          <>Уже есть аккаунт? <Link to={loginUrl}>Войти</Link></>
        ) : (
          <>Нет аккаунта? <Link to={authLink(paths.register, next)}>Зарегистрироваться</Link></>
        )}
      </p>
    </section>
  );
}
