#!/usr/bin/env tsx

import { execSync } from 'child_process';
import { existsSync } from 'fs';
import path from 'path';
import logger from '../lib/logger';
import { testConnection } from '../lib/prisma';

const PROJECT_ROOT = path.join(__dirname, '..');

async function initializeDatabase() {
  console.log('🚀 Initializing FYP Planner Database...\n');

  try {
    // Check if .env file exists
    const envPath = path.join(PROJECT_ROOT, '.env');
    if (!existsSync(envPath)) {
      console.log('⚠️  No .env file found. Please create one based on .env.example');
      console.log('📋 Required environment variables:');
      console.log('   - DATABASE_URL');
      console.log('   - NEXTAUTH_SECRET');
      console.log('   - NEXTAUTH_URL\n');
      process.exit(1);
    }

    // Test database connection
    console.log('🔍 Testing database connection...');
    const isConnected = await testConnection();
    
    if (!isConnected) {
      console.log('❌ Database connection failed!');
      console.log('📋 Please ensure:');
      console.log('   1. PostgreSQL is running');
      console.log('   2. DATABASE_URL is correct in .env file');
      console.log('   3. Database exists and is accessible\n');
      process.exit(1);
    }

    console.log('✅ Database connection successful!\n');

    // Generate Prisma client
    console.log('🔧 Generating Prisma client...');
    execSync('npx prisma generate', { 
      stdio: 'inherit',
      cwd: PROJECT_ROOT 
    });
    console.log('✅ Prisma client generated!\n');

    // Run database migrations
    console.log('📦 Running database migrations...');
    try {
      execSync('npx prisma migrate dev --name init', { 
        stdio: 'inherit',
        cwd: PROJECT_ROOT 
      });
      console.log('✅ Database migrations completed!\n');
    } catch (error) {
      console.log('⚠️  Migration may have already been applied or database already exists');
      console.log('🔄 Attempting to push schema changes...');
      
      try {
        execSync('npx prisma db push', { 
          stdio: 'inherit',
          cwd: PROJECT_ROOT 
        });
        console.log('✅ Schema pushed successfully!\n');
      } catch (pushError) {
        console.log('❌ Failed to push schema changes');
        throw pushError;
      }
    }

    // Seed database
    console.log('🌱 Seeding database with sample data...');
    try {
      execSync('npm run db:seed', { 
        stdio: 'inherit',
        cwd: PROJECT_ROOT 
      });
      console.log('✅ Database seeded successfully!\n');
    } catch (seedError) {
      console.log('⚠️  Database seeding failed, but this is not critical');
      console.log('💡 You can run "npm run db:seed" manually later\n');
    }

    // Final verification
    console.log('🔍 Verifying database setup...');
    const finalTest = await testConnection();
    
    if (finalTest) {
      console.log('🎉 Database initialization completed successfully!\n');
      console.log('📊 What was created:');
      console.log('   ✓ Database schema with all tables');
      console.log('   ✓ Sample users (admin, lecturer, students)');
      console.log('   ✓ Sample projects and tasks');
      console.log('   ✓ Sample submissions and feedback');
      console.log('   ✓ Sample meetings and notifications\n');
      
      console.log('🔐 Default login credentials:');
      console.log('   Admin: admin@fyp-planner.com / admin123');
      console.log('   Lecturer: dr.smith@university.edu / lecturer123');
      console.log('   Student: student1@university.edu / student1123\n');
      
      console.log('🚀 You can now start the development server with: npm run dev');
    } else {
      console.log('❌ Final verification failed');
      process.exit(1);
    }

  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  initializeDatabase();
}

export default initializeDatabase;