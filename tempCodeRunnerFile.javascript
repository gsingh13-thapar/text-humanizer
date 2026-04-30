const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, HeadingLevel, BorderStyle, WidthType,
  ShadingType, VerticalAlign, PageNumber, PageBreak, LevelFormat,
  TabStopType, TabStopPosition
} = require('docx');
const fs = require('fs');

const border = { style: BorderStyle.SINGLE, size: 1, color: "AAAAAA" };
const borders = { top: border, bottom: border, left: border, right: border };
const headerBorder = { style: BorderStyle.SINGLE, size: 8, color: "1A6496" };
const noBorder = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const noBorders = { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder };

function heading1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 360, after: 160 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "1A6496", space: 4 } },
    children: [new TextRun({ text, font: "Arial", size: 28, bold: true, color: "1A3A5C" })]
  });
}

function heading2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 240, after: 100 },
    children: [new TextRun({ text, font: "Arial", size: 24, bold: true, color: "2E75B6" })]
  });
}

function heading3(text) {
  return new Paragraph({
    spacing: { before: 180, after: 80 },
    children: [new TextRun({ text, font: "Arial", size: 22, bold: true, color: "2E75B6" })]
  });
}

function body(text, opts = {}) {
  return new Paragraph({
    spacing: { after: 120, line: 276, lineRule: "auto" },
    alignment: opts.justify ? AlignmentType.JUSTIFIED : AlignmentType.LEFT,
    children: [new TextRun({ text, font: "Arial", size: 22, ...(opts.bold ? { bold: true } : {}) })]
  });
}

function bullet(text, reference = "myBullet") {
  return new Paragraph({
    numbering: { reference, level: 0 },
    spacing: { after: 80 },
    children: [new TextRun({ text, font: "Arial", size: 22 })]
  });
}

function numbered(text, reference = "myNumber") {
  return new Paragraph({
    numbering: { reference, level: 0 },
    spacing: { after: 80 },
    children: [new TextRun({ text, font: "Arial", size: 22 })]
  });
}

function spacer(pts = 120) {
  return new Paragraph({ spacing: { before: pts, after: 0 }, children: [new TextRun("")] });
}

function pageBreak() {
  return new Paragraph({ children: [new PageBreak()] });
}

function centeredBold(text, size = 24) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 120 },
    children: [new TextRun({ text, font: "Arial", size, bold: true })]
  });
}

function centered(text, size = 22, color = "000000") {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 80 },
    children: [new TextRun({ text, font: "Arial", size, color })]
  });
}

function makeInfoTable(rows) {
  return new Table({
    width: { size: 9360, type: WidthType.DXA },
    columnWidths: [3000, 6360],
    rows: rows.map(([label, value]) =>
      new TableRow({
        children: [
          new TableCell({
            borders,
            width: { size: 3000, type: WidthType.DXA },
            shading: { fill: "D5E8F0", type: ShadingType.CLEAR },
            margins: { top: 80, bottom: 80, left: 120, right: 120 },
            children: [new Paragraph({ children: [new TextRun({ text: label, font: "Arial", size: 22, bold: true })] })]
          }),
          new TableCell({
            borders,
            width: { size: 6360, type: WidthType.DXA },
            margins: { top: 80, bottom: 80, left: 120, right: 120 },
            children: [new Paragraph({ children: [new TextRun({ text: value, font: "Arial", size: 22 })] })]
          })
        ]
      })
    )
  });
}

function makeTable(headers, rows, colWidths) {
  const totalW = colWidths.reduce((a, b) => a + b, 0);
  return new Table({
    width: { size: totalW, type: WidthType.DXA },
    columnWidths: colWidths,
    rows: [
      new TableRow({
        tableHeader: true,
        children: headers.map((h, i) =>
          new TableCell({
            borders,
            width: { size: colWidths[i], type: WidthType.DXA },
            shading: { fill: "1A6496", type: ShadingType.CLEAR },
            margins: { top: 80, bottom: 80, left: 120, right: 120 },
            children: [new Paragraph({ children: [new TextRun({ text: h, font: "Arial", size: 22, bold: true, color: "FFFFFF" })] })]
          })
        )
      }),
      ...rows.map((row, ri) =>
        new TableRow({
          children: row.map((cell, ci) =>
            new TableCell({
              borders,
              width: { size: colWidths[ci], type: WidthType.DXA },
              shading: { fill: ri % 2 === 0 ? "F2F8FC" : "FFFFFF", type: ShadingType.CLEAR },
              margins: { top: 80, bottom: 80, left: 120, right: 120 },
              children: [new Paragraph({ children: [new TextRun({ text: cell, font: "Arial", size: 20 })] })]
            })
          )
        })
      )
    ]
  });
}

const doc = new Document({
  numbering: {
    config: [
      {
        reference: "myBullet",
        levels: [{
          level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } }
        }]
      },
      {
        reference: "myNumber",
        levels: [{
          level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } }
        }]
      },
      {
        reference: "myAlpha",
        levels: [{
          level: 0, format: LevelFormat.LOWER_LETTER, text: "%1.", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } }
        }]
      },
      {
        reference: "myRoman",
        levels: [{
          level: 0, format: LevelFormat.LOWER_ROMAN, text: "%1.", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 1080, hanging: 360 } } }
        }]
      }
    ]
  },
  styles: {
    default: { document: { run: { font: "Arial", size: 22 } } },
    paragraphStyles: [
      {
        id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 28, bold: true, font: "Arial", color: "1A3A5C" },
        paragraph: { spacing: { before: 360, after: 160 }, outlineLevel: 0 }
      },
      {
        id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 24, bold: true, font: "Arial", color: "2E75B6" },
        paragraph: { spacing: { before: 240, after: 100 }, outlineLevel: 1 }
      }
    ]
  },
  sections: [
    // ===================== COVER PAGE =====================
    {
      properties: {
        page: {
          size: { width: 12240, height: 15840 },
          margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 }
        }
      },
      children: [
        spacer(720),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 80 },
          border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: "1A6496", space: 4 } },
          children: [new TextRun({ text: "A", font: "Arial", size: 28, bold: true })]
        }),
        spacer(240),
        centeredBold("Practical Activity Report", 32),
        centered("Submitted for", 22, "444444"),
        spacer(240),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 80 },
          border: {
            bottom: { style: BorderStyle.SINGLE, size: 4, color: "1A6496", space: 4 }
          },
          children: [new TextRun({ text: "UI & UX SPECIALIST-(UCS542)", font: "Arial", size: 28, bold: true, color: "1A3A5C" })]
        }),
        spacer(80),
        centered("END-Semester Lab Evaluation", 22, "555555"),
        spacer(480),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 80 },
          shading: { fill: "EAF3FB", type: ShadingType.CLEAR },
          children: [new TextRun({ text: "BookStore — MongoDB-Powered Book Management System", font: "Arial", size: 30, bold: true, color: "1A3A5C" })]
        }),
        spacer(480),
        centered("Submitted to -", 22, "555555"),
        spacer(80),
        centeredBold("Dr. Vibha Jain", 24),
        spacer(240),
        centered("BE Third Year", 22, "444444"),
        spacer(480),
        centered("Submitted by -", 22, "555555"),
        spacer(80),
        centeredBold("Rachit Bansal (102203155)", 24),
        centeredBold("Abhiram Epuru (102203173)", 24),
        spacer(480),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          border: { top: { style: BorderStyle.SINGLE, size: 6, color: "1A6496", space: 4 } },
          spacing: { before: 240, after: 80 },
          children: [new TextRun({ text: "Computer Science and Engineering Department", font: "Arial", size: 22, bold: true })]
        }),
        centeredBold("TIET, Patiala", 22),
        centered("August \u2013 December 2024", 22, "555555"),
        pageBreak()
      ]
    },
    // ===================== MAIN CONTENT =====================
    {
      properties: {
        page: {
          size: { width: 12240, height: 15840 },
          margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 }
        }
      },
      headers: {
        default: new Header({
          children: [
            new Paragraph({
              border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "1A6496", space: 4 } },
              spacing: { after: 120 },
              children: [
                new TextRun({ text: "BookStore \u2014 Practical Activity Report  |  UI & UX Specialist (UCS542)", font: "Arial", size: 18, color: "555555" })
              ]
            })
          ]
        })
      },
      footers: {
        default: new Footer({
          children: [
            new Paragraph({
              border: { top: { style: BorderStyle.SINGLE, size: 6, color: "1A6496", space: 4 } },
              spacing: { before: 120 },
              tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
              children: [
                new TextRun({ text: "TIET, Patiala  |  CSE Department", font: "Arial", size: 18, color: "555555" }),
                new TextRun({ text: "\t", font: "Arial", size: 18 }),
                new TextRun({ text: "Page ", font: "Arial", size: 18, color: "555555" }),
                new PageNumber(),
              ]
            })
          ]
        })
      },
      children: [
        // INDEX
        heading1("INDEX"),
        spacer(80),
        makeTable(
          ["S. No.", "Section", "Page"],
          [
            ["1", "Introduction", "3"],
            ["2", "Problem Statement", "4"],
            ["3", "Specific Requirements", "5"],
            ["4", "System Architecture & Data Flow", "7"],
            ["5", "System Specification", "8"],
            ["6", "Tools Used", "9"],
            ["7", "MongoDB Operations Demonstrated", "10"],
            ["8", "Sample Screenshots", "11"],
            ["9", "Output Reports", "12"],
            ["10", "Conclusion", "13"],
          ],
          [1000, 6560, 1800]
        ),
        pageBreak(),

        // 1. INTRODUCTION
        heading1("1. Introduction"),
        body(
          "The BookStore project is a full-stack, MongoDB-powered book management system built to demonstrate advanced database operations alongside a modern, responsive web application. The project was developed as part of the UI & UX Specialist course (UCS542) End-Semester Lab Evaluation, with the primary objective of integrating real-world database features into a production-grade application.",
          { justify: true }
        ),
        body(
          "Built using the MERN stack (MongoDB, Express.js, React.js, Node.js), the application provides a feature-rich platform for online book browsing, shopping cart management, wishlist functionality, secure order placement, and an admin management dashboard. The front end, powered by React.js with Vite, delivers a dynamic and responsive user interface. Three.js and Framer Motion are incorporated to provide immersive 3D visuals and smooth animations, elevating the overall user experience.",
          { justify: true }
        ),
        body(
          "The back end, developed with Node.js and Express.js, manages all server-side operations including user authentication (JWT-based), RESTful API communication, and efficient MongoDB data handling. The platform demonstrates a wide spectrum of MongoDB operations including CRUD, aggregation pipelines, transactions, text indexing, and embedded document queries.",
          { justify: true }
        ),
        body(
          "This system addresses real-world challenges faced by small and medium-sized enterprises in transitioning to digital commerce, by offering an affordable, customizable, and scalable solution. It serves as a model for modern full-stack web application development.",
          { justify: true }
        ),
        spacer(120),

        // 2. PROBLEM STATEMENT
        heading1("2. Problem Statement"),
        body(
          "The increasing digitization of businesses has made e-commerce an essential component for reaching a wider audience. However, several significant challenges remain:",
          { justify: true }
        ),
        spacer(80),
        bullet("Many small and medium-sized enterprises (SMEs) face high costs of proprietary platforms, technical complexity, and limited customization."),
        bullet("Existing platforms are often rigid, offering minimal flexibility, or overly complex, requiring specialized skills to manage."),
        bullet("Customers increasingly expect seamless, responsive, and intuitive online shopping experiences. Poorly designed platforms lead to user dissatisfaction and abandoned sessions."),
        bullet("Key areas like real-time product availability, secure payment gateways, and efficient data management are frequently overlooked."),
        bullet("Back-end management tools for admins are inadequate in many solutions, making inventory tracking and order processing cumbersome."),
        spacer(120),
        body(
          "This project aims to address these challenges by developing a scalable, user-friendly, and customizable full-stack book management platform. Using the MERN stack, the solution integrates modern technologies to provide a seamless experience for end-users while simplifying administrative tasks. By focusing on affordability, ease of use, and scalability, the BookStore application bridges the gap between traditional businesses and the demands of a digital marketplace.",
          { justify: true }
        ),
        pageBreak(),

        // 3. SPECIFIC REQUIREMENTS
        heading1("3. Specific Requirements"),

        heading2("a) Functional Requirements"),

        heading3("i) User Authentication and Authorization"),
        bullet("Allows users to register and log in using secure credentials (bcrypt hashed passwords, JWT tokens)."),
        bullet("Role-based access enabling admin management of products and orders."),
        bullet("Token expiry of 7 days with Bearer token authorization headers."),

        spacer(80),
        heading3("ii) Product (Book) Management"),
        bullet("Admins can add, update, and delete books via the Admin Dashboard."),
        bullet("Each book record includes title, authors, category, description, price, stock, image URL, ratings, reviews, and total sold count."),
        bullet("Support for product categories, cover images, and stock availability indicators."),

        spacer(80),
        heading3("iii) Search and Filter Options"),
        bullet("Users can search books by title or author using MongoDB $regex with case-insensitive matching."),
        bullet("Filtering by price range ($gte/$lte operators), category, tags ($all), and language (nested document query)."),
        bullet("Sorting by newest, price, or rating, with skip/limit pagination."),

        spacer(80),
        heading3("iv) Shopping Cart"),
        bullet("Users can add books to cart; quantity is incremented using $inc if the book already exists."),
        bullet("Cart uses $push to add new items and $pull to remove items."),
        bullet("Cart data persists per user in the MongoDB users collection."),

        spacer(80),
        heading3("v) Order Placement and Tracking"),
        bullet("Users can securely place orders that atomically decrement stock using MongoDB transactions."),
        bullet("Order history accessible via the My Orders page."),
        bullet("Order status management (pending, confirmed, cancelled)."),

        spacer(80),
        heading3("vi) Wishlist"),
        bullet("Uses $addToSet to add books without duplicates."),
        bullet("Uses $pull to remove books from the wishlist."),

        spacer(80),
        heading3("vii) Reviews & Ratings"),
        bullet("Users can submit reviews (comment + star rating) using $push to embed in the book document."),
        bullet("Average rating is recalculated using MongoDB aggregation ($unwind + $avg) after each review."),

        spacer(80),
        heading3("viii) Admin Dashboard"),
        bullet("Dedicated admin interface with inventory management and MongoDB analytics."),
        bullet("Aggregation pipeline analytics: revenue totals, top-selling books, orders by status."),
        bullet("CRUD operations: insertOne, updateOne, deleteOne with $set and $currentDate."),

        spacer(160),
        heading2("b) Non-Functional Requirements"),
        spacer(80),
        makeTable(
          ["Requirement", "Description"],
          [
            ["Scalability", "System supports increasing users and books without performance degradation via MongoDB indexing."],
            ["Performance", "Compound indexes on (category, price) for fast filtered queries; text indexes for full-text search."],
            ["Security", "Bcrypt password hashing, JWT authentication, CORS restriction to localhost origins."],
            ["Reliability", "Error handling middleware on all routes; MongoDB connection retry with timeout configuration."],
            ["Maintainability", "Modular route structure (auth, books, orders, users) with separate middleware."],
            ["Cross-Browser", "React frontend tested on Chrome, Firefox, Safari, and Edge with Vite bundler."],
            ["Ease of Use", "Intuitive UI with toast notifications, loading spinners, and empty state illustrations."],
          ],
          [2800, 6560]
        ),
        pageBreak(),

        // 4. SYSTEM ARCHITECTURE
        heading1("4. System Architecture & Data Flow"),

        heading2("a) Application Architecture (3-Tier)"),
        spacer(80),
        makeTable(
          ["Tier", "Technology", "Responsibility"],
          [
            ["Presentation", "React.js + Vite + Three.js + Framer Motion", "Responsive UI, 3D book viewer, animations, routing"],
            ["Application", "Node.js + Express.js (REST API)", "Business logic, authentication, route handling"],
            ["Data", "MongoDB (Native Driver)", "Persistent storage, aggregation, transactions, indexing"],
          ],
          [1800, 3960, 3600]
        ),
        spacer(160),

        heading2("b) Context Level Diagram (Level 0)"),
        body("The system interacts with three primary external entities:", { justify: true }),
        spacer(80),
        bullet("Users: Send login/product requests, receive product lists, order confirmations, and shipping details."),
        bullet("Admin: Provide product data and stock updates; receive order statistics and inventory data."),
        bullet("Payment Gateway: Exchanges transaction and payment details with the E-Commerce System."),
        spacer(160),

        heading2("c) Data Flow Diagram (Level 1)"),
        body("The system is broken down into three core processes:", { justify: true }),
        spacer(80),
        bullet("User Authentication: Validates login details against the User Database, returns a session token."),
        bullet("Product Browsing: Fetches book listings from the Product Database; allows admins to update via Update List."),
        bullet("Order Processing: Saves confirmed orders to the Order Database; sends payment details to the Payment Gateway and returns transaction results to the user."),
        spacer(160),

        heading2("d) Database Schema Overview"),
        spacer(80),
        makeTable(
          ["Collection", "Key Fields", "MongoDB Features"],
          [
            ["books", "title, author[], price, category, stock, tags[], metadata{}, reviews[], ratings, totalSold", "Text index, compound index, embedded docs"],
            ["users", "name, email, password, cart[], wishlist[], orders[]", "Unique index on email, array operators"],
            ["orders", "userId, books[], total_price, status, created_at", "Transactions, $lookup aggregation"],
          ],
          [1800, 4560, 3000]
        ),
        pageBreak(),

        // 5. SYSTEM SPECIFICATION
        heading1("5. System Specification"),

        heading2("a) Hardware Specifications"),
        spacer(80),
        makeTable(
          ["Component", "Minimum", "Recommended"],
          [
            ["Processor", "Intel Core i5 / AMD Ryzen 5", "Intel Core i7 / AMD Ryzen 7"],
            ["RAM", "8 GB", "16 GB"],
            ["Storage", "256 GB SSD", "512 GB SSD or higher"],
            ["Display", "Full HD (1920x1080)", "Full HD or higher"],
            ["Network", "Broadband internet", "High-speed broadband"],
          ],
          [2400, 3480, 3480]
        ),
        spacer(160),

        heading2("b) Software Specifications"),
        spacer(80),
        makeTable(
          ["Category", "Technology / Tool", "Version / Detail"],
          [
            ["OS", "Windows 10/11 / macOS / Ubuntu", "Any modern OS"],
            ["Runtime", "Node.js", "v20.19.0+"],
            ["Package Manager", "npm", "v9+"],
            ["Frontend Framework", "React.js", "v19.2.5"],
            ["Build Tool", "Vite", "v8.0.9"],
            ["3D Library", "Three.js + @react-three/fiber + drei", "r184 / v9.6.0 / v10.7.7"],
            ["Animation", "Framer Motion", "v12.38.0"],
            ["HTTP Client", "Axios", "v1.15.1"],
            ["Backend Framework", "Express.js", "v5.2.1"],
            ["Database Driver", "MongoDB Native Driver", "v7.2.0"],
            ["Auth Library", "jsonwebtoken + bcryptjs", "v9.0.3 / v3.0.3"],
            ["IDE", "Visual Studio Code", "Latest"],
            ["API Testing", "Postman", "Latest"],
            ["DB GUI", "MongoDB Compass", "Latest"],
            ["Version Control", "Git + GitHub", "Latest"],
          ],
          [2400, 3960, 2800]
        ),
        spacer(160),

        heading2("c) Browser Compatibility"),
        bullet("Google Chrome (latest) \u2013 Primary development browser"),
        bullet("Mozilla Firefox (latest)"),
        bullet("Microsoft Edge (latest)"),
        bullet("Apple Safari (latest)"),
        pageBreak(),

        // 6. TOOLS USED
        heading1("6. Tools Used"),
        body(
          "The successful implementation of the BookStore application was made possible by leveraging the following tools and technologies:",
          { justify: true }
        ),
        spacer(120),

        heading2("a) MERN Stack"),
        body(
          "MongoDB: A NoSQL database used to store and retrieve book details, user information, cart data, wishlists, and order records. Its flexible schema and powerful aggregation framework are leveraged extensively throughout the application.",
          { justify: true }
        ),
        body(
          "Express.js: A lightweight and flexible framework for building server-side REST APIs. Organized into modular route files (auth, books, orders, users) with authentication middleware and comprehensive error handling.",
          { justify: true }
        ),
        body(
          "React.js: A front-end library used to create a dynamic and responsive user interface. Lazy loading, React Router DOM v7, and Context API are used to ensure efficient navigation and global state management.",
          { justify: true }
        ),
        body(
          "Node.js: The runtime environment for executing server-side JavaScript, enabling asynchronous handling of API requests and database operations.",
          { justify: true }
        ),
        spacer(120),

        heading2("b) Three.js / React Three Fiber"),
        body(
          "Used on the Book Detail page to render an interactive 3D book model with OrbitControls and Float animation. Enhances the UX by providing an immersive product preview.",
          { justify: true }
        ),
        spacer(80),

        heading2("c) Framer Motion"),
        body(
          "Provides smooth page transition animations, order success overlay animations, and UI entrance effects (fadeUp, slideIn). Enhances perceived performance and polish.",
          { justify: true }
        ),
        spacer(80),

        heading2("d) Postman"),
        body("Used for testing all API endpoints during development, validating request/response structures, authentication flows, and error handling across routes.", { justify: true }),
        spacer(80),

        heading2("e) MongoDB Compass"),
        body("A GUI tool for visualizing and querying the MongoDB database, verifying index creation, and testing aggregation pipelines during development.", { justify: true }),
        spacer(80),

        heading2("f) Git & GitHub"),
        body("Version control was used to manage codebase changes, with GitHub repositories for code storage, collaboration, and backup.", { justify: true }),
        pageBreak(),

        // 7. MONGODB OPERATIONS
        heading1("7. MongoDB Operations Demonstrated"),
        body("The project comprehensively demonstrates MongoDB features as required for the UCS542 course:", { justify: true }),
        spacer(120),
        makeTable(
          ["Feature", "MongoDB Operation", "Where Used"],
          [
            ["Insert document", "insertOne()", "User registration, add book, place order"],
            ["Find document", "findOne(), find()", "Login auth, book listing, cart fetch"],
            ["Update document", "updateOne() with $set, $inc, $push, $pull, $addToSet", "Cart, wishlist, stock update, review"],
            ["Delete document", "deleteOne()", "Admin book deletion"],
            ["Text Search", "$regex, $options: 'i'", "Book search by title/author"],
            ["Price Filter", "$gte, $lte", "Price range filtering in book list"],
            ["Tag Filter", "$all", "Multi-tag filtering"],
            ["Nested Query", "query on metadata.language", "Language-based book filter"],
            ["Distinct Values", "distinct('category')", "Category dropdown generation"],
            ["Aggregation", "$group, $avg, $sum, $unwind, $lookup", "Ratings, analytics, order details"],
            ["Transactions", "session.withTransaction()", "Order placement with atomic stock decrement"],
            ["Indexing", "createIndex() \u2013 text, compound, unique", "Fast search, sorted queries, email uniqueness"],
            ["Pagination", ".skip().limit()", "Book list pagination"],
            ["Date Update", "$currentDate", "Book lastUpdated timestamp"],
          ],
          [2200, 3360, 3800]
        ),
        pageBreak(),

        // 8. SAMPLE SCREENSHOTS
        heading1("8. Sample Screenshots"),
        body("The following sections describe the key screens of the BookStore application:", { justify: true }),
        spacer(120),

        heading2("a) Home Page"),
        body("The home page features a hero section with a warm cream-toned design, showcasing featured book covers in a staggered layout. Navigation includes links to Browse Books, About, Wishlist, My Orders, and Admin sections. A testimonials carousel, podcast section, newsletter subscription form, and footer are also included.", { justify: true }),
        spacer(160),

        heading2("b) Books Listing Page"),
        body("Displays all books in a 4-column responsive grid with search, category pills, price range inputs, and sort controls. Pagination is implemented with skip/limit MongoDB operations. Each card shows the book cover, title, author, price, and star rating, with hover-triggered action buttons for cart and wishlist.", { justify: true }),
        spacer(160),

        heading2("c) Book Detail Page"),
        body("Features an interactive 3D book model rendered via Three.js with OrbitControls for drag-to-rotate. Book metadata, description, price, stock availability, and a star-rated review section are displayed. Users can add to cart or wishlist directly from this page.", { justify: true }),
        spacer(160),

        heading2("d) Shopping Cart"),
        body("Lists all cart items with book images, titles, authors, categories, quantities, and line totals. An order summary panel on the right shows individual item prices and the grand total. The Place Order button triggers a MongoDB transaction. A Framer Motion success overlay confirms successful order placement.", { justify: true }),
        spacer(160),

        heading2("e) Admin Dashboard"),
        body("Provides analytics cards showing total revenue, total orders, books in catalog, and the top-selling book. A leaderboard of top-selling books (using MongoDB aggregation) and an inventory table with edit/delete actions are displayed. A modal form allows adding or editing book records.", { justify: true }),
        spacer(160),

        heading2("f) My Orders Page"),
        body("Displays the authenticated user's order history with order IDs, dates, status badges, book lists, and total prices. Orders are fetched using a find() query filtered by userId.", { justify: true }),
        spacer(160),

        heading2("g) Wishlist Page"),
        body("Shows all wishlisted books in a 4-column grid using the same BookCard component. Books are fetched by joining wishlist ObjectIds with the books collection.", { justify: true }),
        pageBreak(),

        // 9. OUTPUT REPORTS
        heading1("9. Output Reports"),

        heading2("a) API Testing Report"),
        body("API testing was conducted using Postman to validate the functionality and reliability of all endpoints:", { justify: true }),
        spacer(80),
        makeTable(
          ["Endpoint", "Method", "Test Result"],
          [
            ["POST /api/auth/register", "POST", "User created, JWT token returned successfully"],
            ["POST /api/auth/login", "POST", "Authentication validated, token generated"],
            ["GET /api/books?search=gatsby", "GET", "$regex search returned matching results"],
            ["GET /api/books?category=Fiction&minPrice=500", "GET", "Compound filter with $gte returned correct subset"],
            ["POST /api/users/cart/add", "POST", "$push / $inc cart update verified"],
            ["POST /api/users/cart/remove", "POST", "$pull cart removal verified"],
            ["POST /api/users/wishlist/toggle", "POST", "$addToSet / $pull wishlist toggle confirmed"],
            ["POST /api/books/:id/review", "POST", "$push review + aggregation re-rating verified"],
            ["POST /api/orders", "POST", "MongoDB transaction atomic stock decrement confirmed"],
            ["GET /api/orders/analytics", "GET", "Aggregation pipeline revenue & top-sellers returned"],
          ],
          [2800, 1000, 5560]
        ),
        spacer(160),

        heading2("b) MongoDB Index Verification"),
        body("The following indexes were created and verified using MongoDB Compass:", { justify: true }),
        spacer(80),
        bullet("Text index on books.title, books.author, books.description for full-text search."),
        bullet("Single-field index on books.category for category filtering."),
        bullet("Single-field index on books.price for price sorting."),
        bullet("Single-field index on books.createdAt (descending) for newest-first ordering."),
        bullet("Compound index on (books.category, books.price) for combined filter queries."),
        bullet("Unique index on users.email to prevent duplicate registrations."),
        spacer(160),

        heading2("c) Debugging & Development Logs"),
        body("During development, the following debugging practices were employed:", { justify: true }),
        spacer(80),
        bullet("Console logs for MongoDB connection status and API request payloads in server.js."),
        bullet("Error handling middleware on all Express routes capturing stack traces."),
        bullet("React Context API toast notification system for real-time user feedback on all operations."),
        bullet("Vite HMR (Hot Module Replacement) for rapid front-end iteration during development."),
        pageBreak(),

        // 10. CONCLUSION
        heading1("10. Conclusion"),
        body(
          "The development of the BookStore \u2014 MongoDB-Powered Book Management System has been a comprehensive journey encompassing multiple aspects of modern full-stack web application development. This project was undertaken with the dual objective of creating a user-friendly, scalable e-commerce platform for books while demonstrating a wide range of MongoDB database features required for the UCS542 course.",
          { justify: true }
        ),
        body(
          "One of the major accomplishments of this project is the dynamic and responsive interface built with React.js and Vite, enabling customers to browse, search, and interact with the platform effortlessly. The integration of Three.js for interactive 3D book previews and Framer Motion for smooth animations significantly elevates the user experience beyond a standard web application.",
          { justify: true }
        ),
        body(
          "The use of MongoDB as a NoSQL database ensured efficient and flexible storage of all application data. The project demonstrates a comprehensive set of MongoDB operations including insertOne, findOne, updateOne with $set, $inc, $push, $pull, $addToSet, deleteOne, $regex text search, $gte/$lte price filtering, distinct(), aggregation pipelines with $group, $avg, $sum, $unwind, $lookup, and MongoDB transactions for atomic order placement with stock decrement.",
          { justify: true }
        ),
        body(
          "The back end, powered by Node.js and Express.js, has been structured with modular route files and JWT authentication middleware, ensuring secure and maintainable API communication. Bcrypt password hashing ensures user data protection, while CORS configuration restricts API access appropriately.",
          { justify: true }
        ),
        body(
          "The project also emphasizes scalability and maintainability through proper MongoDB indexing (text, compound, unique), pagination with skip/limit, and a clean modular codebase. Future enhancements could include AI-driven book recommendations, multiple payment gateway integrations, and a mobile application built with React Native.",
          { justify: true }
        ),
        body(
          "In conclusion, the BookStore application successfully demonstrates how modern web technologies and MongoDB can be leveraged to create a reliable, feature-rich, and visually engaging solution. This achievement reflects not only technical proficiency in full-stack development but also the ability to design and implement systems that align with real-world requirements and user expectations.",
          { justify: true }
        ),
        spacer(240),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          border: { top: { style: BorderStyle.SINGLE, size: 6, color: "1A6496", space: 4 } },
          spacing: { before: 240, after: 80 },
          children: [new TextRun({ text: "--- End of Report ---", font: "Arial", size: 20, color: "888888", italics: true })]
        })
      ]
    }
  ]
});

Packer.toBuffer(doc).then(buffer => {
  fs.writeFileSync("/home/claude/BookStore_Project_Report.docx", buffer);
  console.log("Done!");
});