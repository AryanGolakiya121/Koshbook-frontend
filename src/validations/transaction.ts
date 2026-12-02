import Joi from 'joi';
import { format, isValid, parse } from 'date-fns';
import type {
  AddTransactionRequest,
  TransactionIdsRequest,
  UnlockTransactionRequest,
  MatchTransactionRequest,
  UpdateTransactionRequest,
} from '@/types/transaction';

export const addTransactionSchema = Joi.object<AddTransactionRequest>({
  date: Joi.string()
    .required()
    .custom((value: string, helpers) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value))
        return helpers.error('date.invalid');
      const date = parse(value, 'yyyy-MM-dd', new Date(2000, 0, 1));
      return isValid(date) && format(date, 'yyyy-MM-dd') === value
        ? value
        : helpers.error('date.invalid');
    })
    .messages({
      'string.empty': 'Choose a date.',
      'any.required': 'Choose a date.',
      'date.invalid': 'Choose a valid date.',
    }),
  amount: Joi.string()
    .pattern(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/)
    .required()
    .custom((value: string, helpers) =>
      /^0(?:\.0{1,2})?$/.test(value) ? helpers.error('amount.zero') : value,
    )
    .messages({
      'string.empty': 'Enter an amount.',
      'any.required': 'Enter an amount.',
      'string.pattern.base':
        'Use a positive amount with up to 12 digits and 2 decimal places.',
      'amount.zero': 'Amount must be greater than zero.',
    }),
  type: Joi.string().valid('Credit', 'Debit').required().messages({
    'any.only': 'Choose Credit or Debit.',
    'any.required': 'Choose Credit or Debit.',
  }),
  party: Joi.string().trim().min(1).max(150).required().messages({
    'string.empty': 'Enter a party name.',
    'any.required': 'Enter a party name.',
    'string.max': 'Party must contain no more than 150 characters.',
  }),
  bankId: Joi.string()
    .pattern(/^[a-fA-F0-9]{24}$/)
    .required()
    .messages({
      'string.empty': 'Select a bank.',
      'any.required': 'Select a bank.',
      'string.pattern.base': 'Select a valid bank.',
    }),
  description: Joi.string()
    .trim()
    .allow('')
    .min(10)
    .max(400)
    .optional()
    .messages({
      'string.min':
        'Use at least 10 characters, or leave the description blank.',
      'string.max': 'Description must contain no more than 400 characters.',
    }),
});

export const updateTransactionSchema = Joi.object<UpdateTransactionRequest>({
  date: addTransactionSchema.extract('date').optional(),
  amount: addTransactionSchema.extract('amount').optional(),
  type: addTransactionSchema.extract('type').optional(),
  party: addTransactionSchema.extract('party').optional(),
  bankId: addTransactionSchema.extract('bankId').optional(),
  transactionId: addTransactionSchema.extract('bankId').required(),
  description: addTransactionSchema
    .extract('description')
    .invalid('')
    .messages({
      'any.invalid': 'An existing description cannot be cleared.',
      'string.empty': 'An existing description cannot be cleared.',
      'string.min': 'Use at least 10 characters.',
    }),
});

/** Compare exact decimal strings and trimmed text without converting money to Number. */
export function getTransactionChanges(
  values: AddTransactionRequest,
  original: AddTransactionRequest,
): Partial<AddTransactionRequest> {
  const normalize = (fields: AddTransactionRequest): AddTransactionRequest => ({
    ...fields,
    amount: /^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(fields.amount)
      ? fields.amount.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')
      : fields.amount,
    party: fields.party.trim(),
    description: fields.description?.trim() ?? '',
    bankId: fields.bankId.toLowerCase(),
  });
  const next = normalize(values);
  const previous = normalize(original);
  return Object.fromEntries(
    Object.entries(next).filter(
      ([key, value]) => value !== previous[key as keyof AddTransactionRequest],
    ),
  );
}

export const deleteTransactionIdSchema = Joi.string()
  .pattern(/^[a-fA-F0-9]{24}$/)
  .required()
  .messages({
    'string.pattern.base': 'Invalid transaction ID.',
    'string.empty': 'Transaction ID is required.',
    'any.required': 'Transaction ID is required.',
  });

const transactionIdsSchema = Joi.array()
  .items(deleteTransactionIdSchema)
  .min(1)
  .required();

export const lockTransactionSchema = Joi.object<TransactionIdsRequest>({
  transactionIds: transactionIdsSchema,
});
export const unlockTransactionSchema = Joi.object<UnlockTransactionRequest>({
  transactionIds: transactionIdsSchema,
  password: Joi.string().required().messages({
    'string.empty': 'Enter your admin password.',
    'any.required': 'Enter your admin password.',
  }),
});
export const matchTransactionSchema = Joi.object<MatchTransactionRequest>({
  transactionIds: transactionIdsSchema,
  isMatched: Joi.boolean().strict().required(),
});
