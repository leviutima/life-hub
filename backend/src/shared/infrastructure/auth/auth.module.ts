import { Global, Module } from '@nestjs/common';
import { TokenVerifier } from '../../application/auth/token-verifier.js';
import { GatehouseKeys } from './gatehouse-keys.js';
import { GatehouseTokenVerifier } from './gatehouse-token-verifier.js';

@Global()
@Module({
  providers: [
    GatehouseKeys,
    { provide: TokenVerifier, useClass: GatehouseTokenVerifier },
  ],
  exports: [TokenVerifier],
})
export class AuthModule {}
