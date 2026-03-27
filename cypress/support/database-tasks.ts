/// <reference types="cypress" />

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

// Test data generators
const generateTestUsers = async () => {
  const hashedPassword = await bcrypt.hash('password123', 10)
  
  const users = [
    {
      id: 'test-student-1',
      email: 'test@example.com',
      password: hashedPassword,
      firstName: 'John',
      lastName: 'Doe',
      role: 'STUDENT',
      emailVerified: new Date(),
      student: {
        create: {
          studentNumber: 'S12345678',
          program: 'Computer Science',
          year: '4',
          department: 'Engineering',
          enrollmentDate: new Date('2021-09-01')
        }
      }
    },
    {
      id: 'test-lecturer-1',
      email: 'lecturer@example.com',
      password: hashedPassword,
      firstName: 'Dr. Jane',
      lastName: 'Smith',
      role: 'LECTURER',
      emailVerified: new Date(),
      lecturer: {
        create: {
          employeeNumber: 'L98765432',
          department: 'Engineering',
          title: 'Associate Professor',
          specializations: ['Machine Learning', 'Software Engineering'],
          maxStudents: 10
        }
      }
    },
    {
      id: 'test-admin-1',
      email: 'admin@example.com',
      password: hashedPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: 'ADMIN',
      emailVerified: new Date()
    }
  ]
  
  for (const userData of users) {
    await prisma.user.upsert({
      where: { email: userData.email },
      update: {},
      create: userData
    })
  }
  
  return users
}

const generateTestProjects = async () => {
  const student = await prisma.user.findFirst({
    where: { email: 'test@example.com' },
    include: { student: true }
  })
  
  const lecturer = await prisma.user.findFirst({
    where: { email: 'lecturer@example.com' },
    include: { lecturer: true }
  })
  
  if (!student?.student || !lecturer?.lecturer) {
    throw new Error('Test users not found')
  }
  
  const projects = [
    {
      id: 'test-project-1',
      title: 'AI-Powered Learning Platform',
      description: 'A comprehensive platform for personalized learning using machine learning algorithms',
      status: 'ACTIVE',
      startDate: new Date('2024-01-15'),
      endDate: new Date('2024-12-15'),
      studentId: student.student.id,
      lecturerId: lecturer.lecturer.id,
      progressPercentage: 25.5,
      metadata: {
        category: 'Software Development',
        technologies: ['React', 'Node.js', 'Python', 'TensorFlow'],
        expectedOutcomes: ['Working prototype', 'Research paper', 'Presentation']
      }
    },
    {
      id: 'test-project-2',
      title: 'Blockchain-based Voting System',
      description: 'Secure and transparent voting system using blockchain technology',
      status: 'PLANNING',
      startDate: new Date('2024-02-01'),
      endDate: new Date('2024-11-30'),
      studentId: student.student.id,
      lecturerId: lecturer.lecturer.id,
      progressPercentage: 10.0,
      metadata: {
        category: 'Blockchain',
        technologies: ['Solidity', 'Web3.js', 'React', 'Node.js'],
        expectedOutcomes: ['Smart contracts', 'Web application', 'Security analysis']
      }
    }
  ]
  
  for (const projectData of projects) {
    await prisma.project.upsert({
      where: { id: projectData.id },
      update: {},
      create: projectData
    })
  }
  
  return projects
}

const generateTestTasks = async () => {
  const project = await prisma.project.findFirst({
    where: { id: 'test-project-1' }
  })
  
  if (!project) {
    throw new Error('Test project not found')
  }
  
  const tasks = [
    {
      id: 'test-task-1',
      title: 'Literature Review',
      description: 'Comprehensive review of existing AI learning platforms and methodologies',
      status: 'COMPLETED',
      priority: 'HIGH',
      dueDate: new Date('2024-03-15'),
      completedAt: new Date('2024-03-10'),
      projectId: project.id,
      assignedToId: project.studentId,
      dependencies: [],
      metadata: {
        estimatedHours: 40,
        actualHours: 35,
        resources: ['IEEE Xplore', 'ACM Digital Library', 'Google Scholar']
      }
    },
    {
      id: 'test-task-2',
      title: 'System Architecture Design',
      description: 'Design the overall system architecture and technology stack',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      dueDate: new Date('2024-04-30'),
      projectId: project.id,
      assignedToId: project.studentId,
      dependencies: ['test-task-1'],
      metadata: {
        estimatedHours: 30,
        actualHours: 15,
        deliverables: ['Architecture diagram', 'Technology selection document']
      }
    },
    {
      id: 'test-task-3',
      title: 'Prototype Development',
      description: 'Develop initial prototype with core functionality',
      status: 'TODO',
      priority: 'MEDIUM',
      dueDate: new Date('2024-06-15'),
      projectId: project.id,
      assignedToId: project.studentId,
      dependencies: ['test-task-2'],
      metadata: {
        estimatedHours: 80,
        milestones: ['Basic UI', 'Core algorithms', 'Integration testing']
      }
    }
  ]
  
  for (const taskData of tasks) {
    await prisma.task.upsert({
      where: { id: taskData.id },
      update: {},
      create: taskData
    })
  }
  
  return tasks
}

const generateTestSubmissions = async () => {
  const project = await prisma.project.findFirst({
    where: { id: 'test-project-1' },
    include: { student: true }
  })
  
  if (!project?.student) {
    throw new Error('Test project or student not found')
  }
  
  const submissions = [
    {
      id: 'test-submission-1',
      title: 'Literature Review Submission',
      description: 'Comprehensive review of 50+ research papers on AI in education',
      status: 'GRADED',
      submittedAt: new Date('2024-03-10'),
      projectId: project.id,
      studentId: project.student.id,
      files: [
        {
          filename: 'literature-review.pdf',
          originalName: 'AI_in_Education_Literature_Review.pdf',
          mimeType: 'application/pdf',
          size: 2048576,
          path: '/uploads/submissions/literature-review.pdf'
        }
      ],
      grade: 85.5,
      feedback: 'Excellent comprehensive review. Good analysis of current trends and identification of research gaps. Consider expanding the section on personalization algorithms.'
    },
    {
      id: 'test-submission-2',
      title: 'System Architecture Document',
      description: 'Detailed system architecture and technology selection',
      status: 'SUBMITTED',
      submittedAt: new Date('2024-04-25'),
      projectId: project.id,
      studentId: project.student.id,
      files: [
        {
          filename: 'architecture-design.pdf',
          originalName: 'System_Architecture_Design.pdf',
          mimeType: 'application/pdf',
          size: 1536000,
          path: '/uploads/submissions/architecture-design.pdf'
        }
      ]
    }
  ]
  
  for (const submissionData of submissions) {
    await prisma.submission.upsert({
      where: { id: submissionData.id },
      update: {},
      create: submissionData
    })
  }
  
  return submissions
}

const generateTestMessages = async () => {
  const student = await prisma.user.findFirst({
    where: { email: 'test@example.com' }
  })
  
  const lecturer = await prisma.user.findFirst({
    where: { email: 'lecturer@example.com' }
  })
  
  if (!student || !lecturer) {
    throw new Error('Test users not found')
  }
  
  const conversationId = `conv-${student.id}-${lecturer.id}`
  
  const messages = [
    {
      id: 'test-message-1',
      senderId: student.id,
      receiverId: lecturer.id,
      conversationId,
      content: 'Hello Professor, I have uploaded my literature review. Could you please provide feedback?',
      type: 'TEXT',
      sentAt: new Date('2024-03-10T10:30:00Z'),
      read: true,
      attachments: []
    },
    {
      id: 'test-message-2',
      senderId: lecturer.id,
      receiverId: student.id,
      conversationId,
      content: 'Hi John, I have reviewed your literature review. Overall excellent work! I have provided detailed feedback in the grading system.',
      type: 'TEXT',
      sentAt: new Date('2024-03-12T14:15:00Z'),
      read: true,
      attachments: []
    },
    {
      id: 'test-message-3',
      senderId: student.id,
      receiverId: lecturer.id,
      conversationId,
      content: 'Thank you for the feedback! I will incorporate your suggestions in the next phase.',
      type: 'TEXT',
      sentAt: new Date('2024-03-12T16:45:00Z'),
      read: false,
      attachments: []
    }
  ]
  
  for (const messageData of messages) {
    await prisma.message.upsert({
      where: { id: messageData.id },
      update: {},
      create: messageData
    })
  }
  
  return messages
}

const generateTestMeetings = async () => {
  const student = await prisma.user.findFirst({
    where: { email: 'test@example.com' }
  })
  
  const lecturer = await prisma.user.findFirst({
    where: { email: 'lecturer@example.com' }
  })
  
  const project = await prisma.project.findFirst({
    where: { id: 'test-project-1' }
  })
  
  if (!student || !lecturer || !project) {
    throw new Error('Test data not found')
  }
  
  const meetings = [
    {
      id: 'test-meeting-1',
      organizerId: lecturer.id,
      projectId: project.id,
      title: 'Literature Review Discussion',
      description: 'Discuss literature review findings and plan next phase',
      scheduledAt: new Date('2024-03-25T10:00:00Z'),
      duration: 60,
      status: 'COMPLETED',
      participants: [student.id, lecturer.id],
      notes: 'Discussed literature review findings. Student showed good understanding of the field. Next steps: system architecture design.',
      recordings: []
    },
    {
      id: 'test-meeting-2',
      organizerId: lecturer.id,
      projectId: project.id,
      title: 'Architecture Review Meeting',
      description: 'Review system architecture and technology choices',
      scheduledAt: new Date('2024-05-01T14:00:00Z'),
      duration: 90,
      status: 'SCHEDULED',
      participants: [student.id, lecturer.id],
      notes: '',
      recordings: []
    }
  ]
  
  for (const meetingData of meetings) {
    await prisma.meeting.upsert({
      where: { id: meetingData.id },
      update: {},
      create: meetingData
    })
  }
  
  return meetings
}

const generateTestFiles = async () => {
  const student = await prisma.user.findFirst({
    where: { email: 'test@example.com' }
  })
  
  const project = await prisma.project.findFirst({
    where: { id: 'test-project-1' }
  })
  
  if (!student || !project) {
    throw new Error('Test data not found')
  }
  
  const files = [
    {
      id: 'test-file-1',
      uploaderId: student.id,
      projectId: project.id,
      filename: 'research-notes.pdf',
      originalName: 'Research_Notes_Week_1.pdf',
      mimeType: 'application/pdf',
      size: 1024000,
      path: '/uploads/files/research-notes.pdf',
      uploadedAt: new Date('2024-02-15T09:30:00Z'),
      isPublic: false,
      metadata: {
        category: 'Research',
        tags: ['notes', 'literature', 'week1'],
        description: 'Initial research notes and paper summaries'
      }
    },
    {
      id: 'test-file-2',
      uploaderId: student.id,
      projectId: project.id,
      filename: 'prototype-mockups.png',
      originalName: 'UI_Mockups_v1.png',
      mimeType: 'image/png',
      size: 512000,
      path: '/uploads/files/prototype-mockups.png',
      uploadedAt: new Date('2024-04-01T11:15:00Z'),
      isPublic: false,
      metadata: {
        category: 'Design',
        tags: ['mockups', 'ui', 'prototype'],
        description: 'Initial UI mockups for the learning platform'
      }
    }
  ]
  
  for (const fileData of files) {
    await prisma.file.upsert({
      where: { id: fileData.id },
      update: {},
      create: fileData
    })
  }
  
  return files
}

const generateTestNotifications = async () => {
  const student = await prisma.user.findFirst({
    where: { email: 'test@example.com' }
  })
  
  if (!student) {
    throw new Error('Test student not found')
  }
  
  const notifications = [
    {
      id: 'test-notification-1',
      userId: student.id,
      title: 'Assignment Graded',
      content: 'Your literature review has been graded. Score: 85.5/100',
      type: 'GRADE',
      read: true,
      createdAt: new Date('2024-03-12T15:00:00Z'),
      readAt: new Date('2024-03-12T16:30:00Z'),
      data: {
        submissionId: 'test-submission-1',
        grade: 85.5
      }
    },
    {
      id: 'test-notification-2',
      userId: student.id,
      title: 'Upcoming Meeting',
      content: 'You have a meeting scheduled with Dr. Jane Smith tomorrow at 2:00 PM',
      type: 'MEETING',
      read: false,
      createdAt: new Date('2024-04-30T09:00:00Z'),
      data: {
        meetingId: 'test-meeting-2',
        scheduledAt: '2024-05-01T14:00:00Z'
      }
    },
    {
      id: 'test-notification-3',
      userId: student.id,
      title: 'Task Due Soon',
      content: 'Your task "System Architecture Design" is due in 3 days',
      type: 'DEADLINE',
      read: false,
      createdAt: new Date('2024-04-27T08:00:00Z'),
      data: {
        taskId: 'test-task-2',
        dueDate: '2024-04-30T23:59:59Z'
      }
    }
  ]
  
  for (const notificationData of notifications) {
    await prisma.notification.upsert({
      where: { id: notificationData.id },
      update: {},
      create: notificationData
    })
  }
  
  return notifications
}

// Main seeding function
export const seedTestDatabase = async () => {
  try {
    console.log('🌱 Seeding test database...')
    
    // Clean existing test data
    await prisma.notification.deleteMany({
      where: { id: { startsWith: 'test-' } }
    })
    await prisma.file.deleteMany({
      where: { id: { startsWith: 'test-' } }
    })
    await prisma.meeting.deleteMany({
      where: { id: { startsWith: 'test-' } }
    })
    await prisma.message.deleteMany({
      where: { id: { startsWith: 'test-' } }
    })
    await prisma.submission.deleteMany({
      where: { id: { startsWith: 'test-' } }
    })
    await prisma.task.deleteMany({
      where: { id: { startsWith: 'test-' } }
    })
    await prisma.project.deleteMany({
      where: { id: { startsWith: 'test-' } }
    })
    await prisma.student.deleteMany({
      where: { user: { id: { startsWith: 'test-' } } }
    })
    await prisma.lecturer.deleteMany({
      where: { user: { id: { startsWith: 'test-' } } }
    })
    await prisma.user.deleteMany({
      where: { id: { startsWith: 'test-' } }
    })
    
    // Generate test data
    console.log('👥 Creating test users...')
    await generateTestUsers()
    
    console.log('📚 Creating test projects...')
    await generateTestProjects()
    
    console.log('✅ Creating test tasks...')
    await generateTestTasks()
    
    console.log('📝 Creating test submissions...')
    await generateTestSubmissions()
    
    console.log('💬 Creating test messages...')
    await generateTestMessages()
    
    console.log('📅 Creating test meetings...')
    await generateTestMeetings()
    
    console.log('📁 Creating test files...')
    await generateTestFiles()
    
    console.log('🔔 Creating test notifications...')
    await generateTestNotifications()
    
    console.log('✅ Test database seeded successfully!')
    
    return {
      success: true,
      message: 'Test database seeded successfully'
    }
    
  } catch (error) {
    console.error('❌ Error seeding test database:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Cleanup function
export const cleanupTestDatabase = async () => {
  try {
    console.log('🧹 Cleaning up test database...')
    
    // Delete all test data
    await prisma.notification.deleteMany({
      where: { id: { startsWith: 'test-' } }
    })
    await prisma.file.deleteMany({
      where: { id: { startsWith: 'test-' } }
    })
    await prisma.meeting.deleteMany({
      where: { id: { startsWith: 'test-' } }
    })
    await prisma.message.deleteMany({
      where: { id: { startsWith: 'test-' } }
    })
    await prisma.submission.deleteMany({
      where: { id: { startsWith: 'test-' } }
    })
    await prisma.task.deleteMany({
      where: { id: { startsWith: 'test-' } }
    })
    await prisma.project.deleteMany({
      where: { id: { startsWith: 'test-' } }
    })
    await prisma.student.deleteMany({
      where: { user: { id: { startsWith: 'test-' } } }
    })
    await prisma.lecturer.deleteMany({
      where: { user: { id: { startsWith: 'test-' } } }
    })
    await prisma.user.deleteMany({
      where: { id: { startsWith: 'test-' } }
    })
    
    console.log('✅ Test database cleaned up successfully!')
    
    return {
      success: true,
      message: 'Test database cleaned up successfully'
    }
    
  } catch (error) {
    console.error('❌ Error cleaning up test database:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}