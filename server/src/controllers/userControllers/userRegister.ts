import type { Request, Response, NextFunction } from "express";
import AppError from "../../utils/appError.js";
import userData from "../../models/userData.js";
import passwordGenerator from "../../utils/passwordGenerator.js";
import { userSchema } from "../../zodSchemaType/user.schema.js";
import { ZodError } from "zod";
import { MongoServerError } from "mongodb";

const userRegisterController = async (req: Request, res: Response, next: NextFunction) => {

  try {

    const user = userSchema.parse(req.body);

    const { name, role, password, email } = user;

    const existingUser = await userData.findOne({ email });

    if (existingUser) {
      const message = "A user with this email already exists";
      const statusCode = 409;
      return next(new AppError(message, statusCode));
    }
    const securePassword = await passwordGenerator(password);

    const newUser = new userData({
      name,
      role,
      password: securePassword,
      email,
    });

    const createdUser = await newUser.save();
    return res.status(201).json({
      createdUserId: createdUser._id,
      success: true,
      message: `${createdUser.name}, registered successfully.`,
    });
  } catch (error: unknown) {
    if (error instanceof ZodError) {
      return res.status(400).json({
        errors: error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    } else if (error instanceof MongoServerError && error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A user with this email already exists.",
      });
    }
    return next(error instanceof AppError ? error : new AppError("Internal Server Error", 500));
  }
};
export default userRegisterController;
