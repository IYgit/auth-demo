import React from 'react'

function Home() {
  const handleLogin = () => {
    window.location.href = 'http://localhost:8080/oauth2/authorization/auth0'
  }

  return (
    <div className="container">
      <div className="header">
        <h1>OIDC Demo - Auth0</h1>
      </div>

      <div className="content">
        <div className="welcome">
          <h2>Welcome to OIDC Authentication Demo</h2>
          <p>
            This demo shows how to implement OpenID Connect (OIDC) authentication
            using Auth0, Spring Boot, and React.
          </p>
          <p>
            Click the button below to login with Auth0.
          </p>
          <button className="btn" onClick={handleLogin}>
            Login with Auth0
          </button>
        </div>
      </div>
    </div>
  )
}

export default Home
