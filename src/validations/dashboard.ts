import Joi from 'joi';
import { addTransactionSchema } from '@/validations/transaction';
import type { DashboardFilters } from '@/types/dashboard';
export const dashboardFiltersSchema = Joi.object<DashboardFilters>({
  fromDate: addTransactionSchema.extract('date').empty('').optional(),
  toDate: addTransactionSchema.extract('date').empty('').optional(),
  bankId: addTransactionSchema.extract('bankId').empty('').optional(),
})
  .custom((value: Partial<DashboardFilters>, helpers) => {
    if (value.fromDate && value.toDate && value.fromDate > value.toDate)
      return helpers.error('date.range');
    return value;
  })
  .messages({ 'date.range': 'From Date must be on or before To Date.' });
