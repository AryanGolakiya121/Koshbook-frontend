import Joi from 'joi';

export interface PublicEnvironment {
  NEXT_PUBLIC_API_URL: string;
}

export const publicEnvironmentSchema = Joi.object<PublicEnvironment>({
  NEXT_PUBLIC_API_URL: Joi.string()
    .uri({ scheme: ['http', 'https'] })
    .required(),
});
