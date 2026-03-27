import { PrismaClient, UserRole, ProjectStatus, TaskStatus, TaskPriority } from '../lib/generated/prisma';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@fyp-planner.com' },
    update: {},
    create: {
      email: 'admin@fyp-planner.com',
      password: adminPassword,
      firstName: 'System',
      lastName: 'Administrator',
      role: UserRole.ADMIN,
      emailVerified: new Date(),
      isActive: true,
    },
  });

  console.log('✅ Created admin user:', admin.email);

  // Create sample lecturer
  const lecturerPassword = await bcrypt.hash('lecturer123', 12);
  const lecturerUser = await prisma.user.upsert({
    where: { email: 'dr.smith@university.edu' },
    update: {},
    create: {
      email: 'dr.smith@university.edu',
      password: lecturerPassword,
      firstName: 'John',
      lastName: 'Smith',
      role: UserRole.LECTURER,
      emailVerified: new Date(),
      isActive: true,
    },
  });

  const lecturer = await prisma.lecturer.upsert({
    where: { userId: lecturerUser.id },
    update: {},
    create: {
      userId: lecturerUser.id,
      employeeNumber: 'EMP001',
      department: 'Computer Science',
      title: 'Dr.',
      specializations: ['Machine Learning', 'Software Engineering', 'Data Science'],
      maxStudents: 15,
      officeLocation: 'CS Building, Room 301',
      officeHours: {
        monday: '10:00-12:00',
        wednesday: '14:00-16:00',
        friday: '09:00-11:00',
      },
    },
  });

  console.log('✅ Created lecturer:', lecturerUser.email);

  // Create sample students
  const students = [];
  for (let i = 1; i <= 5; i++) {
    const studentPassword = await bcrypt.hash(`student${i}123`, 12);
    const studentUser = await prisma.user.upsert({
      where: { email: `student${i}@university.edu` },
      update: {},
      create: {
        email: `student${i}@university.edu`,
        password: studentPassword,
        firstName: `Student`,
        lastName: `${i}`,
        role: UserRole.STUDENT,
        emailVerified: new Date(),
        isActive: true,
      },
    });

    const student = await prisma.student.upsert({
      where: { userId: studentUser.id },
      update: {},
      create: {
        userId: studentUser.id,
        studentNumber: `STU${String(i).padStart(6, '0')}`,
        program: 'Computer Science',
        year: '4',
        department: 'Computer Science',
        enrollmentDate: new Date('2021-09-01'),
        gpa: 3.5 + (Math.random() * 0.5), // Random GPA between 3.5-4.0
      },
    });

    students.push(student);
    console.log(`✅ Created student ${i}:`, studentUser.email);
  }

  // Create sample projects
  const projects = [];
  for (let i = 0; i < students.length; i++) {
    const student = students[i];
    const project = await prisma.project.create({
      data: {
        studentId: student.id,
        lecturerId: lecturer.id,
        title: `Final Year Project ${i + 1}`,
        description: `This is a comprehensive final year project focusing on ${
          ['Machine Learning Applications', 'Web Development', 'Mobile App Development', 'Data Analysis', 'AI Research'][i]
        }. The project aims to demonstrate practical application of theoretical knowledge gained throughout the degree program.`,
        status: ProjectStatus.IN_PROGRESS,
        startDate: new Date('2024-09-01'),
        endDate: new Date('2025-05-31'),
        progressPercentage: Math.floor(Math.random() * 60) + 20, // 20-80% progress
        metadata: {
          category: ['Technical', 'Research', 'Applied'][Math.floor(Math.random() * 3)],
          keywords: ['software', 'development', 'research', 'analysis'],
        },
      },
    });

    projects.push(project);
    console.log(`✅ Created project: ${project.title}`);

    // Create sample tasks for each project
    const taskTitles = [
      'Literature Review',
      'Requirements Analysis',
      'System Design',
      'Implementation Phase 1',
      'Testing and Debugging',
      'Documentation',
      'Final Presentation Preparation',
    ];

    for (let j = 0; j < taskTitles.length; j++) {
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + (j * 14)); // Tasks due every 2 weeks

      await prisma.task.create({
        data: {
          projectId: project.id,
          title: taskTitles[j],
          description: `Complete the ${taskTitles[j].toLowerCase()} phase of the project with detailed documentation and deliverables.`,
          status: j < 3 ? TaskStatus.COMPLETED : j === 3 ? TaskStatus.IN_PROGRESS : TaskStatus.TODO,
          priority: j < 2 ? TaskPriority.HIGH : j < 5 ? TaskPriority.MEDIUM : TaskPriority.LOW,
          dueDate: dueDate,
          completedAt: j < 3 ? new Date(Date.now() - (7 - j) * 24 * 60 * 60 * 1000) : null,
          estimatedHours: Math.floor(Math.random() * 20) + 10, // 10-30 hours
          actualHours: j < 3 ? Math.floor(Math.random() * 25) + 8 : null, // 8-33 hours for completed tasks
        },
      });
    }

    console.log(`✅ Created ${taskTitles.length} tasks for project: ${project.title}`);

    // Create sample submission
    if (i < 3) { // Only for first 3 projects
      const submission = await prisma.submission.create({
        data: {
          projectId: project.id,
          studentId: student.id,
          title: `${project.title} - Progress Report ${i + 1}`,
          description: 'This submission contains the progress report and current implementation status.',
          status: ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED'][i],
          submittedAt: new Date(Date.now() - (3 - i) * 24 * 60 * 60 * 1000), // Submitted 1-3 days ago
          grade: i === 2 ? 85.5 : null, // Only approved submission has grade
          maxGrade: 100,
          files: [
            {
              name: `progress_report_${i + 1}.pdf`,
              size: 1024 * 1024 * 2, // 2MB
              type: 'application/pdf',
            },
            {
              name: `source_code_${i + 1}.zip`,
              size: 1024 * 1024 * 5, // 5MB
              type: 'application/zip',
            },
          ],
        },
      });

      // Create feedback for approved submission
      if (i === 2) {
        await prisma.feedback.create({
          data: {
            submissionId: submission.id,
            lecturerId: lecturer.id,
            content: 'Excellent work! The implementation shows good understanding of the concepts. The documentation is comprehensive and well-structured. Minor improvements needed in error handling.',
            score: 85.5,
            rubric: {
              implementation: { score: 40, maxScore: 45, comment: 'Well implemented with minor issues' },
              documentation: { score: 25, maxScore: 25, comment: 'Excellent documentation' },
              testing: { score: 15, maxScore: 20, comment: 'Good test coverage, could be improved' },
              presentation: { score: 5.5, maxScore: 10, comment: 'Clear presentation of results' },
            },
            isPublished: true,
          },
        });
      }

      console.log(`✅ Created submission for project: ${project.title}`);
    }
  }

  // Create sample meetings
  for (let i = 0; i < 3; i++) {
    const meetingDate = new Date();
    meetingDate.setDate(meetingDate.getDate() + (i * 7)); // Weekly meetings

    const meeting = await prisma.meeting.create({
      data: {
        organizerId: lecturerUser.id,
        projectId: projects[i].id,
        title: `Weekly Supervision Meeting - Project ${i + 1}`,
        description: 'Regular supervision meeting to discuss project progress, challenges, and next steps.',
        scheduledAt: meetingDate,
        duration: 60, // 1 hour
        status: i === 0 ? 'COMPLETED' : 'SCHEDULED',
        location: 'CS Building, Room 301',
        notes: i === 0 ? 'Discussed project progress. Student is on track. Next milestone: complete implementation phase.' : null,
        agenda: [
          'Review previous week\'s progress',
          'Discuss current challenges',
          'Plan next week\'s tasks',
          'Q&A session',
        ],
      },
    });

    // Add meeting participants
    await prisma.meetingParticipant.createMany({
      data: [
        {
          meetingId: meeting.id,
          userId: lecturerUser.id,
          status: 'accepted',
          joinedAt: i === 0 ? new Date(meetingDate.getTime() + 5 * 60 * 1000) : null, // Joined 5 min late
          leftAt: i === 0 ? new Date(meetingDate.getTime() + 65 * 60 * 1000) : null, // Left 5 min over
        },
        {
          meetingId: meeting.id,
          userId: students[i].userId,
          status: 'accepted',
          joinedAt: i === 0 ? meetingDate : null,
          leftAt: i === 0 ? new Date(meetingDate.getTime() + 60 * 60 * 1000) : null,
        },
      ],
    });

    console.log(`✅ Created meeting: ${meeting.title}`);
  }

  // Create sample notifications
  for (const student of students.slice(0, 3)) {
    await prisma.notification.createMany({
      data: [
        {
          userId: student.userId,
          title: 'New Task Assigned',
          content: 'A new task "Literature Review" has been assigned to your project.',
          type: 'TASK_ASSIGNED',
          data: { taskId: 'task-id-placeholder', projectId: 'project-id-placeholder' },
        },
        {
          userId: student.userId,
          title: 'Deadline Approaching',
          content: 'Your task "Requirements Analysis" is due in 3 days.',
          type: 'DEADLINE_APPROACHING',
          data: { taskId: 'task-id-placeholder', daysLeft: 3 },
        },
        {
          userId: student.userId,
          title: 'Meeting Scheduled',
          content: 'A supervision meeting has been scheduled for next week.',
          type: 'MEETING_SCHEDULED',
          data: { meetingId: 'meeting-id-placeholder' },
          read: Math.random() > 0.5, // Randomly mark some as read
          readAt: Math.random() > 0.5 ? new Date() : null,
        },
      ],
    });
  }

  console.log('✅ Created sample notifications');

  // Create sample citations
  for (let i = 0; i < 3; i++) {
    await prisma.citation.create({
      data: {
        projectId: projects[i].id,
        title: `Research Paper ${i + 1}: Advanced Topics in Computer Science`,
        authors: [
          { firstName: 'John', lastName: 'Doe', affiliation: 'MIT' },
          { firstName: 'Jane', lastName: 'Smith', affiliation: 'Stanford' },
        ],
        publication: 'Journal of Computer Science Research',
        year: 2023 - i,
        doi: `10.1000/journal.${1000 + i}`,
        url: `https://example.com/paper${i + 1}`,
        citationType: 'journal',
        citationStyle: 'APA',
        notes: 'Important reference for theoretical background and methodology.',
        tags: ['machine learning', 'algorithms', 'research'],
      },
    });
  }

  console.log('✅ Created sample citations');

  // Create system settings
  await prisma.systemSetting.createMany({
    data: [
      {
        key: 'app_name',
        value: 'FYP Planner',
      },
      {
        key: 'max_file_size',
        value: 52428800, // 50MB
      },
      {
        key: 'allowed_file_types',
        value: ['.pdf', '.doc', '.docx', '.txt', '.zip', '.jpg', '.png'],
      },
      {
        key: 'email_notifications_enabled',
        value: true,
      },
      {
        key: 'maintenance_mode',
        value: false,
      },
    ],
  });

  console.log('✅ Created system settings');

  console.log('🎉 Database seeding completed successfully!');
  console.log('\n📊 Summary:');
  console.log(`- 1 Admin user created`);
  console.log(`- 1 Lecturer created`);
  console.log(`- ${students.length} Students created`);
  console.log(`- ${projects.length} Projects created`);
  console.log(`- ${projects.length * 7} Tasks created`);
  console.log(`- 3 Submissions created`);
  console.log(`- 3 Meetings created`);
  console.log(`- Multiple notifications created`);
  console.log(`- 3 Citations created`);
  console.log(`- System settings configured`);
  
  console.log('\n🔐 Login Credentials:');
  console.log('Admin: admin@fyp-planner.com / admin123');
  console.log('Lecturer: dr.smith@university.edu / lecturer123');
  console.log('Students: student1@university.edu / student1123 (through student5)');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });