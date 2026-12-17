import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'

const API_URL = import.meta.env.VITE_API_URL;

export const Login = () => {
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [error, setError] = useState("")
    const navigate = useNavigate()

    const collectData = async() => {
      setError("")
      try {
        const response = await fetch(`${API_URL}/api/auth/login`, {
          method: "POST",
          body: JSON.stringify({email, password}),
          headers: {'Content-Type' : 'application/json'}
        })
        const result = await response.json()
        if(response.ok && result.token) {
          localStorage.setItem("token", result.token)
          localStorage.setItem("user", JSON.stringify(result.user))
          navigate("/")
        } else {
          setError(result.message || "Could not log in")
        }
      } catch {
        setError("Could not reach the server")
      }
    }
    const navigateTo = () => {
      navigate("/signup")
    }

  return (
    <div className='flex flex-col items-center pt-40 bg-[#151515] h-[100vh] text-white'>
        <h3 className='text-2xl text-[#D9B26F]'>Login</h3>
        <input className='inputBox' type='text' value={email} onChange={(e) => setEmail(e.target.value)} placeholder='Enter Email'  />
        <input className='inputBox' type='password' value={password} onChange={(e) => setPassword(e.target.value)} placeholder='Enter Password'  />
        {error && <p className='text-red-400'>{error}</p>}
        <button className='loginBtn' onClick={collectData}>Login</button>
        <p className='text-[18px]'>Don't have an account?</p>
        <Link to="/signup" className='cursor-pointer underline' >Sign Up</Link>
    </div>
  )
}

export default Login