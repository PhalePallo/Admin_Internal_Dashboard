import { getApplicationStats } from "./applicationModel.js";
import {
  getAllPayments,
  getAllPaymentActivities,
} from "./paymentModel.js";
import { getAllSchools } from "./schoolModel.js";
import { getAllBillingLearners, studentModel } from "./studentModel.js";
import {
  getAllSupportTicketEvents,
  getAllSupportTickets,
  getSupportTicketStatistics,
} from "./supportModel.js";
import { getAllUsersFromDb, getUserGrowthTrend } from "./userModel.js";

/**
 * Aggregates the live data required to render the management dashboard.
 */
export const getDashboardData = async () => {
  const [
    users,
    userTrend,
    recentStudents,
    applicationStats,
    schools,
    billingLearners,
    payments,
    paymentActivities,
    supportTickets,
    supportTicketStats,
    supportTicketEvents,
  ] = await Promise.all([
    getAllUsersFromDb(),
    getUserGrowthTrend(),
    studentModel.getRecentStudents(8),
    getApplicationStats(),
    getAllSchools(),
    getAllBillingLearners(),
    getAllPayments(),
    getAllPaymentActivities(),
    getAllSupportTickets(),
    getSupportTicketStatistics(),
    getAllSupportTicketEvents(),
  ]);

  return {
    users: {
      totalCount: users.length,
      trend: userTrend,
    },
    students: {
      recent: recentStudents,
      applicationStats,
    },
    schools,
    billingLearners,
    payments,
    paymentActivities,
    supportTickets,
    supportTicketStats,
    supportTicketEvents,
  };
};
