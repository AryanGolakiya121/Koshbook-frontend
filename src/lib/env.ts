import {
  publicEnvironmentSchema,
  type PublicEnvironment,
} from '../validations/env';

// Explicit access is required for Next.js to inline public variables in client code.
const rawEnvironment = {
  NEXT_BACKEND_API_URL: process.env.NEXT_BACKEND_API_URL,
};

const { error, value } = publicEnvironmentSchema.validate(rawEnvironment, {
  abortEarly: false,
  convert: false,
});

if (error) {
  throw new Error(`Invalid environment configuration: ${error.message}`);
}

export const env: Readonly<PublicEnvironment> = Object.freeze(value);
