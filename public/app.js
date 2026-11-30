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
    // const availableBuses = logs.buses.filter(b => !b.DRIVER_ID);

    // const busSelect = document.getElementById('dr-bus-select');

    // if (availableBuses.length === 0) {
    //     busSelect.innerHTML =
    //         '<option value="">No unassigned buses available</option>';
    //     busSelect.disabled = true;
    // } else {
    //     busSelect.disabled = false;

    //     busSelect.innerHTML =
    //         '<option value="">Select a Bus</option>' +
    //         availableBuses.map(b =>
    //             `<option value="${b.BUS_ID}">${b.BUS_NO}</option>`
    //         ).join('');
    // }
}

document.getElementById('form-add-student').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
        id: document.getElementById('std-id').value,
        name: document.getElementById('std-name').value,
        dept: document.getElementById('std-dept').value,
        year: document.getElementById('std-year').value,
        phone: document.getElementById('std-phone').value,
        password: document.getElementById('std-pass').value
    };

    const res = await fetch('/api/admin/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    const resJson = await res.json();
    alert(resJson.message || resJson.error);
    if(resJson.status === 'success') {
        document.getElementById('form-add-student').reset();
        fetchAdminWorkspaceLogs();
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

    // const resBuses = await fetch('/api/buses');
    // const buses = await resBuses.json();
    // document.getElementById('student-bus-dropdown').innerHTML = buses.map(b => 
    //     `<option value="${b.BUS_ID}" ${student.BUS_ID === b.BUS_ID ? 'selected' : ''}>${b.BUS_NO} [Route: ${b.ROUTE_NAME} (Cap: ${b.CAPACITY})]</option>`
    // ).join('');
}

// document.getElementById('form-student-register').addEventListener('submit', async (e) => {
//     e.preventDefault();
//     const payload = {
//         studentId: sessionUser.id,
//         busId: document.getElementById('student-bus-dropdown').value
//     };
//     await fetch('/api/admin/assign', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify(payload)
//     });
//     alert("Success: Selection modified inside system logs!");
//     fetchStudentWorkspaceLogs();
// });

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