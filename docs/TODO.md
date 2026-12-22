# Project TODO

## Foundation
- [x] Create standalone `backend/` directory and configuration
- [x] Implement centralized env config validation (`src/config/env.ts`)
- [x] Implement shared error handling, HTTP response helpers, and logger
- [x] Implement SQLite connection manager and transactional SQL migrator
- [x] Implement Express app factory, graceful server bootstrap, and health/readiness routes
- [x] Configure foundation tests and developer commands
- [x] Document backend foundation in `backend/README.md` and `docs/`

## Deferred Business Modules (Pending Explicit Requests)
- [ ] Authentication & Authorization (login, session/token handling, RBAC: student / staff / admin)
- [ ] Users module
- [ ] Departments module
- [ ] Problem Reports module (create, list, detail, unique tracking numbers, filtering)
- [ ] Assignments module (assign department / staff)
- [ ] Status History & Status Updates module (`Pending` → `Assigned` → `In Progress` → `Solved` → `Closed`)
- [ ] Report Comments module
- [ ] Protected Photo Uploads / File Storage module
- [ ] Dashboard Counts & Analytics module
- [ ] Settings & Notification preferences module
