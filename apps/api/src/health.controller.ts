import { Controller, Get, Inject, SerializeOptions } from "@nestjs/common"
import {
  featuresResponseSchema,
  healthResponseSchema,
  type FeaturesResponse,
  type HealthResponse,
} from "@trueteams/api-contracts"
import { CONFIG } from "./common/guards.js"
import type { Config } from "./config.js"

@Controller("health")
export class HealthController {
  @Get()
  @SerializeOptions({ schema: healthResponseSchema })
  getHealth(): HealthResponse {
    return { status: "ok" }
  }
}

/** What this server can do, for screens shown before sign-in. */
@Controller("api/v1/features")
export class FeaturesController {
  constructor(@Inject(CONFIG) private readonly config: Config) {}

  @Get()
  @SerializeOptions({ schema: featuresResponseSchema })
  getFeatures(): FeaturesResponse {
    const { smtp, social } = this.config
    return {
      email: Boolean(smtp),
      social: {
        google: Boolean(social?.google),
        github: Boolean(social?.github),
      },
    }
  }
}
