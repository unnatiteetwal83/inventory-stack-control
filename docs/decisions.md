# Decisions

# Decisions

## Decision 1

- **Chose:** A girlish and gaming-inspired design with bright colours and square cards which reflects my interest of UI.
- **Rejected:** A simple and boring business-style design.
- **Why:** I wanted my website to look different from normal inventory websites. I personally like colourful and gaming-style designs, so I used that idea in my project. I also wanted everything to look clean and easy to use.

## Decision 2

- **Chose:** A top navigation bar with all the main options.
- **Rejected:** Keeping the sidebar on the left.
- **Why:** I first made the website with a sidebar, but later I felt it was taking up too much space. I wanted more space for the dashboard and other content, so I moved everything to the top.

- **Later reversed:** I changed my initial sidebar design to a top navigation bar because it looked cleaner and suited the website better.

## Decision 3

- **Chose:** Bar charts for showing stock and inventory data.
- **Rejected:** Line charts.
- **Why:** I found bar charts easier to understand, especially when comparing stock across different categories and locations. The differences between values are easier to see.

## Decision 

- **Chose:** Reusing location data after fetching it once.
- **Rejected:** Calling the same API again and again.
- **Why:** I noticed that location data was being fetched multiple times on different pages. Since the data was already available, I decided to reuse it instead of making the same request repeatedly.

## Decision 5

- **Chose:** Improving API calls and database queries, and fetching independent dashboard data together.
- **Rejected:** Keeping the old way of fetching data one request at a time.
- **Why:** While testing my website, I noticed that some pages, especially dashboards, were taking too long to load. I checked the data-fetching process and made changes to reduce unnecessary requests and waiting time. This helped the pages load faster.