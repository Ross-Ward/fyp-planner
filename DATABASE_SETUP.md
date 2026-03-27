# Database Setup Guide

This guide will help you set up the PostgreSQL database for the FYP Planner application.

## Prerequisites

1. **PostgreSQL** installed and running on your system
2. **Node.js** (v18 or higher)
3. **npm** or **yarn** package manager

## Quick Setup

### 1. Environment Configuration

Copy the example environment file and configure your database connection:

```bash
cp .env.example .env
```

Update the `DATABASE_URL` in your `.env` file:

```env
DATABASE_URL="postgresql://username:password@localhost:5432/fyp_planner?schema=public"
```

Replace `username`, `password`, and database name as needed.

### 2. Automated Database Initialization

Run the automated setup script:

```bash
npm run db:init
```

This script will:
- ✅ Test database connection
- ✅ Generate Prisma client
- ✅ Run database migrations
- ✅ Seed database with sample data
- ✅ Verify setup completion

## Manual Setup (Alternative)

If you prefer to set up the database manually:

### 1. Generate Prisma Client

```bash
npm run db:generate
```

### 2. Run Database Migrations

```bash
npm run db:migrate
```

### 3. Seed Database (Optional)

```bash
npm run db:seed
```

## Database Schema Overview

The database includes the following main entities:

### Core Models
- **Users** - System users (students, lecturers, admins)
- **Students** - Student-specific information
- **Lecturers** - Lecturer-specific information
- **Projects** - Final year projects
- **Tasks** - Project tasks and milestones
- **Submissions** - Student work submissions
- **Feedback** - Lecturer feedback on submissions

### Communication Models
- **Messages** - Real-time messaging between users
- **Meetings** - Scheduled supervision meetings
- **Notifications** - System notifications

### File Management
- **Files** - Uploaded documents and media
- **Citations** - Research citations and references

### System Models
- **Analytics** - User activity tracking
- **SystemSettings** - Application configuration

## Sample Data

The seed script creates:

### Users
- **Admin**: `admin@fyp-planner.com` / `admin123`
- **Lecturer**: `dr.smith@university.edu` / `lecturer123`
- **Students**: `student1@university.edu` / `student1123` (through student5)

### Projects
- 5 sample projects with different statuses
- 35 tasks across all projects (7 per project)
- 3 submissions with feedback
- 3 scheduled meetings
- Sample notifications and citations

## Database Commands

### Development Commands

```bash
# Generate Prisma client
npm run db:generate

# Create and run new migration
npm run db:migrate

# Seed database with sample data
npm run db:seed

# Reset database (WARNING: Deletes all data)
npm run db:reset

# Open Prisma Studio (Database GUI)
npm run db:studio

# Initialize database (full setup)
npm run db:init
```

### Production Commands

```bash
# Deploy migrations to production
npx prisma migrate deploy

# Generate client for production
npx prisma generate
```

## Troubleshooting

### Connection Issues

1. **Database not running**
   ```bash
   # Start PostgreSQL (varies by system)
   sudo service postgresql start  # Linux
   brew services start postgresql # macOS
   ```

2. **Wrong credentials**
   - Verify `DATABASE_URL` in `.env` file
   - Ensure database exists
   - Check username/password

3. **Permission issues**
   ```sql
   -- Grant necessary permissions
   GRANT ALL PRIVILEGES ON DATABASE fyp_planner TO your_username;
   ```

### Migration Issues

1. **Migration conflicts**
   ```bash
   # Reset and reapply migrations
   npm run db:reset
   npm run db:migrate
   ```

2. **Schema drift**
   ```bash
   # Push schema changes without migration
   npx prisma db push
   ```

### Seeding Issues

1. **Duplicate data errors**
   ```bash
   # Reset database before seeding
   npm run db:reset
   npm run db:seed
   ```

2. **Missing dependencies**
   ```bash
   # Ensure all packages are installed
   npm install
   ```

## Database Backup and Restore

### Backup

```bash
# Create backup
pg_dump fyp_planner > backup.sql

# Create compressed backup
pg_dump fyp_planner | gzip > backup.sql.gz
```

### Restore

```bash
# Restore from backup
psql fyp_planner < backup.sql

# Restore from compressed backup
gunzip -c backup.sql.gz | psql fyp_planner
```

## Performance Optimization

### Indexes

The schema includes optimized indexes for:
- User lookups by email and role
- Project queries by student/lecturer
- Message queries by conversation
- File queries by project and uploader
- Notification queries by user and read status

### Connection Pooling

For production, consider using connection pooling:

```env
DATABASE_URL="postgresql://username:password@localhost:5432/fyp_planner?schema=public&connection_limit=10&pool_timeout=20"
```

## Security Considerations

1. **Environment Variables**
   - Never commit `.env` files to version control
   - Use strong database passwords
   - Restrict database access by IP

2. **Database Permissions**
   - Create dedicated database user for the application
   - Grant minimal required permissions
   - Regularly update credentials

3. **Data Protection**
   - Enable SSL for database connections in production
   - Regular backups with encryption
   - Implement data retention policies

## Monitoring

### Health Checks

The application includes database health check endpoints:

```bash
# Check database health
curl http://localhost:3000/api/health
```

### Logging

Database queries and errors are logged using Winston:
- Query logs in development mode
- Error logs in all environments
- Performance metrics tracking

## Support

If you encounter issues:

1. Check the logs in `logs/` directory
2. Verify environment configuration
3. Test database connection manually
4. Review Prisma documentation: https://prisma.io/docs
5. Check PostgreSQL logs for database-specific issues