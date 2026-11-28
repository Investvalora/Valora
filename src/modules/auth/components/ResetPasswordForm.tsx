import { recoveryErrorMessage } from '../authErrorMessage'
import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { isRejectedRecoveryReturn, rejectedRecoveryOnStartup } from '../recoveryReturn'
import { ResetPasswordSchema, resetPasswordSchema } from '../schemas/passwordRecoverySchema'
import { PASSWORD_HELP } from '../schemas/passwordSchema'
import { authService } from '../services/authService'
import { AuthLayout } from './AuthLayout'
import { authButton, authErrorBox, authFieldError, authInput, authLabel, authLink, authSuccessBox } from './authStyles'

export function ResetPasswordForm() {
  const navigate = useNavigate()
  const location = useLocation()
  const auth = useAuth()
  const [rejectedReturn] = useState(() => rejectedRecoveryOnStartup || isRejectedRecoveryReturn(location.pathname, location.search, location.hash))
  const [successMessage, setSuccessMessage] = useState<string>('')
  const [errorMessage, setErrorMessage] = useState<string>('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordSchema>({
    resolver: zodResolver(resetPasswordSchema),
  })

  const resetMutation = useMutation({
    mutationFn: authService.resetPassword,
    onSuccess: async () => {
      await authService.logout()
      setErrorMessage('')
      setSuccessMessage('Senha redefinida com sucesso. Redirecionando para o login...')
      setTimeout(() => navigate('/login', { replace: true }), 1500)
    },
    onError: (error: Error) => {
      console.error('Reset password error:', error)
      setSuccessMessage('')
      setErrorMessage(recoveryErrorMessage(error, true))
    },
  })

  const onSubmit = (data: ResetPasswordSchema) => {
    if (rejectedReturn || auth.loading || !auth.isAuthenticated) return
    setSuccessMessage('')
    setErrorMessage('')
    resetMutation.mutate(data.password)
  }

  return (
    <AuthLayout
      prioritizeFormOnMobile
      title="Nova senha"
      description={PASSWORD_HELP}
      footer={<Link to="/login" className={authLink}>Voltar para login</Link>}
    >
      {successMessage ? <p role="status" className={authSuccessBox}>{successMessage}</p> : rejectedReturn || (!auth.loading && !auth.isAuthenticated) ? <div role="alert" className={authErrorBox}>
        <p>Link expirado ou inválido. Solicite um novo link de recuperação.</p>
        <Link to="/recuperar-senha" className={`mt-2 inline-block ${authLink}`}>Solicitar novo link</Link>
      </div> : auth.loading ? <p role="status" className="text-sm text-white/60">Verificando acesso de recuperação…</p> : <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <div>
          <label htmlFor="password" className={authLabel}>Nova senha</label>
          <div className="relative">
            <input id="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" {...register('password')} aria-invalid={!!errors.password} aria-describedby={errors.password ? 'reset-password-error' : undefined} className={`${authInput} pr-12`} placeholder="Mínimo 8 caracteres" />
            <button type="button" aria-label={showPassword ? 'Ocultar nova senha' : 'Mostrar nova senha'} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#9b9ca1] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4a9bdb]">
              {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
          {errors.password && <p id="reset-password-error" className={authFieldError}>{errors.password.message}</p>}
        </div>

        <div>
          <label htmlFor="confirmPassword" className={authLabel}>Confirmar nova senha</label>
          <div className="relative">
            <input id="confirmPassword" type={showConfirmation ? 'text' : 'password'} autoComplete="new-password" {...register('confirmPassword')} aria-invalid={!!errors.confirmPassword} aria-describedby={errors.confirmPassword ? 'reset-confirm-error' : undefined} className={`${authInput} pr-12`} placeholder="Repita a nova senha" />
            <button type="button" aria-label={showConfirmation ? 'Ocultar confirmação de senha' : 'Mostrar confirmação de senha'} aria-pressed={showConfirmation} onClick={() => setShowConfirmation(value => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#9b9ca1] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4a9bdb]">
              {showConfirmation ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
          {errors.confirmPassword && <p id="reset-confirm-error" className={authFieldError}>{errors.confirmPassword.message}</p>}
        </div>

        {successMessage && <p role="status" className={authSuccessBox}>{successMessage}</p>}
        {errorMessage && (
          <div role="alert" className={authErrorBox}>
            <p>{errorMessage}</p>
            <Link to="/recuperar-senha" className={`mt-2 inline-block ${authLink}`}>Solicitar novo link</Link>
          </div>
        )}

        <button type="submit" aria-busy={resetMutation.isPending} disabled={resetMutation.isPending} className={authButton}>
          {resetMutation.isPending ? 'Salvando...' : 'Salvar nova senha'}
        </button>
      </form>}
    </AuthLayout>
  )
}
