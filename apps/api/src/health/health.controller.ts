import { Controller, Get, HttpException, HttpStatus } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { HealthService } from './health.service';
import { HealthResponse } from '@fono/shared';
import { HealthResponseDto } from '../openapi/dto/api.dto';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ operationId: 'getHealth', summary: 'Verifica saúde da API e banco de dados' })
  @ApiOkResponse({ type: HealthResponseDto })
  async getHealth(): Promise<HealthResponse> {
    const health = await this.healthService.getHealth();
    if (health.status === 'degraded') {
      throw new HttpException(health, HttpStatus.SERVICE_UNAVAILABLE);
    }
    return health;
  }
}
