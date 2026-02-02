import React, { useState, useEffect, useCallback } from "react";
import { useMemo } from "react";

const Books = ({ user }) => {
  const [books, setBooks] = useState([]);
  const [id, setId] = useState("");
  const [title, setTitle] = useState("");
  const [publishYear, setPublishYear] = useState("");
  const [authors, setAuthors] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingBook, setEditingBook] = useState(null);
  const [searchTitle, setSearchTitle] = useState("");
  const [searchAuthor, setSearchAuthor] = useState("");
  const [searchGenre, setSearchGenre] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [recommendTitle, setRecommendTitle] = useState("");
  const [recommendAuthor, setRecommendAuthor] = useState("");
  const [recommendDescription, setRecommendDescription] = useState("");
  const [recommendRating, setRecommendRating] = useState(0);
  const [recommendations, setRecommendations] = useState([]);
  const [selectedBook, setSelectedBook] = useState(null);
  const [selectedRating, setSelectedRating] = useState(0);

  const fetchUserBooks = useCallback(async () => {
    if (!user || !user._id) return [];
    try {
      const response = await fetch(
        `http://localhost:3000/users/books?userId=${user._id}`,
        {
          headers: user.token
            ? { Authorization: `Bearer ${user.token}` }
            : undefined,
        },
      );
      const data = await response.json();
      if (data.success) {
        return data.books;
      } else {
        setError(data.message);
        return [];
      }
    } catch {
      setError("Server error");
      return [];
    }
  }, [user]);

  const fetchRecommendations = useCallback(async () => {
    try {
      const resp = await fetch("http://localhost:3000/books/recommendations");
      const data = await resp.json();
      if (data.success) setRecommendations(data.recommendations);
    } catch (err) {
      // ignore
    }
  }, []);

  const refreshBooks = useCallback(async () => {
    const booksData = await fetchUserBooks();
    setBooks(booksData);
  }, [fetchUserBooks]);

  useEffect(() => {
    let isMounted = true;
    const loadBooks = async () => {
      const booksData = await fetchUserBooks();
      if (isMounted) {
        setBooks(booksData);
      }
    };
    if (user && user._id) {
      loadBooks();
      fetchRecommendations();
    }
    return () => {
      isMounted = false;
    };
  }, [user, fetchUserBooks]);

  const handleSearch = async (e) => {
    e && e.preventDefault();
    try {
      const params = new URLSearchParams();
      if (searchTitle) params.append("title", searchTitle);
      if (searchAuthor) params.append("author", searchAuthor);
      if (searchGenre) params.append("genre", searchGenre);
      const resp = await fetch(
        `http://localhost:3000/books/search?${params.toString()}`,
      );
      const data = await resp.json();
      if (data.success) setSearchResults(data.results);
      else setError(data.message || "Search error");
    } catch (err) {
      setError("Search failed");
    }
  };

  const handleAddFromSearch = async (item) => {
    if (!user || !user.token) return setError("Login required to add book");
    try {
      const response = await fetch("http://localhost:3000/books", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({
          id: item.olid ? item.olid.replace(/[^0-9]/g, "") : Date.now(),
          title: item.title,
          publishYear: item.publishYear || new Date().getFullYear(),
          authors: item.authors,
          userId: user._id,
        }),
      });
      const data = await response.json();
      if (data.success) {
        setSuccess("Book added from search");
        refreshBooks();
      } else setError(data.message);
    } catch {
      setError("Failed to add book");
    }
  };

  const handleRecommendSubmit = async (e) => {
    e.preventDefault();
    if (!user || !user.token) return setError("Login required to recommend");
    try {
      const resp = await fetch("http://localhost:3000/books/recommendations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({
          title: recommendTitle,
          author: recommendAuthor,
          description: recommendDescription,
          rating: Number(recommendRating),
        }),
      });
      const data = await resp.json();
      if (data.success) {
        setSuccess("Recommendation submitted");
        setRecommendTitle("");
        setRecommendAuthor("");
        setRecommendDescription("");
        setRecommendRating(0);
        fetchRecommendations();
      } else setError(data.message);
    } catch {
      setError("Submit failed");
    }
  };

  const memoedSearchResults = useMemo(() => searchResults, [searchResults]);

  const handleAddBook = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch("http://localhost:3000/books", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(user && user.token
            ? { Authorization: `Bearer ${user.token}` }
            : {}),
        },
        body: JSON.stringify({
          id: Number(id),
          title,
          publishYear: Number(publishYear),
          authors,
          userId: user._id,
        }),
      });
      const data = await response.json();
      if (data.success) {
        setSuccess("Book added successfully");
        setId("");
        setTitle("");
        setPublishYear("");
        setAuthors("");
        refreshBooks(); // Refresh the list
      } else {
        setError(data.message);
      }
    } catch {
      setError("Server error");
    }
  };

  const fetchBookDetails = async (bookId) => {
    try {
      const resp = await fetch(`http://localhost:3000/books/${bookId}`);
      const data = await resp.json();
      if (data.success) setSelectedBook(data.book);
      else setError(data.message || "Failed to load book");
    } catch (err) {
      setError("Failed to load book");
    }
  };

  const handleShowDetails = (book) => {
    // book may contain id or _id depending where it came from
    const bookId = book.id || book._id;
    if (!bookId) return setError("Invalid book id");
    fetchBookDetails(bookId);
  };

  const handleSubmitRating = async (e) => {
    e.preventDefault();
    if (!selectedBook) return setError("No book selected");
    if (!user || !user.token) return setError("Login required to rate");
    try {
      const resp = await fetch(
        `http://localhost:3000/books/${selectedBook.id}/rate`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${user.token}`,
          },
          body: JSON.stringify({ rating: Number(selectedRating) }),
        },
      );
      const data = await resp.json();
      if (data.success) {
        setSuccess("Rating submitted");
        // update selectedBook average in UI
        setSelectedBook((s) => ({
          ...s,
          averageRating: data.averageRating,
          ratingsCount: data.ratingsCount,
        }));
        refreshBooks();
      } else setError(data.message);
    } catch (err) {
      setError("Failed to submit rating");
    }
  };

  const handleDeleteBook = async (bookId) => {
    try {
      const response = await fetch(`http://localhost:3000/books/${bookId}`, {
        method: "DELETE",
        headers:
          user && user.token ? { Authorization: `Bearer ${user.token}` } : {},
      });
      const data = await response.json();
      if (data.success) {
        setSuccess("Book deleted successfully");
        refreshBooks(); // Refresh the list
      } else {
        setError(data.message);
      }
    } catch {
      setError("Server error");
    }
  };

  const handleUpdateBook = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(
        `http://localhost:3000/books/${editingBook.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...(user && user.token
              ? { Authorization: `Bearer ${user.token}` }
              : {}),
          },
          body: JSON.stringify({
            title,
            publishYear: Number(publishYear),
            authors,
          }),
        },
      );
      const data = await response.json();
      if (data.success) {
        setSuccess("Book updated successfully");
        setEditingBook(null);
        setTitle("");
        setPublishYear("");
        setAuthors("");
        refreshBooks(); // Refresh the list
      } else {
        setError(data.message);
      }
    } catch {
      setError("Server error");
    }
  };

  const startEdit = (book) => {
    setEditingBook(book);
    setTitle(book.title);
    setPublishYear(book.publishYear);
    setAuthors(book.authors);
  };

  const cancelEdit = () => {
    setEditingBook(null);
    setTitle("");
    setPublishYear("");
    setAuthors("");
  };

  return (
    <div>
      <h2>📚 My Books</h2>

      {error && <div className="error">❌ {error}</div>}
      {success && <div className="success">✓ {success}</div>}

      <div className="section">
        <h3>🔍 Search Books (OpenLibrary)</h3>
        <form onSubmit={handleSearch} style={{ maxWidth: "100%" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              gap: "1rem",
              marginBottom: "1rem",
            }}
          >
            <input
              type="text"
              placeholder="📖 Book Title"
              value={searchTitle}
              onChange={(e) => setSearchTitle(e.target.value)}
            />
            <input
              type="text"
              placeholder="✍️ Author"
              value={searchAuthor}
              onChange={(e) => setSearchAuthor(e.target.value)}
            />
            <input
              type="text"
              placeholder="🏷️ Genre"
              value={searchGenre}
              onChange={(e) => setSearchGenre(e.target.value)}
            />
          </div>
          <button type="submit">🔎 Search</button>
        </form>

        {searchResults.length > 0 && (
          <div style={{ marginTop: "1.5rem" }}>
            <h4>Search Results ({searchResults.length})</h4>
            <ul>
              {memoedSearchResults.map((r, idx) => (
                <li key={idx}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "start",
                      gap: "1rem",
                    }}
                  >
                    <div>
                      <strong>{r.title}</strong>
                      <div
                        style={{
                          color: "var(--text-secondary)",
                          fontSize: "0.95rem",
                        }}
                      >
                        ✍️ {r.authors || "Unknown"} ({r.publishYear || "N/A"})
                      </div>
                    </div>
                    <button
                      className="small"
                      onClick={() => handleAddFromSearch(r)}
                    >
                      ➕ Add
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="section">
        <h3>➕ Add New Book</h3>
        <form onSubmit={handleAddBook} style={{ maxWidth: "100%" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "1rem",
              marginBottom: "1rem",
            }}
          >
            <input
              type="number"
              placeholder="Book ID"
              value={id}
              onChange={(e) => setId(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="📖 Book Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "1rem",
              marginBottom: "1rem",
            }}
          >
            <input
              type="number"
              placeholder="📅 Publish Year"
              value={publishYear}
              onChange={(e) => setPublishYear(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="✍️ Authors"
              value={authors}
              onChange={(e) => setAuthors(e.target.value)}
              required
            />
          </div>
          <button type="submit">✓ Add Book</button>
        </form>
      </div>

      <div className="section">
        <h3>💭 Recommend a Book</h3>
        <form onSubmit={handleRecommendSubmit} style={{ maxWidth: "100%" }}>
          <input
            type="text"
            placeholder="📖 Book Title"
            value={recommendTitle}
            onChange={(e) => setRecommendTitle(e.target.value)}
            required
          />
          <input
            type="text"
            placeholder="✍️ Author"
            value={recommendAuthor}
            onChange={(e) => setRecommendAuthor(e.target.value)}
            required
          />
          <textarea
            placeholder="💬 Why do you recommend this book?"
            value={recommendDescription}
            onChange={(e) => setRecommendDescription(e.target.value)}
          />
          <input
            type="number"
            placeholder="⭐ Rating (0-5)"
            value={recommendRating}
            onChange={(e) => setRecommendRating(e.target.value)}
            min={0}
            max={5}
          />
          <button type="submit">📤 Submit Recommendation</button>
        </form>

        <h4 style={{ marginTop: "2rem" }}>📚 Community Recommendations</h4>
        {recommendations.length === 0 ? (
          <p style={{ color: "var(--text-secondary)" }}>
            No recommendations yet. Be the first!
          </p>
        ) : (
          <ul>
            {recommendations.map((rec) => (
              <li key={rec._id}>
                <div
                  className="flex-between"
                  style={{ marginBottom: "0.5rem" }}
                >
                  <strong>{rec.title}</strong>
                  <span
                    style={{
                      color: "var(--warning-color)",
                      fontWeight: "bold",
                    }}
                  >
                    ⭐ {rec.rating || "-"}/5
                  </span>
                </div>
                <div
                  style={{
                    color: "var(--text-secondary)",
                    fontSize: "0.95rem",
                  }}
                >
                  ✍️ {rec.author}
                </div>
                <p style={{ color: "var(--text-primary)", margin: "0.5rem 0" }}>
                  {rec.description}
                </p>
                <div
                  style={{
                    fontSize: "0.85rem",
                    color: "var(--text-secondary)",
                    fontStyle: "italic",
                  }}
                >
                  👤 By: {rec.user?.name || rec.user?.email}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {editingBook && (
        <div className="section">
          <h3>✏️ Edit Book</h3>
          <form onSubmit={handleUpdateBook} style={{ maxWidth: "100%" }}>
            <input
              type="text"
              placeholder="📖 Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <input
              type="number"
              placeholder="📅 Publish Year"
              value={publishYear}
              onChange={(e) => setPublishYear(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="✍️ Authors"
              value={authors}
              onChange={(e) => setAuthors(e.target.value)}
              required
            />
            <div style={{ display: "flex", gap: "1rem" }}>
              <button type="submit">💾 Update Book</button>
              <button type="button" onClick={cancelEdit} className="secondary">
                ❌ Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {error && <div className="error">❌ {error}</div>}
      {success && <div className="success">✓ {success}</div>}

      <div className="section">
        <h3>📖 Your Books</h3>
        {books.length === 0 ? (
          <p style={{ color: "var(--text-secondary)" }}>
            No books yet. Add one to get started!
          </p>
        ) : (
          <ul>
            {books.map((book) => (
              <li key={book._id || book.id}>
                <div className="flex-between">
                  <div>
                    <strong style={{ fontSize: "1.1rem" }}>{book.title}</strong>
                    <div
                      style={{
                        color: "var(--text-secondary)",
                        fontSize: "0.95rem",
                        marginTop: "0.25rem",
                      }}
                    >
                      ✍️ {book.authors} • 📅 {book.publishYear}
                    </div>
                  </div>
                </div>
                <div
                  style={{
                    marginTop: "0.75rem",
                    display: "flex",
                    gap: "0.5rem",
                    flexWrap: "wrap",
                  }}
                >
                  <button
                    className="small"
                    onClick={() => handleShowDetails(book)}
                  >
                    👁️ Details
                  </button>
                  <button className="small" onClick={() => startEdit(book)}>
                    ✏️ Edit
                  </button>
                  <button
                    className="small danger"
                    onClick={() => handleDeleteBook(book.id)}
                  >
                    🗑️ Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {selectedBook && (
        <div className="section">
          <h3>👁️ Book Details</h3>
          <div style={{ marginBottom: "1rem" }}>
            <strong style={{ fontSize: "1.3rem" }}>{selectedBook.title}</strong>
            <div
              style={{
                color: "var(--text-secondary)",
                fontSize: "1rem",
                marginTop: "0.5rem",
              }}
            >
              ✍️ {selectedBook.authors}
            </div>
            <div
              style={{
                color: "var(--text-secondary)",
                fontSize: "0.95rem",
                marginTop: "0.25rem",
              }}
            >
              📅 Published: {selectedBook.publishYear}
            </div>
          </div>

          <div
            style={{
              marginBottom: "1rem",
              padding: "1rem",
              backgroundColor: "var(--background-color)",
              borderRadius: "8px",
            }}
          >
            <p style={{ color: "var(--text-primary)" }}>
              📖 {selectedBook.description || "No description available"}
            </p>
          </div>

          <div
            style={{
              marginBottom: "1.5rem",
              padding: "1rem",
              backgroundColor: "#fef3c7",
              borderRadius: "8px",
              borderLeft: "4px solid var(--warning-color)",
            }}
          >
            <div style={{ fontWeight: "bold", color: "var(--warning-color)" }}>
              ⭐ Average Rating:{" "}
              {selectedBook.averageRating !== null
                ? selectedBook.averageRating.toFixed(2)
                : "No ratings yet"}
            </div>
            <div style={{ fontSize: "0.9rem", color: "var(--text-secondary)" }}>
              {selectedBook.ratingsCount || 0} rating(s)
            </div>
          </div>

          <form
            onSubmit={handleSubmitRating}
            style={{ display: "flex", gap: "1rem", alignItems: "flex-end" }}
          >
            <div style={{ flex: 1 }}>
              <label
                style={{
                  display: "block",
                  marginBottom: "0.5rem",
                  fontWeight: "500",
                }}
              >
                ⭐ Your Rating:
              </label>
              <input
                type="number"
                min={0}
                max={5}
                step="0.5"
                value={selectedRating}
                onChange={(e) => setSelectedRating(e.target.value)}
                style={{ width: "100%" }}
              />
            </div>
            <button type="submit">Submit Rating</button>
            <button
              type="button"
              onClick={() => setSelectedBook(null)}
              className="secondary"
            >
              Close
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default Books;
