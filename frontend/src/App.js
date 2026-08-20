import React, { useState } from "react";
import Login from "./components/Login";
import Home  from "./components/Home";
import Scan  from "./components/Scan";
import History from "./components/History";
import Analytics from "./components/Analytics";
import Settings from "./components/Settings";

function App() {
  // "login" | "home" | "scan"
  const [page, setPage] = useState("login");
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const handleLogin = () => {
    setIsLoggedIn(true);
    setPage("home");
  };

  const handleNavigate = (p) => {
    // Session protection — bina login ke scan nahi
    if (!isLoggedIn) {
      setPage("login");
      return;
    }
    setPage(p);
  };

  return (
    <div className="App">
      {page === "login" && <Login onLogin={handleLogin} />}
      {page === "home"  && isLoggedIn && <Home  onNavigate={handleNavigate} />}
      {page === "scan"  && isLoggedIn && <Scan  onNavigate={handleNavigate} />}
      {page === "history" && isLoggedIn && <History onNavigate={handleNavigate} />}
      {page === "analytics" && isLoggedIn && <Analytics onNavigate={handleNavigate} />}
      {page === "settings" && isLoggedIn && <Settings onNavigate={handleNavigate} />}

      {!isLoggedIn && page !== "login" && <Login onLogin={handleLogin} />}
    </div>
  );
}

export default App;