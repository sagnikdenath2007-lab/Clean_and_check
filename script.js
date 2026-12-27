
"use strict";

// ========================================
// CLEAN-CHECK - DATA STORAGE
// ========================================

const COMPLAINT_KEY = "cleanCheckComplaintsV3";
const INSPECTION_KEY = "cleanCheckInspectionsV3";
const CHECKLIST_KEY = "cleanCheckDevelopmentChecklistV3";

let complaints = JSON.parse(localStorage.getItem(COMPLAINT_KEY) || "[]");
let inspections = JSON.parse(localStorage.getItem(INSPECTION_KEY) || "[]");

function saveComplaints() {
    localStorage.setItem(COMPLAINT_KEY, JSON.stringify(complaints));
}

function saveInspections() {
    localStorage.setItem(INSPECTION_KEY, JSON.stringify(inspections));
}

function safeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// ========================================
// SCREEN NAVIGATION
// ========================================

function showScreen(screenId) {
    document.querySelectorAll(".screen").forEach(screen => {
        screen.classList.remove("active");
    });

    const selectedScreen = document.getElementById(screenId);

    if (selectedScreen) {
        selectedScreen.classList.add("active");
    }

    refreshAllScreens();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

// ========================================
// DASHBOARD STATISTICS
// ========================================

function refreshDashboard() {
    const total = complaints.length;
    const pending = complaints.filter(c => c.status === "Pending").length;
    const resolved = complaints.filter(c => c.status === "Resolved").length;
    const progress = complaints.filter(c => c.status === "In Progress").length;

    document.getElementById("totalComplaints").textContent = total;
    document.getElementById("pendingComplaints").textContent = pending;
    document.getElementById("resolvedComplaints").textContent = resolved;

    document.getElementById("supervisorTotal").textContent = total;
    document.getElementById("supervisorPending").textContent = pending;
    document.getElementById("supervisorProgress").textContent = progress;
    document.getElementById("supervisorResolved").textContent = resolved;
}

// ========================================
// GPS LOCATION
// ========================================

function getGPS(prefix) {
    const message = document.getElementById(prefix + "GPSMessage");

    if (!navigator.geolocation) {
        message.textContent =
            "GPS unavailable. Enter the toilet location manually.";
        return;
    }

    message.textContent = "Requesting location permission...";

    navigator.geolocation.getCurrentPosition(
        position => {
            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;

            document.getElementById(prefix + "Latitude").value = latitude;
            document.getElementById(prefix + "Longitude").value = longitude;

            message.textContent =
                "Location captured: " +
                latitude.toFixed(5) + ", " +
                longitude.toFixed(5);
        },

        error => {
            const messages = {
                1: "Location permission denied. Enter the location manually.",
                2: "Location unavailable. Enter the location manually.",
                3: "Location request timed out. Enter the location manually."
            };

            message.textContent =
                messages[error.code] || "GPS failed. Enter location manually.";
        },

        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
        }
    );
}

// ========================================
// SELECTED CHECKBOX VALUES
// ========================================

function selectedValues(name) {
    return [...document.querySelectorAll(
        'input[name="' + name + '"]:checked'
    )].map(input => input.value);
}

// ========================================
// GENERAL USER COMPLAINT
// ========================================

document.getElementById("generalForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const complaint = {
        id: Date.now(),
        type: "General Complaint",
        category: document.getElementById("generalCategory").value,
        location: document.getElementById("generalLocation").value.trim(),
        description: document.getElementById("generalDescription").value.trim(),
        latitude: document.getElementById("generalLatitude").value,
        longitude: document.getElementById("generalLongitude").value,
        consent: document.getElementById("generalConsent").checked,
        status: "Pending",
        date: new Date().toLocaleString(),
        personalDetails: null,
        babyNeeds: [],
        accessNeeds: []
    };

    if (!complaint.category || !complaint.location || !complaint.description) {
        return;
    }

    complaints.push(complaint);
    saveComplaints();

    document.getElementById("generalMessage").textContent =
        "Complaint submitted successfully! Status: Pending.";

    this.reset();

    document.getElementById("generalGPSMessage").textContent =
        "GPS not captured";

    refreshAllScreens();
});

// ========================================
// ACCESSIBILITY AND BABY-CARE REQUEST
// ========================================

document.getElementById("accessForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const babyNeeds = selectedValues("babyNeeds");
    const accessNeeds = selectedValues("accessNeeds");
    const consent = document.getElementById("accessConsent").checked;

    const message = document.getElementById("accessMessage");

    if (babyNeeds.length === 0 && accessNeeds.length === 0) {
        message.textContent = "Please select at least one facility requirement.";
        return;
    }

    const complaint = {
        id: Date.now(),
        type: "Facility Request",
        category: "Accessibility and Baby-care Facilities",
        location: document.getElementById("accessLocation").value.trim(),
        description: "Request for additional public toilet facilities.",
        status: "Pending",
        date: new Date().toLocaleString(),

        babyNeeds: babyNeeds,
        accessNeeds: accessNeeds,

        // Demographic information is shared only with consent.
        consent: consent,
        personalDetails: consent ? {
            age: document.getElementById("accessAge").value,
            gender: document.getElementById("accessGender").value,
            pregnancy: document.getElementById("pregnancy").value,
            toiletPreference: document.getElementById("toiletPreference").value
        } : null
    };

    if (!complaint.location) {
        message.textContent = "Please enter the toilet location.";
        return;
    }

    complaints.push(complaint);
    saveComplaints();

    message.textContent = "Facility request submitted successfully!";

    this.reset();
    refreshAllScreens();
});

// ========================================
// INSPECTION STAFF FORM
// ========================================

document.getElementById("inspectionForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const record = {
        id: Date.now(),
        location: document.getElementById("inspectionLocation").value.trim(),
        checks: selectedValues("inspection"),
        remarks: document.getElementById("inspectionRemarks").value.trim(),
        date: new Date().toLocaleString()
    };

    if (!record.location) {
        return;
    }

    if (record.checks.length === 0) {
        document.getElementById("inspectionMessage").textContent =
            "Please complete at least one inspection check.";
        return;
    }

    inspections.push(record);
    saveInspections();

    document.getElementById("inspectionMessage").textContent =
        "Inspection record saved successfully!";

    this.reset();
    refreshAllScreens();
});

// ========================================
// GENERAL USER COMPLAINT HISTORY
// ========================================

function statusClass(status) {
    if (status === "Resolved") return "resolved";
    if (status === "In Progress") return "progress";
    return "";
}

function displayGeneralHistory() {
    const container = document.getElementById("generalHistory");

    if (complaints.length === 0) {
        container.innerHTML =
            '<p class="empty">No complaints submitted yet.</p>';
        return;
    }

    container.innerHTML = complaints.slice().reverse().map(c => `
        <div class="complaint">
            <h3>${safeText(c.category)}</h3>
            <p><strong>Location:</strong> ${safeText(c.location)}</p>
            <p><strong>Date:</strong> ${safeText(c.date)}</p>
            <p><strong>Status:</strong>
                <span class="status ${statusClass(c.status)}">
                    ${safeText(c.status)}
                </span>
            </p>
        </div>
    `).join("");
}

// ========================================
// ACCESSIBILITY REQUEST HISTORY
// ========================================

function displayAccessHistory() {
    const container = document.getElementById("accessHistory");

    const requests = complaints.filter(
        c => c.type === "Facility Request"
    );

    if (requests.length === 0) {
        container.innerHTML =
            '<p class="empty">No facility requests submitted yet.</p>';
        return;
    }

    container.innerHTML = requests.slice().reverse().map(c => `
        <div class="complaint">
            <h3>${safeText(c.category)}</h3>
            <p><strong>Location:</strong> ${safeText(c.location)}</p>
            <p><strong>Baby-care:</strong>
                ${c.babyNeeds.map(safeText).join(", ") || "None"}
            </p>
            <p><strong>Accessibility:</strong>
                ${c.accessNeeds.map(safeText).join(", ") || "None"}
            </p>
            <p><strong>Status:</strong>
                <span class="status ${statusClass(c.status)}">
                    ${safeText(c.status)}
                </span>
            </p>
        </div>
    `).join("");
}

// ========================================
// INSPECTION HISTORY
// ========================================

function displayInspectionHistory() {
    const container = document.getElementById("inspectionHistory");

    if (inspections.length === 0) {
        container.innerHTML =
            '<p class="empty">No inspections recorded yet.</p>';
        return;
    }

    container.innerHTML = inspections.slice().reverse().map(record => `
        <div class="complaint">
            <h3>${safeText(record.location)}</h3>
            <p><strong>Date:</strong> ${safeText(record.date)}</p>
            <p><strong>Completed checks:</strong>
                ${record.checks.map(safeText).join(", ") || "None"}
            </p>
            <p><strong>Remarks:</strong>
                ${safeText(record.remarks || "None")}
            </p>
        </div>
    `).join("");
}

// ========================================
// SUPERVISOR DASHBOARD
// ========================================

function displaySupervisorComplaints() {
    const container = document.getElementById("supervisorComplaints");

    if (complaints.length === 0) {
        container.innerHTML =
            '<p class="empty">No complaints received yet.</p>';
        return;
    }

    container.innerHTML = complaints.slice().reverse().map(c => {

        const gps = c.latitude && c.longitude
            ? `<p>
                <a target="_blank" rel="noopener noreferrer"
                href="https://www.google.com/maps?q=${encodeURIComponent(c.latitude)},${encodeURIComponent(c.longitude)}">
                View GPS Location on Google Maps</a>
               </p>`
            : "<p><strong>GPS:</strong> Not available</p>";

        const personal = c.personalDetails
            ? `<p><strong>Optional user information:</strong>
                Age: ${safeText(c.personalDetails.age || "Not provided")},
                Gender: ${safeText(c.personalDetails.gender || "Not provided")},
                Pregnancy: ${safeText(c.personalDetails.pregnancy || "Not provided")},
                Toilet preference: ${safeText(c.personalDetails.toiletPreference || "Not provided")}
               </p>`
            : "";

        return `
            <div class="complaint">

                <h3>${safeText(c.type)}: ${safeText(c.category)}</h3>

                <p><strong>Location:</strong> ${safeText(c.location)}</p>
                <p><strong>Description:</strong> ${safeText(c.description)}</p>
                <p><strong>Date:</strong> ${safeText(c.date)}</p>

                ${gps}
                ${personal}

                <p><strong>Baby-care requirements:</strong>
                    ${c.babyNeeds.map(safeText).join(", ") || "None"}
                </p>

                <p><strong>Accessibility requirements:</strong>
                    ${c.accessNeeds.map(safeText).join(", ") || "None"}
                </p>

                <p><strong>Current status:</strong>
                    <span class="status ${statusClass(c.status)}">
                        ${safeText(c.status)}
                    </span>
                </p>

                <label>Update Complaint Status</label>

                <select onchange="updateStatus(${c.id}, this.value)">
                    <option value="Pending"
                        ${c.status === "Pending" ? "selected" : ""}>
                        Pending
                    </option>

                    <option value="In Progress"
                        ${c.status === "In Progress" ? "selected" : ""}>
                        In Progress
                    </option>

                    <option value="Resolved"
                        ${c.status === "Resolved" ? "selected" : ""}>
                        Resolved
                    </option>
                </select>

            </div>
        `;
    }).join("");
}

// ========================================
// UPDATE COMPLAINT STATUS
// ========================================

function updateStatus(id, newStatus) {
    const complaint = complaints.find(c => c.id === id);

    if (!complaint) return;

    const allowedStatuses = ["Pending", "In Progress", "Resolved"];

    if (!allowedStatuses.includes(newStatus)) return;

    complaint.status = newStatus;

    saveComplaints();
    refreshAllScreens();
}

// ========================================
// PROJECT DEVELOPMENT CHECKLIST
// ========================================

function updateChecklistProgress() {
    const checkboxes = [
        ...document.querySelectorAll(".development-check")
    ];

    const completed = checkboxes.filter(box => box.checked).length;
    const total = checkboxes.length;

    const percentage = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    document.getElementById("checklistProgressBar").style.width =
        percentage + "%";

    document.getElementById("checklistProgressText").textContent =
        `${percentage}% Completed (${completed}/${total})`;

    localStorage.setItem(
        CHECKLIST_KEY,
        JSON.stringify(checkboxes.map(box => box.checked))
    );
}

function loadChecklistProgress() {
    const saved = JSON.parse(
        localStorage.getItem(CHECKLIST_KEY) || "[]"
    );

    const checkboxes = [
        ...document.querySelectorAll(".development-check")
    ];

    checkboxes.forEach((box, index) => {
        box.checked = saved[index] === true;

        box.addEventListener("change", updateChecklistProgress);
    });

    updateChecklistProgress();
}

function resetChecklist() {
    const confirmReset = confirm(
        "Are you sure you want to reset the development checklist?"
    );

    if (!confirmReset) return;

    document.querySelectorAll(".development-check").forEach(box => {
        box.checked = false;
    });

    updateChecklistProgress();
}

// ========================================
// REFRESH ALL SCREENS
// ========================================

function refreshAllScreens() {
    refreshDashboard();
    displayGeneralHistory();
    displayAccessHistory();
    displayInspectionHistory();
    displaySupervisorComplaints();
}

// ========================================
// INITIALISE
// ========================================

document.addEventListener("DOMContentLoaded", function() {
    loadChecklistProgress();
    refreshAllScreens();
    showScreen("home");
});
