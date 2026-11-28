import Joi from 'joi';
import type { LoginCredentials } from '@/types/auth';

export const loginSchema = Joi.object<LoginCredentials>({
  email: Joi.string()
    .trim()
    .lowercase()
    .email({ tlds: { allow: false } })
    .required()
    .messages({
      'string.empty': 'Enter your email address.',
      'string.email': 'Enter a valid email address.',
      'any.required': 'Enter your email address.',
    }),
  password: Joi.string().min(8).max(128).required().messages({
    'string.empty': 'Enter your password.',
    'string.min': 'Your password must contain at least 8 characters.',
    'string.max': 'Your password must contain no more than 128 characters.',
    'any.required': 'Enter your password.',
  }),
});
