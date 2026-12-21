
document.addEventListener("DOMContentLoaded", function () {

    // =========================================
    // 1. FIREBASE INITIALIZATION
    // =========================================

    if (typeof firebase === "undefined" || !firebase.apps.length) {
        console.error("Firebase is not initialized.");
        return;
    }

    const auth = firebase.auth();
    const db = firebase.firestore();

    // =========================================
    // 2. ELEMENTS
    // =========================================

    const loginPage = document.getElementById("loginPage");
    const dashboard = document.getElementById("dashboard");
    const loginForm = document.getElementById("adminLoginForm");
    const loginError = document.getElementById("loginError");
    const logoutBtn = document.getElementById("logoutBtn");

    const adminEmail = document.getElementById("adminEmail");
    const adminPassword = document.getElementById("adminPassword");

    const requestsTable = document.getElementById("requestsTable");
    const projectsTable = document.getElementById("projectsTable");
    const servicesTable = document.getElementById("servicesTable");
    const contactsTable = document.getElementById("contactsTable");
    const testimonialsTable = document.getElementById("testimonialsTable");

    const detailsModal = document.getElementById("detailsModal");
    const detailsModalBody = document.getElementById("detailsModalBody");
    const closeDetailsModal = document.getElementById("closeDetailsModal");

    const projectModal = document.getElementById("projectModal");
    const projectForm = document.getElementById("projectForm");

    const serviceForm = document.getElementById("serviceForm");
    const serviceImageFile = document.getElementById("serviceImageFile");
    const serviceImagePreview = document.getElementById("serviceImagePreview");
    const serviceFormMessage = document.getElementById("serviceFormMessage");

    const testimonialForm = document.getElementById("testimonialForm");
    const testimonialFormMessage = document.getElementById("testimonialFormMessage");

    let allRequests = [];
    let allProjects = [];
    let allServices = [];
    let allContacts = [];
    let allTestimonials = [];

    let editingProjectId = null;
    let editingServiceId = null;

    let currentProjectImage = "";
    let currentServiceImage = "";

    // =========================================
    // 3. HELPER FUNCTIONS
    // =========================================

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, function (char) {
            return {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            }[char];
        });
    }

    function showMessage(element, message, isError = false) {
        if (!element) return;

        element.textContent = message;
        element.style.color = isError ? "#dc2626" : "#15803d";
    }

    function formatDate(timestamp) {
        if (!timestamp) return "N/A";

        const date = timestamp.toDate
            ? timestamp.toDate()
            : new Date(timestamp);

        if (isNaN(date.getTime())) return "N/A";

        return date.toLocaleDateString();
    }

    function showStatus(status) {
        return `
            <span class="status-badge ${escapeHTML(
            String(status || "Pending").toLowerCase()
        )}">
                ${escapeHTML(status || "Pending")}
            </span>
        `;
    }

    function updateCounter(id, value) {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
    }

    function showDashboardError(message) {
        const element = document.getElementById("dashboardError");
        if (element) element.textContent = message;
    }

    function closeModal(modal) {
        if (modal) modal.style.display = "none";
    }


    // =========================================
    // 4. LOGIN
    // =========================================

    let authReady = false;

    if (loginPage) loginPage.style.display = "flex";
    if (dashboard) dashboard.style.display = "none";

    if (loginForm) {
        loginForm.addEventListener("submit", async function (e) {
            e.preventDefault();

            if (!authReady) return;

            const email = adminEmail.value.trim();
            const password = adminPassword.value;
            const loginBtn = document.getElementById("loginBtn");

            try {
                if (loginBtn) {
                    loginBtn.disabled = true;
                    loginBtn.textContent = "PLEASE WAIT...";
                }

                showMessage(loginError, "");

                // Login session will not survive page reload.
                await auth.setPersistence(
                    firebase.auth.Auth.Persistence.NONE
                );

                await auth.signInWithEmailAndPassword(email, password);

            } catch (error) {
                console.error("Login error:", error);
                showMessage(
                    loginError,
                    error.message || "Login failed.",
                    true
                );
            } finally {
                if (loginBtn) {
                    loginBtn.disabled = false;
                    loginBtn.textContent = "LOGIN TO DASHBOARD";
                }
            }
        });
    }

    // =========================================
    // 5. AUTH STATE
    // =========================================

    async function loadAllData() {

        await Promise.all([
            loadQuoteRequests(),
            loadProjects(),
            loadServices(),
            loadContactMessages(),
            loadTestimonials()
        ]);

    }

    async function initializeAuth() {

        try {
            // Clear any previously saved login session.
            await auth.signOut();

            // Use temporary authentication persistence.
            await auth.setPersistence(
                firebase.auth.Auth.Persistence.NONE
            );

            auth.onAuthStateChanged(async function (user) {

                if (user) {
                    if (loginPage) loginPage.style.display = "none";
                    if (dashboard) dashboard.style.display = "flex";

                    showDashboardView("dashboard");

                    await loadAllData();

                } else {
                    if (loginPage) loginPage.style.display = "flex";
                    if (dashboard) dashboard.style.display = "none";
                }

            });

            authReady = true;

        } catch (error) {
            console.error("Authentication initialization error:", error);

            showMessage(
                loginError,
                "Unable to initialize login. Please refresh the page.",
                true
            );
        }
    }

    initializeAuth();

    // =========================================
    // 6. LOGOUT
    // =========================================

    logoutBtn?.addEventListener("click", async function () {

        try {
            await auth.signOut();
        } catch (error) {
            console.error("Logout error:", error);
            alert("Unable to logout. Please try again.");
        }

    });

    // =========================================
    // 7. DASHBOARD NAVIGATION
    // =========================================

    const sidebarLinks = document.querySelectorAll(".sidebar-link");
    const dashboardViews = document.querySelectorAll("[data-dashboard-view]");

    function showDashboardView(viewName) {

        const selectedView = viewName === "dashboard"
            ? "overview"
            : viewName;

        dashboardViews.forEach(section => {
            section.hidden = section.dataset.dashboardView !== selectedView;
        });

        sidebarLinks.forEach(link => {
            link.classList.toggle("active", link.dataset.view === viewName);
        });

    }

    sidebarLinks.forEach(link => {
        link.addEventListener("click", function (e) {
            e.preventDefault();

            const viewName = this.dataset.view;
            if (viewName) showDashboardView(viewName);
        });
    });

    showDashboardView("dashboard");
    // =========================================
    // 8. PROJECT FILTERS
    // =========================================

    const projectsSection = document.querySelector(".projects-section");

    let activeCategory = "all";

    function filterProjects() {

        if (!projectsSection) return;

        const projectCards = projectsSection.querySelectorAll(".project-card");

        projectCards.forEach(card => {

            const status = (card.dataset.status || "").toLowerCase().trim();
            const category = (card.dataset.category || "").toLowerCase().trim();

            const matches =
                activeCategory === "all" ||
                activeCategory === status ||
                activeCategory === category;

            card.classList.toggle("hide", !matches);

        });

    }

    if (projectsSection) {

        const filterBtns = projectsSection.querySelectorAll(".filter-btn");

        filterBtns.forEach(btn => {

            btn.addEventListener("click", () => {

                filterBtns.forEach(button => {
                    button.classList.remove("active");
                });

                btn.classList.add("active");

                activeCategory = (btn.dataset.filter || "all")
                    .toLowerCase().trim();

                filterProjects();

            });

        });

        filterProjects();

    }

    // =========================================
    // 9. QUOTE REQUESTS
    // =========================================

    async function loadQuoteRequests() {

        if (!requestsTable) return;

        try {

            const snapshot = await db.collection("quoteRequests").get();

            allRequests = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            allRequests.sort((a, b) => {
                const dateA = a.createdAt?.toMillis?.() || 0;
                const dateB = b.createdAt?.toMillis?.() || 0;
                return dateB - dateA;
            });

            renderQuoteRequests();

            updateCounter(
                "newQuoteInquiries",
                allRequests.filter(item =>
                    (item.status || "Pending") === "Pending"
                ).length
            );

        } catch (error) {

            console.error("Quote requests error:", error);
            requestsTable.innerHTML =
                `<tr><td colspan="8">Unable to load quote requests.</td></tr>`;

        }

    }

    function renderQuoteRequests() {

        if (!requestsTable) return;

        const search = document.getElementById("searchRequests")
            ?.value.toLowerCase().trim() || "";

        const status = document.getElementById("statusFilter")?.value || "All";

        const filtered = allRequests.filter(item => {

            const matchesSearch = [
                item.fullName,
                item.email,
                item.phone,
                item.projectType,
                item.location
            ].some(value =>
                String(value || "").toLowerCase().includes(search)
            );

            const matchesStatus =
                status === "All" || (item.status || "Pending") === status;

            return matchesSearch && matchesStatus;

        });

        if (!filtered.length) {
            requestsTable.innerHTML =
                `<tr><td colspan="8">No quote requests found.</td></tr>`;
            return;
        }

        requestsTable.innerHTML = filtered.map(item => `

            <tr>
                <td>${escapeHTML(item.fullName || "N/A")}</td>

                <td>
                    ${escapeHTML(item.email || "N/A")}<br>
                    ${escapeHTML(item.phone || "")}
                </td>

                <td>${escapeHTML(item.projectType || "N/A")}</td>
                <td>${escapeHTML(item.estimatedBudget || "N/A")}</td>
                <td>${escapeHTML(item.location || "N/A")}</td>

                <td>
                    <select class="quote-status" data-id="${escapeHTML(item.id)}">
                        <option value="Pending" ${(item.status || "Pending") === "Pending" ? "selected" : ""}>Pending</option>
                        <option value="Reviewed" ${item.status === "Reviewed" ? "selected" : ""}>Reviewed</option>
                        <option value="Completed" ${item.status === "Completed" ? "selected" : ""}>Completed</option>
                    </select>
                </td>

                <td>
                    <button type="button" class="view-files-btn"
                        data-id="${escapeHTML(item.id)}">View Files</button>
                </td>

                <td>
                    <button type="button" class="quote-details-btn"
                        data-id="${escapeHTML(item.id)}">Details</button>
                </td>
            </tr>

        `).join("");

    }

    if (requestsTable) {

        requestsTable.addEventListener("change", async function (e) {

            if (!e.target.classList.contains("quote-status")) return;

            const id = e.target.dataset.id;
            const status = e.target.value;

            try {

                await db.collection("quoteRequests").doc(id).update({ status });

                const item = allRequests.find(request => request.id === id);
                if (item) item.status = status;

                updateCounter(
                    "newQuoteInquiries",
                    allRequests.filter(request =>
                        (request.status || "Pending") === "Pending"
                    ).length
                );

            } catch (error) {
                alert("Unable to update request status.");
                console.error(error);
            }

        });

        requestsTable.addEventListener("click", async function (e) {

            const detailsButton = e.target.closest(".quote-details-btn");
            const filesButton = e.target.closest(".view-files-btn");

            if (detailsButton) {
                const item = allRequests.find(
                    request => request.id === detailsButton.dataset.id
                );

                if (item) showQuoteDetails(item);
            }

            if (filesButton) {
                await viewProjectFiles(filesButton.dataset.id);
            }

        });

    }

    function showQuoteDetails(item) {

        if (!detailsModal || !detailsModalBody) return;

        detailsModalBody.innerHTML = `

            <div class="detail-item">
                <strong>Customer Name</strong>
                <p>${escapeHTML(item.fullName || "N/A")}</p>
            </div>

            <div class="detail-item">
                <strong>Email</strong>
                <p>${escapeHTML(item.email || "N/A")}</p>
            </div>

            <div class="detail-item">
                <strong>Phone</strong>
                <p>${escapeHTML(item.phone || "N/A")}</p>
            </div>

            <div class="detail-item">
                <strong>Project Type</strong>
                <p>${escapeHTML(item.projectType || "N/A")}</p>
            </div>

            <div class="detail-item">
                <strong>Estimated Budget</strong>
                <p>${escapeHTML(item.estimatedBudget || "N/A")}</p>
            </div>

            <div class="detail-item">
                <strong>Location</strong>
                <p>${escapeHTML(item.location || "N/A")}</p>
            </div>

            <div class="detail-item">
                <strong>Project Area</strong>
                <p>${escapeHTML(item.projectArea || "N/A")}</p>
            </div>

            <div class="detail-item">
                <strong>Message</strong>
                <p>${escapeHTML(item.message || "No message provided.")}</p>
            </div>

            <div class="detail-item">
                <strong>Date</strong>
                <p>${formatDate(item.createdAt)}</p>
            </div>

            <div class="detail-item">
                <strong>Status</strong>
                <p>${escapeHTML(item.status || "Pending")}</p>
            </div>

        `;

        detailsModal.style.display = "flex";

    }


    //  

    // =========================================
    // 10. PROJECT FILES
    // =========================================

    async function viewProjectFiles(requestId) {

        try {

            const snapshot = await db.collection("projectFiles")
                .where("quoteRequestId", "==", requestId)
                .get();

            if (snapshot.empty) {
                alert("No project files uploaded.");
                return;
            }

            snapshot.forEach(doc => {

                const file = doc.data();
                if (!file.fileData) return;

                const newWindow = window.open("", "_blank");

                if (!newWindow) {
                    alert("Please allow pop-ups to view files.");
                    return;
                }

                if (String(file.fileType || "").includes("pdf")) {

                    const frame = document.createElement("iframe");
                    frame.src = file.fileData;
                    frame.style.cssText = "width:100%;height:100vh;border:0;";
                    newWindow.document.body.appendChild(frame);

                } else {

                    const img = newWindow.document.createElement("img");
                    img.src = file.fileData;
                    img.alt = file.fileName || "Project file";
                    img.style.cssText = "max-width:100%;height:auto;";
                    newWindow.document.body.appendChild(img);

                }

            });

        } catch (error) {
            console.error("Project files error:", error);
            alert("Unable to load project files.");
        }

    }

    // =========================================
    // 11. SEARCH AND FILTER
    // =========================================

    document.getElementById("searchRequests")
        ?.addEventListener("input", renderQuoteRequests);

    document.getElementById("statusFilter")
        ?.addEventListener("change", renderQuoteRequests);

    document.getElementById("refreshBtn")
        ?.addEventListener("click", loadQuoteRequests);

    document.getElementById("searchContacts")
        ?.addEventListener("input", renderContacts);

    document.getElementById("contactStatusFilter")
        ?.addEventListener("change", renderContacts);

    document.getElementById("refreshContactsBtn")
        ?.addEventListener("click", loadContactMessages);

    // =========================================
    // 12. CSV EXPORT
    // =========================================

    document.getElementById("exportBtn")
        ?.addEventListener("click", function () {

            if (!allRequests.length) {
                alert("No quote requests available to export.");
                return;
            }

            const headers = [
                "Name", "Email", "Phone", "Project Type",
                "Budget", "Location", "Message", "Status"
            ];

            const rows = allRequests.map(item => [
                item.fullName,
                item.email,
                item.phone,
                item.projectType,
                item.estimatedBudget,
                item.location,
                item.message,
                item.status
            ]);

            const csv = [headers, ...rows]
                .map(row => row.map(value =>
                    `"${String(value ?? "").replace(/"/g, '""')}"`
                ).join(","))
                .join("\n");

            const blob = new Blob(["\uFEFF" + csv], {
                type: "text/csv;charset=utf-8;"
            });

            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");

            link.href = url;
            link.download = "APEX-Quote-Requests.csv";
            link.click();

            URL.revokeObjectURL(url);

        });

    // =========================================
    // 13. MODAL CLOSE
    // =========================================

    closeDetailsModal?.addEventListener("click", () => closeModal(detailsModal));

    document.getElementById("closeProjectModal")
        ?.addEventListener("click", () => closeModal(projectModal));

    document.getElementById("cancelProjectBtn")
        ?.addEventListener("click", () => closeModal(projectModal));

    document.addEventListener("click", function (e) {
        if (e.target === detailsModal) closeModal(detailsModal);
        if (e.target === projectModal) closeModal(projectModal);
    });

    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
            closeModal(detailsModal);
            closeModal(projectModal);
        }
    });

    // =========================================
    // 14. IMAGE COMPRESSION
    // =========================================

    function compressImage(file, maxWidth = 1000, quality = 0.65) {

        return new Promise((resolve, reject) => {

            if (!file || !file.type.startsWith("image/")) {
                reject(new Error("Please select a valid image."));
                return;
            }

            const reader = new FileReader();

            reader.onload = function (event) {

                const image = new Image();

                image.onload = function () {

                    const canvas = document.createElement("canvas");
                    const scale = Math.min(1, maxWidth / image.width);

                    canvas.width = Math.round(image.width * scale);
                    canvas.height = Math.round(image.height * scale);

                    const context = canvas.getContext("2d");

                    context.drawImage(
                        image, 0, 0, canvas.width, canvas.height
                    );

                    resolve(canvas.toDataURL("image/jpeg", quality));

                };

                image.onerror = () => reject(new Error("Image could not be loaded."));
                image.src = event.target.result;

            };

            reader.onerror = () => reject(new Error("Unable to read image."));
            reader.readAsDataURL(file);

        });

    }

    // =========================================
    // 15. PROJECTS - LOAD
    // =========================================

    async function loadProjects() {

        if (!projectsTable) return;

        try {

            const snapshot = await db.collection("projects").get();

            allProjects = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            allProjects.sort((a, b) => {
                const dateA = a.createdAt?.toMillis?.() || 0;
                const dateB = b.createdAt?.toMillis?.() || 0;
                return dateB - dateA;
            });

            renderProjects();
            updateCounter("totalProjects", allProjects.length);

        } catch (error) {

            console.error("Projects loading error:", error);
            projectsTable.innerHTML =
                `<tr><td colspan="6">Unable to load projects.</td></tr>`;

        }

    }

    function renderProjects() {

        if (!projectsTable) return;

        if (!allProjects.length) {
            projectsTable.innerHTML =
                `<tr><td colspan="6">No projects added yet.</td></tr>`;
            return;
        }

        projectsTable.innerHTML = allProjects.map(item => `

            <tr>
                <td>
                    ${item.image
                ? `<img src="${escapeHTML(item.image)}" alt="Project" width="65">`
                : "No Image"}
                </td>

                <td>${escapeHTML(item.name || "N/A")}</td>
                <td>${escapeHTML(item.category || "N/A")}</td>
                <td>${escapeHTML(item.location || "N/A")}</td>
                <td>${showStatus(item.status || "Ongoing")}</td>

                <td>
                    <button type="button" class="edit-project-btn"
                        data-id="${escapeHTML(item.id)}">Edit</button>

                    <button type="button" class="delete-project-btn"
                        data-id="${escapeHTML(item.id)}">Delete</button>
                </td>
            </tr>

        `).join("");

    }

    // =========================================
    // 16. PROJECTS - ADD / EDIT
    // =========================================

    document.getElementById("addProjectBtn")
        ?.addEventListener("click", function () {

            editingProjectId = null;
            currentProjectImage = "";

            projectForm?.reset();

            const projectId = document.getElementById("projectId");
            const preview = document.getElementById("projectImagePreview");
            const title = document.getElementById("projectModalTitle");

            if (projectId) projectId.value = "";
            if (preview) preview.innerHTML = "";
            if (title) title.textContent = "Add New Project";

            if (projectModal) projectModal.style.display = "flex";

        });

    if (projectsTable) {

        projectsTable.addEventListener("click", async function (e) {

            const editButton = e.target.closest(".edit-project-btn");
            const deleteButton = e.target.closest(".delete-project-btn");

            if (editButton) {

                const item = allProjects.find(
                    project => project.id === editButton.dataset.id
                );

                if (!item) return;

                editingProjectId = item.id;
                currentProjectImage = item.image || "";

                document.getElementById("projectId").value = item.id;
                document.getElementById("projectName").value = item.name || "";
                document.getElementById("projectCategory").value = item.category || "";
                document.getElementById("projectLocation").value = item.location || "";
                document.getElementById("projectDescription").value = item.description || "";
                document.getElementById("projectStatus").value = item.status || "Ongoing";

                const preview = document.getElementById("projectImagePreview");

                if (preview) {
                    preview.innerHTML = currentProjectImage
                        ? `<img src="${escapeHTML(currentProjectImage)}" width="120" alt="Preview">`
                        : "";
                }

                document.getElementById("projectModalTitle").textContent = "Edit Project";

                if (projectModal) projectModal.style.display = "flex";

            }

            if (deleteButton) {

                const id = deleteButton.dataset.id;

                if (!confirm("Are you sure you want to delete this project?")) return;

                try {
                    await db.collection("projects").doc(id).delete();
                    await loadProjects();
                } catch (error) {
                    console.error(error);
                    alert("Unable to delete project.");
                }

            }

        });

    }

    document.getElementById("projectImage")
        ?.addEventListener("change", async function () {

            const file = this.files[0];
            if (!file) return;

            try {

                currentProjectImage = await compressImage(file, 1200, 0.75);

                const preview = document.getElementById("projectImagePreview");

                if (preview) {
                    preview.innerHTML =
                        `<img src="${currentProjectImage}" width="120" alt="Project preview">`;
                }

            } catch (error) {
                console.error(error);
                alert(error.message || "Unable to process image.");
            }

        });

    if (projectForm) {

        projectForm.addEventListener("submit", async function (e) {

            e.preventDefault();

            const saveButton = document.getElementById("saveProjectBtn");

            const data = {
                name: document.getElementById("projectName").value.trim(),
                category: document.getElementById("projectCategory").value,
                location: document.getElementById("projectLocation").value.trim(),
                description: document.getElementById("projectDescription").value.trim(),
                status: document.getElementById("projectStatus").value,
                image: currentProjectImage
            };

            try {

                if (saveButton) {
                    saveButton.disabled = true;
                    saveButton.textContent = "Saving...";
                }

                if (editingProjectId) {

                    await db.collection("projects")
                        .doc(editingProjectId)
                        .update({
                            ...data,
                            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                        });

                } else {

                    await db.collection("projects").add({
                        ...data,
                        createdAt: firebase.firestore.FieldValue.serverTimestamp()
                    });

                }

                closeModal(projectModal);
                projectForm.reset();

                editingProjectId = null;
                currentProjectImage = "";

                await loadProjects();

            } catch (error) {

                console.error("Project save error:", error);
                alert("Unable to save project: " + error.message);

            } finally {

                if (saveButton) {
                    saveButton.disabled = false;
                    saveButton.textContent = "Save Project";
                }

            }

        });

    }

    // =========================================
    // 17. SERVICES - LOAD
    // =========================================

    async function loadServices() {

        if (!servicesTable) return;

        try {

            const snapshot = await db.collection("services").get();

            allServices = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            allServices.sort((a, b) => {
                const dateA = a.createdAt?.toMillis?.() || 0;
                const dateB = b.createdAt?.toMillis?.() || 0;
                return dateB - dateA;
            });

            renderServices();

            updateCounter(
                "activeServices",
                allServices.filter(item => item.status === "Active").length
            );

        } catch (error) {

            console.error("Services loading error:", error);
            servicesTable.innerHTML =
                `<tr><td colspan="5">Unable to load services.</td></tr>`;

        }

    }

    function renderServices() {

        if (!servicesTable) return;

        if (!allServices.length) {
            servicesTable.innerHTML =
                `<tr><td colspan="5">No services added yet.</td></tr>`;
            return;
        }

        servicesTable.innerHTML = allServices.map(item => `

            <tr>

                <td>
                    ${item.image
                ? `<img src="${escapeHTML(item.image)}"
                            alt="Service image"
                            style="width:65px;height:50px;object-fit:cover;border-radius:6px;">`
                : "No Image"}
                </td>

                <td>${escapeHTML(item.name || "N/A")}</td>

                <td>${escapeHTML(item.description || "N/A")}</td>

                <td>${showStatus(item.status || "Inactive")}</td>

                <td>
                    <button type="button" class="edit-service-btn"
                        data-id="${escapeHTML(item.id)}">Edit</button>

                    <button type="button" class="delete-service-btn"
                        data-id="${escapeHTML(item.id)}">Delete</button>
                </td>

            </tr>

        `).join("");

    }

    // =========================================
    // 18. SERVICES - IMAGE PREVIEW
    // =========================================

    function renderServicePreview(image) {

        if (!serviceImagePreview) return;

        serviceImagePreview.innerHTML = image
            ? `
                <div style="display:inline-block;">
                    <img src="${escapeHTML(image)}"
                        alt="Service preview"
                        style="width:180px;height:120px;object-fit:cover;border-radius:10px;border:1px solid #ddd;display:block;">

                    <p style="font-size:12px;margin-top:6px;">
                        Selected Service Image
                    </p>
                </div>
            `
            : "";

    }

    if (serviceImageFile) {

        serviceImageFile.addEventListener("change", async function () {

            const file = this.files[0];

            if (!file) return;

            if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
                alert("Please select JPG, PNG or WEBP image.");
                this.value = "";
                return;
            }

            try {

                showMessage(serviceFormMessage, "Processing image...");

                const compressedImage = await compressImage(file, 900, 0.60);

                if (compressedImage.length > 700000) {
                    throw new Error("Image is still too large. Please choose a smaller image.");
                }

                currentServiceImage = compressedImage;

                renderServicePreview(currentServiceImage);

                showMessage(serviceFormMessage, "Image selected successfully.");

            } catch (error) {

                console.error("Service image error:", error);
                showMessage(serviceFormMessage, error.message, true);

                this.value = "";

            }

        });

    }

    // =========================================
    // 19. SERVICES - ADD / EDIT / DELETE
    // =========================================

    function resetServiceForm() {

        if (serviceForm) {
            serviceForm.reset();
            serviceForm.style.display = "none";
        }

        editingServiceId = null;
        currentServiceImage = "";

        const hiddenId = document.getElementById("serviceId");
        if (hiddenId) hiddenId.value = "";

        if (serviceImageFile) serviceImageFile.value = "";

        renderServicePreview("");

        showMessage(serviceFormMessage, "");

        const saveButton = document.getElementById("saveServiceBtn");

        if (saveButton) {
            saveButton.disabled = false;
            saveButton.textContent = "Save Service";
        }

    }

    document.getElementById("addServiceBtn")
        ?.addEventListener("click", function () {

            resetServiceForm();

            if (serviceForm) {
                serviceForm.style.display = "block";
                serviceForm.scrollIntoView({ behavior: "smooth" });
            }

        });

    document.getElementById("cancelServiceBtn")
        ?.addEventListener("click", resetServiceForm);

    if (serviceForm) {

        serviceForm.addEventListener("submit", async function (e) {

            e.preventDefault();

            const saveButton = document.getElementById("saveServiceBtn");

            const name = document.getElementById("serviceName").value.trim();
            const description = document.getElementById("serviceDescription").value.trim();
            const status = document.getElementById("serviceStatus").value;

            if (!name || !description) {
                showMessage(serviceFormMessage, "Please complete all required fields.", true);
                return;
            }

            if (!editingServiceId && !currentServiceImage) {
                showMessage(serviceFormMessage, "Please choose a service image.", true);
                return;
            }

            const data = {
                name,
                description,
                image: currentServiceImage,
                status
            };

            try {

                if (saveButton) {
                    saveButton.disabled = true;
                    saveButton.textContent = "Saving...";
                }

                if (editingServiceId) {

                    await db.collection("services")
                        .doc(editingServiceId)
                        .update({
                            ...data,
                            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                        });

                } else {

                    await db.collection("services").add({
                        ...data,
                        createdAt: firebase.firestore.FieldValue.serverTimestamp()
                    });

                }

                resetServiceForm();
                await loadServices();

                alert("Service saved successfully!");

            } catch (error) {

                console.error("Service save error:", error);
                showMessage(serviceFormMessage, error.message || "Unable to save service.", true);

            } finally {

                if (saveButton) {
                    saveButton.disabled = false;
                    saveButton.textContent = "Save Service";
                }

            }

        });

    }

    if (servicesTable) {

        servicesTable.addEventListener("click", async function (e) {

            const editButton = e.target.closest(".edit-service-btn");
            const deleteButton = e.target.closest(".delete-service-btn");

            if (editButton) {

                const item = allServices.find(
                    service => service.id === editButton.dataset.id
                );

                if (!item) return;

                editingServiceId = item.id;
                currentServiceImage = item.image || "";

                document.getElementById("serviceId").value = item.id;
                document.getElementById("serviceName").value = item.name || "";
                document.getElementById("serviceDescription").value = item.description || "";
                document.getElementById("serviceStatus").value = item.status || "Active";

                if (serviceImageFile) serviceImageFile.value = "";

                renderServicePreview(currentServiceImage);
                showMessage(serviceFormMessage, "");

                if (serviceForm) {
                    serviceForm.style.display = "block";
                    serviceForm.scrollIntoView({ behavior: "smooth" });
                }

            }

            if (deleteButton) {

                const id = deleteButton.dataset.id;

                if (!confirm("Delete this service?")) return;

                try {

                    await db.collection("services").doc(id).delete();
                    await loadServices();

                } catch (error) {

                    console.error("Service delete error:", error);
                    alert("Unable to delete service: " + error.message);

                }

            }

        });

    }

    // =========================================
    // 20. CONTACT INQUIRIES - LOAD
    // =========================================

    async function loadContactMessages() {

        if (!contactsTable) return;

        try {

            const snapshot = await db.collection("contactMessages").get();

            allContacts = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            allContacts.sort((a, b) => {
                const dateA = a.createdAt?.toMillis?.() || 0;
                const dateB = b.createdAt?.toMillis?.() || 0;
                return dateB - dateA;
            });

            renderContacts();

            updateCounter(
                "newContactInquiries",
                allContacts.filter(item =>
                    (item.status || "New") === "New"
                ).length
            );

        } catch (error) {

            console.error("Contact messages error:", error);
            contactsTable.innerHTML =
                `<tr><td colspan="7">Unable to load contact inquiries.</td></tr>`;

        }

    }

    function renderContacts() {

        if (!contactsTable) return;

        const search = document.getElementById("searchContacts")
            ?.value.toLowerCase().trim() || "";

        const selectedStatus =
            document.getElementById("contactStatusFilter")?.value || "All";

        const filteredContacts = allContacts.filter(item => {

            const matchesSearch = [
                item.fullName,
                item.email,
                item.phone,
                item.subject,
                item.message
            ].some(value =>
                String(value || "").toLowerCase().includes(search)
            );

            const matchesStatus =
                selectedStatus === "All" ||
                (item.status || "New") === selectedStatus;

            return matchesSearch && matchesStatus;

        });

        if (!filteredContacts.length) {
            contactsTable.innerHTML =
                `<tr><td colspan="7">No contact inquiries found.</td></tr>`;
            return;
        }

        contactsTable.innerHTML = filteredContacts.map(item => `

            <tr>
                <td>${escapeHTML(item.fullName || "N/A")}</td>
                <td>${escapeHTML(item.email || "N/A")}</td>
                <td>${escapeHTML(item.phone || "N/A")}</td>
                <td>${escapeHTML(item.subject || "N/A")}</td>

                <td>
                    <select class="contact-status" data-id="${escapeHTML(item.id)}">
                        <option value="New" ${(item.status || "New") === "New" ? "selected" : ""}>New</option>
                        <option value="Reviewed" ${item.status === "Reviewed" ? "selected" : ""}>Reviewed</option>
                        <option value="Completed" ${item.status === "Completed" ? "selected" : ""}>Completed</option>
                    </select>
                </td>

                <td>
                    <button type="button" class="contact-message-btn"
                        data-id="${escapeHTML(item.id)}">View Message</button>
                </td>

                <td>
                    <button type="button" class="delete-contact-btn"
                        data-id="${escapeHTML(item.id)}">Delete</button>
                </td>
            </tr>

        `).join("");

    }

    // CONTACT STATUS UPDATE

    if (contactsTable) {

        contactsTable.addEventListener("change", async function (e) {

            if (!e.target.classList.contains("contact-status")) return;

            const id = e.target.dataset.id;
            const status = e.target.value;

            try {

                await db.collection("contactMessages").doc(id).update({ status });

                const item = allContacts.find(contact => contact.id === id);

                if (item) item.status = status;
                renderContacts();

                updateCounter(
                    "newContactInquiries",
                    allContacts.filter(contact =>
                        (contact.status || "New") === "New"
                    ).length
                );

                renderContacts();

            } catch (error) {

                console.error("Contact status error:", error);
                alert("Unable to update contact status.");

            }

        });

        // VIEW MESSAGE + DELETE

        contactsTable.addEventListener("click", async function (e) {

            const viewButton = e.target.closest(".contact-message-btn");
            const deleteButton = e.target.closest(".delete-contact-btn");

            if (viewButton) {

                const item = allContacts.find(
                    contact => contact.id === viewButton.dataset.id
                );

                if (!item || !detailsModal || !detailsModalBody) return;

                detailsModalBody.innerHTML = `

                    <div class="detail-item">
                        <strong>Customer Name</strong>
                        <p>${escapeHTML(item.fullName || "N/A")}</p>
                    </div>

                    <div class="detail-item">
                        <strong>Email</strong>
                        <p>${escapeHTML(item.email || "N/A")}</p>
                    </div>

                    <div class="detail-item">
                        <strong>Phone</strong>
                        <p>${escapeHTML(item.phone || "N/A")}</p>
                    </div>

                    <div class="detail-item">
                        <strong>Subject</strong>
                        <p>${escapeHTML(item.subject || "N/A")}</p>
                    </div>

                    <div class="detail-item">
                        <strong>Message</strong>
                        <p>${escapeHTML(item.message || "No message provided.")}</p>
                    </div>

                    <div class="detail-item">
                        <strong>Date</strong>
                        <p>${formatDate(item.createdAt)}</p>
                    </div>

                    <div class="detail-item">
                        <strong>Status</strong>
                        <p>${escapeHTML(item.status || "New")}</p>
                    </div>

                `;

                detailsModal.style.display = "flex";

            }

            if (deleteButton) {

                const id = deleteButton.dataset.id;

                if (!confirm("Are you sure you want to delete this inquiry?")) return;

                try {

                    await db.collection("contactMessages").doc(id).delete();

                    await loadContactMessages();

                } catch (error) {

                    console.error("Contact delete error:", error);
                    alert("Unable to delete contact inquiry.");

                }

            }

        });

    }

    // =========================================
    // 21. TESTIMONIALS - LOAD
    // =========================================

    async function loadTestimonials() {

        if (!testimonialsTable) return;

        try {

            const snapshot = await db.collection("testimonials").get();

            allTestimonials = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            allTestimonials.sort((a, b) => {
                const dateA = a.createdAt?.toMillis?.() || 0;
                const dateB = b.createdAt?.toMillis?.() || 0;
                return dateB - dateA;
            });

            renderTestimonials();

        } catch (error) {

            console.error("Testimonials loading error:", error);
            testimonialsTable.innerHTML =
                `<tr><td colspan="5">Unable to load testimonials.</td></tr>`;

        }

    }

    function renderTestimonials() {

        if (!testimonialsTable) return;

        if (!allTestimonials.length) {
            testimonialsTable.innerHTML =
                `<tr><td colspan="5">No testimonials added yet.</td></tr>`;
            return;
        }

        testimonialsTable.innerHTML = allTestimonials.map(item => `

            <tr>
                <td>${escapeHTML(item.name || "N/A")}</td>
                <td>${escapeHTML(item.role || "Client")}</td>
                <td>${escapeHTML(item.message || "N/A")}</td>
                <td>${"★".repeat(Math.min(5, Math.max(0, Number(item.rating) || 0)))}</td>

                <td>
                    <button type="button" class="delete-testimonial-btn"
                        data-id="${escapeHTML(item.id)}">Delete</button>
                </td>
            </tr>

        `).join("");

    }

    // =========================================
    // 22. TESTIMONIALS - ADD / DELETE
    // =========================================

    document.getElementById("addTestimonialBtn")
        ?.addEventListener("click", function () {

            testimonialForm?.reset();
            showMessage(testimonialFormMessage, "");

            if (testimonialForm) {
                testimonialForm.style.display = "block";
                testimonialForm.scrollIntoView({ behavior: "smooth" });
            }

        });

    document.getElementById("cancelTestimonialBtn")
        ?.addEventListener("click", function () {

            testimonialForm?.reset();

            if (testimonialForm) testimonialForm.style.display = "none";

            showMessage(testimonialFormMessage, "");

        });

    if (testimonialForm) {

        testimonialForm.addEventListener("submit", async function (e) {

            e.preventDefault();

            const saveButton = document.getElementById("saveTestimonialBtn");

            const data = {
                name: document.getElementById("testimonialName").value.trim(),
                role: document.getElementById("testimonialRole").value.trim(),
                message: document.getElementById("testimonialMessage").value.trim(),
                rating: Number(document.getElementById("testimonialRating").value)
            };

            try {

                if (saveButton) {
                    saveButton.disabled = true;
                    saveButton.textContent = "Saving...";
                }

                await db.collection("testimonials").add({
                    ...data,
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                });

                testimonialForm.reset();
                testimonialForm.style.display = "none";

                await loadTestimonials();

                alert("Testimonial added successfully!");

            } catch (error) {

                console.error(error);
                showMessage(testimonialFormMessage, error.message, true);

            } finally {

                if (saveButton) {
                    saveButton.disabled = false;
                    saveButton.textContent = "Save Testimonial";
                }

            }

        });

    }

    if (testimonialsTable) {

        testimonialsTable.addEventListener("click", async function (e) {

            const button = e.target.closest(".delete-testimonial-btn");
            if (!button) return;

            const id = button.dataset.id;

            if (!confirm("Delete this testimonial?")) return;

            try {
                await db.collection("testimonials").doc(id).delete();
                await loadTestimonials();
            } catch (error) {
                console.error(error);
                alert("Unable to delete testimonial.");
            }

        });

    }

});
