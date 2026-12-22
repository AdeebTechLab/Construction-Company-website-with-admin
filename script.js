console.log("APEX SCRIPT IS RUNNING");
document.addEventListener("DOMContentLoaded", () => {

    // =========================================
    // 1. MOBILE NAVBAR
    // =========================================

    const menuBtn = document.getElementById("menuBtn");
    const navbar = document.getElementById("navbar");

    if (menuBtn && navbar) {

        menuBtn.addEventListener("click", () => {

            navbar.classList.toggle("active");

            const icon = menuBtn.querySelector("i");

            if (icon) {
                if (navbar.classList.contains("active")) {
                    icon.classList.replace("fa-bars", "fa-xmark");
                } else {
                    icon.classList.replace("fa-xmark", "fa-bars");
                }
            }

        });

    }


    // =========================================
    // 2. HIGHLIGHTS CARDS ANIMATION
    // =========================================

    const cards = document.querySelectorAll(".highlight-card");
    const highlightsSection = document.querySelector(".highlights");

    if (
        highlightsSection &&
        cards.length &&
        "IntersectionObserver" in window
    ) {

        const cardObserver = new IntersectionObserver((entries) => {

            entries.forEach(entry => {

                if (entry.isIntersecting) {

                    cards.forEach((card, index) => {

                        setTimeout(() => {
                            card.classList.add("show-card");
                        }, index * 150);

                    });

                } else {

                    cards.forEach(card => {
                        card.classList.remove("show-card");
                    });

                }

            });

        }, {
            threshold: 0.2
        });

        cardObserver.observe(highlightsSection);

    }


    // =========================================
    // 3. FIREBASE CONNECTION CHECK
    // =========================================

    const firebaseDB = typeof db !== "undefined" ? db : null;

    console.log("Firebase DB:", firebaseDB);
    console.log("Projects Section:", document.querySelector(".projects-section"));
    console.log("Projects Grid:", document.querySelector(".projects-grid"));


    // =========================================
    // 4. CONTACT FORM - FIRESTORE
    // =========================================

    const contactForm = document.getElementById("contactInquiryForm");
    const contactFormMessage = document.getElementById("contactFormMessage");

    if (contactForm && firebaseDB) {

        contactForm.addEventListener("submit", async (event) => {

            event.preventDefault();

            const submitBtn = contactForm.querySelector(
                'button[type="submit"]'
            );

            const fullName = document.getElementById("contactName")?.value.trim();
            const email = document.getElementById("contactEmail")?.value.trim();
            const phone = document.getElementById("contactPhone")?.value.trim();
            const subject = document.getElementById("contactSubject")?.value;
            const message = document.getElementById("contactMessage")?.value.trim();

            if (!fullName || !email || !phone || !subject || !message) {
                if (contactFormMessage) {
                    contactFormMessage.textContent = "Please fill in all fields.";
                    contactFormMessage.style.color = "#dc2626";
                }
                return;
            }

            try {

                if (submitBtn) {
                    submitBtn.disabled = true;
                    submitBtn.textContent = "Sending...";
                }

                if (contactFormMessage) {
                    contactFormMessage.textContent = "";
                }

                await firebaseDB.collection("contactMessages").add({

                    fullName: fullName,
                    email: email,
                    phone: phone,
                    subject: subject,
                    message: message,
                    status: "New",
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()

                });

                contactForm.reset();

                if (contactFormMessage) {
                    contactFormMessage.textContent =
                        "Thank you! Your message has been sent successfully.";

                    contactFormMessage.style.color = "#16a34a";
                }

            } catch (error) {

                console.error("Contact form error:", error);

                if (contactFormMessage) {
                    contactFormMessage.textContent =
                        "Unable to send your message. Please try again.";

                    contactFormMessage.style.color = "#dc2626";
                }

            } finally {

                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = "Send Message";
                }

            }

        });

    }


    // =========================================
    // LOAD ADMIN SERVICES - SERVICES PAGE ONLY
    // =========================================

    async function loadAdminServices() {

        if (!firebaseDB) return;

        const container = document.getElementById("adminServicesContainer");

        // Only services.html
        if (!container) return;

        try {

            const snapshot = await firebaseDB
                .collection("services")
                .where("status", "==", "Active")
                .get();

            container.innerHTML = "";

            if (snapshot.empty) return;

            snapshot.forEach((doc, index) => {

                const service = doc.data();

                const row = document.createElement("div");
                row.className = "detail-row";

                if (index % 2 !== 0) {
                    row.classList.add("reverse");
                }

                const imageBox = document.createElement("div");
                imageBox.className = "detail-image";

                if (service.image) {

                    const img = document.createElement("img");
                    img.src = service.image;
                    img.alt = service.name || "Construction Service";
                    img.loading = "lazy";

                    imageBox.appendChild(img);

                }

                const number = document.createElement("span");
                number.className = "image-number";
                number.textContent = String(index + 7).padStart(2, "0");

                imageBox.appendChild(number);

                const content = document.createElement("div");
                content.className = "detail-content";

                const tag = document.createElement("span");
                tag.className = "detail-tag";
                tag.textContent = "APEX / ADDITIONAL SERVICE";

                const title = document.createElement("h3");
                title.textContent = service.name || "Construction Service";

                const description = document.createElement("p");
                description.textContent = service.description || "";

                const list = document.createElement("ul");

                const listItem = document.createElement("li");
                listItem.textContent = "Professional Construction Solutions";

                list.appendChild(listItem);

                const button = document.createElement("a");
                button.href = "./contact.html";
                button.className = "detail-btn";
                button.textContent = "Discuss Your Project";

                content.appendChild(tag);
                content.appendChild(title);
                content.appendChild(description);
                content.appendChild(list);
                content.appendChild(button);

                row.appendChild(imageBox);
                row.appendChild(content);

                container.appendChild(row);

            });

        } catch (error) {

            console.error("Admin services loading error:", error);

        }

    }



    // =========================================
    // 6. LOAD ADMIN TESTIMONIALS FROM FIRESTORE
    // =========================================

    async function loadAdminTestimonials() {

        if (!firebaseDB) return;

        const testimonialTrack = document.querySelector(
            ".testimonial-track"
        );

        if (!testimonialTrack) return;

        try {

            const snapshot = await firebaseDB
                .collection("testimonials")
                .get();

            snapshot.forEach(doc => {

                const testimonial = doc.data();

                const rating = Math.min(
                    5,
                    Math.max(1, Number(testimonial.rating) || 5)
                );

                const card = document.createElement("div");
                card.className = "testimonial-card";

                const stars = document.createElement("div");
                stars.className = "stars";
                stars.textContent = "★".repeat(rating);

                const review = document.createElement("p");
                review.textContent = `"${testimonial.message || ""}"`;

                const clientInfo = document.createElement("div");
                clientInfo.className = "client-info";

                const avatar = document.createElement("div");
                avatar.className = "client-avatar";

                avatar.textContent = (testimonial.name || "Client")
                    .split(" ")
                    .map(word => word.charAt(0))
                    .join("")
                    .substring(0, 2)
                    .toUpperCase();

                const clientDetails = document.createElement("div");

                const clientName = document.createElement("h4");
                clientName.textContent = testimonial.name || "Client";

                const clientRole = document.createElement("span");
                clientRole.textContent = testimonial.role || "Client";

                clientDetails.appendChild(clientName);
                clientDetails.appendChild(clientRole);

                clientInfo.appendChild(avatar);
                clientInfo.appendChild(clientDetails);

                card.appendChild(stars);
                card.appendChild(review);
                card.appendChild(clientInfo);

                // Add after existing static testimonials
                testimonialTrack.appendChild(card);

            });

        } catch (error) {

            console.error("Testimonials loading error:", error);

        }

    }


    // =========================================
    // 7. AUTOMATIC TESTIMONIAL SLIDER
    // =========================================

    function initializeTestimonialSlider() {

        const testimonialTrack = document.querySelector(
            ".testimonial-track"
        );

        if (testimonialTrack && !testimonialTrack.dataset.cloned) {

            const testimonialCards = Array.from(
                testimonialTrack.children
            );

            testimonialCards.forEach(card => {
                testimonialTrack.appendChild(card.cloneNode(true));
            });

            testimonialTrack.dataset.cloned = "true";

        }

    }


    // Load Firebase content before cloning slider cards
    async function initializeHomepageContent() {

        await Promise.all([
            loadAdminServices(),
            loadAdminTestimonials()
        ]);

        initializeTestimonialSlider();

    }

    initializeHomepageContent();


    // =========================================
    // 8. PROJECT FILTERS
    // =========================================

    const projectsSection = document.querySelector(".projects-section");

    const filterBtns = projectsSection
        ? projectsSection.querySelectorAll(".filter-btn")
        : [];

    let activeCategory = "all";

    function filterProjects() {

        if (!projectsSection) return;

        // Every time get ALL cards, including admin-added cards
        const projectCards = projectsSection.querySelectorAll(".project-card");

        projectCards.forEach(card => {

            const status = (card.dataset.status || "")
                .toLowerCase().trim();

            const category = (card.dataset.category || "")
                .toLowerCase().trim();

            const matches =
                activeCategory === "all" ||
                activeCategory === status ||
                activeCategory === category;

            card.classList.toggle("hide", !matches);

        });

    }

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


    // =========================================
    // 9. PROJECT DETAILS DATA - ALL 12 PROJECTS
    // =========================================

    const projectData = {

        apex: {
            title: "Apex Corporate Headquarters",
            status: "Completed",
            location: "Bahawalpur, Pakistan",
            date: "Project Completed: October 2025",
            certification: "Quality Certified",
            category: "Commercial / Corporate",
            client: "Apex Global Ventures",
            area: "120,000 sq ft",
            duration: "18 Months (2024 - 2025)",
            overview: "A modern commercial office complex designed to provide an efficient and professional working environment. The project features contemporary architecture, durable structural systems, energy-efficient solutions and carefully planned interior spaces.",
            highlights: [
                "Modern structural engineering and design",
                "High-performance glass facade",
                "Energy-efficient lighting systems",
                "Smart building infrastructure",
                "Premium interior finishing"
            ],
            value: "$48.5M"
        },

        villa: {
            title: "Oakwood Luxury Villa Estate",
            status: "Completed",
            location: "Lahore, Pakistan",
            date: "Project Completed: December 2024",
            certification: "Quality Assured",
            category: "Residential",
            client: "Private Residential Client",
            area: "8,500 sq ft",
            duration: "14 Months (2023 - 2024)",
            overview: "A contemporary residential project combining elegant architecture with functional living spaces. The villa features carefully designed interiors, modern facilities and high-quality construction finishes.",
            highlights: [
                "Contemporary architectural design",
                "Premium interior finishing",
                "Spacious living areas",
                "Modern electrical and plumbing systems",
                "Quality construction materials"
            ],
            value: "Confidential"
        },

        horizon: {
            title: "Horizon High-Rise Complex",
            status: "Ongoing",
            location: "Islamabad, Pakistan",
            date: "Estimated Completion: 2027",
            certification: "Under Construction",
            category: "Commercial",
            client: "Horizon Developments",
            area: "180,000 sq ft",
            duration: "2025 - 2027",
            overview: "A large-scale high-rise development focused on modern commercial spaces, efficient planning and reliable structural engineering. The project is currently progressing through its construction phases.",
            highlights: [
                "Modern high-rise architectural planning",
                "Advanced structural design",
                "Efficient space utilization",
                "Modern building services",
                "Quality and safety monitoring"
            ],
            value: "Under Evaluation"
        },

        mall: {
            title: "Grand Shopping Mall",
            status: "Completed",
            location: "Lahore, Pakistan",
            date: "Project Completed: March 2025",
            certification: "Quality Certified",
            category: "Commercial",
            client: "Grand Retail Group",
            area: "150,000 sq ft",
            duration: "24 Months (2023 - 2025)",
            overview: "A modern shopping mall designed with spacious retail areas, contemporary architecture and comfortable visitor facilities.",
            highlights: [
                "Modern architectural design",
                "Spacious retail spaces",
                "Premium interior finishing",
                "Modern lighting systems",
                "Visitor-friendly facilities"
            ],
            value: "$35M"
        },

        skyline: {
            title: "Skyline Apartment Complex",
            status: "Completed",
            location: "Karachi, Pakistan",
            date: "Project Completed: June 2025",
            certification: "Quality Assured",
            category: "Residential",
            client: "Skyline Developers",
            area: "95,000 sq ft",
            duration: "20 Months (2023 - 2025)",
            overview: "A contemporary apartment development offering comfortable residential spaces, modern facilities and carefully planned interiors.",
            highlights: [
                "Modern apartment layouts",
                "Contemporary exterior design",
                "Spacious living areas",
                "Quality construction materials",
                "Modern building facilities"
            ],
            value: "$22M"
        },

        factory: {
            title: "Prime Industrial Facility",
            status: "Ongoing",
            location: "Faisalabad, Pakistan",
            date: "Estimated Completion: 2027",
            certification: "Under Construction",
            category: "Industrial",
            client: "Prime Industries",
            area: "200,000 sq ft",
            duration: "2025 - 2027",
            overview: "An industrial facility currently under development, featuring modern structural systems and carefully planned operational spaces.",
            highlights: [
                "Industrial steel structure",
                "Large operational floor space",
                "Modern facility planning",
                "Durable construction materials",
                "Ongoing quality inspections"
            ],
            value: "Under Evaluation"
        },

        medical: {
            title: "CarePoint Medical Center",
            status: "Completed",
            location: "Islamabad, Pakistan",
            date: "Project Completed: August 2025",
            certification: "Quality Certified",
            category: "Commercial / Healthcare",
            client: "CarePoint Healthcare",
            area: "85,000 sq ft",
            duration: "18 Months (2024 - 2025)",
            overview: "A modern medical center designed to support healthcare services through functional spaces, efficient planning and contemporary facilities.",
            highlights: [
                "Modern healthcare spaces",
                "Patient-friendly layouts",
                "Efficient building services",
                "Quality interior finishing",
                "Modern infrastructure"
            ],
            value: "$18M"
        },

        campus: {
            title: "Greenfield Educational Campus",
            status: "Completed",
            location: "Multan, Pakistan",
            date: "Project Completed: September 2025",
            certification: "Quality Assured",
            category: "Educational",
            client: "Greenfield Education Group",
            area: "110,000 sq ft",
            duration: "22 Months (2023 - 2025)",
            overview: "An educational campus featuring thoughtfully designed classrooms, academic facilities and open spaces for students.",
            highlights: [
                "Modern classroom facilities",
                "Dedicated learning spaces",
                "Spacious campus planning",
                "Contemporary architecture",
                "Quality construction finishes"
            ],
            value: "$25M"
        },

        highway: {
            title: "National Highway Development",
            status: "Ongoing",
            location: "Punjab, Pakistan",
            date: "Estimated Completion: 2027",
            certification: "Under Construction",
            category: "Infrastructure",
            client: "National Infrastructure Group",
            area: "Major Highway Development",
            duration: "2025 - 2027",
            overview: "A major infrastructure project currently under development, focused on highway improvements, road construction and modern transportation facilities.",
            highlights: [
                "Highway development works",
                "Road surface construction",
                "Modern drainage planning",
                "Infrastructure improvements",
                "Ongoing quality monitoring"
            ],
            value: "Under Evaluation"
        },

        hotel: {
            title: "Grand Palace Hotel",
            status: "Completed",
            location: "Lahore, Pakistan",
            date: "Project Completed: November 2025",
            certification: "Quality Certified",
            category: "Commercial / Hospitality",
            client: "Grand Palace Group",
            area: "100,000 sq ft",
            duration: "21 Months (2024 - 2025)",
            overview: "A premium hotel development combining contemporary architecture, elegant interiors and comfortable hospitality spaces.",
            highlights: [
                "Contemporary hotel architecture",
                "Elegant interior spaces",
                "Premium finishing",
                "Modern building facilities",
                "Carefully planned guest areas"
            ],
            value: "$30M"
        },

        vertex: {
            title: "Vertex Business Tower",
            status: "Ongoing",
            location: "Karachi, Pakistan",
            date: "Estimated Completion: 2027",
            certification: "Under Construction",
            category: "Commercial",
            client: "Vertex Developments",
            area: "180,000 sq ft",
            duration: "2025 - 2027",
            overview: "A modern business tower currently under construction, featuring contemporary glass architecture and advanced commercial spaces.",
            highlights: [
                "Modern high-rise structure",
                "Contemporary glass facade",
                "Commercial office spaces",
                "Advanced building systems",
                "Ongoing construction progress"
            ],
            value: "Under Evaluation"
        },

        harmony: {
            title: "Harmony Residential Community",
            status: "Completed",
            location: "Bahawalpur, Pakistan",
            date: "Project Completed: December 2025",
            certification: "Quality Assured",
            category: "Residential",
            client: "Harmony Developers",
            area: "125,000 sq ft",
            duration: "24 Months (2023 - 2025)",
            overview: "A modern residential community designed with comfortable homes, organized planning and contemporary construction standards.",
            highlights: [
                "Modern residential planning",
                "Comfortable living spaces",
                "Contemporary architecture",
                "Quality construction materials",
                "Community-focused design"
            ],
            value: "$28M"
        }

    };

    // =========================================
    // LOAD ADMIN PROJECTS FROM FIRESTORE
    // =========================================

    async function loadAdminProjects() {

        if (!firebaseDB || !projectsSection) return;

        const projectsGrid = projectsSection.querySelector(".projects-grid");

        if (!projectsGrid) return;

        try {

            const snapshot = await firebaseDB.collection("projects").get();
            console.log("Projects found:", snapshot.size);
            console.log("Projects data:", snapshot.docs.map(doc => doc.data()));

            snapshot.forEach(doc => {

                const project = doc.data();
                const projectId = "admin_" + doc.id;

                if (projectsGrid.querySelector(`[data-admin-project="${doc.id}"]`)) {
                    return;
                }

                projectData[projectId] = {

                    title: project.name || "Construction Project",
                    status: project.status || "Ongoing",
                    location: project.location || "Pakistan",
                    date: "Project information available on request.",
                    certification: "APEX Construction",
                    category: project.category || "Construction",
                    client: "Private Client",
                    area: "As per project details",
                    duration: "As per project timeline",
                    overview: project.description || "",
                    highlights: [
                        "Professional construction services",
                        "Quality construction standards",
                        "Modern project planning",
                        "Reliable project management"
                    ],
                    value: "Available on request"

                };

                const card = document.createElement("article");
                card.className = "project-card";
                card.dataset.status = (project.status || "Ongoing").toLowerCase();
                card.dataset.category = (project.category || "Commercial").toLowerCase();
                card.dataset.adminProject = doc.id;

                const imageWrap = document.createElement("div");
                imageWrap.className = "card-image-wrap";

                const img = document.createElement("img");
                img.src = project.imageData
                    ? `data:${project.imageType || "image/jpeg"};base64,${project.imageData}`
                    : "./images/commerical.png";
                img.alt = project.name || "Construction Project";
                img.loading = "lazy";

                imageWrap.appendChild(img);

                const badge = document.createElement("span");
                badge.className = "badge-category";
                badge.textContent = project.category || "Construction";

                imageWrap.appendChild(badge);

                const body = document.createElement("div");
                body.className = "card-body";

                const title = document.createElement("h3");
                title.textContent = project.name || "Construction Project";

                const meta = document.createElement("div");
                meta.className = "project-meta";

                const location = document.createElement("span");
                location.className = "meta-item";

                const locationIcon = document.createElement("i");
                locationIcon.className = "fa-solid fa-location-dot";

                location.appendChild(locationIcon);
                location.appendChild(
                    document.createTextNode(" " + (project.location || "Pakistan"))
                );

                meta.appendChild(location);

                const description = document.createElement("p");
                description.className = "project-desc";
                description.textContent = project.description || "";

                const button = document.createElement("button");
                button.type = "button";
                button.className = "project-link";
                button.dataset.project = projectId;
                button.textContent = "View Project Details";

                body.appendChild(title);
                body.appendChild(meta);
                body.appendChild(description);
                body.appendChild(button);

                card.appendChild(imageWrap);
                card.appendChild(body);

                projectsGrid.appendChild(card);

            });

            filterProjects();

        } catch (error) {

            console.error("Admin projects loading error:", error);

        }

    }

    loadAdminProjects();



    // =========================================
    // 9.5 LOAD ADMIN PROJECTS FROM FIRESTORE
    // =========================================

    async function loadAdminProjects() {

        if (!firebaseDB || !projectsSection) return;

        const projectsGrid = projectsSection.querySelector(".projects-grid");

        if (!projectsGrid) return;

        try {

            const snapshot = await firebaseDB
                .collection("projects")
                .get();

            console.log("Admin Projects Found:", snapshot.size);

            snapshot.forEach(doc => {

                const project = doc.data();

                // Prevent duplicate cards
                if (
                    projectsGrid.querySelector(
                        `[data-admin-project="${doc.id}"]`
                    )
                ) return;

                const projectId = "admin_" + doc.id;

                // Project details for popup
                projectData[projectId] = {

                    title: project.name || "Construction Project",
                    status: project.status || "Ongoing",
                    location: project.location || "Pakistan",
                    date: "Project information available on request.",
                    certification: "APEX Construction",
                    category: project.category || "Construction",
                    client: "Private Client",
                    area: "As per project details",
                    duration: "As per project timeline",
                    overview: project.description || "",
                    highlights: [
                        "Professional construction services",
                        "Quality construction standards",
                        "Modern project planning",
                        "Reliable project management"
                    ],
                    value: "Available on request"

                };

                // Main card
                const card = document.createElement("article");

                card.className = "project-card";

                card.dataset.status = (
                    project.status || "ongoing"
                ).toLowerCase();

                card.dataset.category = (
                    project.category || "construction"
                ).toLowerCase();

                card.dataset.adminProject = doc.id;

                // Image wrapper
                const imageWrap = document.createElement("div");
                imageWrap.className = "card-image-wrap";

                const img = document.createElement("img");

                img.src = project.imageData
                    ? `data:${project.imageType || "image/jpeg"};base64,${project.imageData}`
                    : "./images/commerical.png";

                img.alt = project.name || "Construction Project";
                img.loading = "lazy";

                imageWrap.appendChild(img);

                // Category badge
                const badge = document.createElement("span");

                badge.className = "badge-category";
                badge.textContent = project.category || "Construction";

                imageWrap.appendChild(badge);

                // Card body
                const body = document.createElement("div");
                body.className = "card-body";

                const title = document.createElement("h3");
                title.textContent = project.name || "Construction Project";

                // Location
                const meta = document.createElement("div");
                meta.className = "project-meta";

                const location = document.createElement("span");
                location.className = "meta-item";

                const locationIcon = document.createElement("i");
                locationIcon.className = "fa-solid fa-location-dot";

                location.appendChild(locationIcon);
                location.appendChild(
                    document.createTextNode(
                        " " + (project.location || "Pakistan")
                    )
                );

                meta.appendChild(location);

                // Description
                const description = document.createElement("p");

                description.className = "project-desc";
                description.textContent = project.description || "";

                // Details button
                const button = document.createElement("button");

                button.className = "project-link";
                button.dataset.project = projectId;
                button.textContent = "View Project Details";

                // Assemble card
                body.appendChild(title);
                body.appendChild(meta);
                body.appendChild(description);
                body.appendChild(button);

                card.appendChild(imageWrap);
                card.appendChild(body);

                projectsGrid.appendChild(card);

            });

            // Refresh project filters
            filterProjects();

        } catch (error) {

            console.error("Admin projects loading error:", error);

        }

    }

    loadAdminProjects();


    // =========================================
    // 10. PROJECT MAP LOCATIONS
    // =========================================

    const projectMap = document.getElementById("projectMap");

    const previewImage = document.getElementById("mapPreviewImage");
    const previewTitle = document.getElementById("mapPreviewTitle");
    const previewLocation = document.getElementById("mapPreviewLocation");
    const previewDescription = document.getElementById("mapPreviewDescription");
    const previewStatus = document.getElementById("mapPreviewStatus");
    const previewCategory = document.getElementById("mapPreviewCategory");
    const mapViewDetails = document.getElementById("mapViewDetails");

    let mapMarkers = null;
    let selectedMapProject = null;

    const mapProjects = [
        { id: "apex", lat: 29.3956, lng: 71.6836 },
        { id: "villa", lat: 31.5204, lng: 74.3587 },
        { id: "horizon", lat: 33.6844, lng: 73.0479 },
        { id: "mall", lat: 24.8607, lng: 67.0011 },
        { id: "skyline", lat: 31.5497, lng: 74.3436 },
        { id: "factory", lat: 31.4504, lng: 73.1350 },
        { id: "medical", lat: 33.7294, lng: 73.0931 },
        { id: "campus", lat: 30.1575, lng: 71.5249 },
        { id: "highway", lat: 30.3753, lng: 69.3451 },
        { id: "hotel", lat: 33.9070, lng: 73.3943 },
        { id: "vertex", lat: 24.9056, lng: 67.0822 },
        { id: "harmony", lat: 29.3824, lng: 71.6749 }
    ];

    function showMapPreview(project) {

        if (!project) return;

        selectedMapProject = project;

        const details = projectData[project.id];

        if (!details) return;

        if (previewTitle) previewTitle.textContent = details.title;
        if (previewLocation) previewLocation.textContent = details.location;
        if (previewDescription) previewDescription.textContent = details.overview;
        if (previewStatus) previewStatus.textContent = details.status;
        if (previewCategory) previewCategory.textContent = details.category;

        if (previewImage) {

            const card = document.querySelector(
                `.project-link[data-project="${project.id}"]`
            )?.closest(".project-card");

            const image = card?.querySelector(".card-image-wrap img");

            if (image) {
                previewImage.src = image.src;
            }

        }

    }

    if (projectMap && typeof L !== "undefined") {

        const map = L.map("projectMap").setView([30.5, 69.3], 5);

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: "&copy; OpenStreetMap contributors"
        }).addTo(map);

        mapMarkers = L.featureGroup().addTo(map);

        mapProjects.forEach(item => {

            const marker = L.marker([item.lat, item.lng])
                .addTo(mapMarkers);

            marker.on("click", () => {
                showMapPreview(item);
            });

            marker.bindPopup(projectData[item.id].title);

        });

        map.fitBounds(mapMarkers.getBounds(), {
            padding: [30, 30]
        });

        showMapPreview(mapProjects[0]);

        setTimeout(() => map.invalidateSize(), 300);

    }

    if (mapViewDetails) {

        mapViewDetails.addEventListener("click", () => {

            if (!selectedMapProject) return;

            const button = document.querySelector(
                `.project-link[data-project="${selectedMapProject.id}"]`
            );

            if (button) button.click();

        });

    }

    // =========================================
    // 11. OPEN PROJECT DETAILS POPUP
    // =========================================

    // =========================================
    // 11. OPEN PROJECT DETAILS POPUP
    // =========================================

    const modal = document.getElementById("projectModal");

    if (projectsSection) {

        projectsSection.addEventListener("click", event => {

            const button = event.target.closest(
                ".project-link[data-project]"
            );

            if (!button) return;

            if (!modal) return;

            const projectId = button.dataset.project;
            const project = projectData[projectId];

            if (!project) {
                console.error("Project details not found:", projectId);
                return;
            }

            const card = button.closest(".project-card");

            const cardImage = card
                ? card.querySelector(".card-image-wrap img")
                : null;

            const modalImage = document.getElementById("modalImage");

            if (modalImage && cardImage) {
                modalImage.src = cardImage.src;
                modalImage.alt = project.title;
            }

            const modalFields = {

                modalTitle: project.title,
                modalStatus: project.status,
                modalLocation: project.location,
                modalDate: project.date,
                modalCertification: project.certification,
                modalCategory: project.category,
                modalClient: project.client,
                modalArea: project.area,
                modalDuration: project.duration,
                modalCategoryInfo: project.category,
                modalOverview: project.overview,
                modalValue: project.value

            };

            Object.entries(modalFields).forEach(([id, value]) => {

                const element = document.getElementById(id);

                if (element) {
                    element.textContent = value || "";
                }

            });

            const highlightsList = document.getElementById("modalHighlights");

            if (highlightsList) {

                highlightsList.innerHTML = "";

                (project.highlights || []).forEach(item => {

                    const li = document.createElement("li");

                    const icon = document.createElement("i");
                    icon.className = "fas fa-check-circle";

                    const span = document.createElement("span");
                    span.textContent = item;

                    li.appendChild(icon);
                    li.appendChild(span);

                    highlightsList.appendChild(li);

                });

            }

            modal.classList.add("active");
            document.body.style.overflow = "hidden";

        });

    }


    // =========================================
    // 12. CLOSE PROJECT POPUP
    // =========================================

    const closeBtn = document.getElementById("closeProjectModal");
    const closeBottomBtn = document.getElementById("modalCloseBtn");
    const overlay = document.querySelector(".modal-overlay");

    function closeModal() {

        if (!modal) return;

        modal.classList.remove("active");
        document.body.style.overflow = "";

    }

    if (closeBtn) {
        closeBtn.addEventListener("click", closeModal);
    }

    if (closeBottomBtn) {
        closeBottomBtn.addEventListener("click", closeModal);
    }

    if (overlay) {
        overlay.addEventListener("click", closeModal);
    }


    // =========================================
    // 13. CLOSE POPUP WITH ESCAPE KEY
    // =========================================

    document.addEventListener("keydown", event => {

        if (
            event.key === "Escape" &&
            modal &&
            modal.classList.contains("active")
        ) {

            closeModal();

        }

    });

});
