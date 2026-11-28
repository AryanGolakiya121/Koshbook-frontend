import Joi from 'joi';
import { deleteTransactionIdSchema } from '@/validations/transaction';
import type {
  BankFormValues,
  UpdateBankRequest,
  BankStatusRequest,
} from '@/types/bank';

export const bankFormSchema = Joi.object<BankFormValues>({
  name: Joi.string().trim().min(2).max(100).required().messages({
    'string.empty': 'Enter a bank name.',
    'string.min': 'Use at least 2 characters.',
    'string.max': 'Use no more than 100 characters.',
  }),
  description: Joi.string().trim().allow('').min(10).max(400).messages({
    'string.min': 'Use at least 10 characters, or leave the description blank.',
    'string.max': 'Use no more than 400 characters.',
  }),
});
const bankIdSchema = deleteTransactionIdSchema.messages({
  'string.pattern.base': 'Invalid bank ID.',
  'string.empty': 'Bank ID is required.',
  'any.required': 'Bank ID is required.',
});
export const updateBankSchema = Joi.object<UpdateBankRequest>({
  bankId: bankIdSchema,
  name: bankFormSchema.extract('name').optional(),
  description: bankFormSchema.extract('description').invalid('').messages({
    'any.invalid': 'An existing description cannot be cleared.',
    'string.empty': 'An existing description cannot be cleared.',
    'string.min': 'Use at least 10 characters.',
  }),
});
export const bankStatusSchema = Joi.object<BankStatusRequest>({
  bankId: bankIdSchema,
  isActive: Joi.boolean().strict().required(),
});
export function getBankChanges(
  values: BankFormValues,
  original: BankFormValues,
): Partial<BankFormValues> {
  const changes: Partial<BankFormValues> = {};
  const name = values.name.trim().replace(/\s+/g, ' ');
  if (name !== original.name.trim().replace(/\s+/g, ' ')) changes.name = name;
  const description = values.description.trim();
  if (description !== original.description.trim())
    changes.description = description;
  return changes;
}
