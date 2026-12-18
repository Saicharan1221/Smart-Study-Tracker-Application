import Signup from "./components/Signup";
import Login from "./components/Login";

import { useEffect, useRef, useState } from "react";
import "./App.css";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const TASKS_API_URL = `${API_BASE_URL}/api/tasks`;

// const TASKS_API_URL = "http://localhost:5000/api/tasks";

function normalizeTask(task) {
  return {
    ...task,
    id: task._id
  };
}

async function requestTasks(path, options = {}) {
  const token = localStorage.getItem("studyflow_token");

  if (!token) {
    throw new Error("Your login session has expired. Please sign in again.");
  }

  let response;

  try {
    response = await fetch(`${TASKS_API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers
      }
    });
  } catch {
    throw new Error("Could not reach the task service. Please try again.");
  }

  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error("The task service returned an invalid response.");
  }

  if (!response.ok) {
    throw new Error(result.message || "The task request failed.");
  }

  return result;
}

async function requestProfile() {
  const token = localStorage.getItem("studyflow_token");

  if (!token) {
    throw new Error("Your login session has expired. Please sign in again.");
  }

  let response;

  try {
    // response = await fetch("http://localhost:5000/api/auth/me", {
    response = await fetch(`${API_BASE_URL}/api/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
  } catch {
    throw new Error("Could not reach the profile service. Please try again.");
  }

  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error("The profile service returned an invalid response.");
  }

  if (!response.ok) {
    throw new Error(result.message || "Unable to load your profile.");
  }

  return result;
}

function App() {

  const [authScreen, setAuthScreen] = useState("signup");
const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);
  const sessionGeneration = useRef(0);
  const [currentStudent, setCurrentStudent] = useState(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState("");

  // =====================================
  // 1. PAGE NAVIGATION
  // =====================================

  const [activePage, setActivePage] = useState("dashboard");

  const handleNavigation = (page) => {
    setActivePage(page);
    setEditingId(null);
    setForm({
      title: "",
      subject: "",
      dueDate: "",
      priority: "Medium",
      description: ""
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  // =====================================
  // 2. TASK STATE
  // =====================================

  const [tasks, setTasks] = useState([]);
  const [isTasksLoading, setIsTasksLoading] = useState(false);
  const [taskError, setTaskError] = useState("");

  useEffect(() => {
    if (!isAuthenticated) {
      return undefined;
    }

    let isCurrent = true;

    async function loadTasks() {
      setIsTasksLoading(true);
      setTaskError("");

      try {
        const result = await requestTasks("");

        if (!Array.isArray(result.tasks)) {
          throw new Error("The task service returned an invalid task list.");
        }

        if (isCurrent) {
          setTasks(result.tasks.map(normalizeTask));
        }
      } catch (error) {
        if (isCurrent) {
          setTaskError(error.message || "Unable to load your study tasks.");
        }
      } finally {
        if (isCurrent) {
          setIsTasksLoading(false);
        }
      }
    }

    loadTasks();

    return () => {
      isCurrent = false;
    };
  }, [isAuthenticated]);

  // =====================================
  // 3. FORM STATE
  // =====================================

  const emptyForm = {
    title: "",
    subject: "",
    dueDate: "",
    priority: "Medium",
    description: ""
  };

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm({
      ...form,
      [name]: value
    });
  };

  const handleSignOut = () => {
    sessionGeneration.current += 1;
    localStorage.removeItem("studyflow_token");
    setIsAuthenticated(false);
    setAuthScreen("login");
    setLoginSuccess(false);
    setCurrentStudent(null);
    setIsProfileOpen(false);
    setIsProfileLoading(false);
    setProfileError("");
    setTasks([]);
    setIsTasksLoading(false);
    setTaskError("");
    setForm(emptyForm);
    setEditingId(null);
    setSearch("");
    setFilter("All");
    setActivePage("dashboard");
  };

  const handleProfileClick = async () => {
    if (isProfileOpen) {
      setIsProfileOpen(false);
      return;
    }

    setIsProfileOpen(true);
    setProfileError("");

    if (currentStudent || isProfileLoading) {
      return;
    }

    const requestGeneration = sessionGeneration.current;
    setIsProfileLoading(true);

    try {
      const result = await requestProfile();

      if (!result.student ||
          typeof result.student.name !== "string" ||
          typeof result.student.email !== "string") {
        throw new Error("The profile service returned incomplete student details.");
      }

      if (requestGeneration === sessionGeneration.current) {
        setCurrentStudent({
          name: result.student.name,
          email: result.student.email
        });
      }
    } catch (error) {
      if (requestGeneration === sessionGeneration.current) {
        setProfileError(error.message || "Unable to load your profile.");
      }
    } finally {
      if (requestGeneration === sessionGeneration.current) {
        setIsProfileLoading(false);
      }
    }
  };

  // =====================================
  // 4. ADD OR UPDATE TASK
  // =====================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.title.trim() || !form.subject.trim()) {
      alert("Please enter task title and subject.");
      return;
    }

    setTaskError("");
    const requestGeneration = sessionGeneration.current;

    try {
      if (editingId !== null) {
        const result = await requestTasks(`/${encodeURIComponent(editingId)}`, {
          method: "PUT",
          body: JSON.stringify(form)
        });

        if (!result.task) {
          throw new Error("The task service did not return the updated task.");
        }

        if (requestGeneration !== sessionGeneration.current) {
          return;
        }

        const updatedTask = normalizeTask(result.task);
        setTasks((previousTasks) =>
          previousTasks.map((task) =>
            task.id === editingId ? updatedTask : task
          )
        );
        alert("Task updated successfully!");
      } else {
        const result = await requestTasks("", {
          method: "POST",
          body: JSON.stringify(form)
        });

        if (!result.task) {
          throw new Error("The task service did not return the created task.");
        }

        if (requestGeneration !== sessionGeneration.current) {
          return;
        }

        setTasks((previousTasks) => [
          normalizeTask(result.task),
          ...previousTasks
        ]);
        alert("Study task added successfully!");
      }

      setForm(emptyForm);
      setEditingId(null);
      setActivePage("myTasks");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      if (requestGeneration === sessionGeneration.current) {
        setTaskError(error.message || "Unable to save the study task.");
      }
    }
  };

  // =====================================
  // 5. EDIT TASK
  // =====================================

  const handleEdit = (task) => {
    setForm({
      title: task.title,
      subject: task.subject,
      dueDate: task.dueDate || "",
      priority: task.priority,
      description: task.description || ""
    });

    setEditingId(task.id);
    setActivePage("addTask");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  // =====================================
  // 6. DELETE TASK
  // =====================================

  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this task?"
    );

    if (confirmDelete) {
      setTaskError("");
      const requestGeneration = sessionGeneration.current;

      try {
        await requestTasks(`/${encodeURIComponent(id)}`, {
          method: "DELETE"
        });

        if (requestGeneration !== sessionGeneration.current) {
          return;
        }

        setTasks((previousTasks) =>
          previousTasks.filter((task) => task.id !== id)
        );
      } catch (error) {
        if (requestGeneration === sessionGeneration.current) {
          setTaskError(error.message || "Unable to delete the study task.");
        }
      }
    }
  };

  // =====================================
  // 7. COMPLETE TASK
  // =====================================

  const handleComplete = async (id) => {
    const task = tasks.find((currentTask) => currentTask.id === id);

    if (!task) {
      return;
    }

    setTaskError("");
    const requestGeneration = sessionGeneration.current;

    try {
      const result = await requestTasks(`/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify({ completed: !task.completed })
      });

      if (!result.task) {
        throw new Error("The task service did not return the updated task.");
      }

      if (requestGeneration !== sessionGeneration.current) {
        return;
      }

      const updatedTask = normalizeTask(result.task);
      setTasks((previousTasks) =>
        previousTasks.map((currentTask) =>
          currentTask.id === id ? updatedTask : currentTask
        )
      );
    } catch (error) {
      if (requestGeneration === sessionGeneration.current) {
        setTaskError(error.message || "Unable to update task completion.");
      }
    }
  };

  if (!isAuthenticated) {
  return authScreen === "signup" ? (
    <Signup
      onSwitch={() => setAuthScreen("login")}
      onSubmit={async (data) => {
        // const response = await fetch("http://localhost:5000/api/auth/signup", {
          const response = await fetch(`${API_BASE_URL}/api/auth/signup`,{
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(data)
        });
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Unable to create account.");
        }

        return result;
      }}
    />
  ) : (
    <Login
      onSwitch={() => setAuthScreen("signup")}
      onSubmit={async (data) => {
        // const response = await fetch("http://localhost:5000/api/auth/login", {
        const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(data)
        });
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Unable to log in.");
        }

        if (!result.token) {
          throw new Error("Login response did not include a token.");
        }

        localStorage.setItem("studyflow_token", result.token);
        setCurrentStudent(
          result.student &&
          typeof result.student.name === "string" &&
          typeof result.student.email === "string"
            ? {
                name: result.student.name,
                email: result.student.email
              }
            : null
        );
        setIsProfileOpen(false);
        setProfileError("");
        setLoginSuccess(true);
        setIsAuthenticated(true);
      }}
    />
  );
}

  // =====================================
  // 8. DASHBOARD CALCULATIONS
  // =====================================

  const totalTasks = tasks.length;

  const completedTasks = tasks.filter(
    (task) => task.completed
  ).length;

  const pendingTasks = totalTasks - completedTasks;

  const progress =
    totalTasks === 0
      ? 0
      : Math.round((completedTasks / totalTasks) * 100);

  // =====================================
  // 9. FILTER AND SEARCH
  // =====================================

  const filteredTasks = tasks.filter((task) => {

    const matchesSearch =
      task.title.toLowerCase().includes(search.toLowerCase()) ||
      task.subject.toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      filter === "All" ||
      (filter === "Pending" && !task.completed) ||
      (filter === "Completed" && task.completed);

    return matchesSearch && matchesFilter;
  });

  // =====================================
  // 10. REUSABLE TASK LIST
  // =====================================

  const renderTaskList = (taskArray) => {

    if (taskArray.length === 0) {
      return (
        <div className="empty-state">
          <div className="empty-icon">📚</div>
          <h3>No study tasks found</h3>
          <p>Add a new study task to get started.</p>
        </div>
      );
    }

    return (
      <div className="task-list">

        {taskArray.map((task) => (

          <div className="task-row" key={task.id}>

            <input
              type="checkbox"
              checked={task.completed}
              onChange={() => handleComplete(task.id)}
              aria-label="Mark task complete"
            />

            <div className="task-details">

              <strong className={task.completed ? "completed" : ""}>
                {task.title}
              </strong>

              <span>
                Subject: {task.subject}
              </span>

              {task.dueDate && (
                <p>Due date: {task.dueDate}</p>
              )}

              {task.description && (
                <p>{task.description}</p>
              )}

            </div>

            <span className={`priority ${task.priority.toLowerCase()}`}>
              {task.priority}
            </span>

            <span className={`status ${
              task.completed
                ? "completed-status"
                : "pending-status"
            }`}>
              {task.completed ? "Completed" : "Pending"}
            </span>

            <div className="task-actions">

              <button
                type="button"
                className="edit-button"
                onClick={() => handleEdit(task)}
              >
                Edit
              </button>

              <button
                type="button"
                className="delete-button"
                onClick={() => handleDelete(task.id)}
              >
                Delete
              </button>

            </div>

          </div>

        ))}

      </div>
    );
  };

  // =====================================
  // 11. SIDEBAR
  // =====================================

  return (

    <div className="app-container">

      <aside className="sidebar">

        <div className="brand">

          <div className="brand-icon">S</div>

          <h2>StudyFlow</h2>

        </div>

        <p className="menu-label">WORKSPACE</p>

        <nav>

          <button
            className={`nav-link ${
              activePage === "dashboard" ? "active" : ""
            }`}
            onClick={() => handleNavigation("dashboard")}
          >
            <span>▦</span>
            Dashboard
          </button>

          <button
            className={`nav-link ${
              activePage === "addTask" ? "active" : ""
            }`}
            onClick={() => handleNavigation("addTask")}
          >
            <span>＋</span>
            Add Study Task
          </button>

          <button
            className={`nav-link ${
              activePage === "myTasks" ? "active" : ""
            }`}
            onClick={() => handleNavigation("myTasks")}
          >
            <span>✓</span>
            My Tasks
          </button>

          <button
            className={`nav-link ${
              activePage === "progress" ? "active" : ""
            }`}
            onClick={() => handleNavigation("progress")}
          >
            <span>◷</span>
            My Progress
          </button>

        </nav>

        <div className="sidebar-bottom">

          <button
            type="button"
            className="profile-avatar"
            aria-label="Open student profile"
            aria-expanded={isProfileOpen}
            onClick={handleProfileClick}
          >
            ST
          </button>

          <div>
            <strong>{currentStudent?.name || "Student"}</strong>
            <p>{currentStudent?.email || "Learning Workspace"}</p>
          </div>

          {isProfileOpen && (
            <div className="profile-panel" role="dialog" aria-label="Student profile">
              <h2>Student Profile</h2>
              {isProfileLoading ? (
                <p className="profile-status" role="status">Loading profile...</p>
              ) : profileError ? (
                <p className="profile-error" role="alert">{profileError}</p>
              ) : currentStudent ? (
                <div className="profile-details">
                  <strong>{currentStudent.name}</strong>
                  <span>{currentStudent.email}</span>
                </div>
              ) : null}
              <button
                type="button"
                className="profile-signout-button"
                onClick={handleSignOut}
              >
                Sign Out
              </button>
            </div>
          )}

        </div>

      </aside>

      {/* =====================================
          12. MAIN CONTENT
      ===================================== */}

      <main className="main-content">
        {isTasksLoading && (
          <p className="auth-message auth-message-success" role="status">
            Loading your study tasks...
          </p>
        )}
        {taskError && (
          <p className="auth-message auth-message-error" role="alert">
            {taskError}
          </p>
        )}
        {loginSuccess && (
          <p className="auth-message auth-message-success" role="status">
            Login successful.
          </p>
        )}

        {/* =====================================
            DASHBOARD PAGE
        ===================================== */}

        {activePage === "dashboard" && (

          <>

            <div className="topbar">

              <div>
                <p className="welcome">STUDENT WORKSPACE</p>
                <h1>My Dashboard</h1>
                <p className="subtitle">
                  Organize your studies and achieve your goals.
                </p>
              </div>

              <span className="date-label">
                Learn • Plan • Achieve
              </span>

            </div>

            <div className="stats-grid">

              <div className="stat-card">
                <div className="stat-icon purple">▦</div>
                <p>Total Tasks</p>
                <h2>{totalTasks}</h2>
                <span>All your study tasks</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon orange">◷</div>
                <p>Pending Tasks</p>
                <h2>{pendingTasks}</h2>
                <span>Tasks remaining</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon green">✓</div>
                <p>Completed Tasks</p>
                <h2>{completedTasks}</h2>
                <span>Tasks finished</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon blue">↗</div>
                <p>Study Progress</p>
                <h2>{progress}%</h2>
                <span>Overall completion</span>
              </div>

            </div>

            <div className="progress-card">

              <div className="section-heading">
                <div>
                  <h2>Overall Study Progress</h2>
                  <p>Track your learning achievements.</p>
                </div>

                <strong>{progress}%</strong>
              </div>

              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <p className="progress-caption">
                {completedTasks} out of {totalTasks} tasks completed
              </p>

            </div>

            <div className="tasks-card">

              <div className="section-heading">

                <div>
                  <h2>Recent Study Tasks</h2>
                  <p>Your latest learning activities.</p>
                </div>

                <button
                  type="button"
                  className="add-button"
                  onClick={() => handleNavigation("myTasks")}
                >
                  View All
                </button>

              </div>

              {renderTaskList(
                [...tasks]
                  .sort((a, b) => b.id - a.id)
                  .slice(0, 5)
              )}

            </div>

            <div className="section-heading">
              <div>
                <h2>Ready for your next study session?</h2>
                <p>Keep learning and make progress every day.</p>
              </div>

              <button
                type="button"
                className="add-button"
                onClick={() => handleNavigation("addTask")}
              >
                + Add New Task
              </button>
            </div>

          </>

        )}

        {/* =====================================
            ADD STUDY TASK PAGE
        ===================================== */}

        {activePage === "addTask" && (

          <>

            <div className="topbar">
              <div>
                <p className="welcome">STUDENT WORKSPACE</p>

                <h1>
                  {editingId !== null ? "Edit Study Task" : "Add Study Task"}
                </h1>

                <p className="subtitle">
                  Plan your learning activities and manage your time.
                </p>
              </div>
            </div>

            <div className="task-form-card">

              <div className="section-heading">
                <div>
                  <h2>
                    {editingId !== null
                      ? "Update Task Details"
                      : "Create a New Task"}
                  </h2>

                  <p>Enter the details of your study activity.</p>
                </div>
              </div>

              <form className="task-form" onSubmit={handleSubmit}>

                <div className="form-group full-width">

                  <label>Task Title *</label>

                  <input
                    type="text"
                    name="title"
                    placeholder="Example: Complete Java Collections"
                    value={form.title}
                    onChange={handleChange}
                    required
                  />

                </div>

                <div className="form-group">

                  <label>Subject *</label>

                  <input
                    type="text"
                    name="subject"
                    placeholder="Example: Core Java"
                    value={form.subject}
                    onChange={handleChange}
                    required
                  />

                </div>

                <div className="form-group">

                  <label>Due Date</label>

                  <input
                    type="date"
                    name="dueDate"
                    value={form.dueDate}
                    onChange={handleChange}
                  />

                </div>

                <div className="form-group">

                  <label>Priority</label>

                  <select
                    name="priority"
                    value={form.priority}
                    onChange={handleChange}
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>

                </div>

                <div className="form-group full-width">

                  <label>Description</label>

                  <textarea
                    name="description"
                    placeholder="Enter additional details about your study task..."
                    value={form.description}
                    onChange={handleChange}
                  />

                </div>

                <div className="form-actions full-width">

                  <button type="submit" className="add-button">
                    {editingId !== null ? "Update Task" : "Save Task"}
                  </button>

                  <button
                    type="button"
                    className="cancel-button"
                    onClick={() => handleNavigation("dashboard")}
                  >
                    Cancel
                  </button>

                </div>

              </form>

            </div>

          </>

        )}

        {/* =====================================
            MY TASKS PAGE
        ===================================== */}

        {activePage === "myTasks" && (

          <>

            <div className="topbar">

              <div>
                <p className="welcome">STUDENT WORKSPACE</p>
                <h1>My Study Tasks</h1>
                <p className="subtitle">
                  Manage, update and complete your learning activities.
                </p>
              </div>

              <button
                type="button"
                className="add-button"
                onClick={() => handleNavigation("addTask")}
              >
                + Add Task
              </button>

            </div>

            <div className="tasks-card">

              <div className="section-heading task-heading">

                <div>
                  <h2>All Tasks</h2>
                  <p>{totalTasks} tasks in your workspace</p>
                </div>

                <select
                  className="filter-select"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  <option value="All">All Tasks</option>
                  <option value="Pending">Pending</option>
                  <option value="Completed">Completed</option>
                </select>

              </div>

              <input
                className="search-input"
                type="text"
                placeholder="Search by task title or subject..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              {renderTaskList(filteredTasks)}

            </div>

          </>

        )}

        {/* =====================================
            MY PROGRESS PAGE
        ===================================== */}

        {activePage === "progress" && (

          <>

            <div className="topbar">

              <div>
                <p className="welcome">STUDENT WORKSPACE</p>
                <h1>My Progress</h1>
                <p className="subtitle">
                  Review your learning performance and achievements.
                </p>
              </div>

            </div>

            <div className="stats-grid">

              <div className="stat-card">
                <div className="stat-icon purple">▦</div>
                <p>Total Tasks</p>
                <h2>{totalTasks}</h2>
                <span>Tasks created</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon orange">◷</div>
                <p>Pending Tasks</p>
                <h2>{pendingTasks}</h2>
                <span>Tasks to complete</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon green">✓</div>
                <p>Completed Tasks</p>
                <h2>{completedTasks}</h2>
                <span>Successfully finished</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon blue">↗</div>
                <p>Completion Rate</p>
                <h2>{progress}%</h2>
                <span>Overall performance</span>
              </div>

            </div>

            <div className="progress-card">

              <div className="section-heading">
                <div>
                  <h2>Your Learning Progress</h2>
                  <p>Percentage of study tasks completed.</p>
                </div>

                <strong>{progress}%</strong>
              </div>

              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <p className="progress-caption">
                You have completed {completedTasks} of {totalTasks} tasks.
              </p>

            </div>

            <div className="tasks-card">

              <div className="section-heading">
                <div>
                  <h2>Completed Activities</h2>
                  <p>Your finished study tasks.</p>
                </div>
              </div>

              {renderTaskList(
                tasks.filter((task) => task.completed)
              )}

            </div>

          </>

        )}

        <footer>
          StudyFlow © {new Date().getFullYear()} | Student Learning Workspace
        </footer>

      </main>

    </div>

  );
}

export default App;
