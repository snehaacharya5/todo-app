import { useEffect, useState } from "react";

type Todo = {
  id: number;
  todo: string;
  completed: boolean;
  userId?: number;
};

type TodosResponse = {
  todos: Todo[];
  total: number;
  skip: number;
  limit: number;
};

export default function App() {
  // state
  const [todos, setTodos] = useState<Todo[]>([]);
  const [newTodo, setNewTodo] = useState("");
  const [userIdInput, setUserIdInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // pagination
  const [limit, setLimit] = useState<number>(12);
  const [skip, setSkip] = useState<number>(0);
  const [total, setTotal] = useState<number>(0);

  //filter
  const [filterUserId, setFilterUserId] = useState<number | null>(null);

  const safeLimit = Math.max(1, limit);
  const page = Math.floor(skip / safeLimit) + 1;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  // fetch todos (all or by userId)
  const fetchTodos = async () => {
    try {
      setLoading(true);
      setErr(null);

      const base = filterUserId
        ? `https://dummyjson.com/todos/user/${filterUserId}`
        : "https://dummyjson.com/todos";

      const res = await fetch(`${base}?limit=${safeLimit}&skip=${skip}`);
      const data: TodosResponse = await res.json();

      setTodos(data.todos ?? []);
      setTotal(data.total ?? 0);
    } catch {
      setErr("Couldn't load todos.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTodos();
  }, [safeLimit, skip, filterUserId]);

  // userId
  const fetchByUserId = () => {
    const id = Number(userIdInput.trim());
    if (!id) return;
    setFilterUserId(id);
    setSkip(0);
  };

  // Add
  const addTodo = () => {
    const text = newTodo.trim();
    if (!text) return;

    fetch("https://dummyjson.com/todos/add", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ todo: text, completed: false, userId: 25 }),
    })
      .then((res) => res.json())
      .then((created: Todo) => {
        setTodos((prev) => [created, ...prev]);
        setNewTodo("");
        setTotal((t) => t + 1);
      })
      .catch(() => setErr("Couldn't add todo."));
  };

  // Update text
  const updateTodo = (id: number, updatedText: string) => {
    const text = updatedText.trim();
    if (!text) return;

    fetch(`https://dummyjson.com/todos/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ todo: text }),
    })
      .then((res) => res.json())
      .then((updated: Todo) => {
        setTodos((prev) =>
          prev.map((t) => (t.id === id ? { ...t, todo: updated.todo } : t))
        );
        setNewTodo("");
      })
      .catch(() => setErr("Couldn't update todo."));
  };

  // Toggle completed
  const toggleCompleted = (id: number, completed: boolean) => {
    fetch(`https://dummyjson.com/todos/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed }),
    })
      .then((res) => res.json())
      .then((updated: Todo) => {
        setTodos((prev) =>
          prev.map((t) =>
            t.id === id ? { ...t, completed: updated.completed } : t
          )
        );
      })
      .catch(() => setErr("Couldn't toggle todo."));
  };

  // Delete
  const deleteTodo = (id: number) => {
    fetch(`https://dummyjson.com/todos/${id}`, { method: "DELETE" })
      .then((res) => res.json())
      .then(() => {
        setTodos((prev) => prev.filter((t) => t.id !== id));
        setTotal((t) => Math.max(0, t - 1));
      })
      .catch(() => setErr("Couldn't delete todo."));
  };

  // Add a random todo
  const addRandomTodo = async () => {
    try {
      const rand: Todo = await fetch("https://dummyjson.com/todos/random").then(
        (r) => r.json()
      );

      const newItem: Todo = { ...rand, id: Date.now() };
      setTodos((prev) => [newItem, ...prev]);
      setTotal((t) => t + 1);
    } catch {
      setErr("Couldn't fetch random todo.");
    }
  };

  return (
    <div style={{ maxWidth: 520, margin: "20px auto", fontFamily: "Arial" }}>
      <h2>Todos</h2>

      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <input
          type="number"
          value={userIdInput}
          onChange={(e) => setUserIdInput(e.target.value)}
          placeholder="Enter userId (e.g. 5)"
          style={{ flex: 1, padding: "8px 10px" }}
        />
        <button onClick={fetchByUserId}>Get Todos</button>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <input
          value={newTodo}
          onChange={(e) => setNewTodo(e.target.value)}
          placeholder="Write a todo... (or edit text then click EDIT on an item)"
          style={{ flex: 1, padding: "8px 10px" }}
        />
        <button onClick={addTodo} disabled={!newTodo.trim()}>
          Add
        </button>
      </div>

      {loading && <div>Loading…</div>}
      {err && <div style={{ color: "crimson", marginBottom: 8 }}>{err}</div>}

      <ul style={{ paddingLeft: 18, minHeight: 120 }}>
        {todos.map((t) => (
          <li
            key={t.id}
            style={{
              marginBottom: 8,
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <input
              type="checkbox"
              checked={t.completed}
              onChange={(e) => toggleCompleted(t.id, e.target.checked)}
              title="Mark done/undone"
            />

            <span
              style={{ textDecoration: t.completed ? "line-through" : "none" }}
            >
              {t.todo}
            </span>

            <button
              onClick={() => updateTodo(t.id, newTodo)}
              title="Update text with input"
            >
              EDIT
            </button>

            <button
              onClick={() => deleteTodo(t.id)}
              style={{ marginLeft: "auto" }}
              title="Delete"
            >
              DELETE
            </button>

            <button onClick={addRandomTodo}>RANDOM</button>
          </li>
        ))}
      </ul>

      <div
        style={{
          display: "flex",
          gap: 8,
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: "1px solid #eee",
          paddingTop: 12,
          marginTop: 12,
        }}
      >
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <label style={{ color: "#666" }}>limit</label>
          <input
            type="number"
            value={limit}
            onChange={(e) => {
              const n = Number(e.target.value);
              const safe = Math.max(1, Number.isFinite(n) ? n : 1);
              setLimit(safe);
              setSkip(0);
            }}
            style={{ width: 80, padding: "6px" }}
          />

          <label style={{ color: "#666" }}>skip</label>
          <input
            type="number"
            value={skip}
            onChange={(e) => {
              const n = Number(e.target.value);
              const safe = Math.max(0, Number.isFinite(n) ? n : 0);
              setSkip(safe);
            }}
            style={{ width: 100, padding: "6px" }}
          />
        </div>

        <div style={{ color: "#666" }}>
          Page <b>{page}</b> of <b>{totalPages}</b> &nbsp;|&nbsp; Showing{" "}
          <b>{todos.length}</b> of <b>{total}</b>
          {filterUserId ? (
            <>
              {" "}
              &nbsp;|&nbsp; User <b>{filterUserId}</b>
            </>
          ) : null}
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <button
            onClick={() => setSkip((s) => Math.max(s - safeLimit, 0))}
            disabled={skip === 0 || loading}
          >
            Prev
          </button>
          <button
            onClick={() => {
              if (page < totalPages) setSkip((s) => s + safeLimit);
            }}
            disabled={page >= totalPages || loading}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
