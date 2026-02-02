import React from "react";

const Navbar = ({ view, setView, user, handleLogout }) => {
  return (
    <nav className="navbar">
      <div className="nav-brand">
        <h2>📚 BookApp</h2>
      </div>
      <div className="nav-links">
        {!user ? (
          <>
            <button
              className={view === "login" ? "active" : ""}
              onClick={() => setView("login")}
            >
              🔐 Login
            </button>
            <button
              className={view === "register" ? "active" : ""}
              onClick={() => setView("register")}
            >
              ✍️ Register
            </button>
          </>
        ) : (
          <>
            <span>👤 {user.name}</span>
            <button
              onClick={() => setView("books")}
              className={view === "books" ? "active" : ""}
            >
              📖 My Books
            </button>
            <button
              onClick={handleLogout}
              className="danger"
              style={{ marginLeft: "0.5rem" }}
            >
              🚪 Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
