
**Prompt**

Check my stock receipt, issue, transfer and adjustment APIs. Find problems in the stock calculation logic and make sure every operation is saved correctly in the database. Keep the code simple and reliable.

**What I got**

I got help checking stock calculations, SQL queries and movement records.

**What I corrected**

I tested different stock operations and checked whether the correct quantities were updated and saved.



**Prompt**

Stock operations are working for Manager, but Staff is facing problems. Check my backend code and find the reason. Staff should only be able to perform operations allowed for their assigned locations.

**What I got**

I got help checking role-based conditions, permissions and location assignments.

**What I corrected**

I tested both accounts and corrected the conditions that were stopping Staff from performing allowed operations.



**Prompt**

Check my stock transfer API. Stock should be deducted from the source location and added to the destination location correctly. Both changes should happen together, and incomplete transfers should not create incorrect stock records.

**What I got**

I got help improving the transfer logic and database transaction handling.

**What I corrected**

I tested transfers between locations and checked the stock quantities at both locations.



**Prompt**

Check my stock movement history API. Some movement details are not appearing as expected. Review the SQL joins and make sure item, quantity, movement type and location details are returned correctly.

**What I got**

The first suggested query did not handle all movement details correctly.

**What I corrected**

I explained which details were missing and asked for the query to be corrected. I tested it again and checked the returned records.



**Prompt**

My dashboard is showing only the weeks where stock movement happened. I want all eight weeks to appear, even when there is no activity. Check the SQL query and fix this without changing the existing response format.

**What I got**

The first suggested query did not include all zero-activity weeks correctly.

**What I corrected**

I explained the missing case and got the query corrected to show weeks with zero values as well.



**Prompt**

Check my low-stock alert API. It should show items whose available stock is below the reorder level. Also check how dismissed alerts behave when the same item becomes low in stock again.

**What I got**

I got help checking the stock quantity, reorder level and alert conditions.

**What I corrected**

I tested different stock levels and checked whether alerts appeared and updated correctly.



**Prompt**

Location data is being fetched repeatedly on different pages. Check the existing code and find a way to reuse the data instead of making the same API request again and again. Make sure updated location details are also reflected.

**What I got**

I got suggestions for reusing fetched location data and reducing unnecessary API calls.

**What I corrected**

I checked the updated data flow and tested whether changes to locations were reflected correctly.



**Prompt**

My dashboard is taking too long to load. Review my backend queries and API calls. Find a practical way to improve performance without removing existing features or changing the data shown on the dashboard.

**What I got**

I got suggestions for combining related queries and improving data fetching.

**What I corrected**

I tested the performance changes and checked that the dashboard was still showing the correct information.


**Prompt**

I want to deploy my Express backend on Render. Check my existing server code and make the required changes for deployment. Make sure the server uses the correct port and environment variables and connects properly with Supabase. Avoid unnecessary code changes.

**What I got**

I got guidance for preparing the backend, configuring environment variables and deploying it on Render.

**What I corrected**

I checked the deployment settings, configured the required environment variables and tested the deployed backend API.



**Prompt**

My backend is hosted on Render and now I want to host my React frontend on Vercel. Check my frontend API configuration and make sure it connects to the deployed backend instead of localhost.

**What I got**

I got help configuring the frontend API URL, Vercel environment variables and deployment settings.

**What I corrected**

I connected the frontend with the Render backend and checked whether API requests were reaching the correct server.



**Prompt**

Now that my frontend is on Vercel and backend is on Render, check whether the complete application is connected properly with Supabase. Help me test the main features using both Manager and Staff accounts.

**What I got**

I got a checklist for testing the live website, backend APIs, database connection and user roles.

**What I corrected**

I tested the deployed website with both accounts and checked the main inventory operations.

**12.**

**Prompt**

Before my final commit, review my changed backend files carefully. Check API routes, SQL queries, stock calculations, validations, role permissions, database transactions and error handling. Remove unnecessary code if it is safe to do so. The final code should be clean, efficient, practical and easy to maintain. Do not rewrite working code unnecessarily.

**What I got**

I got suggestions for checking possible bugs, unnecessary code and areas that needed improvement.

**What I corrected**

I reviewed the suggestions, tested the affected APIs and made the required corrections before committing and pushing the changes to GitHub.


**Prompt**

Please improve the overall CSS and colour combination of my inventory management website to make it look more premium, modern and visually appealing in purple and pink effect slightly blue texture and maintain a consistent theme across the dashboard, top navigation bar, cards, buttons, forms and tables. I want the design to look slightly girlish and gaming-inspired, but still professional and easy to use. Keep the square card design and make sure the text remains readable. Avoid unnecessary changes to the existing layout and functionality.

**What I Got**

AI suggested a more premium colour combination and CSS improvements for the website. It recommended using consistent colours across the top navigation bar, dashboard cards, buttons, forms and tablle.

**What I Corrected**

i made changes and corrected the colour theme according to my vision by using those references.