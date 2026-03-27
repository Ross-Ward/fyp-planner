// LMS Integration Types

export interface LMSConfig {
  id: string;
  name: string;
  type: LMSType;
  baseUrl: string;
  credentials: LMSCredentials;
  settings?: Record<string, any>;
}

export type LMSType = 
  | 'moodle'
  | 'canvas' 
  | 'blackboard'
  | 'brightspace'
  | 'schoology'
  | 'google-classroom'
  | 'microsoft-teams';

export interface LMSCredentials {
  clientId?: string;
  clientSecret?: string;
  apiKey?: string;
  apiSecret?: string;
  ltiKey?: string;
  ltiSecret?: string;
  username?: string;
  password?: string;
}

export interface LMSUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'student' | 'instructor' | 'admin';
  isActive: boolean;
  metadata?: Record<string, any>;
}

export interface LMSCourse {
  id: string;
  name: string;
  code?: string;
  description?: string;
  startDate?: Date;
  endDate?: Date;
  isActive: boolean;
  metadata?: Record<string, any>;
}

export interface LMSAssignment {
  id: string;
  courseId?: string;
  name: string;
  description?: string;
  dueDate?: Date;
  maxGrade?: number;
  isPublished: boolean;
  metadata?: Record<string, any>;
}

export interface LMSEnrollment {
  courseId: string;
  userId: string;
  role: string;
  status: 'active' | 'inactive' | 'completed';
  enrolledAt?: Date;
}

export interface LMSGrade {
  assignmentId: string;
  userId: string;
  grade: number;
  maxGrade: number;
  comment?: string;
  submittedAt?: Date;
}

export interface LTILaunchRequest {
  lti_message_type: string;
  lti_version: string;
  resource_link_id: string;
  resource_link_title?: string;
  resource_link_description?: string;
  user_id: string;
  user_image?: string;
  roles: string;
  lis_person_name_given?: string;
  lis_person_name_family?: string;
  lis_person_name_full?: string;
  lis_person_contact_email_primary?: string;
  context_id?: string;
  context_type?: string;
  context_title?: string;
  context_label?: string;
  tool_consumer_instance_guid?: string;
  tool_consumer_instance_name?: string;
  tool_consumer_instance_description?: string;
  tool_consumer_instance_url?: string;
  tool_consumer_instance_contact_email?: string;
  launch_presentation_locale?: string;
  launch_presentation_document_target?: string;
  launch_presentation_width?: string;
  launch_presentation_height?: string;
  launch_presentation_return_url?: string;
  lis_outcome_service_url?: string;
  lis_result_sourcedid?: string;
  oauth_callback?: string;
  oauth_consumer_key: string;
  oauth_nonce: string;
  oauth_signature: string;
  oauth_signature_method: string;
  oauth_timestamp: string;
  oauth_version: string;
}

export interface LTIGradePassbackRequest {
  sourcedId: string;
  score: number;
  resultData?: {
    text?: string;
    url?: string;
  };
}

export interface SSOConfig {
  id: string;
  name: string;
  type: 'saml' | 'oauth2' | 'ldap' | 'cas';
  domain: string;
  settings: SSOSettings;
}

export interface SSOSettings {
  // SAML
  entityId?: string;
  ssoUrl?: string;
  sloUrl?: string;
  certificate?: string;
  
  // OAuth2
  clientId?: string;
  clientSecret?: string;
  scope?: string;
  
  // LDAP
  ldapUrl?: string;
  ldapBaseDn?: string;
  ldapBindDn?: string;
  ldapBindPassword?: string;
  
  // Additional settings
  [key: string]: any;
}

export interface SSOUser {
  externalId: string;
  email: string;
  firstName: string;
  lastName: string;
  attributes?: Record<string, any>;
}

export interface InstitutionalSystemConfig {
  id: string;
  name: string;
  type: 'sis' | 'registrar' | 'directory' | 'library';
  baseUrl: string;
  credentials: {
    apiKey?: string;
    apiSecret?: string;
    username?: string;
    password?: string;
  };
  settings?: Record<string, any>;
}

export interface SyncResult {
  operation: string;
  status: 'completed' | 'failed' | 'partial';
  recordsProcessed: number;
  recordsSucceeded: number;
  recordsFailed: number;
  errors?: string[];
  details?: Record<string, any>;
}

export interface LMSIntegrationError extends Error {
  code: string;
  statusCode?: number;
  details?: Record<string, any>;
}