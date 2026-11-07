import z from "zod";

export const USER_ROLES = ["surgeon", "nurse", "doctor", "admin"] as const;

export type UserRoles = (typeof USER_ROLES)[number];
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#_=])[A-Za-z\d@$!%*?&#_=]{8,}$/;
const nameRegex = /^[a-zA-Z\s]+$/;

export const userSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .regex(nameRegex, { message: "Name must contain only letters and spaces." }),

  role: z.enum(USER_ROLES),
  password: z
    .string()
    .min(8, "Password cannot be less 8 character")
    .max(128, "Password cannot be more than 128 characters")
    .regex(passwordRegex, { message: "Enter a valid password" }),
  email: z.string().trim().toLowerCase().pipe(z.email("Please enter a valid email address")),
});
