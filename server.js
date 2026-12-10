const express = require('express');
const mysql = require('mysql2');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// DATABASE ACCESS CONNECTION HUB
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Qwerty1234!', // ⚠️ Enter your personal local desktop root password here
    database: 'college_bus_db'
});

db.connect(err => {
    if (err) {
        console.error('CRITICAL: Database connection layer dropped! => ', err);
        return;
    }
    console.log('SUCCESS: Connected to MySQL Container: college_bus_db');
});

// =================*** CORE ROLE AUTHENTICATION HANDLER ***=================
app.post('/api/login', (req, res) => {
    const { role, username, password } = req.body;

    // Admin authorization fallback logic block (Handles Admin role dynamically without a dedicated DB table)
    if (role === 'admin') {
        if (username === 'admin' && password === 'admin123') {
            return res.send({ status: 'success', user: { name: 'System Administrator', id: 'admin' } });
        } else {
            return res.send({ status: 'error', message: 'Invalid Admin Credentials Provided' });
        }
    }

    let query = '';
    if (role === 'student') {
        query = 'SELECT STUDENT_ID as id, STUDENT_NAME as name, PASSWORD FROM STUDENT WHERE STUDENT_ID = ?';
    } else if (role === 'driver') {
        query = 'SELECT DRIVER_ID as id, NAME as name, PASSWORD FROM DRIVER WHERE DRIVER_ID = ?';
    }

    db.query(query, [username], (err, results) => {
        if (err) return res.send({ status: 'error', message: err.message });
        if (results.length === 0 || results[0].PASSWORD !== password) {
            return res.send({ status: 'error', message: 'Mismatched Identifier ID or Account Password' });
        }
        res.send({ status: 'success', user: { id: results[0].id, name: results[0].name } });
    });
});

// =================*** ADMINISTRATIVE MANAGEMENT CONTROLS ***=================

// Add/Register New Student Profile Row
// ================= AUTOMATIC STUDENT BUS ALLOCATION =================

app.post('/api/admin/students', (req, res) => {

    const {
        id,
        name,
        dept,
        year,
        phone,
        password,
        sourcePoint,
        destinationPoint
    } = req.body;

    // STEP 1: Validate student details

    if (!id || !name || !dept || !year || !phone ||
        !sourcePoint || !destinationPoint) {

        return res.status(400).json({
            status: 'error',
            message: 'Please provide all student details, including source and destination.'
        });
    }

    // STEP 2: Insert student into STUDENT table

    const studentQuery = `
        INSERT INTO STUDENT
        (
            STUDENT_ID,
            STUDENT_NAME,
            DEPT,
            YEAR,
            PHONE,
            PASSWORD,
            SOURCE_POINT,
            DESTINATION_POINT
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(studentQuery, [
        id,
        name,
        dept,
        year,
        phone,
        password || 'student123',
        sourcePoint,
        destinationPoint

    ], (err) => {

        if (err) {
            return res.status(400).json({
                status: 'error',
                message: err.message
            });
        }

        // STEP 3: Find a matching bus with an assigned driver
        // and available seating capacity.

        const busQuery = `
            SELECT
                B.BUS_ID,
                B.BUS_NO,
                B.CAPACITY,
                R.ROUTE_NAME,
                COUNT(T.REGISTRATION_ID) AS CURRENT_STUDENTS

            FROM Bus B

            INNER JOIN ROUTE R
                ON B.ROUTE_ID = R.ROUTE_ID

            INNER JOIN DRIVER D
                ON B.DRIVER_ID = D.DRIVER_ID

            LEFT JOIN TRANSPORT_REGISTRATION T
                ON B.BUS_ID = T.BUS_ID

            WHERE R.START_POINT = ?
              AND R.END_POINT = ?

            GROUP BY
                B.BUS_ID,
                B.BUS_NO,
                B.CAPACITY,
                R.ROUTE_NAME

            HAVING COUNT(T.REGISTRATION_ID) < B.CAPACITY

            ORDER BY CURRENT_STUDENTS ASC, B.BUS_ID ASC

            LIMIT 1
        `;

        db.query(busQuery, [
            sourcePoint,
            destinationPoint

        ], (err, buses) => {

            // STEP 4: Handle bus-search errors

            if (err) {

                console.error('Automatic bus search failed:', err);

                return res.status(201).json({
                    status: 'success',
                    allocationStatus: 'UNALLOCATED',
                    message: 'Student registered, but automatic allocation could not be completed. Student remains unallocated.'
                });

            }

            // STEP 5: No suitable bus found

            if (buses.length === 0) {

                return res.status(201).json({
                    status: 'success',
                    allocationStatus: 'UNALLOCATED',
                    message: 'Student registered successfully, but no matching bus with an available seat and assigned driver was found. Student remains unallocated.'
                });

            }

            // STEP 6: Suitable bus found

            const selectedBus = buses[0];

            // STEP 7: Insert allocation into TRANSPORT_REGISTRATION

            const allocationQuery = `
                INSERT INTO TRANSPORT_REGISTRATION
                (STUDENT_ID, BUS_ID)
                VALUES (?, ?)
            `;

            db.query(allocationQuery, [
                id,
                selectedBus.BUS_ID

            ], (allocationError) => {

                if (allocationError) {

                    console.error('Automatic allocation failed:', allocationError);

                    return res.status(201).json({
                        status: 'success',
                        allocationStatus: 'UNALLOCATED',
                        message: 'Student registered, but bus allocation failed. Student remains unallocated.'
                    });

                }

                // STEP 8: Successful allocation

                res.status(201).json({
                    status: 'success',
                    allocationStatus: 'ALLOCATED',
                    busId: selectedBus.BUS_ID,
                    busNo: selectedBus.BUS_NO,
                    routeName: selectedBus.ROUTE_NAME,

                    message: `Student registered and automatically allocated to Bus ${selectedBus.BUS_NO}.`
                });

            });

        });

    });

});
// app.post('/api/admin/students', (req, res) => {
   // Add/Register New Student Profile Row

    // const {
    //     id,
    //     name,
    //     dept,
    //     year,
    //     phone,
    //     password,
    //     sourcePoint,
    //     destinationPoint
    // } = req.body;

    // // Validate required fields
    // if (!id || !name || !dept || !year || !phone ||
    //     !sourcePoint || !destinationPoint) {

    //     return res.status(400).send({
    //         status: 'error',
    //         message: 'Please provide all student details, including source and destination.'
    //     });
    // }

    // const q = `
    //     INSERT INTO STUDENT
    //     (STUDENT_ID, STUDENT_NAME, DEPT, YEAR, PHONE, PASSWORD,
    //      SOURCE_POINT, DESTINATION_POINT)
    //     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    // `;

    // db.query(q, [
    //     id,
    //     name,
    //     dept,
    //     year,
    //     phone,
    //     password || 'student123',
    //     sourcePoint,
    //     destinationPoint
    // ], (err) => {

    //     if (err) {
    //         return res.status(400).send({
    //             status: 'error',
    //             message: err.message
    //         });
    //     }

    //     res.send({
    //         status: 'success',
    //         message: 'Student registered successfully with source and destination.'
    //     });

    // });
// });

// =================*** ADD NEW BUS ***=================

app.post('/api/admin/buses', (req, res) => {

    const {
        busId,
        busNo,
        capacity,
        routeId
    } = req.body;

    // Validate required fields
    if (!busId || !busNo || !capacity || !routeId) {

        return res.status(400).send({
            status: 'error',
            message: 'All fields are required.'
        });

    }

    // Validate capacity
    if (!Number.isInteger(Number(capacity)) || Number(capacity) <= 0) {

        return res.status(400).send({
            status: 'error',
            message: 'Capacity must be a positive whole number.'
        });

    }

    // Insert new bus
    const query = `
        INSERT INTO Bus
        (BUS_ID, BUS_NO, CAPACITY, DRIVER_ID, ROUTE_ID)
        VALUES (?, ?, ?, NULL, ?)
    `;

    db.query(
        query,
        [busId, busNo, Number(capacity), routeId],
        (err, result) => {

            if (err) {

                return res.status(400).send({
                    status: 'error',
                    message: err.message
                });

            }

            res.send({
                status: 'success',
                message: 'New bus added successfully!'
            });

        }
    );

});
// Register New Driver through Admin Dashboard

app.post('/api/admin/drivers', (req, res) => {

    const {
        id,
        name,
        licenseNo,
        phone,
        password,
        busId
    } = req.body;
    if (!id || !name || !licenseNo || !phone || !password || !busId) {
    return res.status(400).send({
        status: 'error',
        message: 'All fields are required.'
    });
}

    db.beginTransaction(err => {

        if (err) {
            return res.status(500).send({
                status: 'error',
                message: err.message
            });
        }

        const driverQuery = `
            INSERT INTO DRIVER
            (DRIVER_ID, NAME, LICENSE_NO, PHONE, PASSWORD)
            VALUES (?, ?, ?, ?, ?)
        `;

        db.query(
            driverQuery,
            [id, name, licenseNo, phone, password || 'driver123'],
            (err) => {

                if (err) {
                    return db.rollback(() => {
                        res.status(400).send({
                            status: 'error',
                            message: err.message
                        });
                    });
                }

                const busQuery = `
                    UPDATE Bus
                    SET DRIVER_ID = ?
                    WHERE BUS_ID = ?
                    AND DRIVER_ID IS NULL
                `;

                db.query(busQuery, [id, busId], (err, result) => {

                    if (err || result.affectedRows === 0) {

                        return db.rollback(() => {
                            res.status(400).send({
                                status: 'error',
                                message: err
                                    ? err.message
                                    : 'Bus does not exist or is already assigned.'
                            });
                        });

                    }

                    db.commit(err => {

                        if (err) {
                            return db.rollback(() => {
                                res.status(500).send({
                                    status: 'error',
                                    message: err.message
                                });
                            });
                        }

                        res.send({
                            status: 'success',
                            message: 'Driver registered and bus assigned successfully!'
                        });

                    });

                });

            }
        );

    });

});
// Change Student Assigned Fleet Bus Engine (Enables administrator to reassign a student's driver/route)
app.post('/api/admin/assign', (req, res) => {
    const { studentId, busId } = req.body;
    // Uses UPSERT syntax logic block (Inserts mapping or updates existing assignment if user is already registered)
    const q = 'INSERT INTO TRANSPORT_REGISTRATION (STUDENT_ID, BUS_ID) VALUES (?, ?) ON DUPLICATE KEY UPDATE BUS_ID = ?';
    db.query(q, [studentId, busId, busId], (err) => {
        if (err) return res.send({ status: 'error', message: err.message });
        res.send({ status: 'success', message: 'Operational allocation update completed.' });
    });
});

app.get('/api/admin/summary', (req, res) => {
    const payload = {};

    db.query('SELECT * FROM STUDENT', (err, students) => {
        if (err) return res.status(500).json({ error: err.message });
        payload.students = students;

        db.query('SELECT * FROM DRIVER', (err, drivers) => {
            if (err) return res.status(500).json({ error: err.message });
            payload.drivers = drivers;

            db.query('SELECT * FROM ROUTE', (err, routes) => {
                if (err) return res.status(500).json({ error: err.message });
                payload.routes = routes;

                const busQuery = `
                    SELECT B.*, D.NAME AS DRIVER_NAME, R.ROUTE_NAME
                    FROM Bus B
                    LEFT JOIN DRIVER D ON B.DRIVER_ID = D.DRIVER_ID
                    LEFT JOIN ROUTE R ON B.ROUTE_ID = R.ROUTE_ID
                `;

                db.query(busQuery, (err, buses) => {
                    if (err) return res.status(500).json({ error: err.message });
                    payload.buses = buses;

                    const registrationQuery = `
                        SELECT T.*, S.STUDENT_NAME, S.SOURCE_POINT,
                               S.DESTINATION_POINT, B.BUS_NO, B.DRIVER_ID,
                               D.NAME AS DRIVER_NAME, R.ROUTE_NAME
                        FROM TRANSPORT_REGISTRATION T
                        JOIN STUDENT S ON T.STUDENT_ID = S.STUDENT_ID
                        JOIN Bus B ON T.BUS_ID = B.BUS_ID
                        LEFT JOIN DRIVER D ON B.DRIVER_ID = D.DRIVER_ID
                        LEFT JOIN ROUTE R ON B.ROUTE_ID = R.ROUTE_ID
                    `;

                    db.query(registrationQuery, (err, registrations) => {
                        if (err) return res.status(500).json({ error: err.message });

                        payload.registrations = registrations;

                        payload.allocatedStudents = registrations.filter(
                            r => r.DRIVER_ID !== null
                        );

                        payload.reallocationStudents = registrations.filter(
                            r => r.DRIVER_ID === null
                        );

                        const allocatedIds = registrations.map(r => r.STUDENT_ID);

                        payload.unallocatedStudents = students.filter(
                            s => !allocatedIds.includes(s.STUDENT_ID)
                        );

                        res.json(payload);
                    });
                });
            });
        });
    });
});
// =================*** DATABASE MANAGEMENT / DELETE OPERATIONS ***=================

// DELETE STUDENT
app.delete('/api/admin/students/:id', (req, res) => {
    const studentId = req.params.id;

    // Delete the student's transport allocation first
    db.query(
        'DELETE FROM TRANSPORT_REGISTRATION WHERE STUDENT_ID = ?',
        [studentId],
        (err) => {
            if (err) {
                return res.status(500).send({
                    status: 'error',
                    message: err.message
                });
            }

            // Then delete the student
            db.query(
                'DELETE FROM STUDENT WHERE STUDENT_ID = ?',
                [studentId],
                (err, result) => {
                    if (err) {
                        return res.status(500).send({
                            status: 'error',
                            message: err.message
                        });
                    }

                    if (result.affectedRows === 0) {
                        return res.status(404).send({
                            status: 'error',
                            message: 'Student not found.'
                        });
                    }

                    res.send({
                        status: 'success',
                        message: 'Student and their transport allocation deleted successfully.'
                    });
                }
            );
        }
    );
});


// DELETE DRIVER
app.delete('/api/admin/drivers/:id', (req, res) => {
    const driverId = req.params.id;

    // Remove the driver assignment from the bus first.
    // The bus itself will remain in the database.
    db.query(
        'UPDATE Bus SET DRIVER_ID = NULL WHERE DRIVER_ID = ?',
        [driverId],
        (err) => {
            if (err) {
                return res.status(500).send({
                    status: 'error',
                    message: err.message
                });
            }

            db.query(
                'DELETE FROM DRIVER WHERE DRIVER_ID = ?',
                [driverId],
                (err, result) => {
                    if (err) {
                        return res.status(500).send({
                            status: 'error',
                            message: err.message
                        });
                    }

                    if (result.affectedRows === 0) {
                        return res.status(404).send({
                            status: 'error',
                            message: 'Driver not found.'
                        });
                    }

                    res.send({
                        status: 'success',
                        message: 'Driver deleted. The bus has been retained and is now unassigned.'
                    });
                }
            );
        }
    );
});


// DELETE BUS
app.delete('/api/admin/buses/:id', (req, res) => {
    const busId = req.params.id;

    // Remove student allocations associated with this bus first
    db.query(
        'DELETE FROM TRANSPORT_REGISTRATION WHERE BUS_ID = ?',
        [busId],
        (err) => {
            if (err) {
                return res.status(500).send({
                    status: 'error',
                    message: err.message
                });
            }

            db.query(
                'DELETE FROM Bus WHERE BUS_ID = ?',
                [busId],
                (err, result) => {
                    if (err) {
                        return res.status(500).send({
                            status: 'error',
                            message: err.message
                        });
                    }

                    if (result.affectedRows === 0) {
                        return res.status(404).send({
                            status: 'error',
                            message: 'Bus not found.'
                        });
                    }

                    res.send({
                        status: 'success',
                        message: 'Bus and its student allocations deleted successfully.'
                    });
                }
            );
        }
    );
});


// DELETE ROUTE
app.delete('/api/admin/routes/:id', (req, res) => {
    const routeId = req.params.id;

    // Do not delete a route while buses are using it
    db.query(
        'SELECT BUS_ID FROM Bus WHERE ROUTE_ID = ?',
        [routeId],
        (err, buses) => {
            if (err) {
                return res.status(500).send({
                    status: 'error',
                    message: err.message
                });
            }

            if (buses.length > 0) {
                return res.status(400).send({
                    status: 'error',
                    message: 'Cannot delete this route because one or more buses are assigned to it.'
                });
            }

            db.query(
                'DELETE FROM ROUTE WHERE ROUTE_ID = ?',
                [routeId],
                (err, result) => {
                    if (err) {
                        return res.status(500).send({
                            status: 'error',
                            message: err.message
                        });
                    }

                    if (result.affectedRows === 0) {
                        return res.status(404).send({
                            status: 'error',
                            message: 'Route not found.'
                        });
                    }

                    res.send({
                        status: 'success',
                        message: 'Route deleted successfully.'
                    });
                }
            );
        }
    );
});

// ================= STUDENT CHANGE REQUEST APIs =================


// 1. SUBMIT A NEW CHANGE REQUEST

app.post('/api/student/:id/change-requests', (req, res) => {

    const studentId = req.params.id;

    const {
        sourcePoint,
        destinationPoint,
        reason
    } = req.body;

    // Validate required fields

    if (!sourcePoint || !destinationPoint) {
        return res.status(400).json({
            status: 'error',
            message: 'Please provide the requested source and destination.'
        });
    }

    // Prevent multiple pending requests from the same student

    const checkQuery = `
        SELECT REQUEST_ID
        FROM TRANSPORT_CHANGE_REQUEST
        WHERE STUDENT_ID = ?
        AND STATUS = 'PENDING'
        LIMIT 1
    `;

    db.query(checkQuery, [studentId], (err, existingRequests) => {

        if (err) {
            return res.status(500).json({
                status: 'error',
                message: err.message
            });
        }

        if (existingRequests.length > 0) {
            return res.status(400).json({
                status: 'error',
                message: 'You already have a pending change request. Please wait for the admin to review it.'
            });
        }

        // Insert new ticket

        const insertQuery = `
            INSERT INTO TRANSPORT_CHANGE_REQUEST
            (
                STUDENT_ID,
                REQUESTED_SOURCE_POINT,
                REQUESTED_DESTINATION_POINT,
                REASON
            )
            VALUES (?, ?, ?, ?)
        `;

        db.query(insertQuery, [
            studentId,
            sourcePoint.trim(),
            destinationPoint.trim(),
            reason ? reason.trim() : null

        ], (err, result) => {

            if (err) {
                return res.status(400).json({
                    status: 'error',
                    message: err.message
                });
            }

            res.status(201).json({
                status: 'success',
                requestId: result.insertId,
                message: 'Your change request has been submitted successfully.'
            });

        });

    });

});


// 2. FETCH STUDENT'S CHANGE REQUESTS

app.get('/api/student/:id/change-requests', (req, res) => {

    const studentId = req.params.id;

    const query = `
        SELECT *
        FROM TRANSPORT_CHANGE_REQUEST
        WHERE STUDENT_ID = ?
        ORDER BY CREATED_AT DESC
    `;

    db.query(query, [studentId], (err, requests) => {

        if (err) {
            return res.status(500).json({
                status: 'error',
                message: err.message
            });
        }

        res.json({
            status: 'success',
            requests: requests
        });

    });

});
// ================= ADMIN CHANGE REQUEST MANAGEMENT =================

// FETCH ALL PENDING STUDENT CHANGE REQUESTS

app.get('/api/admin/change-requests', (req, res) => {

    const query = `
        SELECT
            CR.REQUEST_ID,
            CR.STUDENT_ID,
            S.STUDENT_NAME,

            S.SOURCE_POINT AS CURRENT_SOURCE_POINT,
            S.DESTINATION_POINT AS CURRENT_DESTINATION_POINT,

            CR.REQUESTED_SOURCE_POINT,
            CR.REQUESTED_DESTINATION_POINT,
            CR.REASON,
            CR.STATUS,
            CR.CREATED_AT,

            B.BUS_ID AS CURRENT_BUS_ID,
            B.BUS_NO AS CURRENT_BUS_NO,

            R.ROUTE_NAME AS CURRENT_ROUTE_NAME,

            D.NAME AS CURRENT_DRIVER_NAME

        FROM TRANSPORT_CHANGE_REQUEST CR

        INNER JOIN STUDENT S
            ON CR.STUDENT_ID = S.STUDENT_ID

        LEFT JOIN TRANSPORT_REGISTRATION T
            ON S.STUDENT_ID = T.STUDENT_ID

        LEFT JOIN Bus B
            ON T.BUS_ID = B.BUS_ID

        LEFT JOIN ROUTE R
            ON B.ROUTE_ID = R.ROUTE_ID

        LEFT JOIN DRIVER D
            ON B.DRIVER_ID = D.DRIVER_ID

        WHERE CR.STATUS = 'PENDING'

        ORDER BY CR.CREATED_AT ASC
    `;

    db.query(query, (err, requests) => {

        if (err) {
            return res.status(500).json({
                status: 'error',
                message: err.message
            });
        }

        res.json({
            status: 'success',
            requests: requests
        });

    });

});

// ================= APPROVE STUDENT CHANGE REQUEST =================

app.post('/api/admin/change-requests/:id/approve', (req, res) => {

    const requestId = Number(req.params.id);
    const adminRemarks = String(req.body.adminRemarks || '').trim();

    if (!Number.isInteger(requestId) || requestId <= 0) {
        return res.status(400).json({
            status: 'error',
            message: 'Invalid request ID.'
        });
    }

    db.beginTransaction(err => {

        if (err) {
            return res.status(500).json({
                status: 'error',
                message: err.message
            });
        }

        const fail = (statusCode, message) => {
            db.rollback(() => {
                res.status(statusCode).json({
                    status: 'error',
                    message
                });
            });
        };

        // STEP 1: Fetch and lock the request

        const requestQuery = `
            SELECT *
            FROM TRANSPORT_CHANGE_REQUEST
            WHERE REQUEST_ID = ?
            FOR UPDATE
        `;

        db.query(requestQuery, [requestId], (err, requests) => {

            if (err) return fail(500, err.message);

            if (requests.length === 0) {
                return fail(404, 'Change request not found.');
            }

            const request = requests[0];

            if (request.STATUS !== 'PENDING') {
                return fail(400, 'This request has already been reviewed.');
            }

            // STEP 2: Find the student's current bus allocation

            db.query(
                `SELECT BUS_ID
                 FROM TRANSPORT_REGISTRATION
                 WHERE STUDENT_ID = ?
                 FOR UPDATE`,
                [request.STUDENT_ID],
                (err, registrations) => {

                    if (err) return fail(500, err.message);

                    const currentBusId = registrations.length > 0
                        ? registrations[0].BUS_ID
                        : null;

                    // STEP 3: Find a suitable bus for the requested route

                    const busQuery = `
                        SELECT
                            B.BUS_ID,
                            B.BUS_NO,
                            B.CAPACITY,
                            COUNT(T.REGISTRATION_ID) AS CURRENT_STUDENTS

                        FROM Bus B

                        INNER JOIN ROUTE R
                            ON B.ROUTE_ID = R.ROUTE_ID

                        INNER JOIN DRIVER D
                            ON B.DRIVER_ID = D.DRIVER_ID

                        LEFT JOIN TRANSPORT_REGISTRATION T
                            ON B.BUS_ID = T.BUS_ID

                        WHERE R.START_POINT = ?
                          AND R.END_POINT = ?

                        GROUP BY
                            B.BUS_ID,
                            B.BUS_NO,
                            B.CAPACITY

                        HAVING
                            COUNT(T.REGISTRATION_ID) < B.CAPACITY
                            OR B.BUS_ID = ?

                        ORDER BY
                            CASE
                                WHEN B.BUS_ID = ? THEN 0
                                ELSE 1
                            END,
                            CURRENT_STUDENTS ASC,
                            B.BUS_ID ASC

                        LIMIT 1
                    `;

                    db.query(busQuery, [
                        request.REQUESTED_SOURCE_POINT,
                        request.REQUESTED_DESTINATION_POINT,
                        currentBusId,
                        currentBusId

                    ], (err, buses) => {

                        if (err) return fail(500, err.message);

                        // STEP 4: No suitable bus available

                        if (buses.length === 0) {

                            return fail(
                                409,
                                'No suitable bus is available for this route. Check route matching, driver availability and bus capacity.'
                            );

                        }

                        const selectedBus = buses[0];

                        // STEP 5: Update the student's transportation allocation

                        const updateProfile = () => {

                            db.query(
                                `UPDATE STUDENT
                                 SET SOURCE_POINT = ?,
                                     DESTINATION_POINT = ?
                                 WHERE STUDENT_ID = ?`,
                                [
                                    request.REQUESTED_SOURCE_POINT,
                                    request.REQUESTED_DESTINATION_POINT,
                                    request.STUDENT_ID
                                ],
                                (err) => {

                                    if (err) return fail(500, err.message);

                                    // STEP 6: Mark the ticket as approved

                                    const finalRemarks = adminRemarks ||
                                        `Approved. Allocated to bus ${selectedBus.BUS_NO}.`;

                                    db.query(
                                        `UPDATE TRANSPORT_CHANGE_REQUEST
                                         SET STATUS = 'APPROVED',
                                             ADMIN_REMARKS = ?,
                                             REVIEWED_AT = CURRENT_TIMESTAMP
                                         WHERE REQUEST_ID = ?
                                         AND STATUS = 'PENDING'`,
                                        [finalRemarks, requestId],
                                        (err, result) => {

                                            if (err) return fail(500, err.message);

                                            if (result.affectedRows === 0) {
                                                return fail(
                                                    409,
                                                    'Request is no longer pending.'
                                                );
                                            }

                                            // STEP 7: Commit all changes

                                            db.commit(err => {

                                                if (err) {
                                                    return db.rollback(() => {
                                                        res.status(500).json({
                                                            status: 'error',
                                                            message: err.message
                                                        });
                                                    });
                                                }

                                                res.json({
                                                    status: 'success',
                                                    message: `Request approved. Student allocated to bus ${selectedBus.BUS_NO}.`,
                                                    busId: selectedBus.BUS_ID,
                                                    busNo: selectedBus.BUS_NO
                                                });

                                            });

                                        }
                                    );

                                }
                            );

                        };

                        // Update existing allocation or insert new allocation

                        if (registrations.length > 0) {

                            db.query(
                                `UPDATE TRANSPORT_REGISTRATION
                                 SET BUS_ID = ?
                                 WHERE STUDENT_ID = ?`,
                                [selectedBus.BUS_ID, request.STUDENT_ID],
                                (err) => {

                                    if (err) return fail(500, err.message);

                                    updateProfile();

                                }
                            );

                        } else {

                            db.query(
                                `INSERT INTO TRANSPORT_REGISTRATION
                                 (STUDENT_ID, BUS_ID)
                                 VALUES (?, ?)`,
                                [request.STUDENT_ID, selectedBus.BUS_ID],
                                (err) => {

                                    if (err) return fail(500, err.message);

                                    updateProfile();

                                }
                            );

                        }

                    });

                }
            );

        });

    });

});
// ================= REJECT STUDENT CHANGE REQUEST =================

app.post('/api/admin/change-requests/:id/reject', (req, res) => {

    const requestId = Number(req.params.id);

    const adminRemarks = String(req.body.adminRemarks || '').trim();

    if (!Number.isInteger(requestId) || requestId <= 0) {
        return res.status(400).json({
            status: 'error',
            message: 'Invalid request ID.'
        });
    }

    const query = `
        UPDATE TRANSPORT_CHANGE_REQUEST
        SET STATUS = 'REJECTED',
            ADMIN_REMARKS = ?,
            REVIEWED_AT = CURRENT_TIMESTAMP
        WHERE REQUEST_ID = ?
          AND STATUS = 'PENDING'
    `;

    db.query(query, [
        adminRemarks || 'Request rejected by administrator.',
        requestId
    ], (err, result) => {

        if (err) {
            return res.status(500).json({
                status: 'error',
                message: err.message
            });
        }

        if (result.affectedRows === 0) {
            return res.status(400).json({
                status: 'error',
                message: 'Request not found or already reviewed.'
            });
        }

        res.json({
            status: 'success',
            message: 'Change request rejected successfully.'
        });

    });

});
// =================*** STUDENT LOGISTICS ENDPOINTS ***=================

// Fetch Student Profile, Bus Assignment, Driver Contact info, and Route Schedule Map Details
app.get('/api/student/:id', (req, res) => {
    const q = `
        SELECT S.*, B.BUS_ID, B.BUS_NO, D.NAME as DRIVER_NAME, D.PHONE as DRIVER_PHONE, R.ROUTE_NAME, R.START_POINT, R.END_POINT
        FROM STUDENT S
        LEFT JOIN TRANSPORT_REGISTRATION T ON S.STUDENT_ID = T.STUDENT_ID
        LEFT JOIN Bus B ON T.BUS_ID = B.BUS_ID
        LEFT JOIN DRIVER D ON B.DRIVER_ID = D.DRIVER_ID
        LEFT JOIN ROUTE R ON B.ROUTE_ID = R.ROUTE_ID
        WHERE S.STUDENT_ID = ?`;
    
    db.query(q, [req.params.id], (err, results) => {
        if (err) return res.status(500).send(err);
        res.send(results[0]);
    });
});

// Return Available Bus Options Dropdown Choices Matrix Array
app.get('/api/buses', (req, res) => {
    const q = 'SELECT B.BUS_ID, B.BUS_NO, B.CAPACITY, R.ROUTE_NAME FROM Bus B JOIN ROUTE R ON B.ROUTE_ID = R.ROUTE_ID';
    db.query(q, (err, results) => {
        if (err) return res.status(500).send(err);
        res.send(results);
    });
});

// =================*** DRIVER ENGINE OPERATIONS ***=================

// Fetch Driver Data Record and Passenger Roster Manifest List
app.get('/api/driver/:id', (req, res) => {
    const output = {};
    db.query('SELECT * FROM DRIVER WHERE DRIVER_ID = ?', [req.params.id], (err, driverProfile) => {
        if (err || driverProfile.length === 0) return res.status(404).send({ message: 'Target profile missing' });
        output.profile = driverProfile[0];

        const qManifest = `
            SELECT S.STUDENT_ID, S.STUDENT_NAME, S.DEPT, S.YEAR, S.PHONE
            FROM Bus B
            JOIN TRANSPORT_REGISTRATION T ON B.BUS_ID = T.BUS_ID
            JOIN STUDENT S ON T.STUDENT_ID = S.STUDENT_ID
            WHERE B.DRIVER_ID = ?`;

        db.query(qManifest, [req.params.id], (err, passengers) => {
            if (err) return res.status(500).send(err);
            output.passengers = passengers;
            res.send(output);
        });
    });
});

app.listen(PORT, () => console.log(`SYSTEM ACTIVE: Server streaming at http://localhost:${PORT}`));