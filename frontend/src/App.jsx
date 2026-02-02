import React, { useState, useEffect } from "react";
import Login from "./components/Login";
import Register from "./components/Register";
import Books from "./components/Books";
import Navbar from "./components/Navbar";

const App = () => {
  const [view, setView] = useState("login"); // 'login', 'register', 'books'
  const [user, setUser] = useState(null);

  useEffect(() => {
    const stored = localStorage.getItem("auth");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setUser(parsed);
        setView("books");
      } catch (e) {
        localStorage.removeItem("auth");
      }
    }
  }, []);

  const handleLogin = (userData) => {
    localStorage.setItem("auth", JSON.stringify(userData));
    setUser(userData);
    setView("books");
  };

  const handleRegister = () => {
    setView("login");
  };

  const handleLogout = () => {
    localStorage.removeItem("auth");
    setUser(null);
    setView("login");
  };

  return (
    <div className="app">
      <Navbar
        view={view}
        setView={setView}
        user={user}
        handleLogout={handleLogout}
      />
      <main className="main-content">
        {view === "login" && !user && <Login onLogin={handleLogin} />}
        {view === "register" && !user && (
          <Register onRegister={handleRegister} />
        )}
        {view === "books" && user && <Books user={user} />}
      </main>
    </div>
  );
};

export default App;
