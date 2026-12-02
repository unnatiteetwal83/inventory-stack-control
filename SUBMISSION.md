# Submission

Fill this in and commit it. This is the first file we open.

## Links

- **GitHub repository:** https://github.com/unnatiteetwal83/inventory-stack-control
- **Live application:** https://inventory-stack-control-1fva-exqxfyjwl-unnati26.vercel.app/

## Notes for the reviewer

The frontend is hosted on Vercel, the backend on Render, and the database on Supabase PostgreSQL. The application has separate Manager and Staff roles. Please test both roles using the demo credentials.

## Demo credentials

| Role | Email | Password |
|------|-------|----------|
| Manager | staff@test.com| Staff@12345 |
| Staff | warehouse@test.com | Warehouse@123 |

## Stack

| Layer | What you used | Why |
|-------|---------------|-----|
| Frontend | React.js, Vite | To build an interactive and responsive user interface. |
| Backend | Node.js, Express.js | To create APIs and handle inventory operations. |
| Database | PostgreSQL (Supabase) | To store inventory, users, categories, locations and stock movements. |
| Hosting | Vercel (Frontend), Render (Backend) | To deploy the application and make it accessible online. |

## Goal checklist

Mark each honestly. Partial is fine — say what is partial.

| # | Goal | Status | Notes |
|---|------|--------|-------|
| 1 | Authentication and role-based access | Done | Separate Manager and Staff roles are implemented. |
| 2 | Items and categories management | Partial | Item and category management are implemented. Archive/restore needs final verification. |
| 3 | Stock receipt, issue, transfer and adjustment | Done | All four stock operations are implemented and tested. |
| 4 | Stock ledger and movement history | Partial | Stock movements and history are implemented. |
| 5 | Staff location assignments | Done | Staff operations are restricted according to assigned locations. |
| 6 | Search, filtering, sorting and pagination | Partial | Needs final verification of all required behaviours. |
| 7 | CSV bulk import and export | Not done | Not implemented/confirmed. |
| 8 | Dashboard and stock analytics | Partial | Dashboard statistics and stock trends are implemented. |
| 9 | Item timeline with field changes and notes | Partial | Stock movement history is available; complete field-change timeline needs verification. |
| 10 | Low-stock alerts with dismissal and reappearance | Partial | Low-stock alerts are implemented; dismissal and reappearance behaviour needs verification. |

## How much time did you actually spend?

Approximately 18-20 hours, including development, backend and frontend integration, testing, debugging, deployment and documentation.

## What would you do next, with another 12 hours?

I would complete the remaining requirements, especially which are mentioned as optional . I would also add more testing for Manager and Staff permissions and improve code modularity and maintainability.

## What are you least happy with in this codebase, and why?

I am least happy with some parts of the frontend-backend integration. While testing, I faced issues where some features worked for the Manager but not for the Staff. I also had to spend extra time fixing loading and API-related issues. I improved these areas, but I would still like to make the code more modular and easier to maintain.