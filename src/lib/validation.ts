import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required")
  .email("Enter a valid email address")
  .max(255, "Email is too long");

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters")
  .regex(/[A-Za-z]/, "Include at least one letter")
  .regex(/[0-9]/, "Include at least one number");

const nameSchema = z
  .string()
  .trim()
  .min(2, "Enter your full name")
  .max(100, "Name must be under 100 characters");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const studentRegisterSchema = z
  .object({
    full_name: nameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirm: z.string(),
    college: z.string().trim().min(2, "Enter your college name").max(150),
    course: z.string().trim().min(2, "Enter your course").max(100),
    academic_year: z.string().trim().min(1, "Select your year"),
    skills: z.array(z.string().max(40)).min(1, "Add at least one skill").max(20, "Up to 20 skills"),
  })
  .refine((d) => d.password === d.confirm, { message: "Passwords do not match", path: ["confirm"] });

export const clientRegisterSchema = z
  .object({
    full_name: nameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirm: z.string(),
    company: z.string().trim().max(150, "Company name is too long").optional().or(z.literal("")),
  })
  .refine((d) => d.password === d.confirm, { message: "Passwords do not match", path: ["confirm"] });

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https?:\/\/\S+\.\S+/.test(v), "Enter a valid link starting with http(s)://");

export const applicationSchema = z.object({
  cover_letter: z
    .string()
    .trim()
    .min(30, "Write at least 30 characters about why you're a good fit")
    .max(3000, "Cover letter must be under 3000 characters"),
  skills: z.array(z.string().max(40)).min(1, "List at least one relevant skill").max(20),
  portfolio_link: optionalUrl,
  expected_time: z.string().trim().min(1, "Tell the client how long you need").max(100),
});

export const gigSchema = z.object({
  title: z.string().trim().min(5, "Title must be at least 5 characters").max(120, "Title is too long"),
  category_id: z.string().uuid("Choose a category"),
  description: z
    .string()
    .trim()
    .min(20, "Describe the project in at least 20 characters")
    .max(5000, "Description is too long"),
  skills: z.array(z.string().max(40)).min(1, "Add at least one required skill").max(20),
  budget: z.coerce
    .number({ invalid_type_error: "Enter a budget" })
    .min(100, "Minimum budget is ₹100")
    .max(10000000, "Budget is too large"),
  project_type: z.enum(["fixed", "hourly"]),
  deadline: z
    .string()
    .min(1, "Pick a deadline")
    .refine((v) => new Date(v).getTime() >= new Date(new Date().toDateString()).getTime(), "Deadline can't be in the past"),
  duration: z.string().trim().min(1, "Enter the expected duration").max(60),
});

export const portfolioSchema = z.object({
  title: z.string().trim().min(2, "Give your project a title").max(120),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  project_link: optionalUrl,
});

export const reviewSchema = z.object({
  rating: z.number().int().min(1, "Choose a rating").max(5),
  comment: z.string().trim().max(1000, "Review must be under 1000 characters").optional().or(z.literal("")),
});

export const messageSchema = z.string().trim().min(1, "Message can't be empty").max(2000, "Message is too long");

export const collegeEmailSchema = emailSchema.refine(
  (v) => /\.(edu|ac\.[a-z]{2,3}|edu\.[a-z]{2,3})$/i.test(v.split("@")[1] ?? ""),
  "Use your official college email (e.g. name@college.edu or name@uni.ac.in)",
);

export function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
