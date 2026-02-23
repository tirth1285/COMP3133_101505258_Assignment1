const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Employee = require("../models/Employee");
const cloudinary = require("../utils/cloudinary");

const resolvers = {
  Query: {
    // 2) Login (Query)
    login: async (_, { username, email, password }) => {
      const user = await User.findOne({
        $or: [{ username }, { email }],
      });

      if (!user) throw new Error("User not found");

      const valid = await bcrypt.compare(password, user.password);
      if (!valid) throw new Error("Invalid password");

      const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
        expiresIn: "1d",
      });

      return { message: "Login successful", token };
    },

    // 3) Get all employees
    getAllEmployees: async () => {
      return await Employee.find();
    },

    // 5) Search employee by eid
    getEmployeeById: async (_, { id }) => {
      const emp = await Employee.findById(id);
      if (!emp) throw new Error("Employee not found");
      return emp;
    },

    // 8) Search by designation or department
    searchEmployee: async (_, { designation, department }) => {
      if (!designation && !department)
        throw new Error("Provide designation or department");

      return await Employee.find({
        $or: [
          designation ? { designation } : null,
          department ? { department } : null,
        ].filter(Boolean),
      });
    },
  },

  Mutation: {
    // 1) Signup
    signup: async (_, { username, email, password }) => {
      const existing = await User.findOne({ $or: [{ username }, { email }] });
      if (existing) throw new Error("User already exists");

      const hashedPassword = await bcrypt.hash(password, 10);

      const user = await User.create({
        username,
        email,
        password: hashedPassword,
      });

      return user;
    },

    // 4) Add new employee (Cloudinary optional)
    addEmployee: async (_, args) => {
      if (args.salary < 1000) throw new Error("Salary must be >= 1000");

      // If employee_photo is a base64 string, upload to cloudinary
      if (args.employee_photo) {
        const uploadRes = await cloudinary.uploader.upload(args.employee_photo, {
          folder: "employees",
        });
        args.employee_photo = uploadRes.secure_url;
      }

      const employee = await Employee.create(args);
      return employee;
    },

    // 6) Update employee by eid
    updateEmployee: async (_, { id, ...updates }) => {
      updates.updated_at = new Date();

      if (updates.salary && updates.salary < 1000)
        throw new Error("Salary must be >= 1000");

      if (updates.employee_photo) {
        const uploadRes = await cloudinary.uploader.upload(
          updates.employee_photo,
          { folder: "employees" }
        );
        updates.employee_photo = uploadRes.secure_url;
      }

      const updated = await Employee.findByIdAndUpdate(id, updates, {
        new: true,
      });

      if (!updated) throw new Error("Employee not found");
      return updated;
    },

    // 7) Delete employee by eid
    deleteEmployee: async (_, { id }) => {
      const deleted = await Employee.findByIdAndDelete(id);
      if (!deleted) throw new Error("Employee not found");
      return "Employee deleted successfully";
    },
  },
};

module.exports = resolvers;