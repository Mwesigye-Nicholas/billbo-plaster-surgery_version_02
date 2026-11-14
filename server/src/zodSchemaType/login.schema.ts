import z from "zod";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().nonempty("Required").pipe(z.email("Please enter a valid email address")),
  password: z.string().nonempty("Required"),
});
