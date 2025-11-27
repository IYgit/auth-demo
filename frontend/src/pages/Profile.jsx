import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

function Profile() {
  const [user, setUser] = useState(null)
  const [protectedData, setProtectedData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    fetchUserData()
  }, [])

  const fetchUserData = async () => {
    try {
      const response = await fetch('http://localhost:8080/api/user', {
        credentials: 'include'
      })

      if (!response.ok) {
        throw new Error('Failed to fetch user data')
      }

      const data = await response.json()

      if (!data.authenticated) {
        navigate('/')
        return
      }

      setUser(data)
    } catch (err) {
      setError(err.message)
      navigate('/')
    } finally {
      setLoading(false)
    }
  }

  const fetchProtectedData = async () => {
    try {
      const response = await fetch('http://localhost:8080/api/protected', {
        credentials: 'include'
      })

      if (!response.ok) {
        throw new Error('Failed to fetch protected data')
      }

      const data = await response.json()
      setProtectedData(data)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleLogout = () => {
    window.location.href = 'http://localhost:8080/logout'
  }

  if (loading) {
    return (
      <div className="container">
        <div className="loading">Loading...</div>
      </div>
    )
  }

  return (
    <div className="container">
      <div className="header">
        <h1>OIDC Demo - Auth0</h1>
        <button className="btn btn-secondary" onClick={handleLogout}>
          Logout
        </button>
      </div>

      <div className="content">
        {error && <div className="error">Error: {error}</div>}

        {user && (
          <>
            <div className="profile-card">
              {user.picture && (
                <img
                  src={user.picture}
                  alt="Profile"
                  className="profile-picture"
                />
              )}
              <div className="profile-info">
                <h2>{user.name || 'User'}</h2>
                <p>{user.email}</p>
                <p style={{ fontSize: '12px', color: '#999' }}>ID: {user.sub}</p>
              </div>
            </div>

            <div className="data-section">
              <h3>User Information</h3>
              <div className="data-box">
                <pre>{JSON.stringify(user, null, 2)}</pre>
              </div>
            </div>

            <div className="data-section">
              <h3>Protected API Data</h3>
              <div className="button-group">
                <button className="btn" onClick={fetchProtectedData}>
                  Fetch Protected Data
                </button>
              </div>
              {protectedData && (
                <div className="data-box" style={{ marginTop: '15px' }}>
                  <pre>{JSON.stringify(protectedData, null, 2)}</pre>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default Profile
