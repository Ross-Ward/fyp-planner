# Database Setup Guide

## Option 1: Local PostgreSQL Setup

1. **Install PostgreSQL:**
   - Download from: https://www.postgresql.org/download/
   - During installation, remember the password you set for the `postgres` user

2. **Create Database:**
   ```sql
   -- Connect to PostgreSQL as postgres user
   CREATE DATABASE fyp_planner;
   ```

3. **Update .env file:**
   ```env
   DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/fyp_planner?schema=public"
   ```
   Replace `YOUR_PASSWORD` with your PostgreSQL password.

## Option 2: Free Cloud Database (Recommended)

1. **Sign up for a free PostgreSQL database:**
   - Neon: https://neon.tech (Free tier available)
   - Supabase: https://supabase.com (Free tier available)
   - Railway: https://railway.app (Free tier available)

2. **Get your connection string and update .env:**
   ```env
   DATABASE_URL="your_connection_string_here"
   ```

## Option 3: Docker PostgreSQL (If you have Docker)

1. **Run PostgreSQL in Docker:**
   ```bash
   docker run --name fyp-postgres -e POSTGRES_PASSWORD=password123 -e POSTGRES_DB=fyp_planner -p 5432:5432 -d postgres:15
   ```

2. **Update .env file:**
   ```env
   DATABASE_URL="postgresql://postgres:password123@localhost:5432/fyp_planner?schema=public"
   ```

## After Setting Up Database

1. **Generate Prisma Client:**
   ```bash
   npx prisma generate
   ```

2. **Push Database Schema:**
   ```bash
   npx prisma db push
   ```

3. **Seed Database with Sample Data:**
   ```bash
   npx prisma db seed
   ```

4. **Start the Application:**
   ```bash
   npm run dev
   ```

## Troubleshooting

- Make sure PostgreSQL is running
- Check that the database name and credentials are correct
- Ensure the database server is accessible from your machine
- For cloud databases, make sure your IP is whitelisted if required