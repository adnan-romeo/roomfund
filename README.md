# Room Fund Tracker (PHP + MySQL)

Room fund web app with login, role-based access, payment request approval, expense tracking, and ledger history.

## Login
- Admin login: role `admin`, username `username`, password `password`
- User login: role `user`, username `username`, password `password`

## Features
- Login-first flow (Admin/User)
- Payment request submission with account, method, transaction ID (optional)
- Admin approval or rejection for each request
- Expense management (admin only)
- Summary cards and weekly Friday collection health
- Ledger filtering by type/member
- Export/import JSON backup
- Admin-only full reset

## Database Setup (MySQL)
1. Create database and tables with [database/schema.sql](database/schema.sql).
2. Update DB credentials in [config.php](config.php).

## Local Run (PHP)
1. From project folder run: `php -S localhost:8000`
2. Open: `http://localhost:8000`

## Upload to Web Hosting
1. Upload all files/folders to your hosting `public_html` (or site root).
2. Create MySQL database on hosting panel.
3. Import [database/schema.sql](database/schema.sql) via phpMyAdmin.
4. Update [config.php](config.php) with hosting DB host/name/user/password.
5. Open your site URL and login.

## Important Security Note
- Default credentials are for first setup only. Change passwords immediately in the `users` table.
