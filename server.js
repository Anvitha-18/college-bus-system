require('dotenv').config();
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
    password: process.env.DB_PASSWORD, // ⚠️ Enter your personal local desktop root password here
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
app.post('/api/admin/students', (req, res) => {
    const { id, name, dept, year, phone, password } = req.body;
    const q = 'INSERT INTO STUDENT (STUDENT_ID, STUDENT_NAME, DEPT, YEAR, PHONE, PASSWORD) VALUES (?, ?, ?, ?, ?, ?)';
    db.query(q, [id, name, dept, year, phone, password || 'student123'], (err) => {
        if (err) return res.send({ status: 'error', message: err.message });
        res.send({ status: 'success', message: 'Student row record compiled successfully.' });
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

// Unified Dashboard State Summary Aggregator
app.get('/api/admin/summary', (req, res) => {
    const payload = {};
    db.query('SELECT * FROM STUDENT', (err, students) => {
        payload.students = students;
        db.query('SELECT B.*, D.NAME as DRIVER_NAME, R.ROUTE_NAME FROM Bus B LEFT JOIN DRIVER D ON B.DRIVER_ID = D.DRIVER_ID LEFT JOIN ROUTE R ON B.ROUTE_ID = R.ROUTE_ID', (err, buses) => {
            payload.buses = buses;
            db.query('SELECT T.*, S.STUDENT_NAME, B.BUS_NO FROM TRANSPORT_REGISTRATION T JOIN STUDENT S ON T.STUDENT_ID = S.STUDENT_ID JOIN Bus B ON T.BUS_ID = B.BUS_ID', (err, registrations) => {
                payload.registrations = registrations;
                res.send(payload);
            });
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