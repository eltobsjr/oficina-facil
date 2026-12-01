/**
 * Porta pública do módulo de peças: só o que os outros módulos podem importar.
 * `baixarSaldo` e `estornarSaldo` rodam dentro da transação de quem chama (peças usadas, cancelar).
 */

export { pecasRouter, definirDependenciasDePecas, servicoDePecas } from './routes.js';
export { baixarSaldo, estornarSaldo } from './repository.js';
export type { DadosMovimento } from './repository.js';
