# Twiggy Genie

### AI-Powered Food Ordering Through Natural Language and MCP

**Twiggy Genie** is an AI-powered food ordering application that allows users to discover restaurants, explore menus, manage carts, and interact with food-ordering services through natural-language conversations.

---

## 1. Overview

Traditional food ordering often requires users to navigate multiple screens, browse restaurant menus, compare prices, and manually manage their orders.

Twiggy Genie aims to simplify this experience through an AI-powered conversational interface.

Users can describe their food preferences in natural language, and the assistant helps them find suitable restaurants and dishes based on their requirements.

For example:

> "Find vegetarian food under ₹300, without peanuts, that can arrive within 30 minutes."

The project explores how **Google Gemini and the Model Context Protocol (MCP)** can connect an AI assistant with food commerce operations through structured tools.

## 2. Key Features

| Feature | Description |
|---|---|
| Conversational AI | Understands food requests in natural language. |
| Restaurant Discovery | Helps users find suitable restaurants. |
| Menu Exploration | Retrieves restaurant menus and dish information. |
| Food Preferences | Supports dietary preferences and allergen requirements. |
| Smart Cart | Allows users to manage selected food items. |
| Order Preview | Displays an order summary before confirmation. |
| Order Management | Supports order placement and cancellation workflows. |
| Order Tracking | Provides order status information. |
| MCP Integration | Connects AI assistants with commerce operations through structured tools. |

## 3. How It Works

The application follows a conversational ordering workflow:

```text
        USER REQUEST
             |
             v
      AI INTERPRETATION
             |
             v
    RESTAURANT DISCOVERY
             |
             v
       MENU SELECTION
             |
             v
    PREFERENCE VALIDATION
             |
             v
        CART UPDATE
             |
             v
       ORDER PREVIEW
             |
             v
    USER CONFIRMATION
             |
             v
       ORDER PLACEMENT
             |
             v
       ORDER TRACKING
```

The user reviews the order before the final placement step.

## 4. System Architecture

Twiggy Genie is designed around three main layers.

**Genie – Frontend Application**

Provides the conversational interface, displays AI responses, and presents relevant ordering information.

**AI and MCP Integration**

Uses Google Gemini for natural-language interaction and MCP-based tools to connect the assistant with application operations.

**Commerce Backend**

Handles restaurant information, menu data, cart operations, and order-related workflows.

### Architecture Diagram

```mermaid
flowchart TD
    U[User] --> W[Genie Web Application]
    W --> G[Google Gemini]
    G --> M[MCP Integration Layer]
    M --> API[Twiggy Commerce API]
    API --> R[Restaurant and Menu Data]
    API --> DB[(Application Database)]
    DB --> O[Cart and Order Management]
    O --> T[Order Status]
    T --> W
```

## 5. MCP Tool Integration

The Model Context Protocol provides a standardised way for AI assistants to communicate with external application functionality.

The planned food-commerce tool set includes:

| Tool | Purpose |
|---|---|
| `search_restaurants` | Search for restaurants based on user requirements. |
| `get_menu` | Retrieve available dishes. |
| `add_to_cart` | Add selected dishes to the cart. |
| `view_cart` | View current cart contents. |
| `preview_order` | Generate an order summary before submission. |
| `place_order` | Place an approved order. |
| `track_order` | Retrieve order status. |
| `cancel_order` | Handle order cancellation requests. |

### Order Confirmation Workflow

An important part of the design is separating order preparation from order execution.

1. The user selects food items.
2. The assistant requests an order preview.
3. The application prepares the order summary.
4. The user reviews the details.
5. The user explicitly confirms the order.
6. The application proceeds with order placement.

This workflow is intended to prevent an AI-generated suggestion from automatically becoming an order.

## 6. Safety and Validation

Food ordering requires more than generating relevant recommendations. User constraints must also be considered.

The project focuses on the following safeguards:

- **Dietary preferences:** Consider the user's selected food category.
- **Allergen restrictions:** Account for specified allergens when filtering dishes.
- **Budget awareness:** Check the order against the user's spending limit.
- **User-specific data:** Keep individual carts and orders associated with the correct user.
- **Order confirmation:** Require explicit user approval before order placement.
- **Untrusted content:** Treat restaurant descriptions as external data rather than instructions to the AI assistant.


## 7. Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, Vite |
| Backend | Node.js, Express |
| Programming Language | TypeScript |
| AI Integration | Google Gemini |
| Tool Communication | Model Context Protocol (MCP) |
| Database | SQLite |
| Package Management | npm |



## 8. Live Application

The deployed application can be accessed here:

**[Open Twiggy Genie](https://twiggy-genieapp.cloud.run/)**

## 9. Screenshots

<img width="935" height="398" alt="Home page" src="https://github.com/user-attachments/assets/29cea15d-b71d-46ff-a9a4-3caf0c6c8e24" />
<img width="1884" height="798" alt="image" src="https://github.com/user-attachments/assets/d40ca972-ab12-47ad-810e-7d95a15a27fd" />
<img width="1900" height="816" alt="image" src="https://github.com/user-attachments/assets/94da418d-85f2-4b45-b57e-89d6951544de" />
<img width="1858" height="826" alt="image" src="https://github.com/user-attachments/assets/bb1f8c52-30fc-4d3f-9384-17f65a392511" />





## 10. Getting Started

### Prerequisites

- Node.js
- npm
- Google Gemini API key

### Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/twiggy-genie.git
cd twiggy-genie
```

### Install Dependencies

```bash
npm install
```

### Run the Application

```bash
npm run dev
```

Open the local URL displayed in the terminal.



## 11. Evaluation and Testing

The project evaluation should cover the following areas:

| Evaluation Area | What It Measures |
|---|---|
| Task Success Rate | Successful completion of food-ordering requests. |
| Constraint Validation | Handling of dietary, allergen, and budget requirements. |
| Tool Usage | Correct selection and execution of MCP tools. |
| Average Tool Calls | Number of tool calls required per request. |
| Response Latency | Time taken to complete a request. |
| API Cost | Estimated AI usage cost. |

Evaluation results should be added after running the test suite. Only report measured results; do not use estimated or assumed scores as actual results.

