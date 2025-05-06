/**
 * COMPANY ACCESS TOOL
 * Copy and paste this entire script into your browser console after logging in
 */
(function() {
  console.log("🚀 Company Access Tool - Starting...");
  
  // Update any instances of COMPANY_OWNER_ID to use the real MongoDB ID
  const COMPANY_OWNER_ID = '6819b523a96748fb8ef71200';
  
  // Clear any previous session data
  function clearPreviousSession() {
    localStorage.removeItem('userSession');
    localStorage.removeItem('userInfo');
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('isAdmin');
    localStorage.removeItem('isCompany');
    localStorage.removeItem('userName');
    localStorage.removeItem('userEmail');
    console.log("✅ Previous session data cleared");
  }
  
  // Perform a fresh login to get the latest user data
  async function login(email, password) {
    try {
      console.log(`🔑 Logging in as ${email}...`);
      const response = await fetch('http://localhost:5000/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      
      if (!response.ok) {
        throw new Error(`Login failed: ${response.status}`);
      }
      
      const userData = await response.json();
      console.log("✅ Login successful", userData);
      return userData;
    } catch (error) {
      console.error("❌ Login error:", error);
      return null;
    }
  }
  
  // Force update user data in localStorage with company role
  function forceCompanyRole(userData) {
    if (!userData) return false;
    
    // Enhance user data with company role
    const enhancedUser = {
      ...userData,
      isAdmin: true,
      isCompany: true
    };
    
    // Store in multiple places for redundancy
    localStorage.setItem('userInfo', JSON.stringify(enhancedUser));
    localStorage.setItem('isLoggedIn', 'true');
    localStorage.setItem('userName', enhancedUser.name);
    localStorage.setItem('userEmail', enhancedUser.email);
    localStorage.setItem('isAdmin', 'true');
    localStorage.setItem('isCompany', 'true');
    
    // Also update userSession
    const session = {
      user: enhancedUser,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    };
    localStorage.setItem('userSession', JSON.stringify(session));
    
    console.log("✅ User data enhanced with company role");
    return true;
  }
  
  // Attempt navigation to company dashboard
  function navigateToCompanyDashboard() {
    console.log("🔄 Navigating to company dashboard...");
    window.location.href = '/company';
  }
  
  // Main function
  async function activateCompanyAccess() {
    // Step 1: Clear session
    clearPreviousSession();
    
    // Step 2: Get credentials
    const email = prompt("Enter your email (default: owner@company.com)", "owner@company.com");
    const password = prompt("Enter your password", "company123");
    
    if (!email || !password) {
      console.error("❌ Email and password required");
      return;
    }
    
    // Step 3: Login
    const userData = await login(email, password);
    
    if (userData) {
      // Step 4: Force company role
      const success = forceCompanyRole(userData);
      
      if (success) {
        // Step 5: Navigate to dashboard
        console.log("✅ COMPANY ACCESS ACTIVATED! Redirecting to dashboard...");
        navigateToCompanyDashboard();
      }
    }
  }
  
  // Run the tool
  activateCompanyAccess();
})(); 