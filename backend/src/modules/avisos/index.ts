/**
 * Porta pública do módulo de avisos. `criarAvisos` roda dentro da transação de quem chama.
 */

export { avisosRouter, definirDependenciasDeAvisos } from './routes.js';
export { criarAvisos } from './repository.js';
