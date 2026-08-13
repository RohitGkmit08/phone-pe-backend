# PhonePe Clone Backend

A robust, secure backend application replicating the core functionalities of a digital payment platform (like PhonePe). Built using **Node.js**, **Express**, and **MongoDB/Mongoose**, it supports user authentication, MPIN security, balance deposits, peer-to-peer transfers, and transaction history tracking.

---

## Features

- **User Security & Authentication**
  - Secure registration and login with JWT and hashed passwords using `bcryptjs`.
  - Additional security layer with **MPIN** setup to authorize monetary transactions.
  - User profile retrieval with balance and UPI ID details.

- **Financial Transactions**
  - **Deposit Money**: Add money to the wallet balance.
  - **Peer-to-Peer Transfers**: Instantly transfer money to other registered users.
  - **Transaction History**: View all past transactions (deposits and transfers) with status tracking (`PENDING`, `SUCCESS`, `FAILED`).

---

## Tech Stack

- **Runtime Environment**: [Node.js](https://nodejs.org/)
- **Web Framework**: [Express.js](https://expressjs.com/) (Express 5.x)
- **Database**: [MongoDB](https://www.mongodb.com/) with [Mongoose](https://mongoosejs.com/) (ODM)
- **Security**: JSON Web Tokens (JWT) & bcryptjs
- **Development Tooling**: Nodemon & Jest

---

## Project Structure

```text
phonepe/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js                 # Database connection logic
│   │   ├── controllers/
│   │   │   ├── authController.js     # Auth & Profile controller logic
│   │   │   └── transactionController.js # Transaction logic
│   │   ├── middlewares/
│   │   │   └── protect.js            # JWT protection middleware
│   │   ├── models/
│   │   │   ├── transaction.model.js  # Mongoose Schema for Transactions
│   │   │   └── user.model.js         # Mongoose Schema for Users
│   │   └── routes/
│   │       ├── authRoutes.js         # Routes under /api/auth
│   │       └── transactionRoutes.js  # Routes under /api/transactions
│   ├── .env                          # Configuration (MongoDB URI, JWT secret)
│   ├── .gitignore
│   ├── package.json
│   └── server.js                     # Main entrypoint
└── README.md                         # This file
```

---

## Database Schemas

### User Schema (`user.model.js`)
* **name**: User's full name.
* **email**: Unique email address.
* **password**: Hashed password.
* **phone**: Unique mobile number.
* **upiId**: Unique payment address generated for the user.
* **balance**: Current wallet balance (defaults to `0`).
* **mpin**: Secret PIN used to authorize transactions.

### Transaction Schema (`transaction.model.js`)
* **sender**: Reference to the User schema (set to `null` for deposits).
* **receiver**: Reference to the User schema receiving the funds.
* **amount**: Value of transaction (minimum `1`).
* **status**: Transaction status enum (`PENDING`, `SUCCESS`, `FAILED`).
* **transactionType**: Type of transaction enum (`TRANSFER`, `DEPOSIT`).
* **remarks**: Optional transaction notes.

---

## API Endpoints

### Authentication (`/api/auth`)

| Method | Endpoint | Auth Required | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | No | Register a new user account |
| `POST` | `/api/auth/login` | No | Login and get JWT token |
| `POST` | `/api/auth/set-mpin` | Yes (JWT) | Setup the transaction MPIN |
| `POST` | `/api/auth/profile` | Yes (JWT) | Get user profile and account balance |

### Transactions (`/api/transactions`)

| Method | Endpoint | Auth Required | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/transactions/add-money` | Yes (JWT) | Deposit money to the account |
| `POST` | `/api/transactions/transfer` | Yes (JWT) | Transfer money to another user (Requires MPIN) |
| `GET` | `/api/transactions/history` | Yes (JWT) | Get user's transaction history |

---

## Getting Started

### 1. Prerequisites
Ensure you have **Node.js** (v16+) and **npm** installed on your machine. You will also need a **MongoDB database instance** (local or MongoDB Atlas).

### 2. Installation
Navigate to the `backend` directory:
```bash
cd backend
```

Install the dependencies:
```bash
npm install
```

### 3. Environment Variables Config
Create a `.env` file in the `backend` directory (or modify the existing one):
```env
PORT=3000
MONGO_URI=your_mongodb_connection_uri
JWT_SECRET=your_jwt_secret_key
```

### 4. Running the Server

#### Development Mode (using Nodemon)
```bash
npm run dev
```

#### Production Mode
```bash
npm start
```
The server will start running on the port specified (default: `3000`).
