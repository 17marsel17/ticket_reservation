import { Router } from 'express';
import { ReserveController } from '../application/controllers/reserve.controller';
import { HealthController } from '../application/controllers/health.controller';
import { DebugController } from '../application/controllers/debug.controller';
import { IReservationRepository } from '../domains/reservation/repositories';
import { ReservationDomainService } from '../domains/reservation/services';

export function createRouter(
  reservationRepository: IReservationRepository
): Router {
  const router = Router();

  const domainService = new ReservationDomainService(reservationRepository);
  const reserveController = new ReserveController(domainService, reservationRepository);
  const healthController = new HealthController();
  const debugController = new DebugController(reservationRepository);

  // Health check
  router.get('/health', healthController.health);

  // Reservation endpoints
  router.post('/reserve', reserveController.reserve);
  router.get('/reservations/:id', reserveController.getReservation);
  router.post('/reservations/:id/confirm', reserveController.confirmReservation);
  router.post('/reservations/:id/cancel', reserveController.cancelReservation);

  // Debug endpoints (для тестирования)
  router.post('/debug/reset', debugController.reset);

  return router;
}
