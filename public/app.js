console.log("APP.JS LOADED SUCCESSFULLY");
// Local session runtime context pointers
let sessionUser = null;
let sessionRole = null;

// Layout Node DOM Bindings
const loginContainer = document.getElementById('login-container');
const dashboardContainer = document.getElementById('dashboard-container');
const navUserDisplay = document.getElementById('nav-user-display');
const navRoleDisplay = document.getElementById('nav-role-display');

// Interface View Panel Blocks
const viewAdmin = document.getElementById('view-admin');
const viewStudent = document.getElementById('view-student');
const viewDriver = document.getElementById('view-driver');

// =================*** SESSION SECURITY DISPATCH ENGINE ***=================
document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const role = document.getElementById('login-role').value;
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;

    const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, username, password })
    });
    const result = await response.json();

    if (result.status === 'success') {
        sessionUser = result.user;
        sessionRole = role;
        renderDashboardEnvironment();
    } else {
        alert('Authentication Refused: ' + result.message);
    }
});

function renderDashboardEnvironment() {
    loginContainer.classList.add('hidden');
    dashboardContainer.classList.remove('hidden');
    navUserDisplay.innerText = sessionUser.name;
    navRoleDisplay.innerText = sessionRole;

    // Flush workspace viewport layers
    viewAdmin.classList.add('hidden');
    viewStudent.classList.add('hidden');
    viewDriver.classList.add('hidden');

    if (sessionRole === 'admin') {
        viewAdmin.classList.remove('hidden');
        fetchAdminWorkspaceLogs();
    } else if (sessionRole === 'student') {
        viewStudent.classList.remove('hidden');
        fetchStudentWorkspaceLogs();
    } else if (sessionRole === 'driver') {
        viewDriver.classList.remove('hidden');
        fetchDriverWorkspaceLogs();
    }
}

function logout() {
    sessionUser = null;
    sessionRole = null;
    dashboardContainer.classList.add('hidden');
    loginContainer.classList.remove('hidden');
    document.getElementById('login-form').reset();
}

// =================*** ADMINISTRATOR WORKSPACE DISPATCH CODES ***=================
async function fetchAdminWorkspaceLogs() {
    const res = await fetch('/api/admin/summary');
    const logs = await res.json();
    // DISPLAY ALLOCATED STUDENTS
    document.getElementById('table-allocated-students').innerHTML =
        (logs.allocatedStudents || []).map(s => `
            <tr>
                <td class="p-4 font-mono">${s.STUDENT_ID}</td>
                <td class="p-4 font-semibold">${s.STUDENT_NAME}</td>
                <td class="p-4">${s.SOURCE_POINT || 'Not provided'}</td>
                <td class="p-4">${s.DESTINATION_POINT || 'Not provided'}</td>
                <td class="p-4">${s.BUS_NO || 'N/A'}</td>
                <td class="p-4">${s.DRIVER_NAME || 'N/A'}</td>
            </tr>
        `).join('') ||
        `<tr><td colspan="6" class="p-4 text-center text-slate-400">
            No allocated students found.
        </td></tr>`;


    // DISPLAY UNALLOCATED STUDENTS
    document.getElementById('table-unallocated-students').innerHTML =
        (logs.unallocatedStudents || []).map(s => `
            <tr>
                <td class="p-4 font-mono">${s.STUDENT_ID}</td>
                <td class="p-4 font-semibold">${s.STUDENT_NAME}</td>
                <td class="p-4">${s.DEPT || 'N/A'}</td>
                <td class="p-4">${s.SOURCE_POINT || 'Not provided'}</td>
                <td class="p-4">${s.DESTINATION_POINT || 'Not provided'}</td>
            </tr>
        `).join('') ||
        `<tr><td colspan="5" class="p-4 text-center text-slate-400">
            No unallocated students found.
        </td></tr>`;


    // DISPLAY STUDENTS REQUIRING REALLOCATION
    document.getElementById('table-reallocation-students').innerHTML =
        (logs.reallocationStudents || []).map(s => `
            <tr>
                <td class="p-4 font-mono">${s.STUDENT_ID}</td>
                <td class="p-4 font-semibold">${s.STUDENT_NAME}</td>
                <td class="p-4">${s.SOURCE_POINT || 'Not provided'}</td>
                <td class="p-4">${s.DESTINATION_POINT || 'Not provided'}</td>
                <td class="p-4">${s.BUS_NO || 'N/A'}</td>
                <td class="p-4">
                    <span class="bg-rose-100 text-rose-700 px-2 py-1 rounded text-xs font-bold">
                        Driver Unassigned
                    </span>
                </td>
            </tr>
        `).join('') ||
        `<tr><td colspan="6" class="p-4 text-center text-slate-400">
            No students require reallocation.
        </td></tr>`;
    console.log("ADMIN SUMMARY RESPONSE:", logs);
    // DISPLAY STUDENT RECORDS
    document.getElementById('table-manage-students').innerHTML =
        logs.students.map(s => `
            <tr>
                <td class="p-4 font-mono">${s.STUDENT_ID}</td>
                <td class="p-4 font-semibold">${s.STUDENT_NAME}</td>
                <td class="p-4">${s.DEPT}</td>
                <td class="p-4">
                    <button onclick="deleteRecord('students', '${s.STUDENT_ID}')"
                        class="bg-rose-600 text-white px-3 py-1.5 rounded text-xs font-bold hover:bg-rose-700">
                        Delete
                    </button>
                </td>
            </tr>
        `).join('') || '<tr><td colspan="4" class="p-4 text-center">No students found.</td></tr>';


    // DISPLAY DRIVER RECORDS
    document.getElementById('table-manage-drivers').innerHTML =
        logs.drivers.map(d => `
            <tr>
                <td class="p-4 font-mono">${d.DRIVER_ID}</td>
                <td class="p-4 font-semibold">${d.NAME}</td>
                <td class="p-4">${d.LICENSE_NO}</td>
                <td class="p-4">
                    <button onclick="deleteRecord('drivers', '${d.DRIVER_ID}')"
                        class="bg-rose-600 text-white px-3 py-1.5 rounded text-xs font-bold hover:bg-rose-700">
                        Delete
                    </button>
                </td>
            </tr>
        `).join('') || '<tr><td colspan="4" class="p-4 text-center">No drivers found.</td></tr>';


    // DISPLAY BUS RECORDS
    document.getElementById('table-manage-buses').innerHTML =
        logs.buses.map(b => `
            <tr>
                <td class="p-4 font-mono">${b.BUS_ID}</td>
                <td class="p-4 font-semibold">${b.BUS_NO}</td>
                <td class="p-4">${b.CAPACITY}</td>
                <td class="p-4">
                    <button onclick="deleteRecord('buses', '${b.BUS_ID}')"
                        class="bg-rose-600 text-white px-3 py-1.5 rounded text-xs font-bold hover:bg-rose-700">
                        Delete
                    </button>
                </td>
            </tr>
        `).join('') || '<tr><td colspan="4" class="p-4 text-center">No buses found.</td></tr>';


    // DISPLAY ROUTE RECORDS
    document.getElementById('table-manage-routes').innerHTML =
        logs.routes.map(r => `
            <tr>
                <td class="p-4 font-mono">${r.ROUTE_ID}</td>
                <td class="p-4 font-semibold">${r.ROUTE_NAME}</td>
                <td class="p-4">${r.START_POINT}</td>
                <td class="p-4">${r.END_POINT}</td>
                <td class="p-4">
                    <button onclick="deleteRecord('routes', '${r.ROUTE_ID}')"
                        class="bg-rose-600 text-white px-3 py-1.5 rounded text-xs font-bold hover:bg-rose-700">
                        Delete
                    </button>
                </td>
            </tr>
        `).join('') || '<tr><td colspan="5" class="p-4 text-center">No routes found.</td></tr>';

    // Populate student selector option elements
    document.getElementById('assign-student-select').innerHTML = logs.students.map(s => 
        `<option value="${s.STUDENT_ID}">${s.STUDENT_NAME} [ID: ${s.STUDENT_ID}]</option>`
    ).join('');

    // Populate fleet bus asset selectors
    document.getElementById('assign-bus-select').innerHTML = logs.buses.map(b => 
        `<option value="${b.BUS_ID}">Bus: ${b.BUS_NO} ➔ (Driver: ${b.DRIVER_NAME || 'Unset'})</option>`
    ).join('');

    // Render configuration tracking map records row nodes
    const tbody = document.getElementById('table-admin-registrations');
    if (logs.registrations.length === 0) {
        tbody.innerHTML = `<tr><td colspan="3" class="p-5 text-center text-slate-400 italic bg-slate-50/40">No active network allocations logged inside database registry blocks.</td></tr>`;
    } else {
        tbody.innerHTML = logs.registrations.map(r => `
            <tr class="hover:bg-slate-50/80 transition">
                <td class="p-4 pl-6 font-mono font-bold text-xs text-indigo-600">REG-#00${r.REGISTRATION_ID}</td>
                <td class="p-4 font-semibold text-slate-800">${r.STUDENT_NAME} <span class="text-xs font-mono font-normal text-slate-400Block">(${r.STUDENT_ID})</span></td>
                <td class="p-4 pr-6"><span class="inline-flex items-center bg-indigo-50 text-indigo-700 text-xs font-bold px-2.5 py-1 rounded-md border border-indigo-100">${r.BUS_NO}</span></td>
            </tr>
        `).join('');
    }

    // Populate available buses for new driver registration
    // Populate routes for Add New Bus form

const routeSelect = document.getElementById('bus-route-select');

routeSelect.innerHTML =
    '<option value="">Select a Route</option>' +
    logs.routes.map(route => `
        <option value="${route.ROUTE_ID}">
            ${route.ROUTE_NAME}
        </option>
    `).join('');


// Populate available buses for new driver registration

    const availableBuses = logs.buses.filter(b => !b.DRIVER_ID);
    const driverBusSelect = document.getElementById('dr-bus-select');
    if (availableBuses.length === 0) {
        driverBusSelect.innerHTML =
            '<option value="">No unassigned buses available</option>';
        driverBusSelect.disabled = true;
    } else {
        driverBusSelect.disabled = false;
        driverBusSelect.innerHTML =
            '<option value="">Select a Bus</option>' +
            availableBuses.map(b => `
                <option value="${b.BUS_ID}">
                    ${b.BUS_NO}
                </option>
            `).join('');
    }
    // LOAD ADMIN CHANGE REQUESTS
    await fetchAdminChangeRequests();
}
// ================= ADMIN CHANGE REQUEST DISPLAY =================

async function fetchAdminChangeRequests() {

    const tbody = document.getElementById(
        'table-admin-change-requests'
    );

    try {

        const res = await fetch('/api/admin/change-requests');

        const result = await res.json();

        if (!res.ok || result.status !== 'success') {
            throw new Error(result.message || 'Unable to fetch requests.');
        }

        const requests = result.requests || [];

        if (requests.length === 0) {

            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="p-5 text-center text-slate-400">
                        No pending change requests.
                    </td>
                </tr>
            `;

            return;
        }

        tbody.innerHTML = requests.map(r => `

            <tr class="hover:bg-slate-50">

                <td class="p-4 font-mono font-bold text-indigo-600">
                    REQ-${r.REQUEST_ID}
                </td>

                <td class="p-4">
                    <div class="font-semibold">
                        ${r.STUDENT_NAME}
                    </div>
                    <div class="text-xs text-slate-400">
                        ${r.STUDENT_ID}
                    </div>
                </td>

                <td class="p-4">

                    <div class="font-semibold">
                        ${r.CURRENT_BUS_NO || 'Unallocated'}
                    </div>

                    <div class="text-xs text-slate-500">
                        ${r.CURRENT_ROUTE_NAME || 'No assigned route'}
                    </div>

                    <div class="text-xs text-slate-400">
                        Driver: ${r.CURRENT_DRIVER_NAME || 'Not assigned'}
                    </div>

                    <div class="text-xs mt-1">
                        ${r.CURRENT_SOURCE_POINT || 'N/A'}
                        ➔
                        ${r.CURRENT_DESTINATION_POINT || 'N/A'}
                    </div>

                </td>

                <td class="p-4 font-semibold text-indigo-600">
                    ${r.REQUESTED_SOURCE_POINT}
                    ➔
                    ${r.REQUESTED_DESTINATION_POINT}
                </td>

                <td class="p-4">
                    ${r.REASON || 'Not provided'}
                </td>

                <td class="p-4 text-xs">
                    ${new Date(r.CREATED_AT).toLocaleString()}
                </td>

                <td class="p-4">
                    <span class="bg-amber-100 text-amber-700 px-3 py-1 rounded-full text-xs font-bold">
                        ${r.STATUS}
                    </span>
                </td>

            </tr>

        `).join('');

    } catch (error) {

        console.error('Admin request loading failed:', error);

        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="p-5 text-center text-rose-500">
                    Unable to load pending requests.
                </td>
            </tr>
        `;

    }

}
console.log("Binding student form event listener...");
document.getElementById('form-add-student').addEventListener('submit', async (e) => {
    e.preventDefault();

    console.log("1. Submit event triggered");

    try {
        const payload = {
    id: document.getElementById('std-id').value,
    name: document.getElementById('std-name').value,
    dept: document.getElementById('std-dept').value,
    year: document.getElementById('std-year').value,
    phone: document.getElementById('std-phone').value,
    password: document.getElementById('std-pass').value,
    sourcePoint: document.getElementById('std-source').value,
    destinationPoint: document.getElementById('std-destination').value
};

        console.log("2. Payload created:", payload);
        console.log("3. Sending request to server...");

        const res = await fetch('/api/admin/students', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

       console.log("2. Payload created:", payload);
        console.log("3. Sending request to server...");

        const resJson = await res.json();
        console.log("5. Server response:", resJson);

        alert(resJson.message || resJson.error);

        if (resJson.status === 'success') {
            document.getElementById('form-add-student').reset();
            await fetchAdminWorkspaceLogs();
        }

    } catch (error) {
        console.error("Student registration error:", error);
        alert("Unable to add student: " + error.message);
    }
});


document.getElementById('form-assign-bus').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
        studentId: document.getElementById('assign-student-select').value,
        busId: document.getElementById('assign-bus-select').value
    };
    const res = await fetch('/api/admin/assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    const resJson = await res.json();
    alert(resJson.message);
    fetchAdminWorkspaceLogs();
});

// =================*** STUDENT UI CONTROLLER METHODS ***=================
async function fetchStudentWorkspaceLogs() {
    const resProfile = await fetch(`/api/student/${sessionUser.id}`);
    const student = await resProfile.json();

    document.getElementById('st-card-name').innerText = student.STUDENT_NAME;
    document.getElementById('st-card-meta').innerText = `USN: ${student.STUDENT_ID} | Dept: ${student.DEPT} | Year: ${student.YEAR}`;
    document.getElementById('st-card-phone').innerText = `Phone: ${student.PHONE}`;

    if (student.BUS_NO) {
        document.getElementById('st-card-bus').innerText = `Bus No: ${student.BUS_NO}`;
        document.getElementById('st-card-driver').innerText = `Driver: ${student.DRIVER_NAME} (${student.DRIVER_PHONE})`;
        document.getElementById('st-card-route').innerText = student.ROUTE_NAME;
        document.getElementById('st-card-endpoints').innerText = `${student.START_POINT} ➔ ${student.END_POINT}`;
    } else {
        document.getElementById('st-card-bus').innerText = "Unallocated Profile";
        document.getElementById('st-card-driver').innerText = "Driver Link: Missing";
        document.getElementById('st-card-route').innerText = "No Target Active Route";
        document.getElementById('st-card-endpoints').innerText = "Make selections via lower options console drop blocks.";
    }
}
// ================= STUDENT CHANGE REQUEST HISTORY =================

async function fetchStudentChangeRequests() {

    const tbody = document.getElementById('table-student-change-requests');

    try {

        const res = await fetch(
            `/api/student/${encodeURIComponent(sessionUser.id)}/change-requests`
        );

        const result = await res.json();

        if (!res.ok || result.status !== 'success') {
            throw new Error(result.message || 'Unable to fetch requests.');
        }

        const requests = result.requests || [];

        tbody.innerHTML = requests.map(request => {

            let statusClass = '';

            if (request.STATUS === 'PENDING') {
                statusClass = 'bg-amber-100 text-amber-700';
            } else if (request.STATUS === 'APPROVED') {
                statusClass = 'bg-emerald-100 text-emerald-700';
            } else {
                statusClass = 'bg-rose-100 text-rose-700';
            }

            return `
                <tr>
                    <td class="p-4 font-mono font-bold">
                        REQ-${request.REQUEST_ID}
                    </td>

                    <td class="p-4">
                        ${request.REQUESTED_SOURCE_POINT}
                        ➔
                        ${request.REQUESTED_DESTINATION_POINT}
                    </td>

                    <td class="p-4">
                        ${request.REASON || 'Not provided'}
                    </td>

                    <td class="p-4">
                        <span class="${statusClass} px-3 py-1 rounded-full text-xs font-bold">
                            ${request.STATUS}
                        </span>
                    </td>

                    <td class="p-4 text-xs">
                        ${request.CREATED_AT
                            ? new Date(request.CREATED_AT).toLocaleString()
                            : 'N/A'}
                    </td>

                    <td class="p-4">
                        ${request.ADMIN_REMARKS || 'Awaiting admin review'}
                    </td>
                </tr>
            `;

        }).join('') || `
            <tr>
                <td colspan="6" class="p-5 text-center text-slate-400">
                    No change requests submitted yet.
                </td>
            </tr>
        `;

    } catch (error) {

        console.error('Error fetching change requests:', error);

        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="p-5 text-center text-rose-500">
                    Unable to load request history.
                </td>
            </tr>
        `;

    }
    await fetchStudentChangeRequests();
}
// =================*** DRIVER ENGINE OPERATIONS HANDLERS ***=================
async function fetchDriverWorkspaceLogs() {
    const res = await fetch(`/api/driver/${sessionUser.id}`);
    const driverData = await res.json();

    document.getElementById('dr-welcome').innerText = `Operator Control: ${driverData.profile.NAME}`;
    document.getElementById('dr-license-display').innerText = `License Reference String: ${driverData.profile.LICENSE_NO} | Contact: ${driverData.profile.PHONE}`;

    const tbody = document.getElementById('table-driver-manifest');
    if (driverData.passengers.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="p-5 text-center text-slate-400 italic bg-slate-50/40">No student passengers assigned to this vehicle configuration.</td></tr>`;
    } else {
        tbody.innerHTML = driverData.passengers.map(p => `
            <tr class="hover:bg-slate-50/80 transition border-b border-slate-100">
                <td class="p-4 pl-6 font-mono font-bold text-xs text-slate-500">${p.STUDENT_ID}</td>
                <td class="p-4 font-bold text-slate-800">${p.STUDENT_NAME}</td>
                <td class="p-4 text-xs font-semibold uppercase text-slate-500">${p.DEPT}</td>
                <td class="p-4 text-center font-medium">${p.YEAR}</td>
                <td class="p-4 pr-6 font-mono text-xs">${p.PHONE}</td>
            </tr>
        `).join('');
    }
}
// Register New Driver

document.getElementById('form-add-driver')
    .addEventListener('submit', async (e) => {

        e.preventDefault();

        const payload = {

            id: document.getElementById('dr-id').value,
            name: document.getElementById('dr-name').value,
            licenseNo: document.getElementById('dr-license-input').value,
            phone: document.getElementById('dr-phone').value,
            password: document.getElementById('dr-pass').value,
            busId: document.getElementById('dr-bus-select').value

        };

        const res = await fetch('/api/admin/drivers', {

            method: 'POST',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify(payload)

        });

        const result = await res.json();

        alert(result.message);

        if (result.status === 'success') {

            document.getElementById('form-add-driver').reset();

            fetchAdminWorkspaceLogs();

        }

    });
// =================*** ADD NEW BUS HANDLER ***=================

document.getElementById('form-add-bus')
    .addEventListener('submit', async (e) => {

        e.preventDefault();

        const payload = {

            busId: document.getElementById('bus-id').value.trim(),

            busNo: document.getElementById('bus-no').value.trim(),

            capacity: Number(
                document.getElementById('bus-capacity').value
            ),

            routeId: document.getElementById('bus-route-select').value

        };

        try {

            const res = await fetch('/api/admin/buses', {

                method: 'POST',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify(payload)

            });

            const result = await res.json();

            alert(result.message);

            if (result.status === 'success') {

                // Clear form
                document.getElementById('form-add-bus').reset();

                // Refresh admin dashboard
                fetchAdminWorkspaceLogs();

            }

        } catch (error) {

            console.error('Error adding bus:', error);

            alert('Unable to connect to the server.');

        }

    });
// =================*** DATABASE DELETE HANDLER ***=================

async function deleteRecord(type, id) {

    const confirmation = confirm(
        `Are you sure you want to delete this ${type.slice(0, -1)} record?`
    );

    if (!confirmation) return;

    try {

        const response = await fetch(`/api/admin/${type}/${encodeURIComponent(id)}`, {
            method: 'DELETE'
        });

        const result = await response.json();

        alert(result.message);

        if (result.status === 'success') {
            await fetchAdminWorkspaceLogs();
        }

    } catch (error) {

        console.error('Delete operation failed:', error);
        alert('Unable to connect to the server.');

    }
}

// ================= SUBMIT STUDENT CHANGE REQUEST =================

document.getElementById('form-change-request')
    .addEventListener('submit', async (e) => {

        e.preventDefault();

        const payload = {

            sourcePoint: document.getElementById('request-source').value.trim(),

            destinationPoint: document.getElementById('request-destination').value.trim(),

            reason: document.getElementById('request-reason').value.trim()

        };

        if (!payload.sourcePoint || !payload.destinationPoint) {

            alert('Please enter both source and destination.');

            return;

        }

        try {

            const res = await fetch(
                `/api/student/${encodeURIComponent(sessionUser.id)}/change-requests`,
                {
                    method: 'POST',

                    headers: {
                        'Content-Type': 'application/json'
                    },

                    body: JSON.stringify(payload)
                }
            );

            const result = await res.json();

            alert(result.message);

            if (res.ok && result.status === 'success') {

                document.getElementById('form-change-request').reset();

                await fetchStudentChangeRequests();

            }

        } catch (error) {

            console.error('Change request submission failed:', error);

            alert('Unable to submit your request. Please try again.');

        }

    });
    async function fetchAdminChangeRequests() {
    try {
        const res = await fetch('/api/admin/change-requests');
        const data = await res.json();

        const tbody = document.getElementById('table-change-requests');

        if (!res.ok || data.status !== 'success') {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="p-4 text-center text-rose-500">
                        Failed to load change requests.
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = (data.requests || []).map(r => `
            <tr>
                <td class="p-4 font-mono">${r.REQUEST_ID}</td>

                <td class="p-4">
                    <div class="font-semibold">${r.STUDENT_ID}</div>
                    <div class="text-xs text-slate-500">${r.STUDENT_NAME}</div>
                </td>

                <td class="p-4">
                    ${r.CURRENT_BUS_NO || 'Not allocated'}
                </td>

                <td class="p-4">
                    ${r.REQUESTED_SOURCE_POINT}
                    →
                    ${r.REQUESTED_DESTINATION_POINT}
                </td>

                <td class="p-4">
                    ${r.REASON || 'No reason provided'}
                </td>

                <td class="p-4 whitespace-nowrap">
                <button onclick="approveChangeRequest(${r.REQUEST_ID})"
                    class="bg-green-600 text-white px-3 py-1.5 rounded text-xs font-bold">
                    Approve
                </button>

                <button onclick="rejectChangeRequest(${r.REQUEST_ID})"
                    class="bg-rose-600 text-white px-3 py-1.5 rounded text-xs font-bold ml-1">
                    Reject
                </button>
                </td>
            </tr>
        `).join('') || `
            <tr>
                <td colspan="6" class="p-4 text-center text-slate-400">
                    No pending change requests.
                </td>
            </tr>
        `;

    } catch (error) {
        console.error('Error loading change requests:', error);
    }
}
// APPROVE STUDENT CHANGE REQUEST
async function approveChangeRequest(requestId) {

    const confirmed = confirm(
        'Are you sure you want to approve this change request?'
    );

    if (!confirmed) return;

    const adminRemarks = prompt('Enter admin remarks (optional):') || '';

    try {
        const res = await fetch(
            `/api/admin/change-requests/${requestId}/approve`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ adminRemarks })
            }
        );

        const data = await res.json();

        alert(data.message);

        if (data.status === 'success') {
            await fetchAdminWorkspaceLogs();
        }

    } catch (error) {
        console.error('Approval error:', error);
        alert('Unable to approve the request.');
    }
}


// REJECT STUDENT CHANGE REQUEST
async function rejectChangeRequest(requestId) {

    const confirmed = confirm(
        'Are you sure you want to reject this change request?'
    );

    if (!confirmed) return;

    const adminRemarks = prompt('Enter reason for rejection:') || '';

    try {
        const res = await fetch(
            `/api/admin/change-requests/${requestId}/reject`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ adminRemarks })
            }
        );

        const data = await res.json();

        alert(data.message);

        if (data.status === 'success') {
            await fetchAdminWorkspaceLogs();
        }

    } catch (error) {
        console.error('Rejection error:', error);
        alert('Unable to reject the request.');
    }
}