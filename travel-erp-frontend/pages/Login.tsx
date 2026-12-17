import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { useLogin, type LoginInput } from '../hooks/useAuth'
import { getApiErrorMessage } from '../hooks/apiResponse'
import { paths } from '../routes/paths'
import logo from '../assets/logo.png'

const Login = () => {
  const navigate = useNavigate()
  const [errorMessage, setErrorMessage] = useState('')
  const login = useLogin()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>()

  const onSubmit = async (values: LoginInput) => {
    setErrorMessage('')
    try {
      await login.mutateAsync(values)
      navigate(paths.dashboard)
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Unable to sign in. Please try again.'))
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0A1D1C] px-4 py-8">
      <section className="w-full max-w-md rounded-2xl border border-[#153432] bg-white p-8 shadow-2xl sm:p-10">
        <div className="mb-8 text-center">
          <img src={logo} alt="Welcare Trip ERP" className="mx-auto mb-8 h-12 w-auto" />
          <h1 className="text-2xl font-bold text-slate-900">Welcome back</h1>
          <p className="mt-2 text-sm text-slate-500">Sign in to your Welcare Trip ERP account</p>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium text-slate-700">
              Email address
            </label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              {...register('email', {
                required: 'Email is required.',
                pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address.' },
              })}
              aria-required="true"
              className="h-10"
            />
            {errors.email && <p className="text-sm text-red-600">{errors.email.message}</p>}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="text-sm font-medium text-slate-700">
                Password
              </label>
              {/* <a href="#" className="text-xs font-medium text-emerald-700 hover:text-emerald-800">
                Forgot password?
              </a> */}
            </div>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              {...register('password', { required: 'Password is required.' })}
              aria-required="true"
              className="h-10"
            />
            {errors.password && <p className="text-sm text-red-600">{errors.password.message}</p>}
          </div>

          {errorMessage && (
            <p role="alert" className="text-sm text-red-600">
              {errorMessage}
            </p>
          )}

          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-10 w-full bg-emerald-700 text-white hover:bg-emerald-800"
          >
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>
      </section>
    </main>
  )
}

export default Login
