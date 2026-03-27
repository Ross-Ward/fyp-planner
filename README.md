# 🎓 FYP Planner - Advanced Academic Management System

The **Final Year Project (FYP) Planner** is a high-performance, enterprise-grade platform built with **Next.js 15**, **TypeScript**, and **Prisma**. It is designed to bridge the gap between students and academic supervisors, providing a secure and scalable environment for research project management.

## 🚀 Key Features

### 🔐 Security & Compliance
- **Advanced Authentication**: Secure login system with role-based access control (Student, Lecturer, Admin).
- **Security Audited**: Built-in security testing suite for vulnerability assessment.
- **Data Integrity**: Comprehensive disaster recovery and backup systems included.
- **GDPR Ready**: Privacy-focused data handling and user management.

### 🛡️ Academic Integrity
- **Plagiarism Detection**: Integrated NLP-based similarity checking to ensure academic honesty.
- **Submission Tracking**: Full version history for all research drafts and final submissions.
- **Rubric System**: Standardized grading with customizable academic rubrics.

### 📊 Project Management
- **Interactive Dashboards**: Role-specific overviews for students and supervisors.
- **Task Management**: Kanban-style task tracking with dependencies and deadlines.
- **Real-time Communication**: Integrated chat and announcement system.
- **Meeting Scheduler**: Automated synchronization with academic calendars.

## 🛠️ Tech Stack

- **Frontend**: Next.js 15 (App Router), Tailwind CSS, shadcn/ui
- **Backend**: Prisma ORM, PostgreSQL
- **Testing**: Cypress (E2E), Jest (Unit), React Testing Library
- **Infrastructure**: Docker, TurboRepo, Docker Compose
- **i18n**: Multi-language support out of the box

## 📦 Getting Started

### Prerequisites
- Node.js 20+
- Docker & Docker Compose
- PostgreSQL

### Installation

1. **Clone the repository**
   ```bash
   git clone <repo-url>
   cd fyp-planner
   ```

2. **Setup Environment**
   ```bash
   cp .env.example .env
   ```

3. **Start with Docker**
   ```bash
   docker-compose up -d
   ```

4. **Install and Run**
   ```bash
   npm install
   npm run dev
   ```

## 🧪 Testing

```bash
# Unit Tests
npm run test

# E2E Tests (Cypress)
npm run cypress:open
```

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

**Developed by Ross Ward** 📡🛰️🌎
