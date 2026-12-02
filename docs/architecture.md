# Architecture

## 1. What are the moving pieces, and how do they talk to each other?

My project has three main parts: frontend, backend, and database.
The frontend is built using React.js. It contains the Manager and Staff dashboards, inventory, categories, locations, stock management, stock history, and low-stock alerts.
The backend is built using Node.js and Express.js. It handles API requests, validates the data, and performs the required operations.
I use Supabase PostgreSQL to store inventory items, categories, locations, and stock movement records.
The frontend communicates with the backend through REST APIs. The backend uses SQL queries to interact with the database and sends the results back to the frontend in JSON format.

## 2. Where does each piece run?

I developed the application locally and deployed its parts separately.
The frontend runs on Vercel, the backend server runs on Render, and the PostgreSQL database is hosted on Supabase.
The frontend sends requests to the deployed backend, which connects to the database and returns the required information. I used environment variables to configure the API URL and database connection.

## 3. What is the request path for one representative user action, end to end?

For example, when a Manager adds 50 units of an item:
1.The Manager enters the item and quantity on the Stock Management page.
2.React sends a POST request to the stock receipt API.
3.Express receives the request and validates the information.
4.The backend runs SQL queries to record the stock movement and update the inventory in PostgreSQL.
5.The backend sends a response to the frontend.
6.React displays the success message and updated stock information.

## 4. What did you decide not to build, and why?

I decided to focus on the main inventory management features instead of making the project unnecessarily complicated.
I did not build a separate mobile application because a web application was sufficient for the project requirements.
I did not use microservices because a single Express backend was sufficient for the current requirements.
My main focus was to make sure that inventory management, stock movements, Manager and Staff functionality, and low-stock alerts worked properly with real database data.
I decided to skip the optional features mentioned in the README, as my main priority was completing the core requirements properly.
