import {
  getAllEmployees,
  Employee,
  createEmployee,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
} from "./employee.services.js";

const getEmployees = async (req: Employee, res: any) => {
  try {
    const employees = await getAllEmployees();
    res.status(200).json({ success: true, data: employees });
  } catch (error) {
    console.error("Error in getEmployees controller:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch employees" });
  }
};

const getEmployeeByIdController = async (req: any, res: any) => {
  const { id } = req.params;
  try {
    const employee = await getEmployeeById(id);
    if (employee) {
      res.status(200).json({ success: true, data: employee });
    } else {
      res.status(404).json({ success: false, message: "Employee not found" });
    }
  } catch (error) {
    console.error("Error in getEmployeeById controller:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch employee" });
  }
};

const createEmployeeController = async (req: any, res: any) => {
  const employeeData: Employee = req.body;
  try {
    const newEmployee = await createEmployee(employeeData);
    res.status(201).json({ success: true, data: newEmployee });
  } catch (error) {
    console.error("Error in createEmployeeController:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to create employee" });
  }
};

const updateEmployeeController = async (req: any, res: any) => {
  const { id } = req.params;
  const employeeData: Partial<Employee> = req.body;

  try {
    const updatedEmployee = await updateEmployee(id, employeeData);
    res.status(200).json({ success: true, data: updatedEmployee });
  } catch (error) {
    console.error("Error in updateEmployeeController:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to update employee" });
  }
};

const deleteEmployeeController = async (req: any, res: any) => {
  try {
    const result = await deleteEmployee(req.params.id);
    if (!result.deleted) {
      const notFound = result.reason === "not-found";
      return res.status(notFound ? 404 : 409).json({
        success: false,
        message: notFound ? "Employee not found" : "Cannot delete an employee with invoice history",
      });
    }

    return res.status(200).json({ success: true, data: { id: req.params.id } });
  } catch (error) {
    console.error("Error in deleteEmployeeController:", error);
    return res.status(500).json({ success: false, message: "Failed to delete employee" });
  }
};

export {
  getEmployees,
  getEmployeeByIdController,
  createEmployeeController,
  updateEmployeeController,
  deleteEmployeeController,
};
