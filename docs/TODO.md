# Project TODO

## Foundation
- [x] Create standalone `backend/` directory and configuration
- [x] Implement centralized env config validation (`src/config/env.ts`)
- [x] Implement shared error handling, HTTP response helpers, and logger
- [x] Implement SQLite connection manager and transactional SQL migrator
- [x] Implement Express app factory, graceful server bootstrap, and health/readiness routes
- [x] Configure foundation tests and developer commands
- [x] Document backend foundation in `backend/README.md` and `docs/`

## Completed Business Modules
- [x] **Module 1:** Authentication, Sessions & Users (student registration, login/logout, HttpOnly cookies + Bearer tokens, scrypt password hashing, profile update, password change with session revocation, active session management, rate limiting, security headers, admin user management & RBAC, real frontend API integration)
- [x] **Module 2:** Departments & Global Workload Policy (department CRUD, duplicate-name checks, staff roster linked to Module 1 `users`, singleton workload policy, RBAC, seed data, real frontend integration)

## Deferred Business Modules (Pending Explicit Requests)
- [ ] Problem Reports module (create, list, detail, unique tracking numbers, filtering)
- [ ] Assignments module (assign department / staff)
- [ ] Status History & Status Updates module (`Pending` → `Assigned` → `In Progress` → `Solved` → `Closed`)
- [ ] Report Comments module
- [ ] Protected Photo Uploads / File Storage module
- [ ] Dashboard Counts & Analytics module
- [ ] Settings & Notification preferences module
