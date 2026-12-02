# BUSY Inventory & Stock Control System

A full-stack web-based Inventory and Stock Control System designed to manage inventory items, categories, locations, stock movements, and inventory monitoring through Manager and Staff dashboards.

## Live Demo

- **Frontend:** https://inventory-stack-control-1fva-eight.vercel.app
- **Backend API:** https://inventory-stack-control.onrender.com
- **Backend Health Check:** https://inventory-stack-control.onrender.com/api/health

## Project Overview

The BUSY Inventory & Stock Control System helps manage inventory operations through a centralized web application.

The application provides separate Manager and Staff interfaces with role-based access to inventory-related operations.

## Features

### Manager Dashboard
- Inventory dashboard and stock overview
- Item management
- Category management
- Location management
- Stock receipt and issue management
- Stock transfer and adjustment
- Stock movement history
- Low-stock monitoring

### Staff Dashboard
- Staff dashboard
- Assigned location visibility
- Inventory item access
- Stock operations based on staff permissions
- Stock movement information

### General Features
- Role-based login
- Centralized database
- Real-time API communication
- Responsive web interface

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Database Hosting | Supabase |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
| Version Control | Git, GitHub |

## System Architecture

1. React frontend handles the user interface.
2. Frontend communicates with the backend through REST APIs.
3. Express.js processes requests and business logic.
4. PostgreSQL stores inventory and related records.
5. Supabase hosts the PostgreSQL database.

## Project Structure

inventory-stack-control/
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── vercel.json
│
├── backend/
│   ├── server.js
│   ├── package.json
│   └── db.js
│
└── README.md

## Installation & Setup

### Prerequisites
- Node.js
- npm
- Git
- PostgreSQL database

### 1. Clone the Repository

git clone https://github.com/unnatiteetwal83/inventory-stack-control.git
cd inventory-stack-control


### 2. Backend Setup


cd backend
npm install


Create a `.env` file in the backend directory:


PORT=5000
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_secret_key


Start the backend:


npm start


### 3. Frontend Setup

Open another terminal:


cd frontend
npm install


Create a `.env` file if required:


VITE_API_URL=https://inventory-stack-control.onrender.com


Start the frontend:

npm run dev

## Deployment

- Frontend deployed using Vercel.
- Backend deployed using Render.
- PostgreSQL database hosted on Supabase.

## Environment Variables

| Variable | Description |
|---|---|
| DATABASE_URL | PostgreSQL database connection |
| JWT_SECRET | Secret used for JWT authentication |
| PORT | Backend server port |
| VITE_API_URL | Backend API base URL |

## Future Enhancements

- Dedicated password management
- Advanced inventory analytics
- Exportable inventory reports
- Enhanced audit logging
- Additional security improvements

## Author

Developed as a full-stack inventory management project.

**GitHub:** https://github.com/unnatiteetwal83/inventory-stack-control
