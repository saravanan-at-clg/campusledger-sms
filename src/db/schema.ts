import { relations } from 'drizzle-orm';
import {
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const students = pgTable(
  'students',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    rollNumber: varchar('roll_number', { length: 32 }).notNull(),
    fullName: varchar('full_name', { length: 120 }).notNull(),
    email: varchar('email', { length: 160 }).notNull(),
    phone: varchar('phone', { length: 32 }).notNull(),
    department: varchar('department', { length: 80 }).notNull(),
    yearOfStudy: integer('year_of_study').notNull(),
    gpa: numeric('gpa', { precision: 3, scale: 2 }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('students_user_roll_idx').on(table.userId, table.rollNumber),
    uniqueIndex('students_user_email_idx').on(table.userId, table.email),
  ],
);

export const usersRelations = relations(users, ({ many }) => ({
  students: many(students),
}));

export const studentsRelations = relations(students, ({ one }) => ({
  owner: one(users, {
    fields: [students.userId],
    references: [users.id],
  }),
}));

export type UserRecord = typeof users.$inferSelect;
export type StudentRecord = typeof students.$inferSelect;
