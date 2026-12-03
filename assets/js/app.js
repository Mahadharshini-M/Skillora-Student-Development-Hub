/* =========================================================
   STUDENT SKILL HUB — CORE APPLICATION SCRIPT
   Frontend-only prototype using localStorage for evaluation demo.
========================================================= */

document.addEventListener("DOMContentLoaded", function () {
  console.log("Student Skill Hub initialized successfully.");

  // =======================================================
  // 1. REUSABLE STORAGE, SESSION & BACKEND API UTILITIES
  // =======================================================
  const isLocalHost =
    ["localhost", "127.0.0.1", ""].includes(window.location.hostname) ||
    window.location.protocol === "file:";
  const PRODUCTION_API_URL = "/api";
  const API_BASE_URL =
    window.SKILLORA_API_URL || (isLocalHost ? "http://localhost:5000/api" : PRODUCTION_API_URL);

  const STORAGE = {
    users: "ssh_demo_users",
    current: "ssh_demo_current_user",
    skills: "ssh_demo_skills",
    goals: "ssh_demo_goals"
  };

  const SESSION_KEYS = {
    token: "skillora_auth_token",
    user: "skillora_auth_user",
    redirect: "ssh_redirect_after_login"
  };

  const read = (key, fallback) => {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      console.warn("Could not read saved data:", error);
      return fallback;
    }
  };

  const save = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error("Could not save data:", error);
    }
  };

  const getToken = () => sessionStorage.getItem(SESSION_KEYS.token);

  const currentUser = () => {
    try {
      const sessionUser = sessionStorage.getItem(SESSION_KEYS.user);
      if (sessionUser) return JSON.parse(sessionUser);
    } catch (e) {
      console.warn("Could not parse session user:", e);
    }
    return read(STORAGE.current, null);
  };

  const setCurrentUser = (user) => {
    save(STORAGE.current, user);
  };

  const setSession = (token, user) => {
    if (token) sessionStorage.setItem(SESSION_KEYS.token, token);
    if (user) {
      // Safe student profile object (never store passwords or hashes)
      const safeUser = {
        id: user.id,
        name: user.name,
        email: (user.email || "").toLowerCase(),
        department: user.department || "",
        college: user.college || "",
        bio: user.bio || "",
        avatar_initials: user.avatar_initials || initials(user.name),
        profile_picture: user.profile_picture || null,
        is_public: user.is_public !== undefined ? Boolean(user.is_public) : true,
        graduation_year: user.graduation_year || null
      };
      sessionStorage.setItem(SESSION_KEYS.user, JSON.stringify(safeUser));
      save(STORAGE.current, safeUser);
    }
  };

  const clearSession = () => {
    sessionStorage.removeItem(SESSION_KEYS.token);
    sessionStorage.removeItem(SESSION_KEYS.user);
    sessionStorage.removeItem(SESSION_KEYS.redirect);
    localStorage.removeItem(STORAGE.current);
  };

  /**
   * Unified API client for communicating with Express backend
   */
  const apiRequest = async (endpoint, method = "GET", body = null) => {
    const headers = { "Content-Type": "application/json" };
    const token = getToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const config = { method, headers };
    if (body) {
      config.body = JSON.stringify(body);
    }

    try {
      const res = await fetch(`${API_BASE_URL}${endpoint}`, config);
      const data = await res.json().catch(() => ({}));
      return { ok: res.ok, status: res.status, data };
    } catch (err) {
      console.warn(`[Skillora API] Connection failed (${method} ${endpoint}):`, err);
      return {
        ok: false,
        status: 0,
        data: {
          success: false,
          message: "Cannot connect to Skillora server. Please check your network or verify the backend server is running."
        }
      };
    }
  };

  const userKey = (type) => {
    const user = currentUser();
    return `${STORAGE[type]}_${user ? user.email.toLowerCase() : "guest"}`;
  };

  const getSkills = () => read(userKey("skills"), []);
  const setSkills = (items) => save(userKey("skills"), items);
  const getGoals = () => read(userKey("goals"), []);
  const setGoals = (items) => save(userKey("goals"), items);
  const PROJ_KEY = () => {
    const user = currentUser();
    return user ? `ssh_demo_projects_${user.email.toLowerCase()}` : null;
  };
  const getProjects = () => {
    const key = PROJ_KEY();
    return key ? read(key, []) : [];
  };
  const setProjects = (items) => {
    const key = PROJ_KEY();
    if (key) save(key, items);
  };

  const DEFAULT_CERTS = [
    {
      id: "demo-1",
      title: "Generative AI Mastermind",
      issuing_organization: "INTOPZ",
      issue_date: "August 13, 2026",
      has_file: false,
      credential_url: "assets/images/certificates/intopz-ai.jpeg",
      certificate_file: "assets/images/certificates/intopz-ai.jpeg",
    },
    {
      id: "demo-2",
      title: "Cognizant Technverse Hackathon 2026",
      issuing_organization: "Cognizant",
      issue_date: "2026",
      has_file: false,
      credential_url: "assets/images/certificates/cognizant-hackathon.jpeg",
      certificate_file: "assets/images/certificates/cognizant-hackathon.jpeg",
    },
    {
      id: "demo-3",
      title: "AI for Students: Build Your Own Generative AI Model",
      issuing_organization: "NxtWave",
      issue_date: "February 23, 2025",
      has_file: false,
      credential_url: "assets/images/certificates/nxtwave-ai.jpeg",
      certificate_file: "assets/images/certificates/nxtwave-ai.jpeg",
    },
    {
      id: "demo-4",
      title: "AI Compute Services Fostering Infrastructure and Platform Facilities",
      issuing_organization: "Alibaba Cloud Academy",
      issue_date: "2025",
      has_file: false,
      credential_url: "assets/images/certificates/alibaba-cloud.jpeg",
      certificate_file: "assets/images/certificates/alibaba-cloud.jpeg",
    },
    {
      id: "demo-5",
      title: "Privacy and Security in Online Social Media",
      issuing_organization: "NPTEL / SWAYAM",
      issue_date: "Jan – Apr 2025",
      has_file: false,
      credential_url: "assets/images/certificates/nptel-security.jpeg",
      certificate_file: "assets/images/certificates/nptel-security.jpeg",
    },
  ];

  const CERT_KEY = () => {
    const user = currentUser();
    return user ? `ssh_demo_certs_${user.email.toLowerCase()}` : null;
  };
  const getCertificates = () => {
    const key = CERT_KEY();
    if (!key) return DEFAULT_CERTS;
    const stored = read(key, null);
    return stored !== null ? stored : DEFAULT_CERTS;
  };
  const setCertificates = (items) => {
    const key = CERT_KEY();
    if (key) save(key, items);
  };

  const ACH_KEY = () => {
    const user = currentUser();
    return user ? `ssh_demo_achievements_${user.email.toLowerCase()}` : null;
  };
  const getAchievements = () => {
    const key = ACH_KEY();
    return key ? read(key, []) : [];
  };
  const setAchievements = (items) => {
    const key = ACH_KEY();
    if (key) save(key, items);
  };

  const RESUME_KEY = () => {
    const user = currentUser();
    return user ? `ssh_demo_resumes_${user.email.toLowerCase()}` : null;
  };
  const getResumes = () => {
    const key = RESUME_KEY();
    return key ? read(key, []) : [];
  };
  const setResumes = (items) => {
    const key = RESUME_KEY();
    if (key) save(key, items);
  };

  const formatFileSize = (bytes) => {
    const b = Number(bytes || 0);
    if (b < 1024) return `${b} bytes`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / (1024 * 1024)).toFixed(2)} MB`;
  };

  const formatResumeExt = (fileName, fileType) => {
    const name = String(fileName || "");
    const dot = name.lastIndexOf(".");
    if (dot !== -1) return name.slice(dot + 1).toUpperCase();
    if (String(fileType).includes("pdf")) return "PDF";
    if (String(fileType).includes("wordprocessingml")) return "DOCX";
    if (String(fileType).includes("msword")) return "DOC";
    return "FILE";
  };

  const escapeHTML = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char]));

  const initials = (name) =>
    String(name || "Student")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] || "")
      .join("")
      .toUpperCase() || "ST";

  /**
   * Render avatar either with uploaded image or student initials
   */
  const renderAvatar = (element, user) => {
    if (!element) return;
    const userInitials = initials(user ? user.name : "Student");
    if (user && user.profile_picture) {
      const src = user.profile_picture.startsWith("http") || user.profile_picture.startsWith("data:")
        ? user.profile_picture
        : `${API_BASE_URL.replace(/\/api\/?$/, "")}${user.profile_picture}`;
      element.innerHTML = `<img src="${escapeHTML(src)}" alt="${escapeHTML(user.name || "Student")}" data-fallback-initials="${escapeHTML(userInitials)}" onerror="this.parentElement.textContent=this.dataset.fallbackInitials" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block;">`;
    } else {
      element.textContent = userInitials;
    }
  };

  let toastTimer;
  function toast(message) {
    const element = document.getElementById("ssToast");
    if (!element) return;
    element.textContent = message;
    element.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => element.classList.remove("show"), 2600);
  }

  function setMessage(id, message, success = false) {
    const element = document.getElementById(id);
    if (!element) return;
    element.textContent = message;
    element.classList.toggle("success", success);
  }

  // =======================================================
  // 2. PAGE ROUTE PROTECTION & SECURE DASHBOARD ACCESS (TASKS 2 & 3)
  // =======================================================
  const page = (location.pathname.split("/").pop() || "index.html").toLowerCase();

  const protectedPages = [
    "dashboard.html",
    "profile.html",
    "skills.html",
    "projects.html",
    "certificates.html",
    "achievements.html",
    "resume.html"
  ];

  const signedIn = currentUser();
  const hasToken = !!getToken();

  // Redirect authenticated students away from login/register to dashboard
  if ((page === "login.html" || page === "register.html") && signedIn && hasToken) {
    location.replace("dashboard.html");
    return;
  }

  // Protect private student pages against unauthenticated access
  if (protectedPages.includes(page) && (!signedIn || !hasToken)) {
    sessionStorage.setItem(SESSION_KEYS.redirect, page);
    location.replace("login.html");
    return;
  }

  // Asynchronously verify token with backend on protected pages
  if (protectedPages.includes(page) && hasToken) {
    apiRequest("/auth/me").then(({ ok, status, data }) => {
      if (!ok && status === 401) {
        clearSession();
        sessionStorage.setItem(SESSION_KEYS.redirect, page);
        location.replace("login.html?session=expired");
      } else if (ok && data.user) {
        // Sync verified database profile into session state
        setSession(getToken(), data.user);
        const dashboardName = document.getElementById("dashboardName");
        if (dashboardName && data.user.name) {
          dashboardName.textContent = data.user.name.split(" ")[0] || "Student";
        }
        const topbarAvatar = document.querySelector(".dashboard-topbar .topbar-avatar");
        if (topbarAvatar) renderAvatar(topbarAvatar, data.user);
        const sidebarAvatar = document.querySelector(".sidebar-profile .sidebar-avatar");
        if (sidebarAvatar) renderAvatar(sidebarAvatar, data.user);
      }
    });
  }

  // =======================================================
  // 3. SECURE LOGOUT HANDLER (TASKS 2 & 3)
  // =======================================================
  async function handleLogout(event) {
    if (event) event.preventDefault();
    try {
      await apiRequest("/auth/logout", "POST");
    } catch (_) {}
    clearSession();
    toast("Logged out successfully.");
    setTimeout(() => {
      location.href = "index.html";
    }, 150);
  }

  document.querySelectorAll("[data-logout], .logout-link").forEach((link) => {
    link.hidden = !signedIn;
    link.addEventListener("click", handleLogout);
  });

  // =======================================================
  // 4. NAVIGATION STATE & DYNAMIC AUTH LINKS (TASK 1)
  // =======================================================
  document.querySelectorAll("[data-nav]").forEach((link) => {
    const navTarget = link.dataset.nav;
    if (page === navTarget + ".html" || (page === "index.html" && navTarget === "index")) {
      link.classList.add("active");
    }
  });

  document.querySelectorAll(".sidebar-nav .sidebar-link").forEach((link) => {
    const href = link.getAttribute("href");
    if (href && href.toLowerCase() === page) {
      link.classList.add("active");
    }
  });

  document.querySelectorAll("[data-auth-link]").forEach((link) => {
    link.hidden = !!signedIn;
  });

  // =======================================================
  // 5. DYNAMIC STUDENT IDENTITY (TASK 2)
  // =======================================================
  if (signedIn) {
    const userInitials = initials(signedIn.name);
    const firstName = signedIn.name.split(" ")[0] || "Student";

    const dashboardName = document.getElementById("dashboardName");
    if (dashboardName) {
      dashboardName.textContent = firstName;
    }

    const sidebarAvatar = document.querySelector(".sidebar-profile .sidebar-avatar");
    if (sidebarAvatar) {
      renderAvatar(sidebarAvatar, signedIn);
    }

    const sidebarName = document.querySelector(".sidebar-profile strong");
    if (sidebarName) {
      sidebarName.textContent = signedIn.name;
    }

    const sidebarRole = document.querySelector(".sidebar-profile span");
    if (sidebarRole) {
      sidebarRole.textContent = signedIn.department || "Student";
    }

    const topbarAvatar = document.querySelector(".dashboard-topbar .topbar-avatar");
    if (topbarAvatar) {
      renderAvatar(topbarAvatar, signedIn);
    }

    const certHeroStudentName = document.getElementById("certHeroName");
    if (certHeroStudentName) {
      certHeroStudentName.textContent = signedIn.name;
    }

    const studentQueryParam = new URLSearchParams(window.location.search).get("student");
    const studentIdQueryParam = new URLSearchParams(window.location.search).get("studentId");
    if (page === "public-profile.html" && !studentQueryParam && !studentIdQueryParam) {
      const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
      setText("publicTopbarName", signedIn.name);
      setText("publicName", signedIn.name);
      setText("publicFooterName", signedIn.name);
      setText("publicRole", signedIn.department ? signedIn.department + " Student" : "Student");
      setText("publicCollege", "🎓 " + (signedIn.college || "Skillora Member"));
      setText("publicFooterRole", signedIn.department || "Skillora Member");
      if (document.getElementById("publicBio") && signedIn.bio) {
        document.getElementById("publicBio").textContent = signedIn.bio;
      }

      const publicAvatar = document.getElementById("publicAvatar");
      if (publicAvatar) {
        const verified = publicAvatar.querySelector(".profile-verified");
        renderAvatar(publicAvatar, signedIn);
        if (verified) publicAvatar.appendChild(verified);
      }

      // Sync skills from backend for signed-in preview
      if (getToken()) {
        apiRequest("/skills", "GET").then((res) => {
          if (res.ok && res.data && res.data.skills) {
            setSkills(res.data.skills);
            const sl = document.getElementById("publicSkillList");
            const skEl = document.getElementById("statSkillsCount");
            if (skEl) skEl.textContent = String(res.data.skills.length).padStart(2, "0");
            if (sl) {
              sl.innerHTML = res.data.skills.length
                ? res.data.skills.slice(0, 6).map((s) => `
                  <div class="public-skill">
                    <div class="public-skill-header"><span>${escapeHTML(s.name)}</span><strong>${Number(s.progress)}%</strong></div>
                    <div class="public-progress"><div style="width:${Number(s.progress)}%"></div></div>
                  </div>`).join("")
                : `<div class="ss-empty"><strong>No skills added yet.</strong></div>`;
            }
          }
        });
      }

      // Populate skills
      const skillList = document.getElementById("publicSkillList");
      if (skillList) {
        const skills = getSkills();
        if (skills.length) {
          skillList.innerHTML = skills.slice(0, 6).map((s) => `
            <div class="public-skill">
              <div class="public-skill-header"><span>${escapeHTML(s.name)}</span><strong>${Number(s.progress)}%</strong></div>
              <div class="public-progress"><div style="width:${Number(s.progress)}%"></div></div>
            </div>`).join("");
        }
      }

      // Populate projects
      const projList = document.getElementById("publicProjectList");
      const renderPublicProjects = (projects) => {
        if (!projList) return;
        if (projects && projects.length) {
          projList.innerHTML = projects.slice(0, 2).map((p) => `
            <article class="public-project-card">
              <div class="project-icon purple-project">📋</div>
              <div class="public-project-content">
                <span>${escapeHTML(p.status)}</span>
                <h3>${escapeHTML(p.title)}</h3>
                <p>${escapeHTML(p.description || p.desc || "")}</p>
                <div class="project-tech">${(p.technologies || p.tech || "").split(",").filter(Boolean).map((t)=>`<span>${escapeHTML(t.trim())}</span>`).join("")}</div>
              </div>
            </article>`).join("");
        }
      };

      if (projList) {
        renderPublicProjects(getProjects());
      }

      // Populate certificates
      const certList = document.getElementById("publicCertList");
      const renderPublicCerts = (certs) => {
        if (!certList) return;
        if (certs && certs.length) {
          certList.innerHTML = certs.slice(0, 5).map((c) => `
            <div class="public-certificate">
              <div class="certificate-small-icon">🏅</div>
              <div>
                <h3>${escapeHTML(c.title)}</h3>
                <p>${escapeHTML(c.issuing_organization || c.issuer || "")} · ${escapeHTML(c.issue_date || c.date || "")}</p>
              </div>
              <span>✓ Verified</span>
            </div>`).join("");
        }
      };

      if (certList) {
        renderPublicCerts(getCertificates());
      }

      // Populate achievements
      const achList = document.getElementById("publicAchievementList");
      const renderPublicAchievements = (achievements) => {
        if (!achList) return;
        if (achievements && achievements.length) {
          achList.innerHTML = achievements.slice(0, 5).map((a) => `
            <div class="public-certificate" style="margin-bottom:8px">
              <div class="certificate-small-icon">★</div>
              <div>
                <h3>${escapeHTML(a.title)}</h3>
                <p>${escapeHTML(a.category)}${a.issuing_organization ? ` · ${escapeHTML(a.issuing_organization)}` : ""} · ${escapeHTML(a.achievement_date || "")}</p>
              </div>
              ${a.credential_url ? `<a href="${escapeHTML(a.credential_url)}" target="_blank" rel="noopener" style="font-size:0.75rem;color:var(--skl-primary);font-weight:600;text-decoration:none">Verify ↗</a>` : `<span>★ Earned</span>`}
            </div>`).join("");
        } else {
          achList.innerHTML = `<p style="color:var(--skl-muted);font-size:0.85rem">No achievements added yet.</p>`;
        }
      };

      if (achList) {
        renderPublicAchievements(getAchievements());
      }

      // Stats
      const u = currentUser();
      if (u) {
        const sk = read(`ssh_demo_skills_${u.email}`, []);
        const pr = read(`ssh_demo_projects_${u.email}`, []);
        const cr = getCertificates();
        const ac = getAchievements();
        const setText2 = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = String(val).padStart(2,"0"); };
        setText2("statSkillsCount", sk.length);
        setText2("statProjects", pr.length);
        setText2("statCerts", cr.length);
        setText2("statAchievements", ac.length);

        // Asynchronously sync projects, certificates & achievements from backend
        if (getToken()) {
          apiRequest("/projects", "GET").then((res) => {
            if (res.ok && res.data && res.data.projects) {
              setProjects(res.data.projects);
              setText2("statProjects", res.data.projects.length);
              renderPublicProjects(res.data.projects);
            }
          });

          apiRequest("/certificates", "GET").then((res) => {
            if (res.ok && res.data && res.data.certificates) {
              setCertificates(res.data.certificates);
              setText2("statCerts", res.data.certificates.length);
              renderPublicCerts(res.data.certificates);
            }
          });
        }

        // Load public achievements strictly via scoped public endpoint (without exposing auth tokens)
        if (u.id) {
          fetch(`${API_BASE_URL}/achievements/public/${encodeURIComponent(u.id)}`)
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
              if (data && data.success && Array.isArray(data.achievements)) {
                setAchievements(data.achievements);
                setText2("statAchievements", data.achievements.length);
                renderPublicAchievements(data.achievements);
              }
            })
            .catch(() => {});
        }
      }
    }
  }

  // =======================================================
  // 6. BACKEND REGISTRATION INTEGRATION (TASK 1)
  // =======================================================
  const registerForm = document.getElementById("registerForm");
  if (registerForm) {
    const submitBtn = registerForm.querySelector("button[type='submit']");
    const originalBtnText = submitBtn ? submitBtn.textContent : "Create Account →";

    registerForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      setMessage("registerMessage", "");

      const form = new FormData(registerForm);
      const name = String(form.get("name") || "").trim();
      const email = String(form.get("email") || "").trim().toLowerCase();
      const department = String(form.get("department") || "").trim();
      const password = String(form.get("password") || "");
      const confirmPassword = String(form.get("confirmPassword") || "");

      // Client-side quick checks
      if (!name || !email || password.length < 6) {
        setMessage(
          "registerMessage",
          "Please complete all required fields. Password must be at least 6 characters."
        );
        return;
      }
      if (password !== confirmPassword) {
        setMessage("registerMessage", "Passwords do not match. Please try again.");
        document.getElementById("confirmPassword")?.focus();
        return;
      }

      // Prevent duplicate submissions by disabling button
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Creating Account...";
      }

      // Send payload to backend API (never storing plain text passwords)
      const res = await apiRequest("/auth/register", "POST", {
        name,
        email,
        password,
        department: department || undefined,
        college: "Skillora Academy"
      });

      if (!res.ok) {
        // Re-enable button on error
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalBtnText;
        }

        if (res.status === 409) {
          setMessage(
            "registerMessage",
            "An account with this email address already exists. Please log in."
          );
        } else if (res.status === 400 && res.data.errors && res.data.errors.length) {
          setMessage("registerMessage", res.data.errors[0].message);
        } else if (res.status === 503) {
          setMessage(
            "registerMessage",
            "Database service is temporarily unavailable. Please verify MySQL is running."
          );
        } else if (res.status === 0) {
          setMessage(
            "registerMessage",
            "Cannot connect to Skillora server. Please check your network or verify the backend server is running."
          );
        } else {
          setMessage(
            "registerMessage",
            res.data.message || "Registration failed. Please try again."
          );
        }
        return;
      }

      // Registration successful: save session and redirect
      const { token, user } = res.data;
      setSession(token, user);
      setMessage("registerMessage", "Account created successfully! Redirecting...", true);
      toast("Account created successfully!");

      const redirect = sessionStorage.getItem(SESSION_KEYS.redirect) || "dashboard.html";
      sessionStorage.removeItem(SESSION_KEYS.redirect);
      setTimeout(() => {
        location.href = redirect;
      }, 400);
    });
  }

  // =======================================================
  // 7. BACKEND LOGIN INTEGRATION (TASK 2)
  // =======================================================
  const loginForm = document.getElementById("loginForm");
  if (loginForm) {
    const submitBtn = loginForm.querySelector("button[type='submit']");
    const originalBtnText = submitBtn ? submitBtn.textContent : "Log in →";

    // Detect session expired redirect
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get("session") === "expired") {
      setMessage("loginMessage", "Your session has expired. Please log in again.");
    }

    loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      setMessage("loginMessage", "");

      const email = String(new FormData(loginForm).get("email") || "").trim().toLowerCase();
      const password = String(new FormData(loginForm).get("password") || "");

      if (!email || !password) {
        setMessage("loginMessage", "Please enter both your email address and password.");
        return;
      }

      // Prevent duplicate submissions by disabling button
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Logging in...";
      }

      // Authenticate against Express backend
      const res = await apiRequest("/auth/login", "POST", { email, password });

      if (!res.ok) {
        // Re-enable button on error
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalBtnText;
        }

        if (res.status === 401) {
          setMessage("loginMessage", "Invalid email or password. Please try again.");
        } else if (res.status === 503) {
          setMessage(
            "loginMessage",
            "Database service is temporarily unavailable. Please verify MySQL is running."
          );
        } else if (res.status === 0) {
          setMessage(
            "loginMessage",
            "Cannot connect to Skillora server. Please check your network or verify the backend server is running."
          );
        } else {
          setMessage(
            "loginMessage",
            res.data.message || "Login failed. Please check your credentials."
          );
        }
        return;
      }

      // Authentication successful: save JWT token and sanitized profile
      const { token, user } = res.data;
      setSession(token, user);
      setMessage("loginMessage", "Login successful! Redirecting...", true);
      toast(`Welcome back, ${user.name}!`);

      const redirect = sessionStorage.getItem(SESSION_KEYS.redirect) || "dashboard.html";
      sessionStorage.removeItem(SESSION_KEYS.redirect);
      setTimeout(() => {
        location.href = redirect;
      }, 400);
    });
  }

  // Password visibility toggle helpers
  const setupPwToggle = (toggleId, inputId) => {
    const toggleBtn = document.getElementById(toggleId);
    const input = document.getElementById(inputId);
    if (toggleBtn && input) {
      toggleBtn.addEventListener("click", () => {
        const isPassword = input.type === "password";
        input.type = isPassword ? "text" : "password";
        toggleBtn.setAttribute("aria-label", isPassword ? "Hide password" : "Show password");
      });
    }
  };
  setupPwToggle("registerPwToggle", "registerPassword");
  setupPwToggle("loginPwToggle", "loginPassword");

  // =======================================================
  // 8. STUDENT PROFILE MANAGEMENT WORKFLOW (STAGE 4)
  // =======================================================
  const profileForm = document.getElementById("profileForm");
  if (profileForm) {
    const user = currentUser();
    const saveBtn = document.getElementById("saveProfileBtn");
    const originalSaveText = saveBtn ? saveBtn.textContent : "Save profile";

    const refreshProfileHeader = (data) => {
      const student = data || currentUser() || {};
      const name = student.name || "Student";
      const heading = document.getElementById("profileHeading");
      const emailText = document.getElementById("profileEmailText");
      const avatarEl = document.getElementById("profileAvatar");

      if (heading) heading.textContent = name;
      if (emailText) emailText.textContent = student.email || "Update your details below.";
      if (avatarEl) renderAvatar(avatarEl, student);
    };

    // 1. Fetch latest profile from MySQL backend
    const loadBackendProfile = async () => {
      if (!getToken()) return;
      const res = await apiRequest("/profile", "GET");
      if (res.ok && res.data && res.data.profile) {
        const student = res.data.profile;
        setSession(getToken(), student);

        const nameInput = document.getElementById("profileName");
        const emailInput = document.getElementById("profileEmail");
        const deptInput = document.getElementById("profileDepartment");
        const collegeInput = document.getElementById("profileCollege");
        const gradYearInput = document.getElementById("profileGradYear");
        const bioInput = document.getElementById("profileBio");
        const isPublicInput = document.getElementById("profileIsPublic");

        if (nameInput) nameInput.value = student.name || "";
        if (emailInput) emailInput.value = student.email || "";
        if (deptInput) deptInput.value = student.department || "";
        if (collegeInput) collegeInput.value = student.college || "";
        if (gradYearInput) gradYearInput.value = student.graduation_year || "";
        if (bioInput) bioInput.value = student.bio || "";
        if (isPublicInput) isPublicInput.checked = student.is_public !== false;

        refreshProfileHeader(student);
      }
    };

    refreshProfileHeader(user);
    loadBackendProfile();

    profileForm.addEventListener("input", () => {
      const name = document.getElementById("profileName")?.value || "Student";
      const heading = document.getElementById("profileHeading");
      if (heading) heading.textContent = name;
    });

    // 2. Submit updated profile to PUT /api/profile
    profileForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      setMessage("profileMessage", "");

      const name = String(document.getElementById("profileName")?.value || "").trim();
      const department = String(document.getElementById("profileDepartment")?.value || "").trim();
      const college = String(document.getElementById("profileCollege")?.value || "").trim();
      const gradYearRaw = String(document.getElementById("profileGradYear")?.value || "").trim();
      const bio = String(document.getElementById("profileBio")?.value || "").trim();
      const isPublicInput = document.getElementById("profileIsPublic");

      if (!name) {
        setMessage("profileMessage", "Full name is required.");
        return;
      }

      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = "Saving...";
      }

      const res = await apiRequest("/profile", "PUT", {
        name,
        department,
        college,
        graduation_year: gradYearRaw ? Number(gradYearRaw) : null,
        bio,
        is_public: isPublicInput ? isPublicInput.checked : undefined
      });

      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = originalSaveText;
      }

      if (!res.ok) {
        if (res.status === 400 && res.data.errors && res.data.errors.length) {
          setMessage("profileMessage", res.data.errors[0].message);
        } else if (res.status === 503) {
          setMessage("profileMessage", "Database service is temporarily unavailable. Please try again shortly.");
        } else {
          setMessage("profileMessage", res.data.message || "Failed to update profile. Please try again.");
        }
        return;
      }

      const updatedProfile = res.data.profile;
      setSession(getToken(), updatedProfile);
      refreshProfileHeader(updatedProfile);
      setMessage("profileMessage", "Profile saved successfully to database!", true);
      toast("Profile updated successfully.");
    });

    // 3. Avatar Upload & Preview Integration
    const uploadAvatarBtn = document.getElementById("uploadAvatarBtn");
    const avatarFileInput = document.getElementById("avatarFileInput");
    const profileAvatar = document.getElementById("profileAvatar");

    if (uploadAvatarBtn && avatarFileInput) {
      uploadAvatarBtn.addEventListener("click", () => avatarFileInput.click());
    }
    if (profileAvatar && avatarFileInput) {
      profileAvatar.addEventListener("click", () => avatarFileInput.click());
    }

    if (avatarFileInput) {
      avatarFileInput.addEventListener("change", async (event) => {
        const file = event.target.files && event.target.files[0];
        if (!file) return;

        // Validate image file type
        const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
        if (!allowedTypes.includes(file.type)) {
          setMessage("profileMessage", "Only JPEG, PNG, WebP, or GIF image files are allowed.");
          return;
        }

        // Validate file size limit (5 MB)
        if (file.size > 5 * 1024 * 1024) {
          setMessage("profileMessage", "Image file size exceeds maximum limit of 5 MB.");
          return;
        }

        setMessage("profileMessage", "Uploading profile picture...");

        const formData = new FormData();
        formData.append("avatar", file);

        try {
          const token = getToken();
          const response = await fetch(`${API_BASE_URL}/profile/avatar`, {
            method: "POST",
            headers: token ? { "Authorization": `Bearer ${token}` } : {},
            body: formData
          });

          const data = await response.json().catch(() => ({}));

          if (!response.ok) {
            setMessage("profileMessage", data.message || "Avatar upload failed.");
            return;
          }

          // Persisted avatar returned from MySQL
          const updatedUser = data.profile;
          setSession(getToken(), updatedUser);
          refreshProfileHeader(updatedUser);
          setMessage("profileMessage", "Profile picture updated successfully!", true);
          toast("Profile picture updated.");
        } catch (err) {
          console.error("Avatar upload network error:", err);
          setMessage("profileMessage", "Network error during avatar upload.");
        }
      });
    }
  }

  // =======================================================
  // 9. SKILLS MANAGEMENT (STAGE 5 BACKEND REST APIS)
  // =======================================================
  const skillForm = document.getElementById("skillForm");
  const skillsList = document.getElementById("skillsList");

  function renderSkills() {
    if (!skillsList) return;
    const skills = getSkills();
    const empty = document.getElementById("skillsEmpty");
    if (empty) empty.hidden = skills.length > 0;
    const count = document.getElementById("skillCount");
    if (count) count.textContent = `${skills.length} skill${skills.length === 1 ? "" : "s"}`;

    skillsList.innerHTML = skills.map((skill) => `
      <article class="ss-skill-card" data-skill-id="${escapeHTML(skill.id)}">
        <div class="ss-skill-top">
          <div>
            <h3 class="ss-skill-name">${escapeHTML(skill.name)}</h3>
            <div class="ss-skill-meta">${escapeHTML(skill.category)} · <strong>${escapeHTML(skill.proficiency_level || "Beginner")}</strong> · ${Number(skill.progress)}% complete</div>
          </div>
          <div class="ss-skill-actions">
            <button class="ss-btn secondary small" type="button" data-edit-skill="${escapeHTML(skill.id)}">Edit</button>
            <button class="ss-btn danger small" type="button" data-delete-skill="${escapeHTML(skill.id)}">Delete</button>
          </div>
        </div>
        <div class="ss-progress" aria-label="${Number(skill.progress)}% progress"><span style="width:${Math.max(0, Math.min(100, Number(skill.progress)))}%"></span></div>
        <div class="ss-skill-bottom">
          <label style="flex:1;font-size:13px;font-weight:700" for="progress-${escapeHTML(skill.id)}">
            Update progress 
            <input id="progress-${escapeHTML(skill.id)}" data-progress-skill="${escapeHTML(skill.id)}" type="range" min="0" max="100" step="5" value="${Number(skill.progress)}" aria-label="Update ${escapeHTML(skill.name)} progress">
          </label>
          <span class="ss-pill">${Number(skill.progress) === 100 ? "Completed 🎉" : Number(skill.progress) < 30 ? "Getting started" : Number(skill.progress) < 70 ? "In progress" : "Nearly there"}</span>
        </div>
      </article>`).join("");
    updateDashboardStats();
  }

  // Load skills from backend MySQL API
  const loadBackendSkills = async () => {
    if (!getToken()) return;
    const res = await apiRequest("/skills", "GET");
    if (res.ok && res.data && res.data.skills) {
      setSkills(res.data.skills);
      renderSkills();
    }
  };

  if (skillsList) {
    renderSkills();
    loadBackendSkills();
  }

  // Add skill form submission
  if (skillForm) {
    const addBtn = document.getElementById("addSkillBtn") || skillForm.querySelector("button[type='submit']");
    const originalBtnText = addBtn ? addBtn.textContent : "＋ Add skill";

    skillForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      setMessage("skillMessage", "");

      const form = new FormData(skillForm);
      const name = String(form.get("name") || "").trim();
      const category = String(form.get("category") || "Other");
      const proficiency_level = String(form.get("proficiency_level") || "Beginner");
      const progress = Number(form.get("progress") || 0);

      if (!name) {
        setMessage("skillMessage", "Enter a skill name.");
        return;
      }

      if (addBtn) {
        addBtn.disabled = true;
        addBtn.textContent = "Adding...";
      }

      const res = await apiRequest("/skills", "POST", {
        name,
        category,
        proficiency_level,
        progress,
      });

      if (addBtn) {
        addBtn.disabled = false;
        addBtn.textContent = originalBtnText;
      }

      if (!res.ok) {
        if (res.status === 409) {
          setMessage("skillMessage", `A skill named "${name}" already exists in your matrix.`);
        } else if (res.status === 400 && res.data.errors && res.data.errors.length) {
          setMessage("skillMessage", res.data.errors[0].message);
        } else {
          setMessage("skillMessage", res.data.message || "Failed to add skill.");
        }
        return;
      }

      const newSkill = res.data.skill;
      const skills = getSkills();
      skills.unshift(newSkill);
      setSkills(skills);

      skillForm.reset();
      const defaultSlider = document.getElementById("skillProgress");
      if (defaultSlider) defaultSlider.value = "50";
      const defaultProf = document.getElementById("skillProficiency");
      if (defaultProf) defaultProf.value = "Beginner";

      setMessage("skillMessage", "Skill added successfully!", true);
      renderSkills();
      toast("Skill added successfully.");
    });
  }

  // Skill progress slider & actions event listeners
  if (skillsList) {
    skillsList.addEventListener("input", (event) => {
      const range = event.target.closest("[data-progress-skill]");
      if (!range) return;
      const skills = getSkills();
      const skill = skills.find((item) => String(item.id) === String(range.dataset.progressSkill));
      if (!skill) return;
      skill.progress = Number(range.value);

      const card = range.closest(".ss-skill-card");
      const meta = card?.querySelector(".ss-skill-meta");
      const bar = card?.querySelector(".ss-progress span");
      const pill = card?.querySelector(".ss-pill");
      if (meta) meta.innerHTML = `${escapeHTML(skill.category)} · <strong>${escapeHTML(skill.proficiency_level || "Beginner")}</strong> · ${skill.progress}% complete`;
      if (bar) bar.style.width = `${skill.progress}%`;
      if (pill) {
        pill.textContent =
          skill.progress === 100
            ? "Completed 🎉"
            : skill.progress < 30
            ? "Getting started"
            : skill.progress < 70
            ? "In progress"
            : "Nearly there";
      }
    });

    skillsList.addEventListener("change", async (event) => {
      const range = event.target.closest("[data-progress-skill]");
      if (!range) return;
      const skillId = range.dataset.progressSkill;
      const newProgress = Number(range.value);

      const skills = getSkills();
      const skill = skills.find((item) => String(item.id) === String(skillId));
      if (skill) {
        skill.progress = newProgress;
        setSkills(skills);
      }

      const res = await apiRequest(`/skills/${skillId}`, "PUT", { progress: newProgress });
      if (res.ok) {
        toast("Progress saved to database.");
        updateDashboardStats();
      } else {
        toast("Failed to save progress to server.");
      }
    });

    skillsList.addEventListener("click", async (event) => {
      const edit = event.target.closest("[data-edit-skill]");
      const remove = event.target.closest("[data-delete-skill]");

      if (edit) {
        const skills = getSkills();
        const skill = skills.find((item) => String(item.id) === String(edit.dataset.editSkill));
        if (!skill) return;

        const newName = prompt("Update skill name:", skill.name);
        if (newName === null) return;
        if (!newName.trim()) {
          toast("Skill name cannot be empty.");
          return;
        }

        const validLevels = ["Beginner", "Intermediate", "Advanced"];
        const levelPrompt = prompt("Proficiency level (Beginner, Intermediate, Advanced):", skill.proficiency_level || "Beginner");
        if (levelPrompt === null) return;
        const newLevel = validLevels.find(l => l.toLowerCase() === levelPrompt.trim().toLowerCase()) || skill.proficiency_level || "Beginner";

        const res = await apiRequest(`/skills/${skill.id}`, "PUT", {
          name: newName.trim(),
          proficiency_level: newLevel,
        });

        if (!res.ok) {
          if (res.status === 409) {
            toast("A skill with that name already exists.");
          } else {
            toast(res.data.message || "Failed to update skill.");
          }
          return;
        }

        const updated = res.data.skill;
        const idx = skills.findIndex(s => String(s.id) === String(skill.id));
        if (idx !== -1) skills[idx] = updated;
        setSkills(skills);
        renderSkills();
        toast("Skill updated successfully.");
      }

      if (remove) {
        const skills = getSkills();
        const skill = skills.find((item) => String(item.id) === String(remove.dataset.deleteSkill));
        if (skill && confirm(`Delete "${skill.name}" from your skills matrix?`)) {
          const res = await apiRequest(`/skills/${skill.id}`, "DELETE");
          if (!res.ok) {
            toast(res.data.message || "Failed to delete skill.");
            return;
          }

          setSkills(skills.filter((item) => String(item.id) !== String(skill.id)));
          renderSkills();
          toast("Skill deleted successfully.");
        }
      }
    });
  }

  // =======================================================
  // 10. WEEKLY MISSIONS (CRUD - STAGE 12 MYSQL BACKEND)
  // =======================================================
  const goalForm = document.getElementById("goalForm");
  const goalList = document.getElementById("goalList");

  const normalizeMission = (mission) => ({
    id: String(mission.id),
    text: mission.title !== undefined ? String(mission.title) : String(mission.text || ""),
    done: Boolean(mission.is_completed !== undefined ? mission.is_completed : mission.done),
  });

  const goalsMigratedKey = () => {
    const user = currentUser();
    return `ssh_goals_migrated_${user ? user.email.toLowerCase() : "guest"}`;
  };

  function renderGoals() {
    if (!goalList) return;
    const goals = getGoals().map(normalizeMission);
    const empty = document.getElementById("goalsEmpty");
    if (empty) empty.hidden = goals.length > 0;

    goalList.innerHTML = goals.map((goal) => `
      <div class="ss-goal ${goal.done ? "done" : ""}">
        <input type="checkbox" data-goal-toggle="${escapeHTML(goal.id)}" ${goal.done ? "checked" : ""} aria-label="Mark ${escapeHTML(goal.text)} complete">
        <div class="ss-goal-text">${escapeHTML(goal.text)}<small>${goal.done ? "Completed — nice work!" : "One small step at a time"}</small></div>
        <button class="ss-btn danger small" type="button" data-goal-delete="${escapeHTML(goal.id)}" aria-label="Delete mission">×</button>
      </div>`).join("");
    updateDashboardStats();
  }

  async function syncMissionsFromServer() {
    if (!getToken()) {
      renderGoals();
      return;
    }

    const legacyGoals = getGoals()
      .map(normalizeMission)
      .filter((g) => g.text.trim().length > 0);
    const migratedFlag = localStorage.getItem(goalsMigratedKey());

    if (!migratedFlag && legacyGoals.length > 0) {
      const migrateRes = await apiRequest("/missions/migrate", "POST", {
        missions: legacyGoals.map((g) => ({
          title: g.text,
          is_completed: Boolean(g.done),
        })),
      });
      if (migrateRes.ok && migrateRes.data && Array.isArray(migrateRes.data.missions)) {
        const normalized = migrateRes.data.missions.map(normalizeMission);
        setGoals(normalized);
        localStorage.setItem(goalsMigratedKey(), "1");
        renderGoals();
        updateDashboardStats();
        return;
      }
    }

    const res = await apiRequest("/missions", "GET");
    if (res.ok && res.data && Array.isArray(res.data.missions)) {
      const normalized = res.data.missions.map(normalizeMission);
      setGoals(normalized);
      localStorage.setItem(goalsMigratedKey(), "1");
      renderGoals();
      updateDashboardStats();
    } else {
      renderGoals();
    }
  }

  if (goalForm) {
    goalForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const input = document.getElementById("goalInput");
      const submitBtn = goalForm.querySelector('button[type="submit"]');
      const text = input.value.trim();
      if (!text) return;

      if (getToken()) {
        if (submitBtn) submitBtn.disabled = true;
        const res = await apiRequest("/missions", "POST", {
          title: text,
          is_completed: false,
        });
        if (submitBtn) submitBtn.disabled = false;

        if (!res.ok || !res.data || !res.data.mission) {
          toast((res.data && res.data.message) || "Failed to add mission.", "error");
          return;
        }

        const created = normalizeMission(res.data.mission);
        setGoals([created, ...getGoals().map(normalizeMission)]);
        localStorage.setItem(goalsMigratedKey(), "1");
        input.value = "";
        renderGoals();
        toast("Weekly mission added.");
        return;
      }

      const goals = getGoals();
      goals.push({
        id: `${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
        text,
        done: false
      });
      setGoals(goals);
      input.value = "";
      renderGoals();
      toast("Weekly mission added.");
    });
  }

  if (goalList) {
    goalList.addEventListener("change", async (event) => {
      const checkbox = event.target.closest("[data-goal-toggle]");
      if (!checkbox) return;
      const targetId = String(checkbox.dataset.goalToggle);
      const nextDone = checkbox.checked;

      if (getToken()) {
        checkbox.disabled = true;
        const res = await apiRequest(`/missions/${encodeURIComponent(targetId)}`, "PUT", {
          is_completed: nextDone,
        });
        checkbox.disabled = false;

        if (!res.ok || !res.data || !res.data.mission) {
          checkbox.checked = !nextDone;
          toast((res.data && res.data.message) || "Failed to update mission.", "error");
          return;
        }

        const updated = normalizeMission(res.data.mission);
        const goals = getGoals().map((item) =>
          String(item.id) === targetId ? updated : normalizeMission(item)
        );
        setGoals(goals);
        renderGoals();
        toast(nextDone ? "Mission completed. Great job!" : "Mission moved back to pending.");
        return;
      }

      const goals = getGoals();
      const goal = goals.find((item) => String(item.id) === targetId);
      if (goal) goal.done = nextDone;
      setGoals(goals);
      renderGoals();
      toast(nextDone ? "Mission completed. Great job!" : "Mission moved back to pending.");
    });

    goalList.addEventListener("click", async (event) => {
      const button = event.target.closest("[data-goal-delete]");
      if (!button) return;
      const targetId = String(button.dataset.goalDelete);

      if (getToken()) {
        button.disabled = true;
        const res = await apiRequest(`/missions/${encodeURIComponent(targetId)}`, "DELETE");
        button.disabled = false;

        if (!res.ok) {
          toast((res.data && res.data.message) || "Failed to delete mission.", "error");
          return;
        }
      }

      setGoals(getGoals().filter((goal) => String(goal.id) !== targetId));
      renderGoals();
      toast("Mission deleted.");
    });

    renderGoals();
  }

  // =======================================================
  // 11. DASHBOARD STATS & RECENT SKILLS (STAGE 5 BACKEND)
  // =======================================================
  function updateDashboardStats(freshSkills = null) {
    const skills = freshSkills || getSkills();
    const goals = getGoals();
    const avg = skills.length
      ? Math.round(
          skills.reduce((sum, skill) => sum + Number(skill.progress || 0), 0) / skills.length
        )
      : 0;

    const statSkills = document.getElementById("statSkills");
    const statProgress = document.getElementById("statProgress");
    const progressBar = document.getElementById("averageProgressBar");
    const statGoals = document.getElementById("statGoals");

    if (statSkills) statSkills.textContent = skills.length;
    if (statProgress) statProgress.textContent = `${avg}%`;
    if (progressBar) progressBar.style.width = `${avg}%`;
    if (statGoals) {
      statGoals.textContent = `${goals.filter((goal) => goal.done).length}/${goals.length}`;
    }

    const list = document.getElementById("dashboardSkills");
    const empty = document.getElementById("dashboardSkillsEmpty");
    if (list) {
      if (empty) empty.hidden = skills.length > 0;
      list.innerHTML = skills.slice(0, 4).map((skill) => `
        <div class="ss-skill-card">
          <div class="ss-skill-top">
            <div>
              <h3 class="ss-skill-name">${escapeHTML(skill.name)}</h3>
              <div class="ss-skill-meta">${escapeHTML(skill.category)} · <strong>${escapeHTML(skill.proficiency_level || "Beginner")}</strong></div>
            </div>
            <span class="ss-pill">${Number(skill.progress)}%</span>
          </div>
          <div class="ss-progress"><span style="width:${Math.max(0, Math.min(100, Number(skill.progress)))}%"></span></div>
        </div>`).join("");
    }
  }

  function updateDashboardAchievements(freshAchievements = null, freshCategories = null) {
    const achievements = freshAchievements || getAchievements();
    const statAch = document.getElementById("statDashboardAchievements");
    const statAchNote = document.getElementById("statDashboardAchNote");
    const catContainer = document.getElementById("dashboardAchievementCategories");
    const list = document.getElementById("dashboardAchievements");
    const empty = document.getElementById("dashboardAchievementsEmpty");

    if (statAch) statAch.textContent = achievements.length;

    const categoryMap = freshCategories || achievements.reduce((acc, ach) => {
      const cat = ach.category || "Other";
      acc[cat] = (acc[cat] || 0) + 1;
      return acc;
    }, {});

    const categoryEntries = Object.entries(categoryMap);
    if (statAchNote) {
      statAchNote.textContent = categoryEntries.length
        ? `Top: ${categoryEntries.sort((a, b) => b[1] - a[1])[0][0]}`
        : "Milestones & recognition";
    }

    if (catContainer) {
      catContainer.innerHTML = categoryEntries.map(([cat, count]) =>
        `<span class="ss-pill">${escapeHTML(cat)} · ${Number(count)}</span>`
      ).join("");
    }

    if (list) {
      if (empty) empty.hidden = achievements.length > 0;
      list.innerHTML = achievements.slice(0, 4).map((ach) => `
        <div class="ss-skill-card">
          <div class="ss-skill-top">
            <div>
              <h3 class="ss-skill-name">${escapeHTML(ach.title)}</h3>
              <div class="ss-skill-meta">${escapeHTML(ach.category)} · ${escapeHTML(ach.achievement_date || "")}${ach.issuing_organization ? ` · <strong>${escapeHTML(ach.issuing_organization)}</strong>` : ""}</div>
            </div>
            <span class="ss-pill">${escapeHTML(ach.category)}</span>
          </div>
          ${ach.description ? `<p style="margin:8px 0 0;font-size:0.84rem;color:var(--skl-muted)">${escapeHTML(ach.description)}</p>` : ""}
        </div>`).join("");
    }
  }

  function updateDashboardResume(freshResumes = null) {
    const resumes = freshResumes || getResumes();
    const heading = document.getElementById("dashboardResumeHeading");
    const text = document.getElementById("dashboardResumeText");
    const btn = document.getElementById("dashboardResumeBtn");
    if (!heading) return;

    const primary = resumes.find((r) => r.is_primary) || resumes[0] || null;
    if (primary) {
      const extLabel = formatResumeExt(primary.file_name, primary.file_type);
      const uploadedDate = primary.created_at ? new Date(primary.created_at).toLocaleDateString() : "Recently";
      heading.textContent = primary.is_primary
        ? `Primary resume: ${primary.file_name}`
        : `Latest resume: ${primary.file_name}`;
      if (text) {
        text.textContent = `${primary.is_primary ? "★ Primary" : "Stored"} · ${extLabel} · ${formatFileSize(primary.file_size)} · Uploaded ${uploadedDate}`;
      }
      if (btn) btn.textContent = "Manage Resumes →";
    } else {
      heading.textContent = "No primary resume uploaded";
      if (text) text.textContent = "Upload a PDF, DOC, or DOCX resume to keep your career profile ready.";
      if (btn) btn.textContent = "Upload Resume →";
    }
  }

  // Asynchronously synchronize dashboard stats from MySQL
  if (page === "dashboard.html" && getToken()) {
    apiRequest("/skills", "GET").then((res) => {
      if (res.ok && res.data && res.data.skills) {
        setSkills(res.data.skills);
        updateDashboardStats(res.data.skills);
      }
    });

    apiRequest("/achievements", "GET").then((res) => {
      if (res.ok && res.data && res.data.achievements) {
        setAchievements(res.data.achievements);
        updateDashboardAchievements(res.data.achievements, res.data.stats ? res.data.stats.categories : null);
      }
    });

    apiRequest("/resumes", "GET").then((res) => {
      if (res.ok && res.data && res.data.resumes) {
        setResumes(res.data.resumes);
        updateDashboardResume(res.data.resumes);
      }
    });

    syncMissionsFromServer();
  } else if (goalList && getToken()) {
    syncMissionsFromServer();
  }

  updateDashboardStats();
  updateDashboardAchievements();
  updateDashboardResume();

  // =======================================================
  // 12. REUSABLE SEARCH AND BUTTON FILTERS
  // =======================================================
  function setupButtonFilters(config) {
    const cards = document.querySelectorAll(config.cards);
    const filterButtons = document.querySelectorAll(config.filters);
    const searchInput = config.search ? document.querySelector(config.search) : null;
    const searchButton = config.searchButton ? document.querySelector(config.searchButton) : null;

    if (!cards.length) return;

    let selectedFilter = "all";

    function updateCards() {
      const searchText = searchInput ? searchInput.value.trim().toLowerCase() : "";

      cards.forEach((card) => {
        const cardText = card.textContent.toLowerCase();
        const category = config.getCategory ? config.getCategory(card).toLowerCase() : cardText;

        const matchesSearch = !searchText || cardText.includes(searchText);

        let matchesFilter = selectedFilter === "all";
        if (!matchesFilter && config.matchesFilter) {
          matchesFilter = config.matchesFilter(card, selectedFilter, category, cardText);
        } else if (!matchesFilter) {
          matchesFilter = category.includes(selectedFilter) || cardText.includes(selectedFilter);
        }

        card.hidden = !(matchesSearch && matchesFilter);
      });
    }

    filterButtons.forEach((button) => {
      button.addEventListener("click", () => {
        filterButtons.forEach((item) => {
          item.classList.remove(
            "active",
            "filter-active",
            "certificate-filter-active",
            "achievement-filter-active"
          );
        });

        button.classList.add(config.activeClass);
        selectedFilter = button.textContent.trim().toLowerCase();

        if (selectedFilter === "all students" || selectedFilter === "all projects") {
          selectedFilter = "all";
        }

        updateCards();
      });
    });

    if (searchInput) searchInput.addEventListener("input", updateCards);
    if (searchButton) searchButton.addEventListener("click", updateCards);

    updateCards();
  }

  // =======================================================
  // 12a. STUDENT DIRECTORY BACKEND INTEGRATION (STAGE 10)
  // =======================================================
  const studentCardGrid = document.getElementById("studentCardGrid");
  if (studentCardGrid && page === "students.html") {
    const searchInput = document.getElementById("directorySearchInput");
    const searchBtn = document.getElementById("directorySearchBtn");
    const filterButtons = document.querySelectorAll(".student-filters .filter-button");
    const resultCountEl = document.getElementById("directoryResultCount");
    const paginationEl = document.getElementById("directoryPagination");

    const avatarColors = [
      "purple-avatar",
      "blue-avatar",
      "orange-avatar",
      "green-avatar",
      "pink-avatar",
      "violet-avatar",
    ];

    const curatedSamples = [
      {
        slug: "ananya-krishnan",
        name: "Ananya Krishnan",
        initials: "AK",
        color: "purple-avatar",
        department: "Computer Science",
        role: "Computer Science Student",
        college: "Sri Ramakrishna Institute of Technology",
        year: "2027",
        location: "Tamil Nadu",
        skills: ["Python", "React", "SQL"],
        projects: 8,
        achievements: 12,
      },
      {
        slug: "priya-sharma",
        name: "Priya Sharma",
        initials: "PS",
        color: "blue-avatar",
        department: "AI & Data Science",
        role: "AI & Data Science Student",
        college: "PSG College of Technology",
        year: "2027",
        location: "Coimbatore",
        skills: ["Python", "ML", "Data Science"],
        projects: 6,
        achievements: 9,
      },
      {
        slug: "rahul-kumar",
        name: "Rahul Kumar",
        initials: "RK",
        color: "orange-avatar",
        department: "Computer Science",
        role: "Full Stack Developer",
        college: "Kumaraguru College of Technology",
        year: "2026",
        location: "Coimbatore",
        skills: ["JavaScript", "Node.js", "MongoDB"],
        projects: 11,
        achievements: 15,
      },
      {
        slug: "sneha-nair",
        name: "Sneha Nair",
        initials: "SN",
        color: "green-avatar",
        department: "Information Technology",
        role: "Cybersecurity Student",
        college: "Amrita Vishwa Vidyapeetham",
        year: "2027",
        location: "Kerala",
        skills: ["Cybersecurity", "Python", "Linux"],
        projects: 5,
        achievements: 11,
      },
      {
        slug: "divya-menon",
        name: "Divya Menon",
        initials: "DM",
        color: "pink-avatar",
        department: "Information Technology",
        role: "UI / UX & Web Developer",
        college: "PSGR Krishnammal College",
        year: "2027",
        location: "Tamil Nadu",
        skills: ["Figma", "HTML", "CSS"],
        projects: 7,
        achievements: 8,
      },
      {
        slug: "vishnu-s",
        name: "Vishnu S",
        initials: "VS",
        color: "violet-avatar",
        department: "Computer Science",
        role: "Cloud & Backend Developer",
        college: "Anna University",
        year: "2026",
        location: "Chennai",
        skills: ["AWS", "Node.js", "Docker"],
        projects: 9,
        achievements: 13,
      },
    ];

    let dirState = {
      search: "",
      filter: "all",
      page: 1,
      limit: 12,
    };

    const renderDirectoryCard = (s, isReal = true) => {
      const colorClass = s.color || avatarColors[(Number(s.id) || 0) % avatarColors.length];
      const profileHref = isReal
        ? `public-profile.html?studentId=${encodeURIComponent(s.id)}`
        : `public-profile.html?student=${encodeURIComponent(s.slug)}`;
      const skillsHtml = (s.skills || []).slice(0, 4).map((sk) => `<span>${escapeHTML(sk)}</span>`).join("")
        || `<span>Skillora Member</span>`;
      const avatarContent = isReal && s.profile_picture
        ? `<img src="${escapeHTML(s.profile_picture.startsWith("http") || s.profile_picture.startsWith("data:") ? s.profile_picture : `${API_BASE_URL.replace(/\/api\/?$/, "")}${s.profile_picture}`)}" alt="${escapeHTML(s.name)}" data-fallback-initials="${escapeHTML(s.avatar_initials || initials(s.name))}" onerror="this.parentElement.textContent=this.dataset.fallbackInitials" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">`
        : escapeHTML(s.avatar_initials || initials(s.name));
      const deptLabel = s.role || (s.department ? `${s.department}` : "Student");
      const collegeLabel = s.college || "Skillora Academy";
      const projCount = String(isReal ? (s.projects_count || 0) : s.projects).padStart(2, "0");
      const achCount = String(isReal ? (s.achievements_count || 0) : s.achievements).padStart(2, "0");
      const infoRowHtml = isReal
        ? `${s.graduation_year ? `<span>📅 ${escapeHTML(s.graduation_year)}</span>` : `<span>◎ Public</span>`}<span>✦ ${Number(s.skills_count || (s.skills ? s.skills.length : 0))} Skills</span>`
        : `<span>📅 ${escapeHTML(s.year)}</span><span>📍 ${escapeHTML(s.location)}</span>`;

      return `
        <article class="student-card">
          <div class="student-card-top">
            <div class="student-avatar ${colorClass}" style="overflow:hidden">${avatarContent}</div>
            <span class="verified-badge">✓ Verified</span>
          </div>
          <div class="student-card-body">
            <h3>${escapeHTML(s.name)}</h3>
            <p class="student-role">${escapeHTML(deptLabel)}</p>
            <p class="student-college">🎓 ${escapeHTML(collegeLabel)}</p>
            <div class="student-info-row">${infoRowHtml}</div>
            <div class="student-skills">${skillsHtml}</div>
            <div class="student-card-stats">
              <div><strong>${projCount}</strong><span>Projects</span></div>
              <div><strong>${achCount}</strong><span>Achievements</span></div>
            </div>
            <a href="${profileHref}" class="student-view-btn">View Profile <span>↗</span></a>
          </div>
        </article>`;
    };

    const filterCuratedSamples = (search, filter) => {
      const q = search.trim().toLowerCase();
      const f = filter.trim().toLowerCase();
      return curatedSamples.filter((s) => {
        const text = `${s.name} ${s.role} ${s.department} ${s.college} ${s.year} ${s.location} ${s.skills.join(" ")}`.toLowerCase();
        const matchesSearch = !q || text.includes(q);
        let matchesFilter = f === "all" || f === "all students";
        if (!matchesFilter) {
          if (f === "2027 batch") matchesFilter = s.year === "2027";
          else matchesFilter = s.department.toLowerCase().includes(f) || text.includes(f);
        }
        return matchesSearch && matchesFilter;
      });
    };

    const loadDirectoryStudents = async () => {
      if (resultCountEl) resultCountEl.textContent = "Loading students...";
      studentCardGrid.innerHTML = `<div class="ss-empty" style="grid-column:1/-1"><strong>Loading student directory...</strong>Fetching verified student profiles.</div>`;
      if (paginationEl) paginationEl.innerHTML = "";

      const params = new URLSearchParams();
      params.set("page", String(dirState.page));
      params.set("limit", String(dirState.limit));
      if (dirState.search.trim()) params.set("search", dirState.search.trim());

      const fLower = dirState.filter.toLowerCase();
      if (fLower === "2027 batch") {
        params.set("graduation_year", "2027");
      } else if (fLower && fLower !== "all" && fLower !== "all students") {
        params.set("department", dirState.filter);
      }

      try {
        const res = await fetch(`${API_BASE_URL}/students?${params.toString()}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        const realStudents = Array.isArray(data.students) ? data.students : [];
        const pagination = data.pagination || { page: 1, totalPages: 1, total: realStudents.length };
        const matchedSamples = dirState.page === 1 ? filterCuratedSamples(dirState.search, dirState.filter) : [];

        // Update directory stats cards using real DB stats + showcase baseline
        if (data.stats) {
          const stEl = document.getElementById("directoryStatStudents");
          const dpEl = document.getElementById("directoryStatDepts");
          const skEl = document.getElementById("directoryStatSkills");
          const prEl = document.getElementById("directoryStatProjects");
          if (stEl) stEl.textContent = String(data.stats.totalStudents + curatedSamples.length).padStart(2, "0");
          if (dpEl) dpEl.textContent = String(Math.max(5, data.stats.totalDepartments)).padStart(2, "0");
          if (skEl) skEl.textContent = `${data.stats.totalSkills + 18}+`;
          if (prEl) prEl.textContent = `${data.stats.totalProjects + 46}+`;
        }

        const totalShown = realStudents.length + matchedSamples.length;
        if (resultCountEl) {
          resultCountEl.textContent = `Showing ${totalShown} student${totalShown === 1 ? "" : "s"}`;
        }

        if (totalShown === 0) {
          studentCardGrid.innerHTML = `
            <div class="ss-empty" style="grid-column:1/-1">
              <strong>No students found.</strong>
              Try clearing your search or choosing a different filter.
            </div>`;
        } else {
          const realHtml = realStudents.map((s) => renderDirectoryCard(s, true)).join("");
          const sampleHtml = matchedSamples.map((s) => renderDirectoryCard(s, false)).join("");
          studentCardGrid.innerHTML = realHtml + sampleHtml;
        }

        if (paginationEl && pagination.totalPages > 1) {
          paginationEl.innerHTML = `
            <button class="ss-btn secondary small" type="button" id="dirPrevBtn" ${pagination.page <= 1 ? "disabled" : ""}>← Previous</button>
            <span style="font-size:0.88rem;color:var(--skl-muted)">Page ${pagination.page} of ${pagination.totalPages}</span>
            <button class="ss-btn secondary small" type="button" id="dirNextBtn" ${pagination.page >= pagination.totalPages ? "disabled" : ""}>Next →</button>
          `;
          document.getElementById("dirPrevBtn")?.addEventListener("click", () => {
            if (dirState.page > 1) { dirState.page--; loadDirectoryStudents(); }
          });
          document.getElementById("dirNextBtn")?.addEventListener("click", () => {
            if (dirState.page < pagination.totalPages) { dirState.page++; loadDirectoryStudents(); }
          });
        }
      } catch (err) {
        // Fallback safely on offline mode to curated profiles while showing friendly error banner
        const fallbackSamples = filterCuratedSamples(dirState.search, dirState.filter);
        if (resultCountEl) resultCountEl.textContent = `Showing ${fallbackSamples.length} featured students (offline fallback)`;
        studentCardGrid.innerHTML = `
          <div class="ss-empty" style="grid-column:1/-1;margin-bottom:12px">
            <strong>Unable to reach backend directory right now.</strong>
            Showing featured sample profiles. <button class="ss-btn secondary small" type="button" id="retryDirBtn" style="margin-left:8px">Retry</button>
          </div>
        ` + fallbackSamples.map((s) => renderDirectoryCard(s, false)).join("");
        document.getElementById("retryDirBtn")?.addEventListener("click", loadDirectoryStudents);
      }
    };

    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        filterButtons.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const label = btn.textContent.trim();
        dirState.filter = label.toLowerCase() === "all students" ? "all" : label;
        dirState.page = 1;
        loadDirectoryStudents();
      });
    });

    let dirDebounce;
    searchInput?.addEventListener("input", () => {
      clearTimeout(dirDebounce);
      dirDebounce = setTimeout(() => {
        dirState.search = searchInput.value;
        dirState.page = 1;
        loadDirectoryStudents();
      }, 250);
    });

    searchInput?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        clearTimeout(dirDebounce);
        dirState.search = searchInput.value;
        dirState.page = 1;
        loadDirectoryStudents();
      }
    });

    searchBtn?.addEventListener("click", () => {
      clearTimeout(dirDebounce);
      dirState.search = searchInput ? searchInput.value : "";
      dirState.page = 1;
      loadDirectoryStudents();
    });

    loadDirectoryStudents();
  }

  setupButtonFilters({
    filters: ".project-filter button",
    cards: ".project-card",
    activeClass: "filter-active",
    getCategory: (card) => {
      const status = card.querySelector(".project-status");
      return status ? status.textContent : "";
    },
    matchesFilter: (card, filter, category, cardText) => {
      if (filter === "completed") return category.includes("completed");
      if (filter === "in progress") return category.includes("in progress");
      return cardText.includes(filter);
    }
  });

  setupButtonFilters({
    filters: ".certificate-filter button",
    cards: ".certificate-grid .certificate-card",
    activeClass: "certificate-filter-active",
    getCategory: (card) => {
      const type = card.querySelector(".certificate-type");
      return type ? type.textContent : "";
    },
    matchesFilter: (card, filter, category) => {
      if (filter === "hackathons") return category.includes("hackathon");
      if (filter === "events") {
        return (
          category.includes("event") ||
          category.includes("workshop") ||
          category.includes("hackathon")
        );
      }
      if (filter === "courses") {
        return (
          category.includes("course") ||
          category.includes("workshop") ||
          category.includes("cloud") ||
          category.includes("nptel")
        );
      }
      return category.includes(filter);
    }
  });

  // Static achievement filter replaced by dynamic Stage 8 handler in Section 12f

  // =======================================================
  // 12b. HAMBURGER MENU
  // =======================================================
  const hamburger = document.getElementById("hamburgerBtn");
  const mainNav = document.getElementById("mainNav");
  if (hamburger && mainNav) {
    hamburger.addEventListener("click", () => {
      const open = mainNav.classList.toggle("open");
      hamburger.classList.toggle("open", open);
      hamburger.setAttribute("aria-expanded", String(open));
    });
    mainNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mainNav.classList.remove("open");
        hamburger.classList.remove("open");
        hamburger.setAttribute("aria-expanded", "false");
      });
    });
  }

  // =======================================================
  // 12c. PASSWORD SHOW/HIDE TOGGLES
  // =======================================================
  document.querySelectorAll(".skl-pw-toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      const wrap = btn.closest(".skl-pw-wrap");
      if (!wrap) return;
      const input = wrap.querySelector("input");
      if (!input) return;
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.textContent = show ? "🙈" : "👁";
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
    });
  });

  // =======================================================
  // 12d. PROJECTS CRUD (STAGE 6 BACKEND REST APIS)
  // =======================================================
  const projectsGrid = document.getElementById("projectsGrid");
  const projectsEmpty = document.getElementById("projectsEmpty");
  const projectModal = document.getElementById("projectModal");
  const projectModalTitle = document.getElementById("projectModalTitle");
  const projectEditId = document.getElementById("projectEditId");
  const projectTitle = document.getElementById("projectTitle");
  const projectDesc = document.getElementById("projectDesc");
  const projectTech = document.getElementById("projectTech");
  const projectStatus = document.getElementById("projectStatus");
  const projectLink = document.getElementById("projectLink");
  const projectLiveUrl = document.getElementById("projectLiveUrl");
  const projectGithubUrl = document.getElementById("projectGithubUrl");
  const projectFormMsg = document.getElementById("projectFormMsg");
  const projectSaveBtn = document.getElementById("projectSaveBtn");
  const deleteProjectModal = document.getElementById("deleteProjectModal");
  const deleteProjectName = document.getElementById("deleteProjectName");
  const deleteProjectId = document.getElementById("deleteProjectId");

  function openProjectModal(project) {
    if (!projectModal) return;
    if (project) {
      projectModalTitle.textContent = "Edit Project";
      projectEditId.value = project.id;
      projectTitle.value = project.title || "";
      projectDesc.value = project.description || project.desc || "";
      projectTech.value = project.technologies || project.tech || "";
      projectStatus.value = project.status || "Completed";
      if (projectLiveUrl) projectLiveUrl.value = project.project_url || project.link || "";
      if (projectGithubUrl) projectGithubUrl.value = project.github_url || "";
      if (projectLink) projectLink.value = project.project_url || project.link || "";
    } else {
      projectModalTitle.textContent = "Add Project";
      projectEditId.value = "";
      projectTitle.value = "";
      projectDesc.value = "";
      projectTech.value = "";
      projectStatus.value = "Completed";
      if (projectLiveUrl) projectLiveUrl.value = "";
      if (projectGithubUrl) projectGithubUrl.value = "";
      if (projectLink) projectLink.value = "";
    }
    if (projectFormMsg) projectFormMsg.textContent = "";
    projectModal.style.display = "flex";
    projectTitle.focus();
  }

  function closeProjectModal() {
    if (projectModal) projectModal.style.display = "none";
  }

  function statusClass(s) {
    if (s === "Completed") return "completed";
    if (s === "In Progress") return "in-progress";
    return "planned";
  }

  function renderProjects() {
    if (!projectsGrid) return;
    const projects = getProjects();
    const activeFilter = document.querySelector(".skl-filter-btn.active");
    const filter = activeFilter ? activeFilter.dataset.projectFilter || "all" : "all";

    const filtered = filter === "all" ? projects : projects.filter((p) => {
      const sc = statusClass(p.status);
      return sc === filter;
    });

    if (projectsEmpty) projectsEmpty.style.display = projects.length === 0 ? "block" : "none";

    projectsGrid.innerHTML = filtered.map((p) => {
      const techStr = p.technologies || p.tech || "";
      const tags = techStr.split(",").map((t) => t.trim()).filter(Boolean)
        .map((t) => `<span class="skl-project-tag">${escapeHTML(t)}</span>`).join("");
      const demoUrl = p.project_url || p.link || "";
      const gitUrl = p.github_url || "";

      return `
      <div class="skl-project-card" data-project-id="${escapeHTML(p.id)}">
        <div class="skl-project-card-top">
          <h3>${escapeHTML(p.title)}</h3>
          <span class="skl-project-status ${statusClass(p.status)}">${escapeHTML(p.status)}</span>
        </div>
        <p>${escapeHTML(p.description || p.desc || "")}</p>
        <div class="skl-project-tags">${tags}</div>
        <div class="skl-project-actions">
          ${demoUrl ? `<a class="ss-btn secondary small" href="${escapeHTML(demoUrl)}" target="_blank" rel="noopener">🔗 Demo</a>` : ""}
          ${gitUrl ? `<a class="ss-btn secondary small" href="${escapeHTML(gitUrl)}" target="_blank" rel="noopener">📂 Code</a>` : ""}
          <button class="ss-btn secondary small" data-edit-project="${escapeHTML(p.id)}">Edit</button>
          <button class="ss-btn danger small" data-delete-project="${escapeHTML(p.id)}" data-project-title="${escapeHTML(p.title)}">Delete</button>
        </div>
      </div>`;
    }).join("");

    if (filtered.length === 0 && projects.length > 0) {
      projectsGrid.innerHTML = `<p style="color:var(--skl-muted);padding:20px">No projects match this filter.</p>`;
    }
  }

  // Asynchronously fetch projects from MySQL backend
  const loadBackendProjects = async () => {
    if (!getToken()) return;
    const res = await apiRequest("/projects", "GET");
    if (res.ok && res.data && res.data.projects) {
      setProjects(res.data.projects);
      renderProjects();
    }
  };

  if (projectsGrid) {
    renderProjects();
    loadBackendProjects();

    document.getElementById("addProjectBtn")?.addEventListener("click", () => openProjectModal(null));
    document.getElementById("projectModalClose")?.addEventListener("click", closeProjectModal);
    document.getElementById("projectCancelBtn")?.addEventListener("click", closeProjectModal);
    document.getElementById("deleteProjectClose")?.addEventListener("click", () => { if (deleteProjectModal) deleteProjectModal.style.display = "none"; });
    document.getElementById("deleteProjectCancel")?.addEventListener("click", () => { if (deleteProjectModal) deleteProjectModal.style.display = "none"; });

    projectModal?.addEventListener("click", (e) => { if (e.target === projectModal) closeProjectModal(); });
    deleteProjectModal?.addEventListener("click", (e) => { if (e.target === deleteProjectModal) deleteProjectModal.style.display = "none"; });

    projectSaveBtn?.addEventListener("click", async () => {
      const title = projectTitle.value.trim();
      if (!title) {
        if (projectFormMsg) projectFormMsg.textContent = "Project title is required.";
        return;
      }

      const desc = projectDesc.value.trim();
      const tech = projectTech.value.trim();
      const status = projectStatus.value;
      const demoUrl = projectLiveUrl ? projectLiveUrl.value.trim() : (projectLink ? projectLink.value.trim() : "");
      const gitUrl = projectGithubUrl ? projectGithubUrl.value.trim() : "";

      const originalBtnText = projectSaveBtn.textContent;
      projectSaveBtn.disabled = true;
      projectSaveBtn.textContent = "Saving...";

      const id = projectEditId.value;
      const payload = {
        title,
        description: desc,
        technologies: tech,
        status,
        project_url: demoUrl || null,
        github_url: gitUrl || null,
      };

      const res = id
        ? await apiRequest(`/projects/${id}`, "PUT", payload)
        : await apiRequest("/projects", "POST", payload);

      projectSaveBtn.disabled = false;
      projectSaveBtn.textContent = originalBtnText;

      if (!res.ok) {
        if (projectFormMsg) {
          projectFormMsg.textContent = res.data.errors && res.data.errors.length
            ? res.data.errors[0].message
            : (res.data.message || "Failed to save project.");
        }
        return;
      }

      const savedProject = res.data.project;
      const projects = getProjects();
      if (id) {
        const idx = projects.findIndex(p => String(p.id) === String(id));
        if (idx !== -1) projects[idx] = savedProject;
      } else {
        projects.unshift(savedProject);
      }
      setProjects(projects);

      closeProjectModal();
      renderProjects();
      toast(id ? "Project updated successfully." : "Project added successfully.");
    });

    document.getElementById("deleteProjectConfirm")?.addEventListener("click", async () => {
      const id = deleteProjectId?.value;
      if (!id) return;

      const confirmBtn = document.getElementById("deleteProjectConfirm");
      if (confirmBtn) confirmBtn.disabled = true;

      const res = await apiRequest(`/projects/${id}`, "DELETE");
      if (confirmBtn) confirmBtn.disabled = false;

      if (!res.ok) {
        toast(res.data.message || "Failed to delete project.");
        return;
      }

      setProjects(getProjects().filter((p) => String(p.id) !== String(id)));
      renderProjects();
      toast("Project deleted successfully.");
      if (deleteProjectModal) deleteProjectModal.style.display = "none";
    });

    projectsGrid.addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-project]");
      const delBtn = e.target.closest("[data-delete-project]");
      if (editBtn) {
        const p = getProjects().find((p) => String(p.id) === String(editBtn.dataset.editProject));
        if (p) openProjectModal(p);
      }
      if (delBtn) {
        if (deleteProjectModal) {
          deleteProjectName.textContent = delBtn.dataset.projectTitle || "this project";
          deleteProjectId.value = delBtn.dataset.deleteProject;
          deleteProjectModal.style.display = "flex";
        }
      }
    });

    document.querySelectorAll(".skl-filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".skl-filter-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderProjects();
      });
    });
  }

  // =======================================================
  // 12e. CERTIFICATES CRUD (STAGE 7 BACKEND REST APIS & SECURE FILE HANDLING)
  // =======================================================
  const certificateGrid = document.getElementById("certificateGrid");
  const certModal = document.getElementById("certModal");
  const certModalTitle = document.getElementById("certModalTitle");
  const certEditId = document.getElementById("certEditId");
  const certTitle = document.getElementById("certTitle");
  const certIssuer = document.getElementById("certIssuer");
  const certDate = document.getElementById("certDate");
  const certCredentialId = document.getElementById("certCredentialId");
  const certCredentialUrl = document.getElementById("certCredentialUrl");
  const certFileInput = document.getElementById("certFileInput");
  const certCurrentFile = document.getElementById("certCurrentFile");
  const certFormMsg = document.getElementById("certFormMsg");
  const certSaveBtn = document.getElementById("certSaveBtn");
  const deleteCertModal = document.getElementById("deleteCertModal");
  const deleteCertName = document.getElementById("deleteCertName");
  const deleteCertId = document.getElementById("deleteCertId");

  function getCertCategory(c) {
    const text = `${c.title || ""} ${c.issuing_organization || c.issuer || ""}`.toLowerCase();
    if (text.includes("hackathon")) return "HACKATHON";
    if (text.includes("workshop")) return "WORKSHOP";
    if (text.includes("cloud")) return "CLOUD";
    if (text.includes("security") || text.includes("nptel")) return "NPTEL";
    return "COURSE";
  }

  function openCertModal(cert = null) {
    if (!certModal) return;
    if (cert) {
      if (certModalTitle) certModalTitle.textContent = "Edit Certificate";
      if (certEditId) certEditId.value = cert.id;
      if (certTitle) certTitle.value = cert.title || "";
      if (certIssuer) certIssuer.value = cert.issuing_organization || cert.issuer || "";
      if (certDate) certDate.value = cert.issue_date || cert.date || "";
      if (certCredentialId) certCredentialId.value = cert.credential_id || "";
      if (certCredentialUrl) certCredentialUrl.value = cert.credential_url || "";
      if (certCurrentFile) {
        if (cert.has_file || cert.certificate_file) {
          certCurrentFile.style.display = "block";
          certCurrentFile.textContent = "Current document attached. Upload a new file to replace it, or leave blank to keep.";
        } else {
          certCurrentFile.style.display = "none";
        }
      }
    } else {
      if (certModalTitle) certModalTitle.textContent = "Add Certificate";
      if (certEditId) certEditId.value = "";
      if (certTitle) certTitle.value = "";
      if (certIssuer) certIssuer.value = "";
      if (certDate) certDate.value = new Date().toISOString().slice(0, 10);
      if (certCredentialId) certCredentialId.value = "";
      if (certCredentialUrl) certCredentialUrl.value = "";
      if (certCurrentFile) certCurrentFile.style.display = "none";
    }
    if (certFileInput) certFileInput.value = "";
    if (certFormMsg) certFormMsg.textContent = "";
    certModal.style.display = "flex";
  }

  function closeCertModal() {
    if (certModal) certModal.style.display = "none";
    if (certFormMsg) certFormMsg.textContent = "";
  }

  function renderCertificates() {
    if (!certificateGrid) return;
    const certs = getCertificates();

    // Update stats
    const setT = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val).padStart(2, "0");
    };
    setT("certStatTotal", certs.length);
    setT("certStatVerified", certs.length);
    const courses = certs.filter(c => /course|certif|ai|cloud/i.test(`${c.title} ${c.issuing_organization||""}`)).length;
    setT("certStatCourses", courses || Math.ceil(certs.length / 2));
    setT("certStatEvents", Math.max(0, certs.length - (courses || Math.ceil(certs.length / 2))));
    const summaryCount = document.getElementById("certSummaryCount");
    if (summaryCount) summaryCount.textContent = certs.length;

    // Filter
    const activeFilterBtn = document.querySelector(".certificate-filter button.certificate-filter-active");
    const filterText = activeFilterBtn ? activeFilterBtn.textContent.trim().toLowerCase() : "all";

    const filtered = filterText === "all" ? certs : certs.filter(c => {
      const cat = getCertCategory(c).toLowerCase();
      if (filterText.includes("course") && (cat === "course" || cat === "cloud")) return true;
      if (filterText.includes("event") && (cat === "workshop" || cat === "hackathon")) return true;
      if (filterText.includes("hackathon") && cat === "hackathon") return true;
      return false;
    });

    const cardsHtml = filtered.map(c => {
      const category = getCertCategory(c);
      const isImg = c.certificate_file && /\.(png|jpe?g|webp)$/i.test(c.certificate_file);
      const isRemoteImg = c.certificate_file && c.certificate_file.startsWith("assets/");

      const imageHtml = isRemoteImg
        ? `<img src="${escapeHTML(c.certificate_file)}" alt="${escapeHTML(c.title)}">`
        : (isImg && c.file_url
            ? `<img src="${escapeHTML(c.file_url)}" alt="${escapeHTML(c.title)}" onerror="this.parentElement.innerHTML='<div class=\\'skl-cert-img-placeholder\\'>📜</div>'">`
            : `<div class="skl-cert-img-placeholder">📜</div>`);

      return `
        <article class="certificate-card" data-cert-id="${escapeHTML(c.id)}">
          <div class="certificate-image-wrapper">
            ${imageHtml}
            <span class="verified-badge">✓ Verified</span>
            <div class="certificate-overlay">
              ${c.has_file
                ? `<a href="#" data-view-cert-file="${escapeHTML(c.id)}">View Certificate ↗</a>`
                : (c.credential_url
                    ? `<a href="${escapeHTML(c.credential_url)}" target="_blank" rel="noopener">View Certificate ↗</a>`
                    : `<span>✓ Verified</span>`)}
            </div>
          </div>
          <div class="certificate-card-body">
            <span class="certificate-type">${escapeHTML(category)}</span>
            <h3>${escapeHTML(c.title)}</h3>
            <p class="certificate-organization">${escapeHTML(c.issuing_organization || c.issuer || "")}</p>
            <div class="certificate-details">
              <span>📅 ${escapeHTML(c.issue_date || c.date || "Completed")}</span>
              <span>✓ Verified</span>
            </div>
            <div class="skl-cert-actions" style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
              ${c.has_file ? `<button class="ss-btn secondary small" data-view-cert-file="${escapeHTML(c.id)}">📄 View File</button>` : ""}
              ${c.credential_url && !c.credential_url.startsWith("assets/") ? `<a class="ss-btn secondary small" href="${escapeHTML(c.credential_url)}" target="_blank" rel="noopener">🔗 Verify</a>` : ""}
              <button class="ss-btn secondary small" data-edit-cert="${escapeHTML(c.id)}">Edit</button>
              <button class="ss-btn danger small" data-delete-cert="${escapeHTML(c.id)}" data-cert-title="${escapeHTML(c.title)}">Delete</button>
            </div>
          </div>
        </article>
      `;
    }).join("");

    const addCardHtml = `
      <article class="add-certificate-card" id="addCertGridCard" style="cursor:pointer">
        <div class="add-certificate-icon">+</div>
        <h3>Add New Certificate</h3>
        <p>Add your next certification, workshop or achievement.</p>
        <a href="#" style="pointer-events:none">Add Certificate</a>
      </article>
    `;

    certificateGrid.innerHTML = cardsHtml + addCardHtml;
  }

  // Asynchronously fetch certificates from MySQL backend
  const loadBackendCertificates = async () => {
    if (!getToken()) return;
    const res = await apiRequest("/certificates", "GET");
    if (res.ok && res.data && res.data.certificates) {
      setCertificates(res.data.certificates);
      renderCertificates();
    }
  };

  if (certificateGrid) {
    renderCertificates();
    loadBackendCertificates();

    // Topbar & grid add buttons
    document.getElementById("addCertTopbarBtn")?.addEventListener("click", (e) => {
      e.preventDefault();
      openCertModal(null);
    });

    document.getElementById("certModalClose")?.addEventListener("click", closeCertModal);
    document.getElementById("certCancelBtn")?.addEventListener("click", closeCertModal);
    document.getElementById("deleteCertClose")?.addEventListener("click", () => {
      if (deleteCertModal) deleteCertModal.style.display = "none";
    });
    document.getElementById("deleteCertCancel")?.addEventListener("click", () => {
      if (deleteCertModal) deleteCertModal.style.display = "none";
    });

    certModal?.addEventListener("click", (e) => {
      if (e.target === certModal) closeCertModal();
    });
    deleteCertModal?.addEventListener("click", (e) => {
      if (e.target === deleteCertModal) deleteCertModal.style.display = "none";
    });

    // Save Certificate (with optional Multipart File Upload)
    certSaveBtn?.addEventListener("click", async () => {
      const title = certTitle ? certTitle.value.trim() : "";
      const issuer = certIssuer ? certIssuer.value.trim() : "";
      const date = certDate ? certDate.value.trim() : "";
      const credId = certCredentialId ? certCredentialId.value.trim() : "";
      const credUrl = certCredentialUrl ? certCredentialUrl.value.trim() : "";
      const file = certFileInput && certFileInput.files ? certFileInput.files[0] : null;

      if (!title || !issuer || !date) {
        if (certFormMsg) certFormMsg.textContent = "Please fill in all required fields (*).";
        return;
      }

      // Check file size (5 MB max) & extension if provided
      if (file) {
        if (file.size > 5 * 1024 * 1024) {
          if (certFormMsg) certFormMsg.textContent = "Certificate file size exceeds maximum allowed limit of 5 MB.";
          return;
        }
        const allowedExts = [".pdf", ".png", ".jpg", ".jpeg", ".webp"];
        const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
        if (!allowedExts.includes(ext)) {
          if (certFormMsg) certFormMsg.textContent = "Invalid file type. Only PDF, JPG, JPEG, and PNG certificate files are allowed.";
          return;
        }
      }

      const originalBtnText = certSaveBtn.textContent;
      certSaveBtn.disabled = true;
      certSaveBtn.textContent = "Saving...";

      const id = certEditId ? certEditId.value : "";
      let res;

      if (file) {
        const formData = new FormData();
        formData.append("title", title);
        formData.append("issuing_organization", issuer);
        formData.append("issue_date", date);
        if (credId) formData.append("credential_id", credId);
        if (credUrl) formData.append("credential_url", credUrl);
        formData.append("certificate_file", file);

        const token = getToken();
        try {
          const rawRes = await fetch(`${API_BASE_URL}/certificates${id ? `/${id}` : ""}`, {
            method: id ? "PUT" : "POST",
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            body: formData,
          });
          const data = await rawRes.json();
          res = { ok: rawRes.ok, status: rawRes.status, data };
        } catch (err) {
          res = { ok: false, status: 0, data: { message: "Network error saving certificate." } };
        }
      } else {
        const payload = {
          title,
          issuing_organization: issuer,
          issue_date: date,
          credential_id: credId || null,
          credential_url: credUrl || null,
        };
        res = id
          ? await apiRequest(`/certificates/${id}`, "PUT", payload)
          : await apiRequest("/certificates", "POST", payload);
      }

      certSaveBtn.disabled = false;
      certSaveBtn.textContent = originalBtnText;

      if (!res.ok) {
        if (certFormMsg) {
          certFormMsg.textContent = res.data.errors && res.data.errors.length
            ? res.data.errors[0].message
            : (res.data.message || "Failed to save certificate.");
        }
        return;
      }

      const savedCert = res.data.certificate;
      const certs = getCertificates();
      if (id) {
        const idx = certs.findIndex(c => String(c.id) === String(id));
        if (idx !== -1) certs[idx] = savedCert;
      } else {
        certs.unshift(savedCert);
      }
      setCertificates(certs);

      closeCertModal();
      renderCertificates();
      toast(id ? "Certificate updated successfully." : "Certificate added successfully.");
    });

    // Delete confirmation handler
    document.getElementById("deleteCertConfirm")?.addEventListener("click", async () => {
      const id = deleteCertId?.value;
      if (!id) return;

      const confirmBtn = document.getElementById("deleteCertConfirm");
      if (confirmBtn) confirmBtn.disabled = true;

      const res = await apiRequest(`/certificates/${id}`, "DELETE");
      if (confirmBtn) confirmBtn.disabled = false;

      if (!res.ok) {
        toast(res.data.message || "Failed to delete certificate.");
        return;
      }

      setCertificates(getCertificates().filter((c) => String(c.id) !== String(id)));
      renderCertificates();
      toast("Certificate deleted successfully.");
      if (deleteCertModal) deleteCertModal.style.display = "none";
    });

    // Event delegation on grid: Edit, Delete, View Document, and Click on Add Card
    certificateGrid.addEventListener("click", async (e) => {
      const addCard = e.target.closest("#addCertGridCard");
      const editBtn = e.target.closest("[data-edit-cert]");
      const delBtn = e.target.closest("[data-delete-cert]");
      const viewBtn = e.target.closest("[data-view-cert-file]");

      if (addCard) {
        openCertModal(null);
        return;
      }

      if (viewBtn) {
        e.preventDefault();
        const id = viewBtn.dataset.viewCertFile;
        const cert = getCertificates().find(c => String(c.id) === String(id));

        // If it's a demo asset URL, open directly
        if (cert && cert.certificate_file && cert.certificate_file.startsWith("assets/")) {
          window.open(cert.certificate_file, "_blank");
          return;
        }

        const token = getToken();
        if (!token) {
          toast("Please login to view certificates.");
          return;
        }

        toast("Loading certificate document...");
        try {
          const response = await fetch(`${API_BASE_URL}/certificates/${id}/file`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            toast(errData.message || "Failed to load certificate file.");
            return;
          }
          const blob = await response.blob();
          const blobUrl = URL.createObjectURL(blob);
          window.open(blobUrl, "_blank");
        } catch (err) {
          toast("Error loading certificate file.");
        }
        return;
      }

      if (editBtn) {
        const cert = getCertificates().find((c) => String(c.id) === String(editBtn.dataset.editCert));
        if (cert) openCertModal(cert);
        return;
      }

      if (delBtn) {
        if (deleteCertModal) {
          deleteCertName.textContent = delBtn.dataset.certTitle || "this certificate";
          deleteCertId.value = delBtn.dataset.deleteCert;
          deleteCertModal.style.display = "flex";
        }
      }
    });

    // Filter button click handlers
    document.querySelectorAll(".certificate-filter button").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".certificate-filter button").forEach((b) => b.classList.remove("certificate-filter-active"));
        btn.classList.add("certificate-filter-active");
        renderCertificates();
      });
    });
  }

  // =======================================================
  // 12f. ACHIEVEMENTS CRUD (STAGE 8 BACKEND REST APIS)
  // =======================================================
  const achievementTimeline = document.getElementById("achievementTimeline");
  const achievementModal = document.getElementById("achievementModal");
  const achievementModalTitle = document.getElementById("achievementModalTitle");
  const achEditId = document.getElementById("achEditId");
  const achTitle = document.getElementById("achTitle");
  const achCategory = document.getElementById("achCategory");
  const achDate = document.getElementById("achDate");
  const achOrg = document.getElementById("achOrg");
  const achCredentialUrl = document.getElementById("achCredentialUrl");
  const achDesc = document.getElementById("achDesc");
  const achFormMsg = document.getElementById("achFormMsg");
  const achSaveBtn = document.getElementById("achSaveBtn");
  const deleteAchievementModal = document.getElementById("deleteAchievementModal");
  const deleteAchName = document.getElementById("deleteAchName");
  const deleteAchId = document.getElementById("deleteAchId");

  function openAchievementModal(ach = null) {
    if (!achievementModal) return;
    if (ach) {
      if (achievementModalTitle) achievementModalTitle.textContent = "Edit Achievement";
      if (achEditId) achEditId.value = ach.id;
      if (achTitle) achTitle.value = ach.title || "";
      if (achCategory) achCategory.value = ach.category || "Academic";
      if (achDate) {
        const rawDate = String(ach.achievement_date || "").trim();
        achDate.value = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : new Date().toISOString().slice(0, 10);
      }
      if (achOrg) achOrg.value = ach.issuing_organization || "";
      if (achCredentialUrl) achCredentialUrl.value = ach.credential_url || "";
      if (achDesc) achDesc.value = ach.description || "";
    } else {
      if (achievementModalTitle) achievementModalTitle.textContent = "Add Achievement";
      if (achEditId) achEditId.value = "";
      if (achTitle) achTitle.value = "";
      if (achCategory) achCategory.value = "Academic";
      if (achDate) achDate.value = new Date().toISOString().slice(0, 10);
      if (achOrg) achOrg.value = "";
      if (achCredentialUrl) achCredentialUrl.value = "";
      if (achDesc) achDesc.value = "";
    }
    if (achFormMsg) achFormMsg.textContent = "";
    achievementModal.style.display = "flex";
  }

  function closeAchievementModal() {
    if (achievementModal) achievementModal.style.display = "none";
    if (achFormMsg) achFormMsg.textContent = "";
  }

  function achievementColorMeta(category) {
    const cat = String(category || "").toLowerCase();
    if (cat === "academic" || cat === "certification") {
      return { dot: "purple-dot", iconBox: "purple-achievement", icon: "★" };
    }
    if (cat === "leadership") {
      return { dot: "gold-dot", iconBox: "gold-achievement", icon: "♙" };
    }
    if (cat === "hackathon" || cat === "competition") {
      return { dot: "blue-dot", iconBox: "blue-achievement", icon: "◈" };
    }
    return { dot: "green-dot", iconBox: "green-achievement", icon: "✦" };
  }

  function renderAchievements() {
    if (!achievementTimeline) return;
    const achievements = getAchievements();

    // Update top statistics & growth snapshot
    const setT = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val).padStart(2, "0");
    };

    const competitionsCount = achievements.filter((a) =>
      ["Hackathon", "Competition", "Sports"].includes(a.category)
    ).length;
    const leadershipCount = achievements.filter((a) => a.category === "Leadership").length;
    const majorCount = achievements.filter((a) =>
      ["Academic", "Hackathon", "Competition", "Leadership"].includes(a.category)
    ).length;

    setT("achStatTotal", achievements.length);
    setT("achStatMajor", majorCount);
    setT("achStatCompetitions", competitionsCount);
    setT("achStatLeadership", leadershipCount);
    setT("achGrowthCompetitions", competitionsCount);
    setT("achGrowthLeadership", leadershipCount);
    setT("achGrowthActivities", achievements.length);

    // Update Featured Achievement banner with latest record
    const featTitle = document.getElementById("featuredAchTitle");
    const featCat = document.getElementById("featuredAchCategory");
    const featDesc = document.getElementById("featuredAchDesc");
    const featMeta = document.getElementById("featuredAchMeta");
    const featRank = document.getElementById("featuredAchRank");
    const featTag = document.getElementById("featuredAchTag");
    if (achievements.length > 0) {
      const top = achievements[0];
      if (featCat) featCat.textContent = String(top.category || "ACHIEVEMENT").toUpperCase();
      if (featTitle) featTitle.textContent = top.title;
      if (featDesc) featDesc.textContent = top.description || "Recorded milestone in your student development journey.";
      if (featMeta) {
        featMeta.innerHTML = `
          <span>📅 ${escapeHTML(top.achievement_date)}</span>
          <span>★ ${escapeHTML(top.issuing_organization || top.category)}</span>
        `;
      }
      if (featRank) featRank.textContent = "#01";
      if (featTag) featTag.textContent = top.category;
    } else if (featTitle) {
      featCat.textContent = "MILESTONES";
      featTitle.textContent = "Your Next Milestone Starts Here";
      featDesc.textContent = "Add your academic honors, hackathon participations, leadership roles, and extracurricular awards.";
      if (featMeta) featMeta.innerHTML = `<span>📅 Ready to track</span><span>★ Skillora Hub</span>`;
      if (featRank) featRank.textContent = "00";
      if (featTag) featTag.textContent = "Total";
    }

    // Apply category filter
    const activeFilterBtn = document.querySelector(".achievement-filter button.achievement-filter-active");
    const filterText = activeFilterBtn ? activeFilterBtn.textContent.trim().toLowerCase() : "all";

    const filtered = filterText === "all"
      ? achievements
      : achievements.filter((a) => {
          const cat = String(a.category || "").toLowerCase();
          if (filterText === "academic") return cat === "academic" || cat === "certification";
          if (filterText === "events") return ["hackathon", "competition", "sports", "extracurricular", "other"].includes(cat);
          if (filterText === "leadership") return cat === "leadership";
          return cat === filterText;
        });

    if (achievements.length === 0) {
      achievementTimeline.innerHTML = `
        <div class="ss-empty" style="margin-left:20px">
          <strong>No achievements added yet.</strong>
          Click "+ Add Achievement" to record your first milestone.
        </div>`;
      return;
    }

    if (filtered.length === 0) {
      achievementTimeline.innerHTML = `
        <div class="ss-empty" style="margin-left:20px">
          <strong>No achievements match this filter.</strong>
          Try selecting "All" or adding an achievement in this category.
        </div>`;
      return;
    }

    achievementTimeline.innerHTML = filtered.map((ach) => {
      const styleMeta = achievementColorMeta(ach.category);
      const yearOrDate = String(ach.achievement_date || "").trim();
      const shortYear = /^\d{4}-\d{2}-\d{2}$/.test(yearOrDate) ? yearOrDate.slice(0, 4) : yearOrDate;

      return `
        <article class="achievement-item" data-achievement-id="${escapeHTML(ach.id)}">
          <div class="timeline-dot ${styleMeta.dot}">${styleMeta.icon}</div>
          <div class="achievement-date">
            <strong>${escapeHTML(shortYear || "2026")}</strong>
            <span>${escapeHTML(yearOrDate)}</span>
          </div>
          <div class="achievement-card">
            <div class="achievement-card-icon ${styleMeta.iconBox}">${styleMeta.icon}</div>
            <div class="achievement-card-content">
              <span class="achievement-category">${escapeHTML(String(ach.category).toUpperCase())}</span>
              <h3>${escapeHTML(ach.title)}</h3>
              <p>${escapeHTML(ach.description || "Verified student achievement milestone.")}</p>
              <div class="achievement-card-footer">
                <span>🏛️ ${escapeHTML(ach.issuing_organization || "Skillora Milestone")}</span>
                <span>📅 ${escapeHTML(ach.achievement_date)}</span>
              </div>
              <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap">
                ${ach.credential_url ? `<a class="ss-btn secondary small" href="${escapeHTML(ach.credential_url)}" target="_blank" rel="noopener">🔗 Verify</a>` : ""}
                <button class="ss-btn secondary small" data-edit-achievement="${escapeHTML(ach.id)}">Edit</button>
                <button class="ss-btn danger small" data-delete-achievement="${escapeHTML(ach.id)}" data-achievement-title="${escapeHTML(ach.title)}">Delete</button>
              </div>
            </div>
          </div>
        </article>`;
    }).join("");
  }

  // Asynchronously fetch achievements from MySQL backend
  const loadBackendAchievements = async () => {
    if (!getToken()) return;
    const res = await apiRequest("/achievements", "GET");
    if (res.ok && res.data && res.data.achievements) {
      setAchievements(res.data.achievements);
      renderAchievements();
    }
  };

  if (achievementTimeline) {
    renderAchievements();
    loadBackendAchievements();

    document.getElementById("addAchievementTopbarBtn")?.addEventListener("click", (e) => {
      e.preventDefault();
      openAchievementModal(null);
    });

    document.getElementById("achModalClose")?.addEventListener("click", closeAchievementModal);
    document.getElementById("achCancelBtn")?.addEventListener("click", closeAchievementModal);
    document.getElementById("deleteAchClose")?.addEventListener("click", () => {
      if (deleteAchievementModal) deleteAchievementModal.style.display = "none";
    });
    document.getElementById("deleteAchCancel")?.addEventListener("click", () => {
      if (deleteAchievementModal) deleteAchievementModal.style.display = "none";
    });

    achievementModal?.addEventListener("click", (e) => {
      if (e.target === achievementModal) closeAchievementModal();
    });
    deleteAchievementModal?.addEventListener("click", (e) => {
      if (e.target === deleteAchievementModal) deleteAchievementModal.style.display = "none";
    });

    achSaveBtn?.addEventListener("click", async () => {
      const title = achTitle ? achTitle.value.trim() : "";
      const category = achCategory ? achCategory.value.trim() : "";
      const achievement_date = achDate ? achDate.value.trim() : "";
      const issuing_organization = achOrg ? achOrg.value.trim() : "";
      const credential_url = achCredentialUrl ? achCredentialUrl.value.trim() : "";
      const description = achDesc ? achDesc.value.trim() : "";

      if (!title || !category || !achievement_date) {
        if (achFormMsg) achFormMsg.textContent = "Please fill in Title, Category, and Date (*).";
        return;
      }

      const originalBtnText = achSaveBtn.textContent;
      achSaveBtn.disabled = true;
      achSaveBtn.textContent = "Saving...";

      const id = achEditId ? achEditId.value : "";
      const payload = {
        title,
        category,
        achievement_date,
        issuing_organization: issuing_organization || null,
        credential_url: credential_url || null,
        description: description || "",
      };

      const res = id
        ? await apiRequest(`/achievements/${id}`, "PUT", payload)
        : await apiRequest("/achievements", "POST", payload);

      achSaveBtn.disabled = false;
      achSaveBtn.textContent = originalBtnText;

      if (!res.ok) {
        if (achFormMsg) {
          achFormMsg.textContent = res.data.errors && res.data.errors.length
            ? res.data.errors[0].message
            : (res.data.message || "Failed to save achievement.");
        }
        return;
      }

      const savedAch = res.data.achievement;
      const list = getAchievements();
      if (id) {
        const idx = list.findIndex((a) => String(a.id) === String(id));
        if (idx !== -1) list[idx] = savedAch;
      } else {
        list.unshift(savedAch);
      }
      setAchievements(list);

      closeAchievementModal();
      renderAchievements();
      toast(id ? "Achievement updated successfully." : "Achievement added successfully.");
    });

    document.getElementById("deleteAchConfirm")?.addEventListener("click", async () => {
      const id = deleteAchId?.value;
      if (!id) return;

      const confirmBtn = document.getElementById("deleteAchConfirm");
      if (confirmBtn) confirmBtn.disabled = true;

      const res = await apiRequest(`/achievements/${id}`, "DELETE");
      if (confirmBtn) confirmBtn.disabled = false;

      if (!res.ok) {
        toast(res.data.message || "Failed to delete achievement.");
        return;
      }

      setAchievements(getAchievements().filter((a) => String(a.id) !== String(id)));
      renderAchievements();
      toast("Achievement deleted successfully.");
      if (deleteAchievementModal) deleteAchievementModal.style.display = "none";
    });

    achievementTimeline.addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-achievement]");
      const delBtn = e.target.closest("[data-delete-achievement]");

      if (editBtn) {
        const ach = getAchievements().find((a) => String(a.id) === String(editBtn.dataset.editAchievement));
        if (ach) openAchievementModal(ach);
        return;
      }

      if (delBtn) {
        if (deleteAchievementModal) {
          deleteAchName.textContent = delBtn.dataset.achievementTitle || "this achievement";
          deleteAchId.value = delBtn.dataset.deleteAchievement;
          deleteAchievementModal.style.display = "flex";
        }
      }
    });

    document.querySelectorAll(".achievement-filter button").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".achievement-filter button").forEach((b) => b.classList.remove("achievement-filter-active"));
        btn.classList.add("achievement-filter-active");
        renderAchievements();
      });
    });
  }

  // =======================================================
  // 12g. RESUME MANAGEMENT (STAGE 9 BACKEND REST APIS)
  // =======================================================
  const resumeListEl = document.getElementById("resumeList");
  const uploadSection = document.getElementById("uploadSection");
  const resumeInfoSection = document.getElementById("resumeInfoSection");
  const dropZone = document.getElementById("dropZone");
  const resumeFileInput = document.getElementById("resumeFileInput");
  const browseBtn = document.getElementById("browseBtn");
  const setAsPrimaryCheckbox = document.getElementById("setAsPrimaryCheckbox");
  const uploadError = document.getElementById("uploadError");
  const uploadProgress = document.getElementById("uploadProgress");
  const uploadProgressBar = document.getElementById("uploadProgressBar");
  const showUploadBtn = document.getElementById("showUploadBtn");
  const hideUploadBtn = document.getElementById("hideUploadBtn");
  const resumeTotalCount = document.getElementById("resumeTotalCount");
  const resumeListMsg = document.getElementById("resumeListMsg");
  const previewSection = document.getElementById("previewSection");
  const previewTitle = document.getElementById("previewTitle");
  const resumePreviewFrame = document.getElementById("resumePreviewFrame");
  const closePreviewBtn = document.getElementById("closePreviewBtn");
  const deleteResumeModal = document.getElementById("deleteResumeModal");
  const deleteResumeName = document.getElementById("deleteResumeName");
  const deleteResumeId = document.getElementById("deleteResumeId");

  let activeResumeObjectUrl = null;
  function revokeActiveResumeUrl() {
    if (activeResumeObjectUrl) {
      URL.revokeObjectURL(activeResumeObjectUrl);
      activeResumeObjectUrl = null;
    }
  }
  window.addEventListener("pagehide", revokeActiveResumeUrl);

  function setResumeMessage(el, msg, isSuccess = false) {
    if (!el) return;
    el.textContent = msg || "";
    el.classList.toggle("success", Boolean(isSuccess));
  }

  function renderResumes() {
    if (!resumeListEl) return;
    const resumes = getResumes();
    if (resumeTotalCount) resumeTotalCount.textContent = resumes.length;

    if (resumes.length === 0) {
      if (uploadSection) uploadSection.style.display = "block";
      if (hideUploadBtn) hideUploadBtn.style.display = "none";
      if (resumeInfoSection) resumeInfoSection.style.display = "none";
      if (previewSection) previewSection.style.display = "none";
      resumeListEl.innerHTML = "";
      return;
    }

    if (resumeInfoSection) resumeInfoSection.style.display = "block";
    if (uploadSection && hideUploadBtn) {
      hideUploadBtn.style.display = uploadSection.style.display !== "none" ? "inline-flex" : "none";
    }

    resumeListEl.innerHTML = resumes.map((r) => {
      const ext = formatResumeExt(r.file_name, r.file_type);
      const isPdf = ext === "PDF";
      const dateStr = r.created_at ? new Date(r.created_at).toLocaleDateString() : "Uploaded";

      return `
        <div class="skl-resume-info" data-resume-id="${escapeHTML(r.id)}">
          <div class="skl-resume-file-info">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <h3>${escapeHTML(r.file_name)}</h3>
              ${r.is_primary ? `<span class="ss-pill">★ Primary</span>` : ""}
            </div>
            <span>${escapeHTML(ext)} · ${escapeHTML(formatFileSize(r.file_size))} · Uploaded ${escapeHTML(dateStr)}</span>
          </div>
          <div class="skl-resume-actions">
            ${isPdf ? `<button class="ss-btn small" type="button" data-preview-resume="${escapeHTML(r.id)}">👁 Preview</button>` : ""}
            <button class="ss-btn secondary small" type="button" data-download-resume="${escapeHTML(r.id)}">⬇ Download</button>
            ${!r.is_primary ? `<button class="ss-btn secondary small" type="button" data-primary-resume="${escapeHTML(r.id)}">★ Set Primary</button>` : ""}
            <button class="ss-btn danger small" type="button" data-delete-resume="${escapeHTML(r.id)}" data-resume-name="${escapeHTML(r.file_name)}">🗑 Delete</button>
          </div>
        </div>
      `;
    }).join("");
  }

  async function loadBackendResumes() {
    if (!getToken() || !resumeListEl) return;
    const res = await apiRequest("/resumes", "GET");
    if (res.ok && res.data && res.data.resumes) {
      setResumes(res.data.resumes);
      if (uploadSection && res.data.resumes.length > 0) {
        uploadSection.style.display = "none";
      }
      renderResumes();
    }
  }

  async function handleResumeUploadFile(file) {
    if (!file) return;
    setResumeMessage(uploadError, "");
    setResumeMessage(resumeListMsg, "");

    const allowedExts = [".pdf", ".doc", ".docx"];
    const lowerName = file.name.toLowerCase();
    const hasValidExt = allowedExts.some((ext) => lowerName.endsWith(ext));
    if (!hasValidExt) {
      setResumeMessage(uploadError, "Invalid file type. Only PDF, DOC, and DOCX resume files are allowed.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setResumeMessage(uploadError, "Resume file size must be 5 MB or less.");
      return;
    }

    const token = getToken();
    if (!token) {
      setResumeMessage(uploadError, "Please sign in to upload your resume.");
      return;
    }

    if (uploadProgress) uploadProgress.style.display = "block";
    if (uploadProgressBar) uploadProgressBar.style.width = "60%";

    const formData = new FormData();
    formData.append("resume", file);
    if (setAsPrimaryCheckbox && setAsPrimaryCheckbox.checked) {
      formData.append("is_primary", "true");
    }

    try {
      const rawRes = await fetch(`${API_BASE_URL}/resumes`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await rawRes.json().catch(() => ({}));

      if (uploadProgressBar) uploadProgressBar.style.width = "100%";
      setTimeout(() => {
        if (uploadProgress) uploadProgress.style.display = "none";
        if (uploadProgressBar) uploadProgressBar.style.width = "0%";
      }, 250);

      if (!rawRes.ok) {
        setResumeMessage(uploadError, data.message || "Failed to upload resume.");
        return;
      }

      if (uploadSection) uploadSection.style.display = "none";
      await loadBackendResumes();
      setResumeMessage(resumeListMsg, data.message || "Resume uploaded successfully!", true);
      toast(data.message || "Resume uploaded successfully.");
    } catch (err) {
      if (uploadProgress) uploadProgress.style.display = "none";
      if (uploadProgressBar) uploadProgressBar.style.width = "0%";
      setResumeMessage(uploadError, "Network error while uploading resume.");
    }
  }

  if (resumeListEl) {
    renderResumes();
    loadBackendResumes();

    browseBtn?.addEventListener("click", () => resumeFileInput?.click());
    resumeFileInput?.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (file) handleResumeUploadFile(file);
      e.target.value = "";
    });

    dropZone?.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropZone.classList.add("dragover");
    });
    dropZone?.addEventListener("dragleave", () => dropZone.classList.remove("dragover"));
    dropZone?.addEventListener("drop", (e) => {
      e.preventDefault();
      dropZone.classList.remove("dragover");
      const file = e.dataTransfer.files[0];
      if (file) handleResumeUploadFile(file);
    });

    showUploadBtn?.addEventListener("click", () => {
      if (uploadSection) uploadSection.style.display = "block";
      if (hideUploadBtn) hideUploadBtn.style.display = "inline-flex";
      setResumeMessage(uploadError, "");
      uploadSection?.scrollIntoView({ behavior: "smooth" });
    });

    hideUploadBtn?.addEventListener("click", () => {
      if (uploadSection && getResumes().length > 0) {
        uploadSection.style.display = "none";
      }
      setResumeMessage(uploadError, "");
    });

    closePreviewBtn?.addEventListener("click", () => {
      if (previewSection) previewSection.style.display = "none";
      if (resumePreviewFrame) resumePreviewFrame.src = "";
      revokeActiveResumeUrl();
    });

    document.getElementById("deleteResumeClose")?.addEventListener("click", () => {
      if (deleteResumeModal) deleteResumeModal.style.display = "none";
    });
    document.getElementById("deleteResumeCancel")?.addEventListener("click", () => {
      if (deleteResumeModal) deleteResumeModal.style.display = "none";
    });
    deleteResumeModal?.addEventListener("click", (e) => {
      if (e.target === deleteResumeModal) deleteResumeModal.style.display = "none";
    });

    document.getElementById("deleteResumeConfirm")?.addEventListener("click", async () => {
      const id = deleteResumeId?.value;
      if (!id) return;

      const confirmBtn = document.getElementById("deleteResumeConfirm");
      if (confirmBtn) confirmBtn.disabled = true;

      const res = await apiRequest(`/resumes/${id}`, "DELETE");
      if (confirmBtn) confirmBtn.disabled = false;

      if (!res.ok) {
        toast(res.data.message || "Failed to delete resume.");
        return;
      }

      if (deleteResumeModal) deleteResumeModal.style.display = "none";
      revokeActiveResumeUrl();
      if (resumePreviewFrame) resumePreviewFrame.src = "";
      if (previewSection) previewSection.style.display = "none";

      await loadBackendResumes();
      if (getResumes().length === 0) renderResumes();
      toast(res.data.message || "Resume deleted successfully.");
    });

    resumeListEl.addEventListener("click", async (e) => {
      const previewBtn = e.target.closest("[data-preview-resume]");
      const downloadBtn = e.target.closest("[data-download-resume]");
      const primaryBtn = e.target.closest("[data-primary-resume]");
      const delBtn = e.target.closest("[data-delete-resume]");

      if (previewBtn) {
        const id = previewBtn.dataset.previewResume;
        const resume = getResumes().find((r) => String(r.id) === String(id));
        const token = getToken();
        if (!token) {
          toast("Please log in to preview your resume.");
          return;
        }
        toast("Loading resume preview...");
        try {
          const resp = await fetch(`${API_BASE_URL}/resumes/${id}/file`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!resp.ok) {
            const err = await resp.json().catch(() => ({}));
            toast(err.message || "Failed to load resume.");
            return;
          }
          const blob = await resp.blob();
          revokeActiveResumeUrl();
          activeResumeObjectUrl = URL.createObjectURL(blob);
          if (previewTitle && resume) previewTitle.textContent = `Preview · ${resume.file_name}`;
          if (resumePreviewFrame) resumePreviewFrame.src = activeResumeObjectUrl;
          if (previewSection) {
            previewSection.style.display = "block";
            previewSection.scrollIntoView({ behavior: "smooth" });
          }
        } catch (err) {
          toast("Error previewing resume.");
        }
        return;
      }

      if (downloadBtn) {
        const id = downloadBtn.dataset.downloadResume;
        const resume = getResumes().find((r) => String(r.id) === String(id));
        const token = getToken();
        if (!token) {
          toast("Please log in to download your resume.");
          return;
        }
        try {
          const resp = await fetch(`${API_BASE_URL}/resumes/${id}/file?download=1`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!resp.ok) {
            const err = await resp.json().catch(() => ({}));
            toast(err.message || "Failed to download resume.");
            return;
          }
          const blob = await resp.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = resume ? resume.file_name : "resume.pdf";
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (err) {
          toast("Error downloading resume.");
        }
        return;
      }

      if (primaryBtn) {
        const id = primaryBtn.dataset.primaryResume;
        primaryBtn.disabled = true;
        const res = await apiRequest(`/resumes/${id}/primary`, "PUT");
        primaryBtn.disabled = false;
        if (!res.ok) {
          toast(res.data.message || "Failed to set primary resume.");
          return;
        }
        await loadBackendResumes();
        setResumeMessage(resumeListMsg, res.data.message || "Primary resume updated.", true);
        toast(res.data.message || "Primary resume updated.");
        return;
      }

      if (delBtn) {
        if (deleteResumeModal) {
          deleteResumeName.textContent = delBtn.dataset.resumeName || "this resume";
          deleteResumeId.value = delBtn.dataset.deleteResume;
          deleteResumeModal.style.display = "flex";
        }
      }
    });
  }

  // =======================================================
  // 12h. RESUME STATUS ON PROFILE PAGE
  // =======================================================
  if (page === "profile.html" && signedIn) {
    const heading = document.getElementById("resumeStatusHeading");
    const text = document.getElementById("resumeStatusText");
    const btn = document.getElementById("resumeActionBtn");

    const applyProfileResume = (resumes) => {
      if (!heading) return;
      const primary = resumes.find((r) => r.is_primary) || resumes[0] || null;
      if (primary) {
        const ext = formatResumeExt(primary.file_name, primary.file_type);
        const dateStr = primary.created_at ? new Date(primary.created_at).toLocaleDateString() : "Uploaded";
        heading.textContent = primary.is_primary ? "Primary resume available" : "Resume available";
        if (text) {
          text.textContent = `${primary.file_name} · ${ext} · ${formatFileSize(primary.file_size)} · Uploaded ${dateStr} · Private`;
        }
        if (btn) btn.textContent = "Manage Resumes →";
      }
    };

    const cachedResumes = getResumes();
    if (cachedResumes.length) applyProfileResume(cachedResumes);

    if (getToken()) {
      apiRequest("/resumes", "GET").then((res) => {
        if (res.ok && res.data && res.data.resumes) {
          setResumes(res.data.resumes);
          applyProfileResume(res.data.resumes);
        }
      });
    }
  }

  // =======================================================
  // 13. FEATURED STUDENT PUBLIC PROFILES (?student=<slug>)
  // =======================================================
  // (see section 14 below for scroll animations)
  const publicProfile = new URLSearchParams(window.location.search).get("student");

  const featuredStudentProfiles = {
    "ananya-krishnan": {
      name: "Ananya Krishnan",
      initials: "AK",
      role: "Computer Science Student",
      college: "Sri Ramakrishna Institute of Technology",
      year: "2027",
      location: "Tamil Nadu",
      projects: "08",
      achievements: "12",
      skills: ["Python", "React", "SQL"]
    },
    "priya-sharma": {
      name: "Priya Sharma",
      initials: "PS",
      role: "AI & Data Science Student",
      college: "PSG College of Technology",
      year: "2027",
      location: "Coimbatore",
      projects: "06",
      achievements: "09",
      skills: ["Python", "ML", "Data Science"]
    },
    "rahul-kumar": {
      name: "Rahul Kumar",
      initials: "RK",
      role: "Full Stack Developer",
      college: "Kumaraguru College of Technology",
      year: "2026",
      location: "Coimbatore",
      projects: "11",
      achievements: "15",
      skills: ["JavaScript", "Node.js", "MongoDB"]
    },
    "sneha-nair": {
      name: "Sneha Nair",
      initials: "SN",
      role: "Cybersecurity Student",
      college: "Amrita Vishwa Vidyapeetham",
      year: "2027",
      location: "Kerala",
      projects: "05",
      achievements: "11",
      skills: ["Cybersecurity", "Python", "Linux"]
    },
    "divya-menon": {
      name: "Divya Menon",
      initials: "DM",
      role: "UI / UX & Web Developer",
      college: "PSGR Krishnammal College",
      year: "2027",
      location: "Tamil Nadu",
      projects: "07",
      achievements: "08",
      skills: ["Figma", "HTML", "CSS"]
    },
    "vishnu-s": {
      name: "Vishnu S",
      initials: "VS",
      role: "Cloud & Backend Developer",
      college: "Anna University",
      year: "2026",
      location: "Chennai",
      projects: "09",
      achievements: "13",
      skills: ["AWS", "Node.js", "Docker"]
    }
  };

  const featuredStudent = featuredStudentProfiles[publicProfile];

  if (featuredStudent) {
    document.body.classList.add("featured-student-profile");
    document.title = featuredStudent.name + " | Public Profile | Skillora";

    const setText = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
    const setQ = (sel, value) => { const el = document.querySelector(sel); if (el) el.textContent = value; };

    setText("publicTopbarName", featuredStudent.name);
    setText("publicName", featuredStudent.name);
    setText("publicRole", featuredStudent.role);
    setText("publicCollege", "🎓 " + featuredStudent.college + " · " + featuredStudent.location);
    setText("publicFooterName", featuredStudent.name);
    setText("publicFooterRole", featuredStudent.role + " · Class of " + featuredStudent.year);
    setText("topbarAvatar", featuredStudent.initials);
    setQ(".sidebar-profile .sidebar-avatar", featuredStudent.initials);
    setQ(".sidebar-profile strong", featuredStudent.name);

    const publicAvatar = document.getElementById("publicAvatar");
    if (publicAvatar) {
      const verifiedBadge = publicAvatar.querySelector(".profile-verified");
      publicAvatar.textContent = featuredStudent.initials;
      if (verifiedBadge) publicAvatar.appendChild(verifiedBadge);
    }

    const profileTags = document.getElementById("publicTags");
    if (profileTags) {
      profileTags.innerHTML = [
        "Class of " + featuredStudent.year,
        featuredStudent.location,
        "Featured Student"
      ].map((t) => `<span>${t}</span>`).join("");
    }

    const aboutText = document.getElementById("publicBio");
    if (aboutText) {
      aboutText.textContent = featuredStudent.name + " is a " + featuredStudent.role +
        " at " + featuredStudent.college + ". Featured skills include " +
        featuredStudent.skills.join(", ") + ".";
    }

    const skillList = document.getElementById("publicSkillList");
    if (skillList) {
      skillList.innerHTML = featuredStudent.skills.map((s) =>
        `<div class="public-skill"><div class="public-skill-header"><span>${s}</span></div></div>`
      ).join("");
    }

    setText("statProjects", featuredStudent.projects);
    setText("statSkillsCount", String(featuredStudent.skills.length).padStart(2, "0"));
    setText("statAchievements", featuredStudent.achievements);

    const profileActions = document.querySelector(".profile-actions");
    const profileAside = document.querySelector(".public-profile-right");
    const footerLinks = document.querySelector(".footer-profile-links");
    if (profileActions) profileActions.hidden = true;
    if (profileAside) profileAside.hidden = true;
    if (footerLinks) footerLinks.hidden = true;
  } else if (page === "public-profile.html") {
    const shareBtn = document.getElementById("publicShareBtn");
    shareBtn?.addEventListener("click", (e) => {
      e.preventDefault();
      if (navigator.clipboard) {
        navigator.clipboard.writeText(window.location.href).then(() => toast("Public profile link copied!")).catch(() => {});
      } else {
        toast("Share this URL from your address bar.");
      }
    });

    const rawStudentId = new URLSearchParams(window.location.search).get("studentId");
    const renderProfileStatusBanner = (title, message) => {
      const bioEl = document.getElementById("publicBio");
      const nameEl = document.getElementById("publicName");
      const topEl = document.getElementById("publicTopbarName");
      const roleEl = document.getElementById("publicRole");
      const colEl = document.getElementById("publicCollege");
      if (topEl) topEl.textContent = title;
      if (nameEl) nameEl.textContent = title;
      if (roleEl) roleEl.textContent = "Unavailable";
      if (colEl) colEl.textContent = "🔒 Skillora Privacy & Directory";
      if (bioEl) {
        bioEl.innerHTML = `${escapeHTML(message)} <br><br><a class="ss-btn secondary small" href="students.html">← Back to Student Directory</a>`;
      }
    };

    if (rawStudentId !== null) {
      if (!/^[1-9]\d*$/.test(rawStudentId)) {
        renderProfileStatusBanner("Invalid Student Profile", "The requested student ID is invalid.");
      } else {
        const setPadStat = (id, val) => {
          const el = document.getElementById(id);
          if (el) el.textContent = String(val).padStart(2, "0");
        };

        // Fetch complete public profile via scoped backend endpoint (no auth token, no private fields)
        fetch(`${API_BASE_URL}/students/${encodeURIComponent(rawStudentId)}`)
          .then(async (res) => {
            const data = await res.json().catch(() => ({}));
            if (res.status === 403) {
              renderProfileStatusBanner("Private Profile", data.message || "This student profile is private.");
              return;
            }
            if (!res.ok || !data.success || !data.student) {
              renderProfileStatusBanner("Profile Not Found", data.message || "Student profile could not be found.");
              return;
            }

            const st = data.student;
            document.title = `${st.name} | Public Profile | Skillora`;
            const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
            setText("publicTopbarName", st.name);
            setText("publicName", st.name);
            setText("publicRole", st.department ? `${st.department} Student` : "Student");
            setText("publicCollege", `🎓 ${st.college || "Skillora Academy"}`);
            setText("publicFooterName", st.name);
            setText("publicFooterRole", st.department || "Skillora Member");

            const publicAvatar = document.getElementById("publicAvatar");
            if (publicAvatar) {
              const verified = publicAvatar.querySelector(".profile-verified");
              renderAvatar(publicAvatar, st);
              if (verified) publicAvatar.appendChild(verified);
            }

            const tagsEl = document.getElementById("publicTags");
            if (tagsEl) {
              tagsEl.innerHTML = [
                st.graduation_year ? `Class of ${st.graduation_year}` : null,
                st.department || "Skillora Member",
                "Verified Student",
                "Public Portfolio"
              ].filter(Boolean).map((t) => `<span>${escapeHTML(t)}</span>`).join("");
            }

            const bioEl = document.getElementById("publicBio");
            if (bioEl) {
              bioEl.textContent = st.bio || `${st.name} is exploring new skills and building projects on Skillora.`;
            }

            const skills = Array.isArray(data.skills) ? data.skills : [];
            const projects = Array.isArray(data.projects) ? data.projects : [];
            const certs = Array.isArray(data.certificates) ? data.certificates : [];
            const achs = Array.isArray(data.achievements) ? data.achievements : [];

            setPadStat("statSkillsCount", skills.length);
            setPadStat("statProjects", projects.length);
            setPadStat("statCerts", certs.length);
            setPadStat("statAchievements", achs.length);

            const skillList = document.getElementById("publicSkillList");
            if (skillList) {
              skillList.innerHTML = skills.length
                ? skills.slice(0, 8).map((s) => `
                  <div class="public-skill">
                    <div class="public-skill-header"><span>${escapeHTML(s.name)}</span><strong>${Number(s.progress)}%</strong></div>
                    <div class="public-progress"><div style="width:${Number(s.progress)}%"></div></div>
                  </div>`).join("")
                : `<div class="ss-empty"><strong>No public skills listed yet.</strong></div>`;
            }

            const projList = document.getElementById("publicProjectList");
            if (projList) {
              projList.innerHTML = projects.length
                ? projects.slice(0, 4).map((p) => `
                  <article class="public-project-card">
                    <div class="project-icon purple-project">📋</div>
                    <div class="public-project-content">
                      <span>${escapeHTML(p.status)}</span>
                      <h3>${escapeHTML(p.title)}</h3>
                      <p>${escapeHTML(p.description || "")}</p>
                      <div class="project-tech">${(p.technologies || "").split(",").filter(Boolean).map((t) => `<span>${escapeHTML(t.trim())}</span>`).join("")}</div>
                    </div>
                  </article>`).join("")
                : `<div class="ss-empty"><strong>No public projects listed yet.</strong></div>`;
            }

            const certList = document.getElementById("publicCertList");
            if (certList) {
              certList.innerHTML = certs.length
                ? certs.slice(0, 5).map((c) => `
                  <div class="public-certificate">
                    <div class="certificate-small-icon">🏅</div>
                    <div>
                      <h3>${escapeHTML(c.title)}</h3>
                      <p>${escapeHTML(c.issuing_organization || "")} · ${escapeHTML(c.issue_date || "")}</p>
                    </div>
                    ${c.credential_url ? `<a href="${escapeHTML(c.credential_url)}" target="_blank" rel="noopener" style="font-size:0.75rem;color:var(--skl-primary);font-weight:600;text-decoration:none">Verify ↗</a>` : `<span>✓ Verified</span>`}
                  </div>`).join("")
                : `<div class="ss-empty"><strong>No public certificates listed yet.</strong></div>`;
            }

            const achList = document.getElementById("publicAchievementList");
            if (achList) {
              achList.innerHTML = achs.length
                ? achs.slice(0, 5).map((a) => `
                  <div class="public-certificate" style="margin-bottom:8px">
                    <div class="certificate-small-icon">★</div>
                    <div>
                      <h3>${escapeHTML(a.title)}</h3>
                      <p>${escapeHTML(a.category)}${a.issuing_organization ? ` · ${escapeHTML(a.issuing_organization)}` : ""} · ${escapeHTML(a.achievement_date || "")}</p>
                    </div>
                    ${a.credential_url ? `<a href="${escapeHTML(a.credential_url)}" target="_blank" rel="noopener" style="font-size:0.75rem;color:var(--skl-primary);font-weight:600;text-decoration:none">Verify ↗</a>` : `<span>★ Earned</span>`}
                  </div>`).join("")
                : `<p style="color:var(--skl-muted);font-size:0.85rem">No achievements added yet.</p>`;
            }
          })
          .catch(() => {
            renderProfileStatusBanner("Connection Error", "Could not load this student profile right now. Please try again later.");
          });
      }
    }
  }

  // =======================================================
  // 14. SCROLL ANIMATIONS & INTERACTIVITY
  // =======================================================

  // Scroll progress bar
  const sklProgressBar = document.createElement('div');
  sklProgressBar.className = 'skl-scroll-progress';
  document.body.appendChild(sklProgressBar);
  window.addEventListener('scroll', () => {
    const scrolled = window.scrollY;
    const total = document.documentElement.scrollHeight - window.innerHeight;
    sklProgressBar.style.width = total > 0 ? (scrolled / total * 100) + '%' : '0%';
  }, { passive: true });

  // Animate-on-scroll
  const animateEls = document.querySelectorAll(
    '.skl-feature-card, .skl-step, .skl-student-mini, .skl-stat-item, .ss-stat, .ss-card, .skl-project-card, .skl-cert-card, .skl-achievement-item, .skl-section-title, .skl-section-sub, .skl-section-label'
  );

  if ('IntersectionObserver' in window && animateEls.length) {
    animateEls.forEach((el, i) => {
      el.classList.add('skl-animate');
      if (i % 3 === 1) el.classList.add('skl-animate-delay-1');
      if (i % 3 === 2) el.classList.add('skl-animate-delay-2');
    });
    const scrollObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('skl-visible');
          scrollObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    animateEls.forEach((el) => scrollObserver.observe(el));
  }

  // Animated stat counters (landing page stats banner)
  function animateCounter(el, target, duration) {
    const start = performance.now();
    const suffix = el.dataset.suffix || '+';
    const update = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(eased * target).toLocaleString() + suffix;
      if (progress < 1) requestAnimationFrame(update);
    };
    requestAnimationFrame(update);
  }

  const counterEls = document.querySelectorAll('.skl-stat-item strong');
  if (counterEls.length && 'IntersectionObserver' in window) {
    const counterObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const el = entry.target;
          const raw = parseInt(el.textContent.replace(/[^0-9]/g, ''), 10);
          if (!isNaN(raw)) {
            el.dataset.suffix = el.textContent.includes('%') ? '%' : '+';
            animateCounter(el, raw, 1400);
          }
          counterObserver.unobserve(el);
        }
      });
    }, { threshold: 0.5 });
    counterEls.forEach((el) => counterObserver.observe(el));
  }

  // Animate progress bars on load
  setTimeout(() => {
    document.querySelectorAll('.ss-progress span, .skl-hero-bar span').forEach((bar) => {
      const w = bar.style.width;
      bar.style.width = '0%';
      requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = w; }));
    });
  }, 200);

});
