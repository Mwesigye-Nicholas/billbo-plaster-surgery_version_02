import mongoose from "mongoose";
import { USER_ROLES } from "../zodSchemaType/user.schema";
import type { UserRoles } from "../zodSchemaType/user.schema";
const { Schema, model } = mongoose;

type User = {
  name: string,
  email: string,
  role: UserRoles,
  password: string,
  patientsSeen: mongoose.Types.ObjectId[],

}


const userDataSchema = new Schema<User>(
  {
    name: {
      type: String,
      required: true,
    },
    role: {
        type: String,
        enum: USER_ROLES,
        required: true,
      
    },
    password: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      validate: {
        validator: function (value: string) {
          return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
        },
        message: "Email must be a valid email address.",
      },
    },
    patientsSeen: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "patientBioData",
      },
    ],
  },
  { timestamps: true }
);
const userData = model("userData", userDataSchema);
export default userData;
