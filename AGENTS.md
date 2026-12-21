# AGENTS.md
# AI-Powered Student Productivity & Learning Platform

## 1. PROJECT OVERVIEW

Build a fully functional AI-Powered Student Productivity & Learning Platform designed to help students manage their academic activities, organize study schedules, improve productivity, and track their learning progress.

The platform should combine traditional productivity tools with an intelligent AI assistant that understands the application and can perform actions on behalf of authenticated students.

The application must be responsive, secure, scalable, maintainable, and user-friendly.

### Primary Objectives

- Help students organize academic tasks.
- Create and manage personalized study schedules.
- Track study sessions and productivity.
- Provide Pomodoro-based study functionality.
- Organize subjects, notes, and learning resources.
- Monitor academic progress through analytics.
- Generate personalized study plans using AI.
- Provide an intelligent chatbot that can interact with the application's actual features and database.

---

# 2. DEVELOPMENT APPROACH

Development must follow three independent phases.

Do not attempt to implement everything simultaneously.

### Phase 1: Frontend Inspection and Development

- Inspect the complete existing frontend.
- Read and understand its architecture.
- Identify existing pages and components.
- Identify missing functionality.
- Preserve the existing design system.
- Complete the frontend using temporary mock data.
- Prepare the frontend for backend integration.

### Phase 2: Backend and Supabase Integration

- Design the database.
- Create actual PostgreSQL tables.
- Configure Supabase Authentication.
- Implement Row Level Security.
- Implement database operations.
- Connect all frontend functionality to Supabase.
- Replace temporary mock data with actual database records.

### Phase 3: OpenRouter AI Integration

- Integrate OpenRouter securely.
- Develop the intelligent AI chatbot.
- Implement application-aware AI tools.
- Enable chatbot interaction with Supabase data.
- Implement AI-generated study plans and recommendations.
- Test all AI functionalities.

Never skip phases.

Wait for user approval before major architectural changes or proceeding to the next phase.

---

# 3. TECHNOLOGY STACK

Use the following technology stack unless the existing project requires a compatible adjustment.

## Frontend

- React.js
- TypeScript where supported by the existing project.
- Tailwind CSS or the existing styling framework.
- Existing component library and UI components.
- Lucide React for icons if already used.
- React Router or the existing routing solution.

## Backend and Database

- Supabase.
- PostgreSQL.
- Supabase Authentication.
- Supabase Row Level Security.
- Supabase Storage when file uploads are required.
- Supabase Edge Functions or the existing server-side framework for privileged operations.

## Artificial Intelligence

- OpenRouter API.
- A configurable LLM selected through OpenRouter.
- Server-side AI integration.
- Tool/function calling for application operations.

## Development Tools

- Git and GitHub.
- Environment variables.
- Supabase CLI for database migrations.
- npm or the existing package manager.

IMPORTANT:

Do not unnecessarily replace existing technologies or introduce additional frameworks.

First inspect the existing project and adapt the architecture accordingly.

---

# 4. FRONTEND PRESERVATION RULES

The user will provide an existing frontend design/codebase.

Preserving the existing frontend is a strict requirement.

Before writing or modifying code:

1. Read the complete AGENTS.md file.
2. Inspect the complete project structure.
3. Understand the existing architecture.
4. Identify all pages and components.
5. Understand existing styles and design tokens.
6. Identify existing functionality and integrations.
7. Prepare an inspection report.

## Design Rules

- Never redesign the application unnecessarily.
- Never replace the existing frontend with a new template.
- Preserve the existing visual identity.
- Preserve typography, spacing, colors, layouts, and component styles.
- Reuse existing components.
- Follow existing coding conventions.
- Maintain responsive layouts.
- Avoid unnecessary gradients and animations.
- Avoid excessive rounded cards and generic AI-generated UI patterns.
- Keep the interface clean and professional.

If an existing component needs improvement, modify it without compromising the original design language.

Do not delete existing functionality without approval.

---

# 5. CORE APPLICATION MODULES

Implement the following modules according to the existing frontend design and project requirements.

## 5.1 Student Dashboard

The dashboard should provide an overview of the student's productivity.

Features:

- Welcome message.
- Today's tasks.
- Upcoming study sessions.
- Daily productivity overview.
- Completed tasks.
- Pending tasks.
- Study time statistics.
- Weekly progress.
- Quick actions.
- AI-generated recommendations.

Dashboard information must eventually come from Supabase.

## 5.2 Task Management

Students should be able to:

- Create tasks.
- Edit tasks.
- Delete tasks.
- Mark tasks as completed.
- Set task priorities.
- Set deadlines.
- Assign tasks to subjects.
- Add descriptions.
- Filter tasks by status.
- Sort tasks by priority and deadline.
- View overdue tasks.

Suggested task priorities:

- Low.
- Medium.
- High.

Suggested task statuses:

- Pending.
- In Progress.
- Completed.

## 5.3 Study Schedule and Calendar

Students should be able to:

- Create study sessions.
- Select subjects.
- Set dates.
- Set start and end times.
- Add session descriptions.
- Edit schedules.
- Reschedule sessions.
- Cancel sessions.
- View daily and weekly schedules.
- Identify scheduling conflicts.

All dates and times must be handled consistently using the student's timezone.

## 5.4 Pomodoro Timer

Implement a functional Pomodoro timer.

Default configuration:

- Focus session: 25 minutes.
- Short break: 5 minutes.
- Long break: 15 minutes.
- Long break after four completed focus sessions.

Features:

- Start timer.
- Pause timer.
- Resume timer.
- Reset timer.
- Switch between focus and break modes.
- Track completed sessions.
- Associate sessions with subjects where appropriate.
- Save completed focus sessions to Supabase.

Timer state should remain accurate even when the browser tab is inactive.

## 5.5 Subject Management

Students should be able to:

- Add subjects.
- Edit subjects.
- Delete subjects.
- Assign colors.
- Add descriptions.
- View subject-specific tasks.
- View subject-specific study time.

## 5.6 Notes and Learning Resources

Students should be able to:

- Create notes.
- Edit notes.
- Delete notes.
- Organize notes by subject.
- Add titles and descriptions.
- Save useful learning resources.
- Add resource URLs.
- Categorize resources.

Use Supabase Storage only if actual file uploads are required.

## 5.7 Goals and Progress Tracking

Students should be able to:

- Set daily goals.
- Set weekly goals.
- Set study-hour targets.
- Track completed tasks.
- Track study sessions.
- Monitor productivity.
- View weekly and monthly statistics.

Provide visual charts and progress indicators using the existing charting library or an appropriate compatible library.

All statistics must be calculated using actual application data.

## 5.8 Notifications and Reminders

Implement appropriate notification functionality for:

- Upcoming deadlines.
- Study session reminders.
- Overdue tasks.
- Completed goals.
- Important productivity updates.

Do not claim browser push notifications are enabled unless permission and the required notification infrastructure are actually implemented.

## 5.9 User Profile and Settings

Include:

- User profile.
- Display name.
- Email.
- Profile preferences.
- Timezone.
- Notification preferences.
- Study preferences.
- Account settings.

---

# 6. DATABASE ARCHITECTURE

Use Supabase PostgreSQL as the primary database.

Design the database according to actual frontend requirements.

The following are suggested tables. Adjust them if the existing project requires additional or fewer entities.

## 6.1 profiles

Suggested fields:

- id: UUID, primary key, references auth.users(id).
- full_name: TEXT.
- avatar_url: TEXT, nullable.
- timezone: TEXT.
- created_at: TIMESTAMPTZ.
- updated_at: TIMESTAMPTZ.

## 6.2 subjects

Suggested fields:

- id: UUID, primary key.
- user_id: UUID, references auth.users(id).
- name: TEXT.
- description: TEXT, nullable.
- color: TEXT, nullable.
- created_at: TIMESTAMPTZ.
- updated_at: TIMESTAMPTZ.

## 6.3 tasks

Suggested fields:

- id: UUID, primary key.
- user_id: UUID.
- subject_id: UUID, nullable.
- title: TEXT.
- description: TEXT, nullable.
- priority: TEXT.
- status: TEXT.
- due_date: TIMESTAMPTZ, nullable.
- completed_at: TIMESTAMPTZ, nullable.
- created_at: TIMESTAMPTZ.
- updated_at: TIMESTAMPTZ.

## 6.4 study_sessions

Suggested fields:

- id: UUID, primary key.
- user_id: UUID.
- subject_id: UUID, nullable.
- title: TEXT.
- description: TEXT, nullable.
- start_time: TIMESTAMPTZ.
- end_time: TIMESTAMPTZ.
- duration_minutes: INTEGER.
- session_type: TEXT.
- status: TEXT.
- created_at: TIMESTAMPTZ.

## 6.5 notes

Suggested fields:

- id: UUID, primary key.
- user_id: UUID.
- subject_id: UUID, nullable.
- title: TEXT.
- content: TEXT.
- created_at: TIMESTAMPTZ.
- updated_at: TIMESTAMPTZ.

## 6.6 learning_resources

Suggested fields:

- id: UUID, primary key.
- user_id: UUID.
- subject_id: UUID, nullable.
- title: TEXT.
- description: TEXT, nullable.
- resource_url: TEXT.
- resource_type: TEXT.
- created_at: TIMESTAMPTZ.

## 6.7 goals

Suggested fields:

- id: UUID, primary key.
- user_id: UUID.
- title: TEXT.
- description: TEXT, nullable.
- target_value: NUMERIC.
- current_value: NUMERIC.
- goal_type: TEXT.
- start_date: DATE.
- end_date: DATE.
- status: TEXT.
- created_at: TIMESTAMPTZ.

## 6.8 user_preferences

Suggested fields:

- id: UUID, primary key.
- user_id: UUID, unique.
- preferred_study_duration: INTEGER.
- preferred_break_duration: INTEGER.
- daily_study_goal: INTEGER.
- timezone: TEXT.
- notification_preferences: JSONB.
- created_at: TIMESTAMPTZ.
- updated_at: TIMESTAMPTZ.

## 6.9 notifications

Suggested fields:

- id: UUID, primary key.
- user_id: UUID.
- title: TEXT.
- message: TEXT.
- notification_type: TEXT.
- is_read: BOOLEAN.
- created_at: TIMESTAMPTZ.

## 6.10 chat_sessions

Suggested fields:

- id: UUID, primary key.
- user_id: UUID.
- title: TEXT.
- created_at: TIMESTAMPTZ.
- updated_at: TIMESTAMPTZ.

## 6.11 chat_messages

Suggested fields:

- id: UUID, primary key.
- session_id: UUID.
- user_id: UUID.
- role: TEXT.
- content: TEXT.
- created_at: TIMESTAMPTZ.

## Database Rules

- Use UUID identifiers where appropriate.
- Use foreign keys.
- Add indexes for frequently queried fields.
- Use appropriate constraints.
- Use TIMESTAMPTZ for timestamps.
- Maintain consistent naming conventions.
- Use transactions for operations that require atomicity.
- Handle deletion and cascading relationships carefully.
- Validate all data before insertion.
- Create version-controlled SQL migration files.

Do not assume that suggested columns are final. Review actual application requirements before implementing the schema.

---

# 7. SUPABASE AUTHENTICATION

Implement Supabase Authentication.

Required functionality:

- User registration.
- Login.
- Logout.
- Session persistence.
- Password reset.
- Protected routes.
- Authentication state management.
- Profile creation.
- Session expiration handling.

Use Supabase Auth as the source of truth for user identity.

Never trust a user_id supplied directly by the frontend for authorization.

Use the authenticated user's identity when performing database operations.

---

# 8. ROW LEVEL SECURITY

Enable RLS on all tables containing user-specific data.

Security requirements:

- Users can only read their own records.
- Users can only insert records belonging to themselves.
- Users can only update their own records.
- Users can only delete their own records.
- Chat sessions must be private.
- Chat messages must belong to sessions owned by the authenticated user.
- Related records must also respect ownership.

Create policies for SELECT, INSERT, UPDATE, and DELETE as appropriate.

Test RLS policies using multiple authenticated accounts.

Never expose the Supabase service role key in frontend code.

Do not rely exclusively on frontend authorization.

---

# 9. BACKEND INTEGRATION

Connect the frontend to Supabase.

Create a clean and maintainable service architecture.

Separate:

- Supabase client configuration.
- Authentication services.
- Task services.
- Subject services.
- Schedule services.
- Study session services.
- Notes services.
- Resource services.
- Goal services.
- Notification services.
- AI services.

Use the existing project architecture when deciding where these files belong.

Replace temporary mock data with real database operations.

Ensure that:

- Data persists after refreshing.
- Loading states work.
- Error states work.
- Empty states work.
- Updates appear immediately where appropriate.
- User-specific filtering is enforced.
- All operations respect RLS.

Do not leave important functionality dependent on mock data.

---

# 10. OPENROUTER AI INTEGRATION

Use OpenRouter as the AI model gateway.

All AI requests must be executed server-side.

## Environment Variables

OPENROUTER_API_KEY=
OPENROUTER_MODEL=

The user will provide the API credentials.

Never expose API keys in:

- React components.
- Client-side JavaScript.
- Public environment variables.
- GitHub repositories.
- Browser requests.

Create an appropriate server-side API endpoint or Supabase Edge Function.

Use a configurable model so the user can change the selected model without modifying application logic.

Handle:

- API errors.
- Rate limits.
- Timeouts.
- Invalid responses.
- Missing API keys.
- Model unavailability.

---

# 11. INTELLIGENT AI CHATBOT

The chatbot is a core feature of the platform.

It must work as an intelligent student productivity assistant.

It must understand:

1. The application's functionality.
2. The authenticated student's relevant information.
3. Tasks and deadlines.
4. Subjects.
5. Study schedules.
6. Study sessions.
7. Productivity statistics.
8. Goals and progress.

## 11.1 General Website Assistance

The chatbot must answer questions about how to use the application.

Examples:

- How do I create a task?
- How does the Pomodoro timer work?
- How can I track my study progress?
- How do I add a subject?
- How do I create a study schedule?

Its answers must match actual implemented application functionality.

## 11.2 Student Productivity Assistance

Examples:

- What tasks do I have today?
- Which tasks are overdue?
- How many hours did I study this week?
- What subjects need more attention?
- Help me organize my upcoming deadlines.
- Create a study plan for my examinations.

Retrieve actual data from Supabase when the answer depends on the student's records.

Never invent personal statistics or database information.

## 11.3 AI Tool Calling

Implement secure application tools/functions.

Suggested tools:

- get_tasks
- create_task
- update_task
- delete_task
- get_subjects
- get_schedule
- create_study_session
- update_study_session
- get_progress
- get_goals
- create_study_plan

Use OpenRouter-compatible tool/function calling.

The AI must determine when a tool is required.

Validate tool arguments before execution.

Every tool execution must:

- Require an authenticated user.
- Verify ownership.
- Validate inputs.
- Enforce application permissions.
- Return structured results.
- Handle failures safely.

Require explicit user confirmation before destructive operations.

Do not allow the AI model to directly execute arbitrary SQL.

## 11.4 Personalized Study Plan Generation

The chatbot should generate study plans using:

- Upcoming deadlines.
- Student availability.
- Subject priorities.
- Existing schedules.
- Study goals.
- Preferred study duration.

Ask for missing information when necessary.

Before creating multiple sessions or substantially changing an existing schedule, present the proposed plan and obtain user confirmation.

After approval, save the schedule to Supabase.

## 11.5 Conversation Management

Implement:

- Multiple chat sessions.
- Persistent chat history.
- Message storage.
- Conversation retrieval.
- Session titles.
- Loading states.
- Error handling.
- Context management.
- New conversation functionality.

Associate every conversation with its authenticated owner.

Do not share chat histories between users.

---

# 12. ENVIRONMENT CONFIGURATION

Use environment variables for all credentials.

Expected variables:

SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
OPENROUTER_API_KEY=
OPENROUTER_MODEL=

Adapt variable names to the existing framework where required.

For example, frontend-exposed Supabase variables may use the framework's required public prefix.

Rules:

- Keep server secrets server-side.
- Provide a .env.example file.
- Never commit actual credentials.
- Ensure .env is included in .gitignore.
- Never place service role credentials in client bundles.
- Do not print secrets in logs or final reports.

The user will provide the required credentials.

Do not invent credentials.

---

# 13. DATABASE MIGRATIONS AND AUTOMATION

All database modifications must be version-controlled.

Use Supabase CLI migrations where possible.

Required workflow:

1. Inspect the existing Supabase project.
2. Design the database.
3. Create SQL migration files.
4. Review migration safety.
5. Execute migrations using authorized access.
6. Verify database objects.
7. Test relationships.
8. Verify RLS.
9. Report the result.

Do not claim that a table, policy, function, or migration has been created unless it has actually been executed and verified.

If Supabase access is unavailable, create the migration files and explain exactly what access is required to execute them.

Never silently skip database creation.

---

# 14. ERROR HANDLING AND USER EXPERIENCE

Every important operation must have appropriate states.

Implement:

- Loading indicators.
- Success feedback.
- Error messages.
- Empty states.
- Form validation.
- Confirmation dialogs.
- Network failure handling.
- Authentication error handling.

Avoid displaying raw technical errors to end users.

Log useful diagnostic information without exposing sensitive information.

---

# 15. PERFORMANCE AND CODE QUALITY

Follow these standards:

- Reusable components.
- Modular architecture.
- Clean code.
- Consistent naming conventions.
- Type safety where supported.
- Appropriate database indexing.
- Efficient queries.
- Avoid unnecessary API requests.
- Avoid duplicate database operations.
- Handle asynchronous operations correctly.
- Keep components maintainable.

Do not introduce unnecessary dependencies.

Do not rewrite working code without a clear reason.

---

# 16. TESTING REQUIREMENTS

Test each development phase independently.

## Frontend Tests

- All routes load.
- Navigation works.
- Components render correctly.
- Forms work.
- Buttons work.
- Responsive layouts work.
- Existing design is preserved.
- No critical console errors.

## Backend Tests

- Supabase connection works.
- Authentication works.
- Database migrations execute.
- Required tables exist.
- CRUD operations work.
- RLS policies work.
- User data remains isolated.
- Data persists after refresh.
- Protected routes work.

## AI Tests

- OpenRouter connection works.
- Chatbot returns actual AI responses.
- Chat history persists.
- Website-related questions are answered correctly.
- Student data is retrieved accurately.
- Task creation works.
- Task updates work.
- Scheduling operations work.
- Study plans are generated correctly.
- Destructive actions require confirmation.
- Unauthorized database access is prevented.

---

# 17. DEPLOYMENT READINESS

Prepare the application for deployment.

Requirements:

- Production environment configuration.
- Secure API endpoints.
- Correct environment variables.
- Database migrations.
- Authentication redirect configuration.
- Supabase URL configuration.
- Proper error handling.
- Responsive interface.
- Build verification.

Do not expose private credentials during deployment.

Provide deployment instructions appropriate to the existing frontend and backend architecture.

---

# 18. DEVELOPMENT RULES FOR AI CODING AGENTS

These rules must always be followed.

1. Read AGENTS.md completely before development.
2. Inspect existing files before modifying them.
3. Understand the existing architecture.
4. Do not assume a feature is missing without checking.
5. Preserve the approved frontend.
6. Do not unnecessarily replace existing dependencies.
7. Do not introduce a new architecture without approval.
8. Do not generate backend code during Phase 1.
9. Do not use mock data as a permanent substitute for Supabase.
10. Do not expose credentials.
11. Do not claim unverified functionality works.
12. Maintain SQL migration files.
13. Test every important operation.
14. Explain major architectural decisions.
15. Ask for approval before major structural changes.

If an implementation decision could significantly affect the existing architecture, stop and explain the proposed change before proceeding.

---

# 19. FINAL PROJECT ACCEPTANCE CRITERIA

The project is considered complete only when:

- The original frontend design is preserved.
- All required application modules work.
- Authentication is functional.
- Supabase PostgreSQL is connected.
- Database tables and relationships are implemented.
- RLS policies are verified.
- Real application data is persisted.
- The Pomodoro timer works.
- Tasks and schedules are manageable.
- Progress analytics use actual data.
- OpenRouter is securely integrated.
- The chatbot understands the application.
- The chatbot can retrieve student-specific information.
- The chatbot can perform authorized application actions.
- AI-generated study plans can be saved after confirmation.
- The application is responsive.
- Critical errors are resolved.
- Deployment configuration is prepared.

## FINAL INSTRUCTION

Treat this document as the primary development specification.

Always inspect before implementing.

Always preserve the existing frontend unless explicitly authorized to change it.

Develop in phases, test each phase, and request approval before major architectural changes.

The ultimate goal is to deliver a genuinely functional AI-powered student productivity platform, not merely a visually complete frontend or a demonstration with mock data.