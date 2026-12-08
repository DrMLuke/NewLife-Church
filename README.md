# NewLife-Church
This folder and its structure will contain code for a church website
# Church & Ministry Website

## 1. Project Overview

The Church and Ministry Website is a web-based platform designed to introduce a church or ministry, share its activities, provide prayer support, and make donation and contact information accessible to visitors.

Visitors will be able to explore ministry information, view upcoming events, submit prayer requests, and access prayer group details.

The website will also include an administrator interface that allows authorised staff to update website content without modifying the source code.

## 2. Project Objectives

- Provide an accessible online presence for the church or ministry.
- Share information about the ministry, its purpose, and activities.
- Allow visitors to submit prayer requests.
- Display upcoming events and prayer group information.
- Provide donation and contact information.
- Allow administrators to manage website content.

## 3. Website Features

### 3.1 Public Website

- **Home:** Welcome message, ministry introduction, and navigation.
- **About:** Information about the ministry, its founder or leader, and activities.
- **Prayer Requests:** A form allowing visitors to submit prayer requests.
- **Prayer Groups:** Information about Sunday and Wednesday prayer meetings.
- **Events:** Calendar displaying upcoming events, dates, times, locations, and descriptions.
- **Donations:** Approved donation instructions or external payment links.
- **Contact:** Public contact information for the ministry.

### 3.2 Administrator Dashboard

- Secure administrator login and logout.
- Edit and update website content.
- Manage upcoming events.
- Update prayer group information.
- Review submitted prayer requests.
- Mark prayer requests as handled.
- Manage contact and donation information.

## 4. Technologies Used

| Technology | Purpose |
|---|---|
| HTML | Website structure |
| CSS | Styling and layouts |
| JavaScript | Interactive functionality |
| SQL | Database management |
| Backend Service | Server-side processing and access control |
| Figma | UI/UX design and prototyping |
| Git & GitHub | Version control and collaboration |

## 5. Project Structure

The project is organised into separate folders for individual website pages and their associated styling files.

Church-Ministry-Website/
│
├── About/
│   ├── About.html
│   └── styleabout.css
│
├── Home/
│   └── ...
│
└── README.md
6. Design Requirements
The website will follow a modern, friendly, and accessible design.
- Primary colour direction: Orange and yellow.
- Rounded or bubbly typography for selected headings.
- Readable fonts for paragraphs, forms, and navigation.
- Responsive layouts for desktop, tablet, and mobile.
- Clear navigation and accessible submenus.
- Visible keyboard focus indicators.
- Readable colour contrast and descriptive form labels.
Figma will be used to create the initial layouts and clickable prototypes before implementation.
7. Development Workflow
The project will be completed in the following stages:
1. Design: Plan the website layout, colour scheme, typography, and overall user interface using Figma.
2. Screen 1: Design and develop the first website screen, including its layout, navigation, and functionality.
3. Screen 2: Design and develop the second website screen while maintaining consistent styling and navigation.
4. Components: Develop and organise reusable website components to maintain consistency throughout the project.
5. Integration: Combine the individual screens and components, connect the functionality, and ensure everything works together correctly.
8. Security & Privacy
- Administrator access must be authenticated and authorised.
- Private prayer requests must only be accessible to authorised administrators.
- Server-side validation must be implemented.
- Database queries must use parameterised queries.
- Passwords must be securely hashed if password authentication is used.
- Database credentials and secrets must not be exposed in public repositories.
- HTTPS must be used for secure communication.
- Personal information must only be collected when necessary.
9. Database Requirements
The proposed SQL database will store information relating to:
- Administrator accounts.
- Prayer requests.
- Events.
- Prayer groups.
- Editable website content.
- Member records (if public registration is approved).
10. Project Contributions
This is a two-person project.
Responsibility	Description
Partner 1	Figma designs, page structure, navigation, responsive CSS, and public website content.
Partner 2	Backend development, SQL database, administrator authentication, content management, and form processing.
Shared Responsibilities	Integration, testing, privacy decisions, deployment, documentation, and client handover.

Individual contributions will be documented as development progresses.
11. Testing & Quality Assurance
The website will be tested to ensure that:
- All website pages load successfully.
- Navigation and submenus work correctly.
- The website is responsive across different devices.
- Prayer requests can be submitted successfully.
- Invalid form submissions display appropriate error messages.
- Private prayer requests cannot be accessed by unauthorised visitors.
- Administrators can securely manage website content.
- Events and prayer group information display correctly.
- Donation and contact information is accurate.
- Keyboard navigation and accessibility requirements are supported.
12. Documentation
Project documentation will include:
- Project Requirements Document.
- Figma Designs and Clickable Prototype.
- Database Schema.
- Source Code.
- README.md.
- Administrator Guide.
- Testing Documentation.
13. Project Status
Status: Design & Development

The project requirements have been documented, and the website structure and design are being developed.

Church & Ministry Website

Connecting people, sharing faith, and building community.
