import { Router } from 'express';
import { enviarMensaje, funEnviarMensaje } from '../controllers/mensajeria';

const router = Router();
router.post("/enviar", enviarMensaje);
export default router;