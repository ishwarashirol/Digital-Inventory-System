# Digital Inventory & Sales Management System

A complete, modern, responsive, dark-navy web-based **Digital Inventory, POS Billing, Customer, and Sales Analytics Management System** built with **Java 21**, **Spring Boot**, **Thymeleaf**, **Spring Data JPA**, **Spring Security**, **Bootstrap 5**, **Chart.js**, **OpenPDF**, and **H2 / MySQL**.

Designed for small retail businesses (grocery shops, supermarkets, stationery stores, and mini-marts) and structured cleanly for a 2nd-year engineering project.

---

## 1. Technology Stack (100% Free & Open-Source)

| Layer | Technology |
| :--- | :--- |
| **Backend** | Java 21, Spring Boot 3.5.6 |
| **Web & Templates** | Spring MVC, Thymeleaf, Spring Security 6 |
| **Database & ORM** | Spring Data JPA (Hibernate), H2 File Database (default), MySQL (optional profile) |
| **Frontend UI** | HTML5, CSS3 (Dark Navy & Blue Theme), JavaScript (ES6), Bootstrap 5.3, Bootstrap Icons |
| **Data Visualization** | Chart.js 4 |
| **PDF Invoices** | OpenPDF (LGPL/MPL open-source pure Java library) |
| **Build Tool** | Apache Maven (`pom.xml` + included `./mvnw` Maven Wrapper) |

---

## 2. Project Structure & Purpose of Every Folder / File

```text
digital inventory/
├── pom.xml                                  # Maven dependencies, Java 21 & Spring Boot config
├── mvnw / mvnw.cmd / .mvn/                  # Included Maven Wrapper (works even if mvn is not installed)
├── data/                                    # Auto-created persistent H2 database files on disk
└── src/
    ├── main/
    │   ├── java/com/inventory/system/
    │   │   ├── DigitalInventoryApplication.java  # Main Spring Boot entry point
    │   │   ├── config/
    │   │   │   ├── SecurityConfig.java           # Form login, logout, BCrypt password security
    │   │   │   ├── DataInitializer.java          # Seeds default admin & starter sample data on 1st run
    │   │   │   └── GlobalModelAttributes.java    # Shares alert count, store info & current URI to UI
    │   │   ├── model/
    │   │   │   ├── Admin.java                    # Administrator login entity
    │   │   │   ├── Category.java                 # Product category entity
    │   │   │   ├── Product.java                  # Product catalog & stock threshold entity
    │   │   │   ├── Customer.java                 # Customer details entity
    │   │   │   ├── Sale.java                     # Completed POS bill / invoice header
    │   │   │   ├── SaleItem.java                 # Individual purchased line items in a Sale
    │   │   │   ├── StoreSettings.java            # Store name, address, GST/Tax %, currency symbol
    │   │   │   └── PaymentMethod.java            # Enum: CASH, UPI, CARD
    │   │   ├── repository/                       # Spring Data JPA repositories for DB queries
    │   │   ├── service/                          # Business logic, @Transactional checkout, PDF, analytics
    │   │   └── controller/                       # Web MVC & REST endpoints for every module
    │   └── resources/
    │       ├── application.properties            # Default persistent H2 database & server config
    │       ├── application-mysql.properties      # Optional MySQL database profile
    │       ├── static/css/style.css              # Dark navy & black UI theme + print invoice styles
    │       ├── static/js/
    │       │   ├── main.js                       # Sidebar mobile toggle, clock, CSRF helper
    │       │   ├── dashboard.js                  # Dashboard Weekly & Monthly Chart.js charts
    │       │   ├── billing.js                    # POS cart, live search, GST calculation, checkout
    │       │   └── analytics.js                  # Analytics revenue, payment, category & top product charts
    │       └── templates/
    │           ├── fragments/layout.html         # Reusable sidebar (10 items), topbar & scripts
    │           ├── login.html                    # Administrator login page
    │           ├── dashboard.html                # KPI cards, charts, low-stock & recent sales
    │           ├── products.html                 # Add, edit, delete, search & filter products
    │           ├── inventory.html                # Quick +/- stock control, valuation & price edits
    │           ├── billing.html                  # Point of Sale (POS) billing interface
    │           ├── sales.html                    # All sales history with invoice/date/payment filters
    │           ├── invoice.html                  # Printable tax invoice + PDF download
    │           ├── customers.html                # Customer CRUD & search
    │           ├── customer-detail.html          # Customer profile & full purchase history
    │           ├── analytics.html                # Daily/Weekly/Monthly/Yearly reports & charts
    │           ├── alerts.html                   # Out-of-stock & low-stock alerts + quick restock
    │           ├── settings.html                 # Store profile, GST %, categories & password change
    │           └── error.html                    # Clean error page
    └── test/java/com/inventory/system/
        └── DigitalInventoryApplicationTests.java # Automated JUnit & MockMvc tests
```

---

## 3. Opening & Running in VS Code (MacBook Air M5 / macOS)

### Prerequisites
1. **Java JDK 21 or newer** (e.g., JDK 21 / 25 installed in `/Library/Java/JavaVirtualMachines/`).
2. **VS Code** with the **Extension Pack for Java** (`vscjava.vscode-java-pack`) and **Spring Boot Extension Pack** (`vmware.vscode-boot-dev-pack`).
3. *(Optional)* Global Maven via Homebrew: `brew install maven` (not required if you use the included `./mvnw`).

### Step-by-Step Launch Instructions
1. Open **VS Code** → click **File → Open Folder...** → select the `digital inventory` folder.
2. Open the integrated terminal in VS Code (`Ctrl + ~` or **Terminal → New Terminal**).
3. Verify Java is available (if `java -version` says no runtime found, set `JAVA_HOME` for your Mac JDK):
   ```bash
   export JAVA_HOME=$(/usr/libexec/java_home)
   java -version
   ```
   *(If `/usr/libexec/java_home` does not detect your JDK automatically, point directly to it, e.g.: `export JAVA_HOME=/Library/Java/JavaVirtualMachines/jdk-25.jdk/Contents/Home`)*
4. Start the application using Maven Wrapper (or `mvn spring-boot:run` if Maven is installed globally):
   ```bash
   ./mvnw spring-boot:run
   ```
   *(If you have global Maven installed, you can run `mvn spring-boot:run`.)*
5. Wait until the terminal displays `Started DigitalInventoryApplication`.
6. Open your browser and visit:
   **http://localhost:8080**

---

## 4. Logging In & Changing Credentials

- **Login URL:** `http://localhost:8080/login`
- **Default Development Credentials:**
  - **Username:** `admin`
  - **Password:** `admin123`

### How to Change the Admin Password
1. Log in and click **Settings** in the left sidebar.
2. Under **Change Admin Password**, enter your current password (`admin123`), your new password (minimum 6 characters), and confirm.
3. Click **Change Password**. Passwords are hashed securely using **BCrypt** before saving to the database.

---

## 5. Database Configuration (H2 Persistent vs. MySQL)

### Option A: Default Persistent H2 Database (Zero Setup)
By default, `src/main/resources/application.properties` stores data permanently on disk inside `./data/inventorydb.mv.db`.
- All products, customers, bills, and settings **remain saved after restarting the application**.
- **H2 Web Console** (for inspecting tables in development): `http://localhost:8080/h2-console`
  - JDBC URL: `jdbc:h2:file:./data/inventorydb`
  - Username: `sa` | Password: *(leave blank)*

### Option B: Switching to MySQL
1. Install and start MySQL Server locally.
2. Update your MySQL username/password inside `src/main/resources/application-mysql.properties`.
3. Run the application with the `mysql` profile:
   ```bash
   ./mvnw spring-boot:run -Dspring-boot.run.profiles=mysql
   ```
   Hibernate will automatically create and update the tables in `digital_inventory_db`.

---

## 6. How to Test Every Module

1. **Login & Security:** Try visiting `http://localhost:8080/dashboard` while logged out — it redirects to `/login`. Try an invalid password to verify the error message, then log in with `admin` / `admin123`.
2. **Dashboard:** Check the 6 dynamic KPI cards, Weekly Sales bar chart, Monthly Revenue line chart, Best-Selling Products, Low-Stock Notifications, and Recent Transactions.
3. **Products:** Go to **Products** → click **Add Product**. Try submitting an already-used Product ID (e.g., `PRD-1001`) to verify duplicate validation. Add a new unique product, search by name, filter by category, edit it, and delete an unused test product.
4. **Inventory:** Go to **Inventory** → use `+1`, `-1`, `+10` or the slider button to adjust quantities and minimum stock levels. Try reducing stock below 0 to verify negative stock protection.
5. **Low Stock Alerts:** Go to **Low Stock Alerts** → view out-of-stock (red) and low-stock (amber) items. Use **Restock** to add units and watch the sidebar alert badge count decrease immediately.
6. **Billing / POS & Invoice PDF:** Go to **Billing / POS** → search/filter products, click items to add to cart, change quantities (try exceeding available stock to verify stock guard), pick a Customer or create one with **New Customer**, adjust GST %, select `Cash` / `UPI` / `Card`, and click **Complete Sale & Generate Invoice**. On the invoice page, click **Print Invoice** and **Download PDF**. Verify in **Inventory** that the sold quantities were deducted!
7. **Sales Management:** Go to **Sales** → search by invoice number, filter by date range or payment method, and open any invoice or download its PDF.
8. **Customers:** Go to **Customers** → add/edit/search customers and click any customer's name or history icon to view their lifetime spend and past invoices.
9. **Analytics & Reports:** Go to **Analytics & Reports** → switch between **Daily**, **Weekly**, **Monthly**, **Yearly**, and custom date ranges to inspect revenue trends, profit calculations, payment split, category comparison, and product-wise sales tables.
10. **Settings & Logout:** Go to **Settings** → update Store Name, default GST %, or currency symbol (reflected across invoices & dashboard), manage categories, change password, and test **Logout** from the sidebar.
